// school/handlers/menuschoolHandler.js - COMPREHENSIVE SCHOOL MENU
const { log } = require('../../utils/logger');
const schoolDb = require('../database/schoolDatabase');

// ✅ EMOJI CONSTANTS UNTUK KONSISTENSI
const EMOJI = {
  SCHOOL: '🏫',
  TASK: '📚',
  UPLOAD: '📤',
  LIST: '📋',
  DETAIL: '🔍',
  DELETE: '🗑️',
  SCHEDULE: '📅',
  SEARCH: '🔎',
  STATS: '📊',
  STUDENT: '👥',
  REGISTER: '🔔',
  SYSTEM: '⚙️',
  HELP: '💡',
  DEADLINE: '⏰',
  SUCCESS: '✅',
  WARNING: '⚠️',
  DIVIDER: '┈━──────────────────────────────'
};

// ✅ MENU TEMPLATE
const MENU_TEMPLATE = {
  header: (title) => `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${EMOJI.DIVIDER}╮\n        ${title}\n╰${EMOJI.DIVIDER}╯`,
  section: (title) => `\n${title}`,
  command: (cmd, desc) => `• ${cmd}\n  ${desc}`,
  example: (text) => `  📝 ${text}`,
  footer: (text) => `\n${EMOJI.HELP} ${text}`,
  note: (text) => `\n${EMOJI.WARNING} ${text}`
};

const handleSchoolMenu = async (sock, from) => {
  try {
    // ✅ AMBIL DATA STATISTIK UNTUK MENU YANG LEBIH DINAMIS
    const stats = await schoolDb.getDatabaseStats();
    const students = await schoolDb.getStudents();
    
    const totalTasks = stats?.tasks || 0;
    const totalStudents = students.length;
    const activeReminders = stats?.reminders || 0;

    const schoolMenuText = 
`${MENU_TEMPLATE.header('🏫 SCHOOL MANAGEMENT SYSTEM')}

${EMOJI.SCHOOL} *Selamat datang di Sistem Sekolah!*
${EMOJI.STATS} *Statistik Live:* ${totalTasks} Tugas • ${totalStudents} Siswa • ${activeReminders} Reminder

${MENU_TEMPLATE.section('📚 **MANAJEMEN TUGAS**')}
${MENU_TEMPLATE.command('.upload [deskripsi] deadline [tanggal]', 'Upload tugas baru dengan deadline')}
${MENU_TEMPLATE.example('Contoh: .upload Tugas Matematika deadline 25/12/2024')}
${MENU_TEMPLATE.example('Atau kirim file/gambar dengan caption .upload [deskripsi]')}

${MENU_TEMPLATE.command('.listtugas [filter]', 'Lihat daftar tugas dengan filter')}
${MENU_TEMPLATE.example('Filter: matematika, fisika, deadline, semua')}
${MENU_TEMPLATE.example('Contoh: .listtugas deadline → tugas berdeadline')}

${MENU_TEMPLATE.command('.tugas [ID]', 'Lihat detail lengkap tugas + file')}
${MENU_TEMPLATE.example('Contoh: .tugas ABC123 → lihat detail tugas ABC123')}

${MENU_TEMPLATE.command('.deletetugas [ID]', 'Hapus tugas permanen')}
${MENU_TEMPLATE.example('Hanya pemilik yang bisa menghapus tugas')}

${MENU_TEMPLATE.section('📅 **JADWAL PELAJARAN**')}
${MENU_TEMPLATE.command('.roster [hari]', 'Lihat jadwal pelajaran')}
${MENU_TEMPLATE.example('Contoh: .roster senin → jadwal hari Senin')}
${MENU_TEMPLATE.example('.roster → semua jadwal mingguan')}

${MENU_TEMPLATE.command('.carijadwal [kata kunci]', 'Cari jadwal berdasarkan mapel/guru')}
${MENU_TEMPLATE.example('Contoh: .carijadwal matematika')}
${MENU_TEMPLATE.example('.carijadwal pak budi')}

${MENU_TEMPLATE.command('.statsjadwal', 'Statistik lengkap jadwal')}
${MENU_TEMPLATE.example('Total kelas, hari aktif, rata-rata per hari')}

${MENU_TEMPLATE.section('👥 **MANAJEMEN SISWA**')}
${MENU_TEMPLATE.command('.daftar', 'Daftar untuk menerima reminder otomatis')}
${MENU_TEMPLATE.example('Akan dapat reminder tugas 1-2 hari sebelum deadline')}

${MENU_TEMPLATE.command('.siswa', 'Lihat daftar siswa terdaftar')}
${MENU_TEMPLATE.example('Melihat semua siswa yang sudah mendaftar reminder')}

${MENU_TEMPLATE.section('📊 **SISTEM & INFORMASI**')}
${MENU_TEMPLATE.command('.stats', 'Statistik database sekolah')}
${MENU_TEMPLATE.example('Total tugas, siswa, reminder, dll')}

${MENU_TEMPLATE.command('.info', 'Info lengkap sistem sekolah')}
${MENU_TEMPLATE.example('Spesifikasi sistem dan fitur yang tersedia')}

${MENU_TEMPLATE.note('🕓 *Reminder otomatis dikirim setiap jam 16:00*')}
${MENU_TEMPLATE.note('📁 *File tersimpan otomatis di sistem*')}
${MENU_TEMPLATE.note('🔔 *Daftar (.daftar) untuk dapat notifikasi*')}

${MENU_TEMPLATE.footer('Gunakan command di atas untuk mengelola kegiatan sekolah!')}

╰─────────────── ⋆⋅☆⋅⋆ ───────────────╯`;

    await sock.sendMessage(from, { text: schoolMenuText });
    log.success(`School menu sent to ${from.split('@')[0]}`);

  } catch (error) {
    log.error(`Failed to send school menu: ${error.message}`);
    // Fallback menu jika ada error
    await sendFallbackMenu(sock, from);
  }
};

// ✅ FALLBACK MENU JIKA ADA ERROR
const sendFallbackMenu = async (sock, from) => {
  const fallbackMenu = 
`🏫 *MENU SEKOLAH - KIMMY BOT*

📚 *TUGAS:*
• .upload [deskripsi] - Upload tugas
• .listtugas - Daftar tugas
• .tugas [ID] - Detail tugas
• .deletetugas [ID] - Hapus tugas

📅 *JADWAL:*
• .roster [hari] - Jadwal pelajaran
• .carijadwal [kata] - Cari jadwal

👥 *SISWA:*
• .daftar - Daftar reminder
• .siswa - Lihat siswa

📊 *SISTEM:*
• .stats - Statistik
• .info - Info sistem

💡 *Contoh:*
.upload Tugas deadline 25/12/2024
.roster senin
.daftar`;

  await sock.sendMessage(from, { text: fallbackMenu });
};

// ✅ HELP SPECIFIC COMMAND
const handleSchoolHelp = async (sock, from, command) => {
  const helpData = {
    'upload': 
`${MENU_TEMPLATE.header('📤 BANTUAN UPLOAD TUGAS')}

*Fungsi:* Upload tugas dengan sistem reminder otomatis

*Format:*
.upload [deskripsi tugas] deadline [tanggal]

*Contoh:*
.upload Tugas Matematika bab 3 deadline 25/12/2024
.upload Essay Bahasa Indonesia kumpul 20/12/2024
.upload Laporan Praktikum Fisika

*Dengan File:*
- Kirim gambar/file dengan caption .upload [deskripsi]
- Atau reply file dengan .upload [deskripsi]

*Format Tanggal:*
- DD/MM/YYYY (25/12/2024)
- DD-MM-YYYY (25-12-2024) 
- besok, lusa, senin, selasa, dll.

*Fitur Otomatis:*
${EMOJI.SUCCESS} Auto-detection mata pelajaran
${EMOJI.SUCCESS} Reminder 1 & 2 hari sebelum deadline
${EMOJI.SUCCESS} Penyimpanan file terlampir

${MENU_TEMPLATE.footer('Gunakan deadline untuk dapat reminder otomatis!')}`,

    'roster':
`${MENU_TEMPLATE.header('📅 BANTUAN JADWAL PELAJARAN')}

*Fungsi:* Melihat jadwal pelajaran

*Format:*
.roster [hari]

*Contoh:*
.roster          → Semua jadwal mingguan
.roster senin    → Jadwal hari Senin
.roster selasa   → Jadwal hari Selasa

*Hari yang tersedia:*
senin, selasa, rabu, kamis, jumat, sabtu

*Command Terkait:*
.carijadwal [kata] - Cari jadwal
.statsjadwal - Statistik jadwal

${MENU_TEMPLATE.footer('Jadwal diambil dari database sekolah')}`,

    'listtugas':
`${MENU_TEMPLATE.header('📋 BANTUAN DAFTAR TUGAS')}

*Fungsi:* Melihat daftar tugas dengan filter

*Format:*
.listtugas [filter]

*Filter Tersedia:*
• matematika - Tugas matematika saja
• fisika - Tugas fisika saja  
• kimia - Tugas kimia saja
• deadline - Tugas yang punya deadline
• semua - Semua tugas (tanpa filter)

*Contoh:*
.listtugas deadline → Tugas berdeadline
.listtugas matematika → Tugas matematika
.listtugas → 10 tugas terbaru

*Tips:*
Gunakan filter untuk menemukan tugas spesifik

${MENU_TEMPLATE.footer('Gunakan .tugas [ID] untuk lihat detail lengkap')}`,

    'daftar':
`${MENU_TEMPLATE.header('🔔 BANTUAN PENDAFTARAN SISWA')}

*Fungsi:* Mendaftar untuk menerima reminder otomatis

*Format:*
.daftar

*Yang Anda Dapatkan:*
${EMOJI.SUCCESS} Reminder tugas 1-2 hari sebelum deadline
${EMOJI.SUCCESS} Pengumuman penting sekolah
${EMOJI.SUCCESS} Informasi update pelajaran

*Waktu Pengiriman:*
${EMOJI.DEADLINE} Setiap hari jam 16:00

*Untuk Admin:*
.daftar [nomor] - Daftarkan siswa lain
Contoh: .daftar 628123456789

${MENU_TEMPLATE.footer('Daftar sekali, dapat reminder selamanya!')}`,

    'default':
`${MENU_TEMPLATE.header('❓ BANTUAN COMMAND SEKOLAH')}

*Command tidak dikenali:* ${command}

*Command sekolah yang tersedia:*
.help upload    - Bantuan upload tugas
.help roster    - Bantuan jadwal
.help listtugas - Bantuan daftar tugas  
.help daftar    - Bantuan pendaftaran

${MENU_TEMPLATE.footer('Ketik .schoolmenu untuk menu lengkap')}`
  };

  const helpText = helpData[command] || helpData.default;
  
  try {
    await sock.sendMessage(from, { text: helpText });
    log.success(`School help sent for: ${command}`);
  } catch (error) {
    log.error(`Failed to send school help: ${error.message}`);
  }
};

// ✅ QUICK START GUIDE
const handleQuickStart = async (sock, from) => {
  const quickStartText = 
`${MENU_TEMPLATE.header('🚀 PANDUAN CEPAT SEKOLAH')}

*LANGKAH 1 - DAFTAR REMINDER*
${EMOJI.COMMAND} .daftar

*LANGKAH 2 - UPLOAD TUGAS PERTAMA*
${EMOJI.COMMAND} .upload Tugas perkenalan deadline besok

*LANGKAH 3 - LIHAT JADWAL*
${EMOJI.COMMAND} .roster

*LANGKAH 4 - CEK TUGAS*
${EMOJI.COMMAND} .listtugas

*FITUR POPULER LAINNYA:*
${EMOJI.SEARCH} .carijadwal [mapel] - Cari jadwal
${EMOJI.STATS} .stats - Lihat statistik
${EMOJI.DETAIL} .tugas [ID] - Detail tugas

${MENU_TEMPLATE.footer('Bot akan otomatis mengingatkan deadline tugas!')}`;

  try {
    await sock.sendMessage(from, { text: quickStartText });
    log.success(`Quick start guide sent to ${from.split('@')[0]}`);
  } catch (error) {
    log.error(`Failed to send quick start: ${error.message}`);
  }
};

// ✅ ADMIN SCHOOL MENU (jika diperlukan)
const handleAdminSchoolMenu = async (sock, from) => {
  try {
    const isAdmin = await checkIfAdmin(from);
    if (!isAdmin) {
      await sock.sendMessage(from, {
        text: '❌ *Akses Ditolak!*\n\nHanya admin yang dapat mengakses menu ini.'
      });
      return;
    }

    const adminMenuText = 
`${MENU_TEMPLATE.header('⚙️ ADMIN SCHOOL MENU')}

${EMOJI.SYSTEM} *Menu Khusus Administrator*

📊 *MANAJEMEN DATA:*
• .updateroster - Update jadwal pelajaran
• .cleardb confirm - Reset database sekolah
• .stats - Statistik detail sistem

👥 *MANAJEMEN SISWA:*
• .daftar [nomor] - Daftarkan siswa
• .siswa - Lihat semua siswa

🔧 *SISTEM:*
• .info - Info sistem lengkap
• Monitoring reminder otomatis

${MENU_TEMPLATE.note('Hati-hati dengan command admin!')}
${MENU_TEMPLATE.footer('Gunakan dengan tanggung jawab')}`;

    await sock.sendMessage(from, { text: adminMenuText });
    log.success(`Admin school menu sent to ${from.split('@')[0]}`);

  } catch (error) {
    log.error(`Failed to send admin school menu: ${error.message}`);
  }
};

// ✅ HELPER FUNCTION: CHECK ADMIN
const checkIfAdmin = async (userJid) => {
  try {
    // Implementasi logic admin check sesuai kebutuhan
    // Untuk sekarang return true untuk testing
    return true;
  } catch (error) {
    log.error(`Admin check error: ${error.message}`);
    return false;
  }
};

module.exports = {
  handleSchoolMenu,
  handleSchoolHelp,
  handleQuickStart,
  handleAdminSchoolMenu
};