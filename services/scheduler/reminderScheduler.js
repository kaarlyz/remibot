// services/scheduler/reminderScheduler.js - LEAK-FREE REMINDER SCHEDULER SERVICE
const config = require('../../config/config');
const { SchoolRepository } = require('../../database/repository');
const { log } = require('../../utils/logger');
const { sleep } = require('../../utils/helpers');

class ReminderScheduler {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
  }

  /**
   * Start or restart the reminder scheduler safely (clearing any existing timer)
   */
  start(sock) {
    this.stop();

    log.system('Starting Reminder Scheduler Service...');
    
    // Check every 60 seconds
    this.intervalId = setInterval(async () => {
      await this.checkAndRunReminders(sock);
    }, 60000);

    this.isRunning = true;
    log.success(`✅ Reminder Scheduler started (${config.school.isTestMode ? 'TEST MODE: checks every 1 minute' : `Production: runs at ${config.school.reminderHour}:00`})`);
  }

  /**
   * Stop the running interval timer to prevent memory leaks
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.isRunning = false;
      log.system('Reminder Scheduler stopped.');
    }
  }

  async checkAndRunReminders(sock) {
    try {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      const shouldRun = config.school.isTestMode
        ? true
        : (currentHour === config.school.reminderHour && currentMinute === 0);

      if (shouldRun) {
        log.info(`🕓 Running task reminder check... (${now.toLocaleTimeString('id-ID')})`);
        await this.sendDueReminders(sock);
      }
    } catch (error) {
      log.error(`Scheduler error: ${error.message}`);
    }
  }

  async sendDueReminders(sock) {
    try {
      const reminders = SchoolRepository.getReminders();
      const now = new Date();
      
      const dueReminders = reminders.filter(reminder => {
        if (reminder.sent) return false;
        const deadline = new Date(reminder.deadline);
        const daysLeft = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        return daysLeft <= 2 && daysLeft >= 0;
      });

      if (dueReminders.length === 0) return;

      const students = SchoolRepository.getStudents();
      if (students.length === 0) return;

      log.info(`Sending ${dueReminders.length} task reminders to ${students.length} students...`);

      for (const reminder of dueReminders) {
        const deadlineDate = new Date(reminder.deadline);
        const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));

        let message = `🔔 *PENGINGAT TUGAS SEKOLAH!*\n\n` +
                      `📋 *ID Tugas:* ${reminder.taskId}\n` +
                      `📝 *Deskripsi:* ${reminder.taskDescription}\n` +
                      `📚 *Mata Pelajaran:* ${reminder.subject || 'Umum'}\n` +
                      `⏰ *Deadline:* ${deadlineDate.toLocaleDateString('id-ID')}\n` +
                      `📅 *Sisa Waktu:* ${daysLeft} hari\n\n`;

        if (daysLeft === 0) message += `⚠️ *DEADLINE HARI INI!* ⚠️\n`;
        else if (daysLeft === 1) message += `🚨 *BESOK DEADLINE!* 🚨\n`;
        else message += `💡 *Jangan lupa dikerjakan!*\n`;

        message += `\n_Ketik .tugas ${reminder.taskId} untuk detail_`;

        // Rate-limited loop sending to registered students
        for (const student of students) {
          try {
            await sock.sendMessage(student, { text: message });
            await sleep(1000); // 1s sleep rate limit to avoid spam blocks
          } catch (err) {
            log.warn(`Failed sending reminder to ${student}: ${err.message}`);
          }
        }

        // Mark reminder as sent
        reminder.sent = true;
        reminder.lastSent = new Date();
      }

      SchoolRepository.saveReminders(reminders);
      log.success(`Reminders dispatched successfully.`);
    } catch (error) {
      log.error(`Failed sending due reminders: ${error.message}`);
    }
  }
}

module.exports = new ReminderScheduler();
