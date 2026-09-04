// commands/school/roster.js - ROSTER / CLASS SCHEDULE MANAGEMENT
const { SchoolRepository } = require('../../database/repository');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'roster',
  aliases: ['jadwal', 'carijadwal', 'searchroster', 'statsjadwal'],
  description: 'Menampilkan dan mencari jadwal pelajaran sekolah',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, args, msg, cleanCmd }) => {
    const query = (args || '').trim();
    const roster = SchoolRepository.getRoster();

    // If query command was .carijadwal
    if (cleanCmd === 'carijadwal' || cleanCmd === 'searchroster') {
      if (!query) {
        return UI.sendWarning(sock, from, 'Format Pencarian', 'Gunakan: *.carijadwal [mapel/guru/ruangan]*', msg);
      }
      
      const searchTerm = query.toLowerCase();
      const results = [];
      Object.entries(roster).forEach(([day, classes]) => {
        (classes || []).forEach((cls, idx) => {
          if (
            (cls.mata_pelajaran && cls.mata_pelajaran.toLowerCase().includes(searchTerm)) ||
            (cls.guru && cls.guru.toLowerCase().includes(searchTerm)) ||
            (cls.ruangan && cls.ruangan.toLowerCase().includes(searchTerm))
          ) {
            results.push({ day, cls, idx: idx + 1 });
          }
        });
      });

      if (results.length === 0) {
        return UI.sendInfo(sock, from, 'Hasil Pencarian', `Tidak ditemukan jadwal untuk kata kunci: *${query}*`, msg);
      }

      let resText = `🔍 *HASIL PENCARIAN: "${query}"*\n\n`;
      results.forEach((r, i) => {
        resText += `${i + 1}. *${r.day.toUpperCase()}* - ${r.cls.mata_pelajaran}\n` +
                   `   ⏰ ${r.cls.jam} | 👨‍🏫 ${r.cls.guru || '-'}\n\n`;
      });
      return UI.sendButtons(sock, from, { title: '🔍 JADWAL PELAJARAN', body: resText, buttons: [{ id: '.roster', text: '📅 Lihat Semua' }] }, { quoted: msg });
    }

    // Specific day or all days
    const dayInput = query.toLowerCase();
    const days = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

    if (days.includes(dayInput)) {
      const dayClasses = roster[dayInput] || [];
      if (dayClasses.length === 0) {
        return UI.sendInfo(sock, from, `Jadwal ${dayInput.toUpperCase()}`, `Tidak ada jadwal pelajaran untuk hari *${dayInput.toUpperCase()}*.`, msg);
      }

      let text = `📅 *JADWAL PELAJARAN ${dayInput.toUpperCase()}*\n\n`;
      dayClasses.forEach((c, idx) => {
        text += `*${idx + 1}. ${c.mata_pelajaran}*\n` +
                `   ⏰ Jam: ${c.jam}\n` +
                `   👨‍🏫 Guru: ${c.guru || '-'}\n` +
                `   🏫 Ruangan: ${c.ruangan || '-'}\n\n`;
      });

      return UI.sendButtons(
        sock,
        from,
        {
          title: `📅 HARI ${dayInput.toUpperCase()}`,
          body: text,
          buttons: [
            { id: '.roster', text: '📅 Jadwal Mingguan' },
            { id: '.schoolmenu', text: '🏫 Menu Sekolah' }
          ]
        },
        { quoted: msg }
      );
    }

    // Weekly Overview
    let weeklyText = `📚 *JADWAL PELAJARAN MINGGUAN*\n\n`;
    let totalClasses = 0;

    days.forEach(day => {
      const classes = roster[day] || [];
      if (classes.length > 0) {
        weeklyText += `*${day.toUpperCase()}*\n`;
        classes.forEach((cls, i) => {
          weeklyText += `  ${i + 1}. ${cls.mata_pelajaran} (${cls.jam})\n`;
          totalClasses++;
        });
        weeklyText += `\n`;
      }
    });

    if (totalClasses === 0) {
      weeklyText += `❌ Data jadwal belum diisi.\n\n💡 *Admin dapat mengisi jadwal di file school/database/roster/roster.json*`;
    } else {
      weeklyText += `📊 Total: ${totalClasses} kelas dalam seminggu\n_Ketik .roster <hari> untuk detail_`;
    }

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📅 ROSTER JADWAL PELAJARAN',
        body: weeklyText,
        buttons: [
          { id: '.roster senin', text: 'Senin' },
          { id: '.roster selasa', text: 'Selasa' },
          { id: '.roster rabu', text: 'Rabu' }
        ]
      },
      { quoted: msg }
    );
  }
};
