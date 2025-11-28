const { loadDatabase, addBroadcastSession, updateBroadcastStats, completeBroadcastSession, checkAndAutoReset, addSentMember, isMemberSent } = require('../utils/database');
const { log } = require('../utils/logger');
const { isValidGroupId, shuffleArray, getSmartDelay, formatTime, generateSessionId, sleep } = require('../utils/helpers'); // ✅ Import yang diperlukan
const CONFIG = require('../config/config');

// Broadcast control system
const broadcastJobs = {};

const createBroadcastController = (sessionId) => {
  if (!broadcastJobs[sessionId]) {
    broadcastJobs[sessionId] = { paused: false, stopRequested: false, waiting: null };
  }
  return broadcastJobs[sessionId];
};

const handleBroadcast = async (sock, from, body) => {
  const parts = body.split('|');

  if (parts.length < 4) {
    await sock.sendMessage(from, {
      text: '❌ Wrong format!\n\n' +
            'Use: .bc|ID|Message|Delay\n\n' +
            'Delay options:\n' +
            '• {smart} = 12-15s (recommended)\n' +
            '• {smartfast} = 5-10s (moderate)\n' +
            '• {smartultra} = 0.5-3s (fast)\n' +
            '• [number] = custom ms\n\n' +
            'Example:\n' +
            '.bc|120363401@g.us|Hi!|{smart}\n' +
            '.bc|120363401@g.us|Hi!|3000'
    });
    return;
  }

  const [, groupId, message, delayInputRaw] = parts.map(p => p.trim());
  const delayInput = delayInputRaw || '';

  if (!isValidGroupId(groupId)) {
    await sock.sendMessage(from, { text: '❌ Invalid group ID!' });
    return;
  }

  if (!message) {
    await sock.sendMessage(from, { text: '❌ Message cannot be empty!' });
    return;
  }

  let delay;
  let isSmartMode = false;
  let smartModeType = '';

  if (delayInput.startsWith('{') && delayInput.endsWith('}')) {
    const mode = delayInput.slice(1, -1);
    if (['smart', 'smartfast', 'smartultra'].includes(mode.toLowerCase())) {
      isSmartMode = true;
      smartModeType = mode.toLowerCase();
      delay = 0;
    } else {
      await sock.sendMessage(from, {
        text: '❌ Invalid smart mode!\n\nAvailable: {smart}, {smartfast}, {smartultra}'
      });
      return;
    }
  } else {
    delay = parseInt(delayInput);
    if (isNaN(delay) || delay < CONFIG.minDelay) {
      await sock.sendMessage(from, {
        text: `❌ Minimum delay: ${CONFIG.minDelay}ms!`
      });
      return;
    }
  }

  try {
    const groupMetadata = await sock.groupMetadata(groupId);
    const members = groupMetadata.participants
      .map(p => p.id)
      .filter(id => id !== sock.user.id);

    if (members.length === 0) {
      await sock.sendMessage(from, { text: '❌ No members in group!' });
      return;
    }

    checkAndAutoReset();

    const uniqueMembers = members.filter(memberId => {
      const phoneNumber = memberId.split('@')[0];
      return !isMemberSent(phoneNumber);
    });

    const duplicateCount = members.length - uniqueMembers.length;

    if (uniqueMembers.length === 0) {
      await sock.sendMessage(from, {
        text: `⚠️ All ${members.length} members already received broadcast!\n\nUse .resetfilter to clear duplicate filter.`
      });
      return;
    }

    const shuffledMembers = shuffleArray(uniqueMembers);
    log.info(`Members: ${members.length} total, ${uniqueMembers.length} unique, ${duplicateCount} skipped`);

    const sessionId = generateSessionId();
    addBroadcastSession(sessionId, groupMetadata.subject, members.length);

    const controller = createBroadcastController(sessionId);
    controller.paused = false;
    controller.stopRequested = false;

    let delayInfo;
    if (isSmartMode) {
      const ranges = {
        smart: '12-15s',
        smartfast: '5-10s',
        smartultra: '0.5-3s'
      };
      delayInfo = `{${smartModeType}} (${ranges[smartModeType]})`;
    } else {
      delayInfo = `${delay}ms`;
    }

    const estimatedTime = isSmartMode
      ? 'Variable (smart mode)'
      : formatTime(uniqueMembers.length * delay);

    await sock.sendMessage(from, {
      text: `📢 *BROADCAST STARTED*\n\n` +
            `🆔 Session: ${sessionId}\n` +
            `📊 Group: ${groupMetadata.subject}\n` +
            `👥 Total Members: ${members.length}\n` +
            `✅ Will Send: ${uniqueMembers.length}\n` +
            `⏭️ Skipped (duplicate): ${duplicateCount}\n` +
            `🎲 Order: Random (shuffled)\n` +
            `⏱️ Delay: ${delayInfo}\n` +
            `⏳ Estimated: ~${estimatedTime}\n\n` +
            `💡 *Auto-Tracking Active*\n` +
            `Members who reply "save" or "done" will be saved to database\n\n_Sending..._`
    });

    let success = 0, failed = 0;

    // NEW: Progress tracking
    const progressInterval = setInterval(() => {
      updateBroadcastStats(sessionId, { success, failed, sent: success + failed });
    }, 5000);

    for (let i = 0; i < shuffledMembers.length; i++) {
      const member = shuffledMembers[i];

      if (controller.stopRequested) {
        log.warning(`Broadcast ${sessionId} stop requested. Ending loop.`);
        break;
      }

      while (controller.paused) {
        log.info(`Broadcast ${sessionId} paused... waiting to resume`);
        await sleep(1000);
        if (controller.stopRequested) break;
      }
      if (controller.stopRequested) break;

      try {
        await sock.sendMessage(member, { text: message });

        const phoneNumber = member.split('@')[0];
        addSentMember(phoneNumber);

        success++;
        
        // NEW: Progress logging every 10 messages
        if (success % 10 === 0) {
          log.broadcast.progress(i + 1, shuffledMembers.length, success, failed);
        }
        
        log.debug(`[${i + 1}/${shuffledMembers.length}] ✓ ${member}`);
      } catch (error) {
        failed++;
        log.debug(`[${i + 1}/${shuffledMembers.length}] ✗ ${member}`);
      }

      if (i < shuffledMembers.length - 1) {
        const currentDelay = isSmartMode ? getSmartDelay(smartModeType) : delay;
        if (isSmartMode) {
          log.debug(`Next delay: ${currentDelay}ms`);
        }
        await sleep(currentDelay);
      }
    }

    clearInterval(progressInterval);

    // Finalize with enhanced stats
    completeBroadcastSession(sessionId, {
      success,
      failed,
      skipped: duplicateCount,
      total: members.length,
      completionRate: ((success / members.length) * 100).toFixed(2)
    });

    await sock.sendMessage(from, {
      text: `✅ *BROADCAST COMPLETE*\n\n` +
            `🆔 Session: ${sessionId}\n` +
            `✓ Success: ${success}\n` +
            `✗ Failed: ${failed}\n` +
            `⏭️ Skipped: ${duplicateCount}\n` +
            `📊 Total Sent: ${success}/${members.length}\n` +
            `📈 Success Rate: ${((success / members.length) * 100).toFixed(2)}%\n\n` +
            `💾 Tracking responses...\n` +
            `Use: .bcexport ${sessionId}\n` +
            `or: .saveall (export all & clear DB)`
    });

    log.broadcast.complete(sessionId, success, failed, duplicateCount);

  } catch (error) {
    log.error(`Broadcast error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Broadcast failed: ${error.message}`
    });
  }
};

const handleBcpause = async (sock, from, sessionId) => {
  if (!sessionId) {
    await sock.sendMessage(from, { text: '❌ Usage: .bcpause SESSION_ID' });
    return;
  }
  const controller = broadcastJobs[sessionId];
  if (!controller) {
    await sock.sendMessage(from, { text: `❌ Session not found: ${sessionId}` });
    return;
  }
  if (controller.paused) {
    await sock.sendMessage(from, { text: `⚠️ Session ${sessionId} is already paused.` });
    return;
  }
  controller.paused = true;
  await sock.sendMessage(from, { text: `⏸️ Broadcast ${sessionId} paused.` });
  log.system(`Broadcast ${sessionId} paused by owner.`);
};

const handleBcresume = async (sock, from, sessionId) => {
  if (!sessionId) {
    await sock.sendMessage(from, { text: '❌ Usage: .bcresume SESSION_ID' });
    return;
  }
  const controller = broadcastJobs[sessionId];
  if (!controller) {
    await sock.sendMessage(from, { text: `❌ Session not found: ${sessionId}` });
    return;
  }
  if (!controller.paused) {
    await sock.sendMessage(from, { text: `⚠️ Session ${sessionId} is not paused.` });
    return;
  }
  controller.paused = false;
  await sock.sendMessage(from, { text: `▶️ Broadcast ${sessionId} resumed.` });
  log.system(`Broadcast ${sessionId} resumed by owner.`);
};

// NEW: Broadcast stop command
const handleBcstop = async (sock, from, sessionId) => {
  if (!sessionId) {
    await sock.sendMessage(from, { text: '❌ Usage: .bcstop SESSION_ID' });
    return;
  }
  const controller = broadcastJobs[sessionId];
  if (!controller) {
    await sock.sendMessage(from, { text: `❌ Session not found: ${sessionId}` });
    return;
  }
  controller.stopRequested = true;
  await sock.sendMessage(from, { text: `🛑 Broadcast ${sessionId} stopped.` });
  log.system(`Broadcast ${sessionId} stopped by owner.`);
};

module.exports = {
  handleBroadcast,
  handleBcpause,
  handleBcresume,
  handleBcstop
};