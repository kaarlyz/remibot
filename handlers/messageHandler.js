const { handleCommand } = require('./commandHandler');
const { loadDatabase, addResponse, addSentMember, isMemberSent } = require('../utils/database');
const { log } = require('../utils/logger');

const handleMessage = async (sock, msg) => {
  try {
    if (!msg.message) return;

    const from = msg.key.remoteJid;
    const body = msg.message.conversation ||
                 msg.message.extendedTextMessage?.text || '';

    if (!body) return;

    // Handle responses from others (for broadcast tracking)
    if (!msg.key.fromMe && from.endsWith('@s.whatsapp.net')) {
      await handleUserResponse(sock, msg, from, body);
      return;
    }

    // Handle commands from owner only
    if (!msg.key.fromMe) return;

    log.info(`Command: ${body.substring(0, 50)}${body.length > 50 ? '...' : ''}`);
    await handleCommand(sock, from, body, msg);

  } catch (error) {
    log.error(`Message handler error: ${error.message}`);
  }
};

const handleUserResponse = async (sock, msg, from, body) => {
  const lowerBody = body.toLowerCase().trim();
  const responseKeywords = ['save', 'done', 'done save', 'terima', 'setuju', 'yes', 'ya'];

  if (responseKeywords.some(keyword => lowerBody.includes(keyword))) {
    const phoneNumber = from.split('@')[0];

    let contactName = 'Unknown';
    try {
      const [result] = await sock.onWhatsApp(from);
      contactName = result?.notify || msg.pushName || 'Unknown';
    } catch (err) {
      contactName = msg.pushName || 'Unknown';
    }

    const db = loadDatabase();
    const broadcasts = Object.keys(db.broadcasts);

    if (broadcasts.length > 0) {
      const latestSession = broadcasts[broadcasts.length - 1];
      addResponse(latestSession, phoneNumber, contactName, body);
      
      // Send confirmation to user
      try {
        await sock.sendMessage(from, {
          text: `✅ Terima kasih! Data Anda telah tersimpan.\n\nNama: ${contactName}\nStatus: Responded`
        });
      } catch (e) {
        log.debug('Failed to send confirmation to user');
      }
    }
  }
};

module.exports = { handleMessage };