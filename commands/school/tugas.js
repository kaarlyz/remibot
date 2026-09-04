// commands/school/tugas.js - TASK DETAIL AND MEDIA RESEND
const fs = require('fs').promises;
const { SchoolRepository } = require('../../database/repository');
const { UI, formatBytes } = require('../../ui/designSystem');
const { log } = require('../../utils/logger');

module.exports = {
  name: 'tugas',
  aliases: ['detailtugas'],
  description: 'Menampilkan detail tugas sekolah beserta media lampiran',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, args, msg }) => {
    const taskId = (args || '').trim().toUpperCase();

    if (!taskId) {
      return UI.sendWarning(
        sock,
        from,
        'Format Salah',
        'Gunakan: *.tugas [ID_TUGAS]*\nContoh: *.tugas A1B2C3*\n\nLihat ID di *.listtugas*',
        msg
      );
    }

    const tasks = SchoolRepository.getTasks();
    const task = tasks.find(t => t.id === taskId);

    if (!task) {
      return UI.sendError(
        sock,
        from,
        'Tugas Tidak Ditemukan',
        `Tugas dengan ID *${taskId}* tidak ditemukan di sistem.`,
        msg
      );
    }

    let detail = `🆔 *ID Tugas:* ${task.id}\n` +
                 `📝 *Deskripsi:* ${task.description}\n` +
                 `📚 *Mata Pelajaran:* ${task.subject || 'Umum'}\n` +
                 `📂 *Tipe:* ${task.type}\n` +
                 `👤 *Pengupload:* ${task.sender.split('@')[0]}\n` +
                 `📅 *Tanggal:* ${new Date(task.timestamp).toLocaleString('id-ID')}\n`;

    if (task.deadline) {
      const daysLeft = Math.ceil((new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24));
      detail += `⏰ *Deadline:* ${new Date(task.deadline).toLocaleDateString('id-ID')} (${daysLeft} hari lagi)\n`;
    }

    if (task.fileInfo && task.fileInfo.fileName) {
      detail += `\n📎 *File Terlampir:*\n` +
                `   📁 Nama: ${task.fileInfo.fileName}\n` +
                `   💾 Ukuran: ${formatBytes(task.fileInfo.fileSize)}\n`;
    }

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📋 DETAIL TUGAS',
        body: detail,
        footer: 'Aksi tersedia di bawah',
        buttons: [
          { id: `.deletetugas ${task.id}`, text: '🗑️ Hapus Tugas' },
          { id: '.listtugas', text: '📋 Daftar Tugas' }
        ]
      },
      { quoted: msg }
    );

    // Resend media attachment if available
    if (task.fileInfo && task.fileInfo.filePath) {
      try {
        await fs.access(task.fileInfo.filePath);
        const { filePath, mimeType, fileName } = task.fileInfo;

        if (task.type === 'image') {
          await sock.sendMessage(from, { image: { url: filePath }, caption: `📷 Gambar Tugas: ${task.id}` }, { quoted: msg });
        } else if (task.type === 'video') {
          await sock.sendMessage(from, { video: { url: filePath }, caption: `🎥 Video Tugas: ${task.id}` }, { quoted: msg });
        } else if (task.type === 'document') {
          await sock.sendMessage(from, { document: { url: filePath }, fileName, mimetype: mimeType }, { quoted: msg });
        }
      } catch (err) {
        log.warning(`Attachment file not accessible: ${err.message}`);
      }
    }
  }
};
