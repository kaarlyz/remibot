// commands/broadcast/bcpause.js - PAUSE BROADCAST
const broadcastQueue = require('../../services/broadcast/broadcastQueue');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'bcpause',
  aliases: [],
  description: 'Menghentikan sementara (pause) sesi broadcast yang sedang berjalan',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, args, msg }) => {
    const sessionId = (args || '').trim();
    if (!sessionId) {
      return UI.sendWarning(sock, from, 'Format Salah', 'Gunakan: *.bcpause SESSION_ID*', msg);
    }

    const success = broadcastQueue.pauseJob(sessionId);
    if (success) {
      await UI.sendSuccess(sock, from, 'Broadcast Paused', `⏸️ Sesi broadcast *${sessionId}* berhasil di-pause.`, msg);
    } else {
      await UI.sendError(sock, from, 'Gagal Pause', `Sesi *${sessionId}* tidak ditemukan atau tidak sedang berjalan.`, msg);
    }
  }
};
