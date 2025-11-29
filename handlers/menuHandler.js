// handlers/menuHandler.js - OPTIMIZED VERSION
const { log } = require('../utils/logger');

// ✅ EMOJI CONSTANTS UNTUK KONSISTENSI
const EMOJI = {
  BOT: '🤖',
  SCHOOL: '📚',
  BROADCAST: '📢',
  AI: '🧠',
  IMAGE: '🎨',
  CHAT: '💬',
  GROUP: '👥',
  SYSTEM: '⚙️',
  STATUS: '📊',
  TOOLS: '🛠️',
  SUCCESS: '✅',
  TIP: '💡',
  COMMAND: '▸',
  ONLINE: '🟢',
  UPLOAD: '📤',
  TASK: '📋',
  DEADLINE: '⏰',
  REGISTER: '🔔'
};

// ✅ MENU TEMPLATE UNTUK KONSISTENSI
const MENU_TEMPLATE = {
  header: (title) => `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┈━╮\n        ${title}\n╰┈━──────────────────────────────╯`,
  section: (title) => `\n📂 ${title}`,
  command: (cmd, desc) => `${EMOJI.COMMAND} ${cmd}\n    ${desc}`,
  footer: (text) => `\n${EMOJI.TIP} ${text}`,
  divider: `\n├──────────────────────────────┤`
};

const handleMenu = async (sock, from) => {
  const menuText = 
`${MENU_TEMPLATE.header('🤖 KIMMY BOT - MAIN MENU')}

${EMOJI.STATUS} *Status:* ${EMOJI.ONLINE} Online | Ultimate Edition v4.0

${MENU_TEMPLATE.section('📚 SCHOOL FEATURES')}
${MENU_TEMPLATE.command('.schoolmenu', 'Menu lengkap fitur sekolah')}
${MENU_TEMPLATE.command('.roster [hari]', 'Jadwal pelajaran')}
${MENU_TEMPLATE.command('.upload [deskripsi]', 'Upload tugas + deadline')}
${MENU_TEMPLATE.command('.listtugas [filter]', 'Daftar tugas')}
${MENU_TEMPLATE.command('.tugas [ID]', 'Detail tugas lengkap')}
${MENU_TEMPLATE.command('.daftar', 'Daftar untuk reminder tugas')}
${MENU_TEMPLATE.command('.deadline', 'Tugas mendekati deadline')}

${MENU_TEMPLATE.section('🧠 AI & CREATIVE TOOLS')}
${MENU_TEMPLATE.command('.copilot [pertanyaan]', 'AI Assistant pintar')}
${MENU_TEMPLATE.command('.ai [pertanyaan]', 'Sama seperti .copilot')}
${MENU_TEMPLATE.command('.toanime [reply image]', 'Convert foto ke anime')}
${MENU_TEMPLATE.command('.anime [reply image]', 'Sama seperti .toanime')}
${MENU_TEMPLATE.command('.iqc [text]', 'Buat fake iPhone chat')}
${MENU_TEMPLATE.command('.fakechat [text]', 'Sama seperti .iqc')}

${MENU_TEMPLATE.section('📢 BROADCAST SYSTEM')}
${MENU_TEMPLATE.command('.bc|ID|Pesan|Delay', 'Broadcast dengan smart delay')}
${MENU_TEMPLATE.command('.bclist', 'Lihat history broadcast')}
${MENU_TEMPLATE.command('.bcexport [ID]', 'Export responses broadcast')}
${MENU_TEMPLATE.command('.bcpause [ID]', 'Pause broadcast')}
${MENU_TEMPLATE.command('.bcresume [ID]', 'Resume broadcast')}
${MENU_TEMPLATE.command('.bcstop [ID]', 'Stop broadcast')}
${MENU_TEMPLATE.command('.saveall', 'Export semua & clear database')}
${MENU_TEMPLATE.command('.resetfilter', 'Reset duplicate filter')}

${MENU_TEMPLATE.section('👥 GROUP MANAGEMENT')}
${MENU_TEMPLATE.command('.listgrub', 'List groups + ID + admin + links')}
${MENU_TEMPLATE.command('.groups', 'Sama seperti .listgrub')}

${MENU_TEMPLATE.section('⚙️ SYSTEM COMMANDS')}
${MENU_TEMPLATE.command('.status', 'Status bot & system info')}
${MENU_TEMPLATE.command('.ping', 'Test response time bot')}
${MENU_TEMPLATE.command('.restart', 'Restart bot system')}
${MENU_TEMPLATE.command('.help', 'Bantuan lengkap semua command')}

${MENU_TEMPLATE.footer('Gunakan .help [command] untuk detail spesifik command')}

╰─────────────── ⋆⋅☆⋅⋆ ───────────────╯`;

  try {
    await sock.sendMessage(from, { text: menuText });
    log.success(`Main menu sent to ${from.split('@')[0]}`);
  } catch (error) {
    log.error(`Failed to send main menu: ${error.message}`);
  }
};

const handleSchoolMenu = async (sock, from) => {
  const schoolMenuText = 
`${MENU_TEMPLATE.header('📚 SCHOOL MANAGEMENT SYSTEM')}

${EMOJI.BOT} *Motivasi:* "Lu Miskin Karna Lu Goblok" - I Love Kimmy ❤️

${MENU_TEMPLATE.section('📋 TUGAS & UPLOAD')}
${MENU_TEMPLATE.command('.upload [deskripsi] deadline [tgl]', 'Upload tugas dengan deadline')}
${EMOJI.UPLOAD} *Format:* .upload Tugas Matematika deadline 25/12/2024
${EMOJI.UPLOAD} *Dengan file:* Kirim gambar/file + caption .upload [deskripsi]

${MENU_TEMPLATE.command('.listtugas [filter]', 'Lihat daftar tugas')}
${EMOJI.TASK} *Filter tersedia:* matematika, fisika, deadline, semua

${MENU_TEMPLATE.command('.tugas [ID]', 'Detail tugas lengkap + file')}
${EMOJI.TASK} *Contoh:* .tugas A1B2C3

${MENU_TEMPLATE.section('📅 JADWAL & REMINDER')}
${MENU_TEMPLATE.command('.roster [hari]', 'Jadwal pelajaran')}
${EMOJI.DEADLINE} *Contoh:* .roster senin, .roster (untuk semua hari)

${MENU_TEMPLATE.command('.deadline', 'Tugas mendekati deadline')}
${MENU_TEMPLATE.command('.daftar', 'Daftar untuk reminder otomatis')}
${EMOJI.REGISTER} *Fitur:* Reminder 1-2 hari sebelum deadline jam 16:00

${MENU_TEMPLATE.section('🔔 FITUR REMINDER OTOMATIS')}
${EMOJI.SUCCESS} Reminder dikirim jam 16:00 setiap hari
${EMOJI.SUCCESS} Notifikasi 1 & 2 hari sebelum deadline
${EMOJI.SUCCESS} Kirim ke semua siswa terdaftar
${EMOJI.SUCCESS} Support media file (gambar, video, dokumen)

${MENU_TEMPLATE.footer('Gunakan .upload untuk berbagi tugas! File otomatis tersimpan')}

╰─────────────── ⋆⋅☆⋅⋆ ───────────────╯`;

  try {
    await sock.sendMessage(from, { text: schoolMenuText });
    log.success(`School menu sent to ${from.split('@')[0]}`);
  } catch (error) {
    log.error(`Failed to send school menu: ${error.message}`);
  }
};

// ✅ FITUR BARU: HELP SPECIFIC COMMAND
const handleCommandHelp = async (sock, from, command) => {
  const commandHelp = {
    'upload': 
`${MENU_TEMPLATE.header('📤 UPLOAD HELP')}

*Fungsi:* Upload tugas dengan deadline otomatis

*Format:*
.upload [deskripsi] deadline [tanggal]

*Contoh:*
.upload Tugas Matematika bab 3 deadline 25/12/2024
.upload Essay Bahasa Indonesia kumpul 20/12/2024
.upload Laporan Praktikum Fisika

*Dengan File:*
- Kirim gambar/file dengan caption .upload [deskripsi]
- Atau reply file dengan .upload [deskripsi]

*Format Tanggal:* DD/MM/YYYY (25/12/2024)

${MENU_TEMPLATE.footer('Auto-detection mapel: Matematika, Fisika, Kimia, dll.')}`,

    'roster':
`${MENU_TEMPLATE.header('📅 ROSTER HELP')}

*Fungsi:* Lihat jadwal pelajaran

*Format:*
.roster [hari]

*Contoh:*
.roster          → Tampilkan semua hari
.roster senin    → Jadwal hari Senin
.roster selasa   → Jadwal hari Selasa

*Hari yang tersedia:*
senin, selasa, rabu, kamis, jumat, sabtu

${MENU_TEMPLATE.footer('Pastikan file roster.json ada di folder roster/')}`,

    'bc':
`${MENU_TEMPLATE.header('📢 BROADCAST HELP')}

*Fungsi:* Broadcast message dengan smart delay

*Format:*
.bc|GROUP_ID|PESAN|DELAY_MODE

*Contoh:*
.bc|group123|Halo semua member|smart
.bc|group456|Penting! Baca ini|smartfast

*Delay Modes:*
smart      → 12-15 detik (aman)
smartfast  → 5-10 detik (cepat)  
smartultra → 0.5-3 detik (sangat cepat)

${MENU_TEMPLATE.footer('Gunakan .listgrub untuk melihat GROUP_ID')}`,

    'copilot':
`${MENU_TEMPLATE.header('🧠 COPILOT HELP')}

*Fungsi:* AI Assistant untuk membantu tugas

*Format:*
.copilot [pertanyaan]
.ai [pertanyaan]

*Contoh:*
.copilot jelaskan teori relativitas
.ai buatkan rumus matematika untuk...
.copilot bantu saya memahami...

${MENU_TEMPLATE.footer('AI akan membantu menjawab pertanyaan sekolah & umum')}`,

    'default':
`${MENU_TEMPLATE.header('❓ COMMAND HELP')}

*Command tidak dikenali:* ${command}

*Coba command berikut:*
.help upload   → Bantuan upload
.help roster   → Bantuan jadwal  
.help bc       → Bantuan broadcast
.help copilot  → Bantuan AI

${MENU_TEMPLATE.footer('Gunakan .menu untuk menu utama atau .schoolmenu untuk menu sekolah')}`
  };

  const helpText = commandHelp[command] || commandHelp.default;
  
  try {
    await sock.sendMessage(from, { text: helpText });
    log.success(`Command help sent for: ${command}`);
  } catch (error) {
    log.error(`Failed to send command help: ${error.message}`);
  }
};

// ✅ FITUR BARU: QUICK START GUIDE
const handleQuickStart = async (sock, from) => {
  const quickStartText = 
`${MENU_TEMPLATE.header('🚀 QUICK START GUIDE')}

*LANGKAH 1 - DAFTAR REMINDER*
${EMOJI.COMMAND} .daftar

*LANGKAH 2 - UPLOAD TUGAS PERTAMA*
${EMOJI.COMMAND} .upload Tugas perkenalan deadline 30/12/2024

*LANGKAH 3 - LIHAT JADWAL*
${EMOJI.COMMAND} .roster

*LANGKAH 4 - CEK TUGAS*
${EMOJI.COMMAND} .listtugas

*FITUR POPULER LAIN:*
${EMOJI.AI} .copilot → Tanya AI untuk bantuan tugas
${EMOJI.IMAGE} .toanime → Convert foto ke anime
${EMOJI.CHAT} .fakechat → Buat percakapan lucu

${MENU_TEMPLATE.footer('Bot akan otomatis mengingatkan deadline tugas 1-2 hari sebelumnya!')}`;

  try {
    await sock.sendMessage(from, { text: quickStartText });
    log.success(`Quick start guide sent to ${from.split('@')[0]}`);
  } catch (error) {
    log.error(`Failed to send quick start: ${error.message}`);
  }
};

module.exports = {
  handleMenu,
  handleSchoolMenu,
  handleCommandHelp,
  handleQuickStart
};