// services/broadcast/broadcastQueue.js - BROADCAST SYSTEM V2 WITH QUEUE & PERSISTENCE
const fs = require('fs');
const path = require('path');
const config = require('../../config/config');
const { atomicWriteJsonSync, safeReadJsonSync, SystemRepository } = require('../../database/repository');
const { log } = require('../../utils/logger');
const { sleep, shuffleArray } = require('../../utils/helpers');

class BroadcastQueue {
  constructor() {
    this.queueFile = config.broadcastQueueFile;
    this.activeJobs = {};
  }

  getJobsState() {
    return safeReadJsonSync(this.queueFile, {});
  }

  saveJobsState(jobs) {
    return atomicWriteJsonSync(this.queueFile, jobs);
  }

  /**
   * Initialize and recover any pending broadcast jobs after process restart
   */
  async initRecovery(sock) {
    const jobs = this.getJobsState();
    const activeSessionIds = Object.keys(jobs).filter(id => jobs[id].status === 'running' || jobs[id].status === 'paused');
    
    if (activeSessionIds.length > 0) {
      log.system(`Found ${activeSessionIds.length} broadcast jobs to recover from disk.`);
      for (const id of activeSessionIds) {
        if (jobs[id].status === 'running') {
          log.info(`Resuming interrupted broadcast job: ${id}`);
          this.runJob(sock, id).catch(err => log.error(`Resume error for ${id}: ${err.message}`));
        }
      }
    }
  }

  /**
   * Create a new broadcast job and persist it to disk
   */
  createJob({ sessionId, groupName, message, recipients, delayMs, isSmartMode, smartModeType, senderJid }) {
    const jobs = this.getJobsState();
    const job = {
      sessionId,
      groupName,
      message,
      recipients: shuffleArray(recipients),
      currentIndex: 0,
      totalRecipients: recipients.length,
      successCount: 0,
      failedCount: 0,
      delayMs,
      isSmartMode,
      smartModeType,
      senderJid,
      status: 'pending', // 'pending', 'running', 'paused', 'stopped', 'completed'
      createdAt: Date.now()
    };

    jobs[sessionId] = job;
    this.saveJobsState(jobs);
    SystemRepository.addBroadcastSession(sessionId, groupName, recipients.length);
    return job;
  }

  /**
   * Start or resume executing a broadcast job
   */
  async startJob(sock, sessionId) {
    const jobs = this.getJobsState();
    const job = jobs[sessionId];
    if (!job) throw new Error(`Broadcast job ${sessionId} not found`);

    if (job.status === 'running') {
      return job;
    }

    job.status = 'running';
    jobs[sessionId] = job;
    this.saveJobsState(jobs);

    this.runJob(sock, sessionId).catch(err => log.error(`Broadcast ${sessionId} runtime error: ${err.message}`));
    return job;
  }

  async runJob(sock, sessionId) {
    log.broadcast.start(sessionId, 0, 'Starting queue runner');

    while (true) {
      const jobs = this.getJobsState();
      const job = jobs[sessionId];

      if (!job || job.status === 'stopped') {
        log.system(`Broadcast ${sessionId} stopped.`);
        break;
      }

      if (job.status === 'paused') {
        await sleep(1000);
        continue;
      }

      if (job.currentIndex >= job.recipients.length) {
        job.status = 'completed';
        job.completedAt = Date.now();
        jobs[sessionId] = job;
        this.saveJobsState(jobs);

        SystemRepository.completeBroadcastSession(sessionId, {
          success: job.successCount,
          failed: job.failedCount,
          total: job.totalRecipients
        });

        log.broadcast.complete(sessionId, job.successCount, job.failedCount, 0, Math.ceil((Date.now() - job.createdAt) / 1000));
        
        // Send completion notification to owner/sender
        try {
          await sock.sendMessage(job.senderJid, {
            text: `✅ *BROADCAST COMPLETED (V2 Queue)*\n\n` +
                  `🆔 Session: ${sessionId}\n` +
                  `📊 Group: ${job.groupName}\n` +
                  `✓ Success: ${job.successCount}\n` +
                  `✗ Failed: ${job.failedCount}\n` +
                  `📈 Total: ${job.totalRecipients}`
          });
        } catch (e) {}

        break;
      }

      const recipient = job.recipients[job.currentIndex];
      try {
        await sock.sendMessage(recipient, { text: job.message });
        const phoneNumber = recipient.split('@')[0];
        SystemRepository.addSentMember(phoneNumber);
        job.successCount++;
      } catch (err) {
        job.failedCount++;
        log.debug(`Broadcast send error to ${recipient}: ${err.message}`);
      }

      job.currentIndex++;
      jobs[sessionId] = job;
      this.saveJobsState(jobs);
      SystemRepository.updateBroadcastStats(sessionId, { success: job.successCount, failed: job.failedCount });

      // Determine delay
      let nextDelay = job.delayMs || 3000;
      if (job.isSmartMode) {
        const ranges = config.delayModes[job.smartModeType] || config.delayModes.smart;
        nextDelay = Math.floor(ranges.min + Math.random() * (ranges.max - ranges.min));
      }

      await sleep(nextDelay);
    }
  }

  pauseJob(sessionId) {
    const jobs = this.getJobsState();
    if (jobs[sessionId] && jobs[sessionId].status === 'running') {
      jobs[sessionId].status = 'paused';
      this.saveJobsState(jobs);
      log.broadcast.pause(sessionId);
      return true;
    }
    return false;
  }

  resumeJob(sock, sessionId) {
    const jobs = this.getJobsState();
    if (jobs[sessionId] && jobs[sessionId].status === 'paused') {
      jobs[sessionId].status = 'running';
      this.saveJobsState(jobs);
      log.broadcast.resume(sessionId);
      this.runJob(sock, sessionId).catch(err => log.error(`Resume error: ${err.message}`));
      return true;
    }
    return false;
  }

  stopJob(sessionId) {
    const jobs = this.getJobsState();
    if (jobs[sessionId]) {
      jobs[sessionId].status = 'stopped';
      this.saveJobsState(jobs);
      log.system(`Broadcast ${sessionId} marked as stopped.`);
      return true;
    }
    return false;
  }
}

module.exports = new BroadcastQueue();
