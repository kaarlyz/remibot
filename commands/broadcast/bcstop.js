// commands/broadcast/bcstop.js - STOP BROADCAST
const broadcastQueue = require('../../services/broadcast/broadcastQueue');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'bcstop',
  aliases: [],
  description: 'Menghentikan secara permanen (stop) sesi broadcast',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, args, msg }) => {
    const sessionId = (args || '').trim();
    if (!sessionId) {
      return UI.sendWarning(sock, from, 'Format Salah', 'Gunakan: *.bcstop SESSION_ID*', msg);
    }

    const success = broadcastQueue.stopJob(sessionId);
    if (success) {
      await UI.sendSuccess(sock, from, 'Broadcast Stopped', `🛑 Sesi broadcast *${sessionId}* berhasil dihentikan secara permanen.`, msg);
    } else {
      await UI.sendError(sock, from, 'Gagal Stop', `Sesi *${sessionId}* tidak ditemukan.`, msg);
    }
  }
};
