// commands/broadcast/broadcast.js - BROADCAST V2 COMMAND (ADMIN/OWNER ONLY)
const broadcastQueue = require('../../services/broadcast/broadcastQueue');
const { SystemRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');
const { isValidGroupId, generateSessionId } = require('../../utils/helpers');

module.exports = {
  name: 'bc',
  aliases: ['broadcast'],
  description: 'Mengirim pesan broadcast antrean ke seluruh anggota grup dengan smart delay (Admin/Owner saja)',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, body, msg, sender }) => {
    const parts = body.split('|');

    if (parts.length < 4) {
      return UI.sendInfo(
        sock,
        from,
        'Format Broadcast V2',
        `❌ *Format Broadcast Salah!*\n\n` +
        `Gunakan: *.bc|GROUP_ID|PESAN|DELAY*\n\n` +
        `⏰ *Pilihan Delay:*\n` +
        `• {smart} = 12-15 detik (aman)\n` +
        `• {smartfast} = 5-10 detik (cepat)\n` +
        `• {smartultra} = 0.5-3 detik (sangat cepat)\n` +
        `• [angka] = custom ms\n\n` +
        `📝 *Contoh:* \n.bc|120363401@g.us|Halo semua member!|{smart}\n\n` +
        `💡 *Tips:* Gunakan *.listgrub* untuk melihat GROUP_ID`,
        msg
      );
    }

    const [, groupId, message, delayInputRaw] = parts.map(p => p.trim());
    const delayInput = delayInputRaw || '';

    if (!isValidGroupId(groupId)) {
      return UI.sendError(sock, from, 'Group ID Tidak Valid', 'ID Grup harus berakhiran @g.us (Contoh: 120363401@g.us). Gunakan .listgrub.', msg);
    }

    if (!message) {
      return UI.sendError(sock, from, 'Pesan Kosong', 'Pesan broadcast tidak boleh kosong.', msg);
    }

    let delayMs = 3000;
    let isSmartMode = false;
    let smartModeType = '';

    if (delayInput.startsWith('{') && delayInput.endsWith('}')) {
      const mode = delayInput.slice(1, -1).toLowerCase();
      if (['smart', 'smartfast', 'smartultra'].includes(mode)) {
        isSmartMode = true;
        smartModeType = mode;
      } else {
        return UI.sendError(sock, from, 'Smart Mode Salah', 'Mode smart yang tersedia: {smart}, {smartfast}, {smartultra}', msg);
      }
    } else {
      delayMs = parseInt(delayInput);
      if (isNaN(delayMs) || delayMs < 1000) {
        return UI.sendError(sock, from, 'Delay Terlalu Kecil', 'Minimum delay adalah 1000ms (1 detik).', msg);
      }
    }

    // Fetch Group Metadata & Recipients
    let groupMetadata;
    try {
      groupMetadata = await sock.groupMetadata(groupId);
    } catch (err) {
      return UI.sendError(sock, from, 'Gagal Mengakses Grup', `Bot gagal mengambil data grup ${groupId}: ${err.message}`, msg);
    }

    const allMembers = groupMetadata.participants
      .map(p => p.id)
      .filter(id => id !== sock.user.id);

    if (allMembers.length === 0) {
      return UI.sendError(sock, from, 'Grup Kosong', 'Grup ini tidak memiliki anggota lain.', msg);
    }

    // Duplicate Filter Check
    SystemRepository.checkAndAutoResetSentMembers();
    const uniqueMembers = allMembers.filter(id => !SystemRepository.isMemberSent(id.split('@')[0]));

    if (uniqueMembers.length === 0) {
      return UI.sendWarning(
        sock,
        from,
        'Semua Member Sudah Terkirim',
        `Seluruh ${allMembers.length} anggota grup sudah pernah menerima broadcast.\n\nGunakan *.resetfilter* jika ingin mengirim ulang.`,
        msg
      );
    }

    const sessionId = generateSessionId();
    const job = broadcastQueue.createJob({
      sessionId,
      groupName: groupMetadata.subject,
      message,
      recipients: uniqueMembers,
      delayMs,
      isSmartMode,
      smartModeType,
      senderJid: from
    });

    await broadcastQueue.startJob(sock, sessionId);

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📢 BROADCAST STARTED (V2 Queue)',
        body: `🆔 *Session:* ${sessionId}\n` +
              `📊 *Grup:* ${groupMetadata.subject}\n` +
              `👥 *Total Member:* ${allMembers.length}\n` +
              `✅ *Akan Terkirim:* ${uniqueMembers.length}\n` +
              `⏭️ *Skipped (Duplikasi):* ${allMembers.length - uniqueMembers.length}\n` +
              `⏱️ *Mode Delay:* ${isSmartMode ? `{${smartModeType}}` : `${delayMs}ms`}\n` +
              `💾 *Status:* Queue Persistent (Tersimpan aman dari crash)`,
        footer: 'Gunakan .bcpause atau .bcstop untuk kontrol',
        buttons: [
          { id: `.bcpause ${sessionId}`, text: '⏸️ Pause' },
          { id: `.bcstop ${sessionId}`, text: '🛑 Stop' },
          { id: '.bclist', text: '📊 History' }
        ]
      },
      { quoted: msg }
    );
  }
};
