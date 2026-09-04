// commands/school/daftar.js - STUDENT REGISTRATION FOR AUTOMATIC REMINDERS
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'daftar',
  aliases: ['register'],
  description: 'Mendaftarkan nomor WhatsApp untuk menerima reminder tugas otomatis',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, sender, msg }) => {
    const students = SchoolRepository.getStudents();
    
    if (students.includes(sender)) {
      return UI.sendInfo(
        sock,
        from,
        'Sudah Terdaftar',
        `ℹ️ Nomor Anda (*${sender.split('@')[0]}*) sudah terdaftar di sistem pengingat otomatis.\n\nReminder dikirim jam 16:00 setiap H-1 dan H-2 deadline tugas.`,
        msg
      );
    }

    students.push(sender);
    SchoolRepository.saveStudents(students);

    await UI.sendSuccess(
      sock,
      from,
      'Pendaftaran Berhasil!',
      `✅ *BERHASIL TERDAFTAR SEBAGAI SISWA!*\n\n` +
      `Nomor Anda (*${sender.split('@')[0]}*) sekarang akan menerima:\n` +
      `🔔 Notifikasi reminder tugas H-1 & H-2 deadline (Jam 16:00)\n` +
      `📢 Pengumuman penting sekolah & pelajaran`,
      msg
    );
  }
};
