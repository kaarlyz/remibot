// commands/broadcast/bclist.js - BROADCAST HISTORY AND LIST GROUPS
const { SystemRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'bclist',
  aliases: ['listgrub', 'listgroup', 'groups'],
  description: 'Menampilkan riwayat broadcast atau daftar grup tempat bot bergabung',
  category: 'broadcast',
  permission: 'USER',
  execute: async (sock, { from, msg, cleanCmd }) => {
    // If command was .listgrub / .listgroup / .groups
    if (['listgrub', 'listgroup', 'groups'].includes(cleanCmd)) {
      await UI.react(sock, from, msg.key, '⏳');

      try {
        const groups = await sock.groupFetchAllParticipating();
        const groupList = Object.values(groups);

        if (groupList.length === 0) {
          await UI.clearReact(sock, from, msg.key);
          return UI.sendInfo(sock, from, 'Daftar Grup Kosong', 'Bot belum bergabung di grup WhatsApp manapun.', msg);
        }

        let body = `╭━━━━『 *DAFTAR GRUP BOT* 』━━━━╮\n\n` +
                   `📈 Total Grup: *${groupList.length}*\n\n`;

        groupList.forEach((g, idx) => {
          body += `*${idx + 1}. ${g.subject}*\n` +
                  `🆔 *ID:* \`${g.id}\`\n` +
                  `👥 Member: ${g.participants.length}\n\n`;
        });

        body += `╰━━━━━━━━━━━━━━━━━━━╯\n_Salin ID Grup di atas untuk digunakan pada command .bc_`;

        await UI.clearReact(sock, from, msg.key);
        return UI.sendButtons(
          sock,
          from,
          {
            title: '📊 DAFTAR GRUP',
            body,
            buttons: [{ id: '.menu', text: '🏠 Main Menu' }]
          },
          { quoted: msg }
        );
      } catch (err) {
        await UI.clearReact(sock, from, msg.key);
        return UI.sendError(sock, from, 'Gagal Mengambil Grup', err.message, msg);
      }
    }

    // Broadcast History
    const db = SystemRepository.getDb();
    const broadcasts = Object.entries(db.broadcasts || {});

    if (broadcasts.length === 0) {
      return UI.sendInfo(
        sock,
        from,
        'Riwayat Broadcast',
        '📭 Belum ada riwayat broadcast.\n\nMulai broadcast pertama dengan *.bc*',
        msg
      );
    }

    let body = `╭━━━━『 *RIWAYAT BROADCAST* 』━━━━╮\n\n` +
               `📊 Total Session: *${broadcasts.length}*\n\n`;

    const sorted = broadcasts.sort(([, a], [, b]) => b.timestamp - a.timestamp).slice(0, 10);
    sorted.forEach(([sessionId, data], idx) => {
      const responses = SystemRepository.getResponsesBySession(sessionId);
      const dateStr = new Date(data.timestamp).toLocaleString('id-ID');
      const status = data.active ? '🟢 Running' : '✅ Completed';

      body += `*${idx + 1}. ${data.groupName}*\n` +
              `🆔 Session: \`${sessionId}\`\n` +
              `📅 ${dateStr} | ${status}\n` +
              `💌 Responders: ${responses.length} kontak\n\n`;
    });

    body += `_Gunakan .bcexport SESSION_ID untuk mengunduh kontak responders_`;

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📢 RIWAYAT BROADCAST',
        body,
        buttons: [{ id: '.saveall', text: '💾 Export All VCF' }]
      },
      { quoted: msg }
    );
  }
};
