// handlers/commandschoolHandler.js - DEDICATED SCHOOL COMMAND HANDLER
const { log } = require('../../utils/logger');
const schoolDb = require('../database/schoolDatabase');
const uploadHandler = require('./uploadHandler');
const taskHandler = require('./taskHandler');
const rosterHandler = require('./rosterHandler');
const menuschoolHandler = require('./menuschoolHandler');

// ============================================
// HELPER FUNCTIONS - DEFINED FIRST
// ============================================

const calculateDaysLeft = (deadline) => {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const timeDiff = deadlineDate - now;
  const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
  return daysLeft;
};

const checkIfAdmin = async (userJid) => {
  try {
    const adminNumbers = [];
    return true; // Default untuk testing - semua user adalah admin
  } catch (error) {
    log.error(`Admin check error: ${error.message}`);
    return false;
  }
};

// ============================================
// HANDLER FUNCTIONS - DEFINED BEFORE SCHOOL_COMMANDS
// ============================================

const handleRegisterStudent = async (sock, from, targetNumber = '') => {
  try {
    if (!targetNumber) {
      const success = await schoolDb.addStudent(from);
      if (success) {
        await sock.sendMessage(from, {
          text: `✅ *BERHASIL TERDAFTAR!*

Anda sekarang akan menerima:
🔔 Pengingat tugas mendekati deadline
📢 Pengumuman penting sekolah  
📚 Update informasi pelajaran

*Fitur Reminder:*
⏰ Dikirim jam 16:00 setiap hari
📅 1 & 2 hari sebelum deadline
👥 Broadcast ke semua siswa terdaftar

Gunakan *.upload* untuk berbagi tugas!`
        });
        log.school.register(from.split('@')[0], 'self');
      } else {
        await sock.sendMessage(from, {
          text: 'ℹ️ Anda sudah terdaftar sebelumnya dan akan terus menerima reminder.'
        });
      }
      return;
    }

    const isAdmin = await checkIfAdmin(from);
    if (!isAdmin) {
      await sock.sendMessage(from, {
        text: '❌ *Akses Ditolak!*\n\nHanya admin yang dapat mendaftarkan siswa lain.'
      });
      return;
    }

    const normalizedNumber = targetNumber.replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    const success = await schoolDb.addStudent(normalizedNumber);
    
    if (success) {
      await sock.sendMessage(from, {
        text: `✅ *BERHASIL MENDAFTARKAN SISWA!*\n\nNomor: ${targetNumber}\nStatus: Akan menerima reminder tugas\n\n*Reminder otomatis aktif mulai sekarang*`
      });
      
      try {
        await sock.sendMessage(normalizedNumber, {
          text: `👋 *SELAMAT DATANG!*\n\nAnda telah terdaftar di sistem sekolah bot.\n\nAnda akan menerima:\n🔔 Pengingat tugas deadline\n📢 Informasi penting sekolah\n📚 Update pelajaran\n\nGunakan *.upload* untuk berbagi tugas!`
        });
      } catch (e) {
        log.warn(`Cannot send welcome message to ${normalizedNumber}`);
      }
      
      log.school.register(from.split('@')[0], targetNumber);
    } else {
      await sock.sendMessage(from, {
        text: `ℹ️ Nomor ${targetNumber} sudah terdaftar sebelumnya.`
      });
    }

  } catch (error) {
    log.error(`Register student error: ${error.message}`);
    throw error;
  }
};

const handleListStudents = async (sock, from) => {
  try {
    const students = await schoolDb.getStudents();
    
    if (students.length === 0) {
      await sock.sendMessage(from, {
        text: `📝 *DAFTAR SISWA TERDAFTAR*

Belum ada siswa yang terdaftar.

💡 *Cara daftar:*
Gunakan *.daftar* untuk mendaftarkan diri
Atau admin bisa gunakan *.daftar [nomor]*`
      });
      return;
    }

    let message = `👥 *DAFTAR SISWA TERDAFTAR*\n\n`;
    students.forEach((student, index) => {
      const number = student.split('@')[0];
      const displayNumber = number.length > 8 ? `${number.substring(0, 4)}...${number.substring(8)}` : number;
      message += `${index + 1}. ${displayNumber}\n`;
    });

    message += `\n📊 Total: ${students.length} siswa terdaftar`;
    
    const isAdmin = await checkIfAdmin(from);
    if (isAdmin) {
      message += `\n\n⚙️ *Admin Tools:*\n.daftar [nomor] - Tambah siswa\n.stats - Lihat statistik`;
    }

    await sock.sendMessage(from, { text: message });
    log.school.studentList(from.split('@')[0], students.length);

  } catch (error) {
    log.error(`List students error: ${error.message}`);
    throw error;
  }
};

const handleDatabaseStats = async (sock, from) => {
  try {
    const stats = await schoolDb.getDatabaseStats();
    
    if (!stats) {
      throw new Error('Gagal mengambil statistik database');
    }

    const message = 
`📊 *STATISTIK SISTEM SEKOLAH*

📚 *Tugas & Aktivitas:*
• ${stats.tasks} tugas terupload
• ${stats.reminders} reminder aktif
• ${stats.subjects} mata pelajaran

👥 *Komunitas:*
• ${stats.students} siswa terdaftar
• ${stats.rosterClasses} kelas dalam jadwal
• ${stats.rosterDays} hari aktif

💾 *Penyimpanan:*
Lokasi: school/database/
Status: ✅ Terkelola dengan baik

🔧 *Perintah Berguna:*
.statsjadwal - Statistik jadwal
.info - Info sistem lengkap`;

    await sock.sendMessage(from, { text: message });
    log.school.stats(from.split('@')[0], stats);

  } catch (error) {
    log.error(`Database stats error: ${error.message}`);
    throw error;
  }
};

const handleSchoolInfo = async (sock, from) => {
  try {
    const stats = await schoolDb.getDatabaseStats();
    const students = await schoolDb.getStudents();
    
    const activeReminders = stats?.reminders || 0;
    const totalStudents = students.length;

    const message = 
`🏫 *SISTEM MANAJEMEN SEKOLAH*

*📋 Fitur Utama:*
• Upload tugas dengan deadline
• Reminder otomatis
• Jadwal pelajaran
• Management siswa
• Penyimpanan file

*⚙️ Spesifikasi Sistem:*
• Database: JSON (school/database/)
• Storage: Local file system
• Reminder: Setiap jam 16:00
• Support: Gambar, PDF, Video, Audio

*📊 Statistik Saat Ini:*
• ${totalStudents} siswa terdaftar
• ${stats?.tasks || 0} tugas dalam sistem
• ${activeReminders} reminder aktif

*🔧 Command Penting:*
.upload - Upload tugas
.roster - Lihat jadwal  
.daftar - Daftar reminder
.listtugas - Daftar tugas

*💡 Tips:*
Gunakan deadline agar dapat reminder otomatis!`;

    await sock.sendMessage(from, { text: message });
    log.school.info(from.split('@')[0]);

  } catch (error) {
    log.error(`School info error: ${error.message}`);
    throw error;
  }
};

const handleClearDatabase = async (sock, from, confirm = '') => {
  try {
    const isAdmin = await checkIfAdmin(from);
    if (!isAdmin) {
      await sock.sendMessage(from, {
        text: '❌ *Akses Ditolak!*\n\nHanya admin yang dapat membersihkan database.'
      });
      return;
    }

    if (confirm !== 'confirm') {
      const stats = await schoolDb.getDatabaseStats();
      
      await sock.sendMessage(from, {
        text: `⚠️ *KONFIRMASI HAPUS DATABASE*

Anda akan menghapus SEMUA data sekolah:

📚 Tugas: ${stats.tasks} tugas
👥 Siswa: ${stats.students} data
🔔 Reminder: ${stats.reminders} aktif
📅 Jadwal: ${stats.rosterClasses} kelas

❌ *TINDAKAN INI TIDAK DAPAT DIBATALKAN!*

Ketik *.cleardb confirm* untuk melanjutkan.`
      });
      return;
    }

    await schoolDb.cleanupDatabase();
    
    await schoolDb.updateRoster({
      senin: [], selasa: [], rabu: [], kamis: [], jumat: [], sabtu: []
    });

    await sock.sendMessage(from, {
      text: `✅ *DATABASE BERHASIL DIHAPUS!*

Semua data sekolah telah direset:
📚 Tugas, siswa, reminder → Terhapus
📅 Jadwal → Dikosongkan
⚙️ Sistem → Siap digunakan kembali

💡 Sekarang Anda bisa mulai fresh!`
    });
    
    log.school.databaseClear(from.split('@')[0]);

  } catch (error) {
    log.error(`Clear database error: ${error.message}`);
    throw error;
  }
};

const handleUnknownSchoolCommand = async (sock, from, command) => {
  log.warning(`Unknown school command: ${command} from ${from.split('@')[0]}`);
  
  const errorText = 
`❌ *Command sekolah tidak dikenal:* ${command}

🏫 *Command sekolah yang tersedia:*
• .upload - Upload tugas
• .listtugas - Daftar tugas
• .tugas - Detail tugas
• .roster - Jadwal pelajaran
• .daftar - Daftar reminder
• .stats - Statistik sistem

💡 Gunakan *.schoolmenu* untuk menu lengkap sekolah.`;

  await sock.sendMessage(from, { text: errorText });
};

// ============================================
// SCHOOL COMMANDS MAPPING - NOW ALL FUNCTIONS ARE DEFINED
// ============================================

const SCHOOL_COMMANDS = {
  // Menu & Help
  'schoolmenu': { handler: menuschoolHandler.handleSchoolMenu, type: 'normal' },
  'schoolhelp': { handler: menuschoolHandler.handleSchoolHelp, type: 'normal' },
  'schoolstart': { handler: menuschoolHandler.handleQuickStart, type: 'normal' },
  'adminmenu': { handler: menuschoolHandler.handleAdminSchoolMenu, type: 'admin' },

  // Task Management
  'upload': { handler: uploadHandler.handleUpload, type: 'media' },
  'listtugas': { handler: taskHandler.handleListTugas, type: 'normal' },
  'tugas': { handler: taskHandler.handleTugasDetail, type: 'normal' },
  'deletetugas': { handler: taskHandler.handleDeleteTugas, type: 'normal' },
  'delete': { handler: taskHandler.handleDeleteTugas, type: 'normal' },
  'hapustugas': { handler: taskHandler.handleDeleteTugas, type: 'normal' },

  // Roster Management
  'roster': { handler: rosterHandler.handleRoster, type: 'normal' },
  'jadwal': { handler: rosterHandler.handleRoster, type: 'normal' },
  'statsjadwal': { handler: rosterHandler.handleRosterStats, type: 'normal' },
  'rosterstats': { handler: rosterHandler.handleRosterStats, type: 'normal' },
  'carijadwal': { handler: rosterHandler.handleSearchRoster, type: 'normal' },
  'searchroster': { handler: rosterHandler.handleSearchRoster, type: 'normal' },

  // Student Management
  'daftar': { handler: handleRegisterStudent, type: 'normal' },
  'register': { handler: handleRegisterStudent, type: 'normal' },
  'siswa': { handler: handleListStudents, type: 'normal' },
  'students': { handler: handleListStudents, type: 'normal' },

  // System & Statistics
  'stats': { handler: handleDatabaseStats, type: 'normal' },
  'statistik': { handler: handleDatabaseStats, type: 'normal' },
  'info': { handler: handleSchoolInfo, type: 'normal' },

  // Admin Commands
  'updateroster': { handler: rosterHandler.handleUpdateRoster, type: 'admin' },
  'cleardb': { handler: handleClearDatabase, type: 'admin' }
};

// ============================================
// MAIN COMMAND HANDLERS
// ============================================

const handleSchoolCommand = async (sock, from, body, msg) => {
  try {
    const commandStr = body.slice(1).trim();
    const [cmd, ...args] = commandStr.split(' ');
    const cleanCmd = cmd.toLowerCase();
    const remainingArgs = args.join(' ');

    log.command(from.split('@')[0], cleanCmd, remainingArgs);

    const commandConfig = SCHOOL_COMMANDS[cleanCmd];

    if (commandConfig) {
      await executeSchoolCommand(sock, from, commandConfig, cleanCmd, remainingArgs, msg);
    } else {
      await handleUnknownSchoolCommand(sock, from, cleanCmd);
    }

  } catch (error) {
    log.error(`School command error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Error di modul sekolah:\n${error.message}`
    });
  }
};

const executeSchoolCommand = async (sock, from, commandConfig, command, args, msg) => {
  try {
    switch (commandConfig.type) {
      case 'media':
        await commandConfig.handler(sock, from, msg, args);
        break;
      
      case 'admin':
        await handleAdminSchoolCommand(sock, from, commandConfig.handler, command, args, msg);
        break;
      
      case 'normal':
      default:
        await commandConfig.handler(sock, from, args);
        break;
    }
    
    log.success(`School command ${command} executed successfully for ${from.split('@')[0]}`);
    
  } catch (error) {
    log.error(`School command execution error: ${error.message}`);
    throw error;
  }
};

const handleAdminSchoolCommand = async (sock, from, handler, command, args, msg) => {
  try {
    const isAdmin = await checkIfAdmin(from);
    if (!isAdmin) {
      await sock.sendMessage(from, {
        text: `❌ *Akses Ditolak!*\n\nHanya admin yang dapat menggunakan command: *${command}*`
      });
      return;
    }
    
    await handler(sock, from, args, msg);
    
  } catch (error) {
    log.error(`Admin school command error: ${error.message}`);
    throw error;
  }
};

// ============================================
// REMINDER SYSTEM
// ============================================

const checkAndSendReminders = async (sock) => {
  try {
    const reminders = await schoolDb.getDueReminders();
    
    if (reminders.length === 0) {
      log.school.reminder('none', 0, 0);
      return;
    }

    const students = await schoolDb.getStudents();
    
    if (students.length === 0) {
      log.school.reminder('no_students', 0, 0);
      return;
    }

    let totalSent = 0;
    let totalReminders = 0;

    for (const reminder of reminders) {
      if (!reminder.sent) {
        const daysLeft = calculateDaysLeft(reminder.deadline);
        
        let reminderMessage = `🔔 *PENGINGAT TUGAS!*\n\n`;
        reminderMessage += `📋 *ID Tugas:* ${reminder.taskId}\n`;
        reminderMessage += `📝 *Deskripsi:* ${reminder.taskDescription}\n`;
        reminderMessage += `📚 *Mata Pelajaran:* ${reminder.subject}\n`;
        reminderMessage += `⏰ *Deadline:* ${new Date(reminder.deadline).toLocaleDateString('id-ID')}\n`;
        reminderMessage += `📅 *Sisa Waktu:* ${daysLeft} hari\n\n`;
        
        if (daysLeft === 0) {
          reminderMessage += `⚠️ *DEADLINE HARI INI!* ⚠️\n`;
          reminderMessage += `Segera selesaikan tugas ini!\n`;
        } else if (daysLeft === 1) {
          reminderMessage += `🚨 *BESOK DEADLINE!* 🚨\n`;
          reminderMessage += `Jangan sampai terlambat!\n`;
        } else {
          reminderMessage += `💡 *Jangan lupa dikerjakan!*\n`;
          reminderMessage += `Masih ada waktu ${daysLeft} hari.\n`;
        }

        reminderMessage += `\nGunakan *.tugas ${reminder.taskId}* untuk lihat detail`;

        let sentCount = 0;
        for (const student of students) {
          try {
            await sock.sendMessage(student, { text: reminderMessage });
            sentCount++;
          } catch (error) {
            log.warn(`Failed to send reminder to ${student}: ${error.message}`);
          }
        }

        await schoolDb.markReminderSent(reminder.taskId);
        totalSent += sentCount;
        totalReminders++;
        
        log.school.reminder(reminder.taskId, daysLeft, sentCount);
      }
    }

    if (totalReminders > 0) {
      log.success(`Sent ${totalSent} reminder messages to ${students.length} students for ${totalReminders} tasks`);
    }

  } catch (error) {
    log.error(`Reminder system error: ${error.message}`);
  }
};

// ============================================
// EXPORTS
// ============================================

module.exports = {
  handleSchoolCommand,
  checkAndSendReminders,
  handleRegisterStudent,
  handleListStudents,
  handleDatabaseStats,
  handleSchoolInfo
};
