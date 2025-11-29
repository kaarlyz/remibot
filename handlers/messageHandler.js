// handlers/messageHandler.js - OPTIMIZED VERSION
const { handleCommand } = require('./commandHandler');
const { loadDatabase, addResponse, addSentMember, isMemberSent } = require('../utils/database');
const { log } = require('../utils/logger');

const handleMessage = async (sock, msg) => {
  try {
    if (!msg.message) return;

    const from = msg.key.remoteJid;
    const body = msg.message.conversation ||
                 msg.message.extendedTextMessage?.text ||
                 msg.message.imageMessage?.caption ||
                 msg.message.videoMessage?.caption || '';

    if (!body) return;

    // ✅ OPTIMIZED: Handle responses from others (for broadcast tracking)
    if (!msg.key.fromMe && from.endsWith('@s.whatsapp.net')) {
      await handleUserResponse(sock, msg, from, body);
      return;
    }

    // ✅ OPTIMIZED: Handle commands from owner only
    if (!msg.key.fromMe) return;

    // ✅ IMPROVED: Better command detection
    if (body.startsWith('.') || body.startsWith('!')) {
      log.info(`Command detected: ${body.substring(0, 50)}${body.length > 50 ? '...' : ''}`);
      await handleCommand(sock, from, body, msg);
    }

  } catch (error) {
    log.error(`Message handler error: ${error.message}`);
    
    // ✅ ADDED: Error recovery - try to notify owner
    try {
      if (msg.key.fromMe) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: `❌ *System Error:*\n${error.message}\n\nBot will continue running...`
        });
      }
    } catch (notifyError) {
      log.error(`Failed to send error notification: ${notifyError.message}`);
    }
  }
};

// ✅ OPTIMIZED: User response handler with better filtering
const handleUserResponse = async (sock, msg, from, body) => {
  try {
    const lowerBody = body.toLowerCase().trim();
    
    // ✅ IMPROVED: More comprehensive response keywords
    const responseKeywords = [
      'save', 'done', 'done save', 'terima', 'setuju', 
      'yes', 'ya', 'ok', 'oke', 'siap', 'received',
      'simpan', 'terimakasih', 'thanks', 'thank you'
    ];

    const isResponse = responseKeywords.some(keyword => 
      lowerBody.includes(keyword) || 
      lowerBody === keyword ||
      lowerBody.startsWith(keyword)
    );

    if (isResponse) {
      const phoneNumber = from.split('@')[0];

      let contactName = 'Unknown';
      try {
        const [result] = await sock.onWhatsApp(from);
        contactName = result?.notify || msg.pushName || 'Unknown';
      } catch (err) {
        contactName = msg.pushName || 'Unknown';
        log.warning(`Could not fetch WhatsApp info for ${phoneNumber}: ${err.message}`);
      }

      const db = loadDatabase();
      const broadcasts = Object.keys(db.broadcasts);

      if (broadcasts.length > 0) {
        const latestSession = broadcasts[broadcasts.length - 1];
        
        // ✅ ADDED: Check if already responded to avoid duplicates
        const existingResponse = db.broadcasts[latestSession]?.responses?.[phoneNumber];
        if (!existingResponse) {
          addResponse(latestSession, phoneNumber, contactName, body);
          
          log.success(`Broadcast response recorded - Session: ${latestSession}, User: ${contactName} (${phoneNumber})`);

          // ✅ IMPROVED: Send confirmation to user
          try {
            await sock.sendMessage(from, {
              text: `✅ *Terima kasih!*\n\nData Anda telah tersimpan:\n👤 Nama: ${contactName}\n📞 No: ${phoneNumber}\n📝 Status: Responded\n\n_Pesan ini otomatis, tidak perlu dibalas._`
            });
          } catch (sendError) {
            log.debug(`Failed to send confirmation to ${phoneNumber}: ${sendError.message}`);
          }
        } else {
          log.info(`Duplicate response ignored from ${phoneNumber}`);
        }
      } else {
        log.info(`User response received but no active broadcast session: ${phoneNumber}`);
      }
    }

    // ✅ ADDED: Handle broadcast stop commands from users
    if (lowerBody.includes('stop') || lowerBody.includes('berhenti')) {
      try {
        const phoneNumber = from.split('@')[0];
        const db = loadDatabase();
        
        // Mark user as unsubscribed
        if (!db.unsubscribed) db.unsubscribed = {};
        db.unsubscribed[phoneNumber] = true;
        
        await sock.sendMessage(from, {
          text: `📵 *Anda berhasil berhenti berlangganan*\n\nAnda tidak akan menerima broadcast message lagi.\n\nUntuk berlangganan kembali, kirim pesan "START".`
        });
        
        log.info(`User unsubscribed: ${phoneNumber}`);
      } catch (stopError) {
        log.error(`Failed to process unsubscribe: ${stopError.message}`);
      }
    }

    // ✅ ADDED: Handle broadcast start commands from users
    if (lowerBody.includes('start') || lowerBody.includes('mulai')) {
      try {
        const phoneNumber = from.split('@')[0];
        const db = loadDatabase();
        
        // Remove from unsubscribed list
        if (db.unsubscribed && db.unsubscribed[phoneNumber]) {
          delete db.unsubscribed[phoneNumber];
        }
        
        await sock.sendMessage(from, {
          text: `✅ *Anda berhasil berlangganan*\n\nAnda akan menerima broadcast message dari bot.\n\nUntuk berhenti, kirim pesan "STOP".`
        });
        
        log.info(`User subscribed: ${phoneNumber}`);
      } catch (startError) {
        log.error(`Failed to process subscribe: ${startError.message}`);
      }
    }

  } catch (error) {
    log.error(`User response handler error: ${error.message}`);
  }
};

// ✅ ADDED: Message reaction handler (optional feature)
const handleReaction = async (sock, msg) => {
  try {
    if (msg.message?.reactionMessage && !msg.key.fromMe) {
      const from = msg.key.remoteJid;
      const reaction = msg.message.reactionMessage.text;
      
      // Log reactions for analytics
      log.info(`Reaction from ${from}: ${reaction}`);
      
      // You can add reaction-based features here
      // Example: Track engagement, auto-reply to certain reactions, etc.
    }
  } catch (error) {
    log.error(`Reaction handler error: ${error.message}`);
  }
};

// ✅ ADDED: Message deletion handler (optional feature)
const handleMessageDelete = async (sock, msg) => {
  try {
    if (msg.message?.protocolMessage?.type === 0) { // Message delete
      const deletedKey = msg.message.protocolMessage.key;
      log.info(`Message deleted: ${deletedKey.id} from ${deletedKey.remoteJid}`);
      
      // You can add cleanup logic here if needed
    }
  } catch (error) {
    log.error(`Message delete handler error: ${error.message}`);
  }
};

// ✅ IMPROVED: Main message processing with all handlers
const processMessage = async (sock, msg) => {
  try {
    // Handle different message types
    if (msg.message) {
      await handleMessage(sock, msg);
    }
    
    if (msg.message?.reactionMessage) {
      await handleReaction(sock, msg);
    }
    
    if (msg.message?.protocolMessage) {
      await handleMessageDelete(sock, msg);
    }
    
  } catch (error) {
    log.error(`Message processing error: ${error.message}`);
    
    // Emergency recovery - prevent bot crash
    if (error.message.includes('EPIPE') || error.message.includes('ECONNRESET')) {
      log.warning('Connection error detected, attempting recovery...');
      // Add reconnection logic here if needed
    }
  }
};

module.exports = { 
  handleMessage: processMessage, // Export the main processor
  handleUserResponse, // Export for testing
  handleReaction, // Export for testing
  handleMessageDelete // Export for testing
};