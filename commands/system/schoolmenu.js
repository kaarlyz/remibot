// commands/system/schoolmenu.js - INTERACTIVE SCHOOL MENU
const { UI } = require('../../ui/designSystem');
const { SchoolRepository } = require('../../database/repository');

module.exports = {
  name: 'schoolmenu',
  aliases: ['schoolhelp', 'schoolstart'],
  description: 'Menampilkan menu manajemen sekolah interaktif',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const tasks = SchoolRepository.getTasks();
    const students = SchoolRepository.getStudents();
    const reminders = SchoolRepository.getReminders();

    const title = '🏫 SCHOOL MANAGEMENT V2';
    const body = `*Statistik Live:* ${tasks.length} Tugas • ${students.length} Siswa • ${reminders.length} Reminder Active\n\n` +
                 `Kelola kegiatan belajar, jadwal pelajaran, dan pengingat deadline tugas secara otomatis.`;

    const sections = [
      {
        title: '📋 Tugas & Upload',
        rows: [
          { id: '.listtugas', title: '📋 Daftar Tugas', description: 'Lihat seluruh tugas yang tersimpan' },
          { id: '.listtugas deadline', title: '⏰ Tugas Mendekati Deadline', description: 'Filter tugas yang berdeadline' },
          { id: '.upload', title: '📤 Cara Upload Tugas', description: 'Petunjuk upload tugas baru' }
        ]
      },
      {
        title: '📅 Jadwal & Reminder',
        rows: [
          { id: '.roster', title: '📅 Jadwal Pelajaran', description: 'Tampilkan jadwal sekolah mingguan' },
          { id: '.daftar', title: '🔔 Daftar Reminder', description: 'Terima notifikasi H-1 & H-2 deadline (16:00)' },
          { id: '.siswa', title: '👥 Daftar Siswa Terdaftar', description: 'Lihat siswa yang mendaftar reminder' }
        ]
      }
    ];

    await UI.sendList(
      sock,
      from,
      {
        buttonText: '📚 Pilih Menu Sekolah',
        title,
        body,
        footer: 'Automatic Reminders run daily at 16:00',
        sections
      },
      { quoted: msg }
    );
  }
};
