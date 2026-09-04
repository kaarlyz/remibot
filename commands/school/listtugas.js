// commands/school/listtugas.js - LIST TASKS WITH FILTERS AND PAGINATION SUPPORT
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'listtugas',
  aliases: ['tugaslist', 'daftartugas'],
  description: 'Menampilkan daftar tugas sekolah dengan filter',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, args, msg }) => {
    const filter = (args || '').toLowerCase().trim();
    let tasks = SchoolRepository.getTasks();

    if (filter === 'deadline') {
      tasks = tasks.filter(t => t.deadline && new Date(t.deadline) > new Date())
                   .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    } else if (filter && filter !== 'semua' && filter !== 'all') {
      tasks = tasks.filter(t => t.subject && t.subject.toLowerCase().includes(filter));
    } else {
      tasks = tasks.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10);
    }

    if (tasks.length === 0) {
      return UI.sendInfo(
        sock,
        from,
        'Daftar Tugas Kosong',
        `📭 Tidak ada tugas yang ditemukan${filter ? ` untuk filter "${filter}"` : ''}.\n\nGunakan *.upload* untuk menambahkan tugas baru.`,
        msg
      );
    }

    let body = `📚 *DAFTAR TUGAS SEKOLAH${filter ? ` (${filter.toUpperCase()})` : ''}*\n\n`;

    tasks.forEach((t, i) => {
      const dateStr = new Date(t.timestamp).toLocaleDateString('id-ID');
      body += `${i + 1}. 🆔 *${t.id}*\n`;
      body += `   📝 ${t.description.length > 35 ? t.description.substring(0, 35) + '...' : t.description}\n`;
      body += `   📚 ${t.subject || 'Umum'} | 📅 ${dateStr}\n`;
      
      if (t.deadline) {
        const daysLeft = Math.ceil((new Date(t.deadline) - new Date()) / (1000 * 60 * 60 * 24));
        const status = daysLeft < 0 ? '❌ Terlambat' : daysLeft === 0 ? '⚠️ Hari Ini' : `⏰ ${daysLeft} hari lagi`;
        body += `   ${status}\n`;
      }
      body += `\n`;
    });

    body += `📊 *Total:* ${tasks.length} tugas\n_Gunakan .tugas [ID] untuk lihat detail lengkap_`;

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📋 DAFTAR TUGAS',
        body,
        footer: 'Klik tombol di bawah untuk filter',
        buttons: [
          { id: '.listtugas deadline', text: '⏰ Filter Deadline' },
          { id: '.schoolmenu', text: '🏫 Menu Sekolah' }
        ]
      },
      { quoted: msg }
    );
  }
};
