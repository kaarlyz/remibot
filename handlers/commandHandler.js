// handlers/commandHandler.js - FIXED VERSION

// Import yang benar - tanpa duplicate
const { 
  handleMenu, 
  handleCopilot, 
  handleToAnime, 
  handleFakeIphoneChat, 
  handleStatus, 
  handleRestart,
  handleRoster  // ✅ Tambahkan handleRoster
} = require('./featureHandler');

const { 
  handleBroadcast, 
  handleBcpause, 
  handleBcresume 
} = require('./broadcastHandler');

const { 
  handleListGroups, 
  handleBroadcastList, 
  handleSaveAll, 
  handleResetFilter, 
  handleBroadcastExport, 
  handleInitFiles 
} = require('./groupHandler');

const { log } = require('../utils/logger');

const handleCommand = async (sock, from, body, msg) => {
  try {
    // Debug log untuk melihat command yang diterima
    log.debug(`Command received: "${body}"`);

    // Simple if-else structure - lebih reliable
    if (body === '.menu') {
      log.info('Executing .menu command');
      await handleMenu(sock, from);
    }
    else if (body === '.status') {
      log.info('Executing .status command');
      await handleStatus(sock, from);
    }
    else if (body === '.restart') {
      log.info('Executing .restart command');
      await handleRestart(sock, from);
    }
    else if (body === '.listgrub') {
      log.info('Executing .listgrub command');
      await handleListGroups(sock, from);
    }
    else if (body === '.bclist') {
      log.info('Executing .bclist command');
      await handleBroadcastList(sock, from);
    }
    else if (body === '.saveall') {
      log.info('Executing .saveall command');
      await handleSaveAll(sock, from);
    }
    else if (body === '.resetfilter') {
      log.info('Executing .resetfilter command');
      await handleResetFilter(sock, from);
    }
    else if (body === '.init') {
      log.info('Executing .init command');
      await handleInitFiles(sock, from);
    }
    else if (body.startsWith('.bcexport ')) {
      log.info('Executing .bcexport command');
      const sessionId = body.replace('.bcexport', '').trim();
      await handleBroadcastExport(sock, from, sessionId);
    }
    else if (body.startsWith('.bc|')) {
      log.info('Executing .bc command');
      await handleBroadcast(sock, from, body);
    }
    else if (body.startsWith('.copilot ')) {
      log.info('Executing .copilot command');
      const query = body.replace('.copilot', '').trim();
      await handleCopilot(sock, from, query);
    }
    else if (body.startsWith('.toanime')) {
      log.info('Executing .toanime command');
      const imageUrl = body.replace('.toanime', '').trim();
      await handleToAnime(sock, from, msg, imageUrl);
    }
    else if (body.startsWith('.iqc ') || body.startsWith('.fakeiphonechat ')) {
      log.info('Executing .iqc/.fakeiphonechat command');
      const text = body.replace(/\.(iqc|fakeiphonechat)/, '').trim();
      await handleFakeIphoneChat(sock, from, msg, text);
    }
    else if (body.startsWith('.bcpause ')) {
      log.info('Executing .bcpause command');
      const sessionId = body.replace('.bcpause', '').trim();
      await handleBcpause(sock, from, sessionId);
    }
    else if (body.startsWith('.bcresume ')) {
      log.info('Executing .bcresume command');
      const sessionId = body.replace('.bcresume', '').trim();
      await handleBcresume(sock, from, sessionId);
    }
    // ✅ PERBAIKI: Handle roster command dengan benar
    else if (body.startsWith('.roster')) {
      log.info('Executing .roster command');
      const day = body.replace('.roster', '').trim();
      await handleRoster(sock, from, day);
    }
    else {
      log.warning(`Unknown command: "${body}"`);
      await sock.sendMessage(from, {
        text: `❌ Command "${body}" tidak dikenali. Ketik *.menu* untuk melihat daftar command yang tersedia.`
      });
    }

  } catch (error) {
    log.error(`Command handler error: ${error.message}`);
    log.error(error.stack); // Log stack trace untuk debug
    await sock.sendMessage(from, {
      text: `❌ Error processing command: ${error.message}`
    });
  }
};

module.exports = { handleCommand };