// commands/school/cleardb.js - RESET SCHOOL DATABASE (ADMIN/OWNER ONLY)
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'cleardb',
  aliases: [],
  description: 'Membersihkan seluruh database sekolah (Admin/Owner saja)',
  category: 'school',
  permission: 'ADMIN',
  execute: async (sock, { from, args, msg }) => {
    const confirm = (args || '').trim().toLowerCase();

    if (confirm !== 'confirm') {
      const tasks = SchoolRepository.getTasks();
      const students = SchoolRepository.getStudents();
      const reminders = SchoolRepository.getReminders();

      return UI.sendWarning(
        sock,
        from,
        'Konfirmasi Hapus Database',
        `⚠️ *PERINGATAN HAPUS DATABASE SEKOLAH*\n\n` +
        `Anda akan menghapus SELURUH data sekolah:\n` +
        `• ${tasks.length} Tugas\n` +
        `• ${students.length} Siswa\n` +
        `• ${reminders.length} Reminder\n\n` +
        `❌ *TINDAKAN INI TIDAK DAPAT DIBATALKAN!*\n\n` +
        `Ketik *.cleardb confirm* untuk melanjutkan.`,
        msg
      );
    }

    SchoolRepository.saveTasks([]);
    SchoolRepository.saveReminders([]);
    SchoolRepository.saveStudents([]);
    SchoolRepository.saveRoster({
      senin: [], selasa: [], rabu: [], kamis: [], jumat: [], sabtu: []
    });

    await UI.sendSuccess(
      sock,
      from,
      'Database Berhasil Dihapus',
      '✅ *DATABASE SEKOLAH BERHASIL DI-RESET!*\n\nSeluruh tugas, data siswa, reminder, dan jadwal telah dikosongkan.',
      msg
    );
  }
};
