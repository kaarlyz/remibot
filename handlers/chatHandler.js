// handlers/chatHandler.js
const axios = require('axios');
const { log } = require('../utils/logger');
const CONFIG = require('../config/config');

const handleFakeIphoneChat = async (sock, from, msg, text) => {
  if (!text) {
    await sock.sendMessage(from, {
      text: '📱 *Fake iPhone Chat Maker*\n\n' +
            'Buat screenshot chat iPhone yang realistis!\n\n' +
            'Usage:\n' +
            '• *.iqc [teks]*\n' +
            '• *.fakeiphonechat [teks]*\n\n' +
            'Contoh:\n' +
            '.iqc Halo! Apa kabar? 🌟\n\n' +
            '✨ *Fitur:* Battery, carrier, time, emoji support'
    });
    return;
  }

  try {
    await sock.sendMessage(from, {
      react: { text: '⏳', key: msg.key }
    });

    const currentTime = new Date().toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
    
    const carriers = ['AXIS', 'Telkomsel', 'Indosat', 'XL', '3'];
    const randomCarrier = carriers[Math.floor(Math.random() * carriers.length)];
    const battery = Math.floor(20 + Math.random() * 80);

    const imageUrl = `${CONFIG.aiEndpoints.fakeIphone}?` + 
      `time=${encodeURIComponent(currentTime)}&` +
      `batteryPercentage=${battery}&` +
      `carrierName=${randomCarrier}&` +
      `messageText=${encodeURIComponent(text)}&` +
      `emojiStyle=apple`;

    await sock.sendMessage(from, {
      image: { url: imageUrl },
      caption: `✨ *iPhone Chat berhasil dibuat!*\n\n` +
               `💬 Teks: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}\n` +
               `📶 Carrier: ${randomCarrier}\n` +
               `🔋 Battery: ${battery}%\n` +
               `⏰ Time: ${currentTime}`,
      quoted: msg
    });

    log.success(`Fake iPhone chat created: ${text.substring(0, 30)}...`);

  } catch (err) {
    log.error(`Fake iPhone error: ${err.message}`);
    
    await sock.sendMessage(from, {
      text: `🍂 Gagal membuat fake iPhone chat:\n${err.message}`
    });
  } finally {
    try {
      await sock.sendMessage(from, {
        react: { text: '', key: msg.key }
      });
    } catch (e) {
      log.debug('Failed to clear reaction for iPhone chat');
    }
  }
};

module.exports = {
  handleFakeIphoneChat
};