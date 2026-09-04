// commands/school/stats.js - SCHOOL STATS COMMAND
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'stats',
  aliases: ['statistik'],
  description: 'Menampilkan statistik database sekolah',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const tasks = SchoolRepository.getTasks();
    const students = SchoolRepository.getStudents();
    const reminders = SchoolRepository.getReminders();
    const roster = SchoolRepository.getRoster();

    let classCount = 0;
    Object.values(roster).forEach(day => classCount += (day || []).length);

    const body = `📊 *STATISTIK SISTEM SEKOLAH*\n\n` +
                 `📚 *Tugas & Aktivitas:*\n` +
                 `• ${tasks.length} tugas terdaftar\n` +
                 `• ${reminders.length} reminder aktif\n\n` +
                 `👥 *Komunitas:*\n` +
                 `• ${students.length} siswa terdaftar\n` +
                 `• ${classCount} kelas dalam jadwal mingguan\n\n` +
                 `💾 *Storage:* JSON Repository (Atomic Write Safe)`;

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📊 STATISTIK SEKOLAH',
        body,
        buttons: [
          { id: '.listtugas', text: '📋 Daftar Tugas' },
          { id: '.schoolmenu', text: '🏫 Menu Sekolah' }
        ]
      },
      { quoted: msg }
    );
  }
};
