// commands/broadcast/resetfilter.js - RESET SENT MEMBERS DUPLICATE FILTER
const { SystemRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'resetfilter',
  aliases: [],
  description: 'Mereset daftar nomor penerima broadcast (sent_members.json)',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, msg }) => {
    const sent = SystemRepository.getSentMembers();
    const count = (sent.members || []).length;

    SystemRepository.resetSentMembers();

    await UI.sendSuccess(
      sock,
      from,
      'Filter Reset Berhasil',
      `🗑️ Dihapus: ${count} nomor dari daftar sent list.\n\nSemua member sekarang dapat menerima broadcast baru.`,
      msg
    );
  }
};
