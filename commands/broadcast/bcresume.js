// commands/broadcast/bcresume.js - RESUME BROADCAST
const broadcastQueue = require('../../services/broadcast/broadcastQueue');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'bcresume',
  aliases: [],
  description: 'Melanjutkan (resume) sesi broadcast yang di-pause',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, args, msg }) => {
    const sessionId = (args || '').trim();
    if (!sessionId) {
      return UI.sendWarning(sock, from, 'Format Salah', 'Gunakan: *.bcresume SESSION_ID*', msg);
    }

    const success = broadcastQueue.resumeJob(sock, sessionId);
    if (success) {
      await UI.sendSuccess(sock, from, 'Broadcast Resumed', `▶️ Sesi broadcast *${sessionId}* berhasil dilanjutkan.`, msg);
    } else {
      await UI.sendError(sock, from, 'Gagal Resume', `Sesi *${sessionId}* tidak ditemukan atau tidak sedang di-pause.`, msg);
    }
  }
};
