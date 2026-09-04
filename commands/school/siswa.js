// commands/school/siswa.js - REGISTERED STUDENTS LIST
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'siswa',
  aliases: ['students'],
  description: 'Menampilkan daftar siswa yang terdaftar di sistem reminder',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const students = SchoolRepository.getStudents();

    if (students.length === 0) {
      return UI.sendInfo(
        sock,
        from,
        'Daftar Siswa',
        'Belum ada siswa yang mendaftar.\n\nGunakan *.daftar* untuk mendaftarkan nomor Anda.',
        msg
      );
    }

    let text = `👥 *DAFTAR SISWA TERDAFTAR*\n\n`;
    students.forEach((s, idx) => {
      const num = s.split('@')[0];
      text += `${idx + 1}. ${num.substring(0, 4)}...${num.substring(num.length - 4)}\n`;
    });
    text += `\n📊 *Total:* ${students.length} siswa terdaftar`;

    await UI.sendButtons(
      sock,
      from,
      {
        title: '👥 DAFTAR SISWA',
        body: text,
        buttons: [
          { id: '.daftar', text: '🔔 Daftar Reminder' },
          { id: '.schoolmenu', text: '🏫 Menu Sekolah' }
        ]
      },
      { quoted: msg }
    );
  }
};
