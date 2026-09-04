// core/events/eventDispatcher.js - CENTRAL EVENT ROUTER FOR REMIBOT NEXT
const registry = require('../../commands/init');
const { SystemRepository } = require('../../database/repository');
const { log } = require('../../utils/logger');

class EventDispatcher {
  static setupListeners(sock, { saveCreds, onConnectionUpdate }) {
    // Credentials update
    sock.ev.on('creds.update', saveCreds);

    // Connection update
    if (typeof onConnectionUpdate === 'function') {
      sock.ev.on('connection.update', onConnectionUpdate);
    }

    // Messages Upsert Router
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      try {
        if (type !== 'notify' || !messages || !messages[0]) return;

        const msg = messages[0];
        if (!msg.message) return;

        const from = msg.key.remoteJid;
        const sender = msg.key.participant || from;
        const isGroup = from.endsWith('@g.us');

        // Extract body text across all Baileys message types (including interactive response)
        let body = '';
        if (msg.message.conversation) {
          body = msg.message.conversation;
        } else if (msg.message.extendedTextMessage?.text) {
          body = msg.message.extendedTextMessage.text;
        } else if (msg.message.imageMessage?.caption) {
          body = msg.message.imageMessage.caption;
        } else if (msg.message.videoMessage?.caption) {
          body = msg.message.videoMessage.caption;
        } else if (msg.message.documentMessage?.caption) {
          body = msg.message.documentMessage.caption;
        } else if (msg.message.buttonsResponseMessage?.selectedButtonId) {
          body = msg.message.buttonsResponseMessage.selectedButtonId;
        } else if (msg.message.templateButtonReplyMessage?.selectedId) {
          body = msg.message.templateButtonReplyMessage.selectedId;
        } else if (msg.message.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
          try {
            const params = JSON.parse(msg.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
            body = params.id || params.selected_row_id || '';
          } catch (e) {}
        } else if (msg.message.listResponseMessage?.singleSelectReply?.selectedRowId) {
          body = msg.message.listResponseMessage.singleSelectReply.selectedRowId;
        }

        body = (body || '').trim();
        if (!body) return;

        // Check if message is a command (starts with . or !)
        if (body.startsWith('.') || body.startsWith('!')) {
          const commandStr = body.slice(1).trim();
          const [cmd, ...argsArr] = commandStr.split(' ');
          const cleanCmd = cmd.toLowerCase();
          const args = argsArr.join(' ');

          await registry.dispatch(sock, {
            from,
            body,
            msg,
            sender,
            isGroup,
            args,
            cleanCmd
          });
          return;
        }

        // Handle non-command user responses for Broadcast Tracking (STOP/START/SAVE)
        if (!msg.key.fromMe && !isGroup) {
          await this.handleUserBroadcastResponse(sock, from, sender, body, msg);
        }
      } catch (error) {
        log.error(`EventDispatcher error: ${error.message}`);
      }
    });
  }

  static async handleUserBroadcastResponse(sock, from, sender, body, msg) {
    const lower = body.toLowerCase().trim();
    const phoneNumber = sender.split('@')[0];

    // STOP / UNSUBSCRIBE
    if (lower === 'stop' || lower === 'berhenti') {
      SystemRepository.setUnsubscribed(phoneNumber, true);
      await sock.sendMessage(from, {
        text: '📵 *Berhasil Berhenti Berlangganan*\n\nAnda tidak akan menerima pesan broadcast lagi. Kirim "START" untuk mengaktifkan kembali.'
      }, { quoted: msg });
      return;
    }

    // START / SUBSCRIBE
    if (lower === 'start' || lower === 'mulai') {
      SystemRepository.setUnsubscribed(phoneNumber, false);
      await sock.sendMessage(from, {
        text: '✅ *Berhasil Berlangganan*\n\nAnda akan kembali menerima informasi broadcast.'
      }, { quoted: msg });
      return;
    }

    // SAVE / DONE KEYWORDS
    const keywords = ['save', 'done', 'terima', 'ok', 'oke', 'siap', 'received', 'simpan', 'thanks'];
    if (keywords.some(k => lower.includes(k))) {
      const db = SystemRepository.getDb();
      const broadcasts = Object.keys(db.broadcasts || {});
      if (broadcasts.length > 0) {
        const latestSession = broadcasts[broadcasts.length - 1];
        const pushName = msg.pushName || 'Unknown';
        
        SystemRepository.addResponse(latestSession, phoneNumber, pushName, body);
        await sock.sendMessage(from, {
          text: `✅ *Terima kasih!*\n\nData kontak Anda (*${pushName}*) telah dicatat untuk session *${latestSession}*.`
        }, { quoted: msg });
      }
    }
  }
}

module.exports = EventDispatcher;
