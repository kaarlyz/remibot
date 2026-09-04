// commands/system/menu.js - MODERN INTERACTIVE MENU SYSTEM
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'menu',
  aliases: ['help', 'quickstart', 'start'],
  description: 'Menampilkan menu utama interaktif RemiBot Next',
  category: 'system',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const title = '🤖 REMIBOT NEXT — MAIN MENU';
    const body = `Selamat datang di *RemiBot Next* v4.5!\n` +
                 `Bot WhatsApp modern berbasis arsitektur modular & interactive UI.\n\n` +
                 `Silakan pilih kategori fitur di bawah ini atau tekan tombol navigasi cepat:`;
    const footer = 'Pilih menu di bawah atau ketik .schoolmenu';

    const sections = [
      {
        title: '📚 Manajemen Sekolah',
        rows: [
          { id: '.schoolmenu', title: '🏫 Menu Sekolah', description: 'Fitur lengkap tugas & jadwal pelajaran' },
          { id: '.roster', title: '📅 Jadwal Pelajaran', description: 'Lihat jadwal pelajaran mingguan' },
          { id: '.listtugas', title: '📋 Daftar Tugas', description: 'Lihat tugas & deadline terdaftar' },
          { id: '.daftar', title: '🔔 Daftar Reminder', description: 'Terima pengingat tugas otomatis' }
        ]
      },
      {
        title: '🧠 AI & Media Tools',
        rows: [
          { id: '.copilot Halo AI', title: '🤖 AI Copilot', description: 'Asisten kecerdasan buatan pintar' },
          { id: '.toanime', title: '🎨 Image to Anime', description: 'Ubah foto biasa menjadi gaya anime' },
          { id: '.iqc Halo dunia', title: '📱 Fake iPhone Chat', description: 'Buat tangkapan layar chat iPhone' }
        ]
      },
      {
        title: '📢 Broadcast System',
        rows: [
          { id: '.bclist', title: '📊 History Broadcast', description: 'Lihat riwayat broadcast' },
          { id: '.saveall', title: '💾 Export Responders', description: 'Export kontak penjawab broadcast ke VCF' },
          { id: '.listgrub', title: '👥 Daftar Grup', description: 'Tampilkan grup & ID tempat bot bergabung' }
        ]
      },
      {
        title: '⚙️ Sistem & Pengaturan',
        rows: [
          { id: '.status', title: '📊 Status Sistem', description: 'Informasi memory, uptime & WhatsApp' },
          { id: '.ping', title: '🏓 Cek Ping', description: 'Uji waktu respon bot' }
        ]
      }
    ];

    await UI.sendList(
      sock,
      from,
      {
        buttonText: '📂 Buka Menu Interaktif',
        title,
        body,
        footer,
        sections
      },
      { quoted: msg }
    );
  }
};
