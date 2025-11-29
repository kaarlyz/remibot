// school/handlers/rosterHandler.js - UPDATED WITH CENTRAL DATABASE
const { log } = require('../../utils/logger');
const schoolDb = require('../database/schoolDatabase');

const handleRoster = async (sock, from, day = '') => {
  try {
    log.school.roster(day || 'all', from.split('@')[0]);
    
    // ✅ GUNAKAN DATABASE TERPUSAT
    const roster = await schoolDb.getRoster();

    // ✅ CEK JIKA ROSTER KOSONG
    const hasData = Object.values(roster).some(classes => classes && classes.length > 0);
    if (!hasData) {
      await sock.sendMessage(from, {
        text: `📚 *JADWAL PELAJARAN*\n\n❌ Data jadwal belum tersedia.\n\n💡 *Admin dapat menambah jadwal dengan:*\n• Mengisi file roster.json di school/database/roster/\n• Atau menggunakan command admin untuk update jadwal`
      });
      return;
    }

    if (!day) {
      await showWeeklyRoster(sock, from, roster);
      return;
    }

    await showDailyRoster(sock, from, roster, day);

  } catch (error) {
    log.error(`Roster handler error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Terjadi error saat memuat jadwal pelajaran:\n${error.message}`
    });
  }
};

const showWeeklyRoster = async (sock, from, roster) => {
  let message = '📚 *JADWAL PELAJARAN MINGGUAN*\n\n';
  
  const days = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  let totalClasses = 0;
  let hasAnyClasses = false;
  
  for (const dayName of days) {
    const classes = roster[dayName];
    if (classes && classes.length > 0) {
      hasAnyClasses = true;
      totalClasses += classes.length;
      
      message += `*${dayName.toUpperCase()}*\n`;
      classes.forEach((cls, index) => {
        message += `  ${index + 1}. ${cls.mata_pelajaran} (${cls.jam})\n`;
      });
      message += '\n';
    }
  }

  if (!hasAnyClasses) {
    message += '❌ Tidak ada jadwal yang tersedia untuk minggu ini.\n';
  } else {
    message += `📊 Total: ${totalClasses} kelas dalam seminggu\n`;
  }

  message += '\nℹ Ketik `.roster <hari>` untuk detail lengkap\n';
  message += 'Contoh: `.roster senin`\n';
  message += 'Hari: senin, selasa, rabu, kamis, jumat, sabtu';

  await sock.sendMessage(from, { text: message });
};

const showDailyRoster = async (sock, from, roster, day) => {
  const normalizedDay = day.toLowerCase();
  const dayRoster = roster[normalizedDay];
  
  if (!dayRoster || dayRoster.length === 0) {
    // ✅ TAMPILKAN DAFTAR HARI YANG TERSEDIA
    const availableDays = Object.entries(roster)
      .filter(([_, classes]) => classes && classes.length > 0)
      .map(([dayName]) => dayName);
    
    if (availableDays.length === 0) {
      await sock.sendMessage(from, {
        text: '❌ Tidak ada jadwal yang tersedia untuk hari apapun.\n\nData jadwal masih kosong.'
      });
      return;
    }
    
    await sock.sendMessage(from, {
      text: `❌ Jadwal untuk hari *${day}* tidak ditemukan.\n\nHari yang tersedia: ${availableDays.join(', ')}\n\nContoh: .roster ${availableDays[0]}`
    });
    return;
  }

  let message = `📚 *JADWAL PELAJARAN ${normalizedDay.toUpperCase()}*\n\n`;
  
  dayRoster.forEach((cls, index) => {
    message += `*${index + 1}. ${cls.mata_pelajaran}*\n`;
    message += `   ⏰ ${cls.jam}\n`;
    
    if (cls.guru && cls.guru.trim() !== '') {
      message += `   👨‍🏫 ${cls.guru}\n`;
    }
    
    if (cls.ruangan && cls.ruangan.trim() !== '') {
      message += `   🏫 ${cls.ruangan}\n`;
    }
    
    // ✅ TAMPILKAN INFO TAMBAHAN JIKA ADA
    if (cls.keterangan && cls.keterangan.trim() !== '') {
      message += `   📝 ${cls.keterangan}\n`;
    }
    
    message += '\n';
  });

  message += `📊 Total: ${dayRoster.length} kelas hari ini`;

  await sock.sendMessage(from, { text: message });
};

// ✅ FITUR TAMBAHAN: UPDATE ROSTER (ADMIN ONLY)
const handleUpdateRoster = async (sock, from, rosterData) => {
  try {
    // ✅ CEK APAKAH ADMIN (bisa disesuaikan dengan logic admin check)
    const isAdmin = await checkIfAdmin(from);
    if (!isAdmin) {
      await sock.sendMessage(from, {
        text: '❌ *Akses Ditolak!*\n\nHanya admin yang dapat mengupdate jadwal pelajaran.'
      });
      return;
    }

    // ✅ VALIDASI DATA ROSTER
    if (!rosterData || typeof rosterData !== 'object') {
      throw new Error('Data roster tidak valid');
    }

    const success = await schoolDb.updateRoster(rosterData);
    
    if (success) {
      await sock.sendMessage(from, {
        text: `✅ *JADWAL BERHASIL DIUPDATE!*\n\nData jadwal pelajaran telah diperbarui.\n\nGunakan *.roster* untuk melihat jadwal terbaru.`
      });
      log.school.rosterUpdate(from.split('@')[0], 'success');
    } else {
      throw new Error('Gagal menyimpan data roster');
    }

  } catch (error) {
    log.error(`Update roster error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal mengupdate jadwal:\n${error.message}`
    });
  }
};

// ✅ FITUR TAMBAHAN: ROSTER STATS
const handleRosterStats = async (sock, from) => {
  try {
    const roster = await schoolDb.getRoster();
    
    let totalClasses = 0;
    let daysWithClasses = 0;
    const dayStats = [];

    Object.entries(roster).forEach(([dayName, classes]) => {
      const classCount = classes ? classes.length : 0;
      if (classCount > 0) {
        daysWithClasses++;
        totalClasses += classCount;
        dayStats.push(`${dayName}: ${classCount} kelas`);
      }
    });

    let message = `📊 *STATISTIK JADWAL PELAJARAN*\n\n`;
    
    if (totalClasses === 0) {
      message += '❌ Tidak ada data jadwal yang tersedia.\n';
    } else {
      message += `📅 Hari aktif: ${daysWithClasses}/7 hari\n`;
      message += `📚 Total kelas: ${totalClasses} kelas\n`;
      message += `📈 Rata-rata: ${(totalClasses / daysWithClasses).toFixed(1)} kelas/hari\n\n`;
      
      if (dayStats.length > 0) {
        message += `*Detail Per Hari:*\n`;
        message += dayStats.join('\n');
      }
    }

    message += `\n💡 Gunakan *.roster [hari]* untuk melihat detail`;

    await sock.sendMessage(from, { text: message });
    log.school.rosterStats(from.split('@')[0], totalClasses);

  } catch (error) {
    log.error(`Roster stats error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal mengambil statistik jadwal:\n${error.message}`
    });
  }
};

// ✅ HELPER FUNCTION: CHECK ADMIN (SIMPLE VERSION)
const checkIfAdmin = async (userJid) => {
  // ✅ IMPLEMENTASI LOGIC ADMIN CHECK BISA DISESUAIKAN
  // Contoh sederhana: cek dari list admin di config atau database
  try {
    const adminNumbers = [
      '628xxxxxxxxxx@s.whatsapp.net' // Ganti dengan nomor admin
    ];
    return adminNumbers.includes(userJid);
  } catch (error) {
    return false;
  }
};

// ✅ FITUR TAMBAHAN: SEARCH ROSTER
const handleSearchRoster = async (sock, from, query) => {
  try {
    if (!query) {
      await sock.sendMessage(from, {
        text: '❌ *Format pencarian salah!*\n\nGunakan: .carijadwal [kata kunci]\nContoh: .carijadwal matematika\n.carijadwal pak budi'
      });
      return;
    }

    const roster = await schoolDb.getRoster();
    const searchTerm = query.toLowerCase();
    const results = [];

    Object.entries(roster).forEach(([dayName, classes]) => {
      if (classes && classes.length > 0) {
        classes.forEach((cls, index) => {
          const match = 
            (cls.mata_pelajaran && cls.mata_pelajaran.toLowerCase().includes(searchTerm)) ||
            (cls.guru && cls.guru.toLowerCase().includes(searchTerm)) ||
            (cls.ruangan && cls.ruangan.toLowerCase().includes(searchTerm)) ||
            (cls.keterangan && cls.keterangan.toLowerCase().includes(searchTerm));
          
          if (match) {
            results.push({
              day: dayName,
              class: cls,
              index: index + 1
            });
          }
        });
      }
    });

    if (results.length === 0) {
      await sock.sendMessage(from, {
        text: `🔍 *HASIL PENCARIAN JADWAL*\n\nTidak ditemukan jadwal untuk kata kunci: *${query}*\n\nCoba dengan kata kunci lain seperti:\n• Nama mata pelajaran\n• Nama guru\n• Nama ruangan`
      });
      return;
    }

    let message = `🔍 *HASIL PENCARIAN: "${query}"*\n\n`;
    message += `Ditemukan ${results.length} hasil:\n\n`;

    results.forEach((result, idx) => {
      message += `*${idx + 1}. ${result.day.toUpperCase()} - ${result.class.mata_pelajaran}*\n`;
      message += `   ⏰ ${result.class.jam}\n`;
      
      if (result.class.guru) {
        message += `   👨‍🏫 ${result.class.guru}\n`;
      }
      
      if (result.class.ruangan) {
        message += `   🏫 ${result.class.ruangan}\n`;
      }
      
      message += '\n';
    });

    await sock.sendMessage(from, { text: message });
    log.school.rosterSearch(from.split('@')[0], query, results.length);

  } catch (error) {
    log.error(`Search roster error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal mencari jadwal:\n${error.message}`
    });
  }
};

module.exports = {
  handleRoster,
  handleUpdateRoster,
  handleRosterStats,
  handleSearchRoster
};