// school/handlers/taskHandler.js - TASK MANAGEMENT HANDLER
const { log } = require('../../utils/logger');
const fs = require('fs').promises;
const schoolDb = require('../database/schoolDatabase');

const handleListTugas = async (sock, from, filter = '') => {
  try {
    let tasks;
    const filterLower = filter.toLowerCase();
    const senderTasks = await schoolDb.getTasksBySender(from);

    if (filterLower === 'semua' || filterLower === 'all') {
      tasks = senderTasks;
    } else if (['matematika', 'fisika', 'kimia', 'biologi', 'bahasa', 'inggris', 'sejarah', 'geografi'].includes(filterLower)) {
      tasks = await schoolDb.getTasksBySubject(from, filterLower);
    } else if (filterLower === 'deadline') {
      tasks = senderTasks
        .filter(task => task.deadline && new Date(task.deadline) > new Date())
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    } else {
      tasks = senderTasks.slice(0, 10);
    }

    if (!tasks || tasks.length === 0) {
      await sock.sendMessage(from, {
        text: `📭 *Tidak ada tugas yang ditemukan*${filter ? ` untuk filter "${filter}"` : ''}\n\nGunakan .upload untuk menambah tugas.`
      });
      return;
    }

    await sendTaskList(sock, from, tasks, filter);
    log.command(from.split('@')[0], 'listtugas', tasks.length);

  } catch (error) {
    log.error(`List tugas error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal mengambil daftar tugas:\n${error.message}`
    });
  }
};

const handleTugasDetail = async (sock, from, taskId) => {
  try {
    if (!taskId) {
      await sock.sendMessage(from, {
        text: '❌ *Format salah!*\n\nGunakan: .tugas [ID_TUGAS]\nContoh: .tugas ABC123\n\nLihat ID di .listtugas'
      });
      return;
    }

    const task = await schoolDb.getTaskById(taskId, from);

    if (!task) {
      await sock.sendMessage(from, {
        text: `❌ *Tugas tidak ditemukan!*\n\nID "${taskId}" tidak ditemukan atau bukan milik Anda.\nGunakan .listtugas untuk melihat ID yang valid.`
      });
      return;
    }

    await sendTaskDetail(sock, from, task);

    // ✅ KIRIM MEDIA JIKA ADA
    if (task.fileInfo && task.fileInfo.filePath) {
      try {
        await fs.access(task.fileInfo.filePath);
        await sendMediaFile(sock, from, task);
      } catch (error) {
        log.warn(`File not found: ${task.fileInfo.filePath}`);
        await sock.sendMessage(from, {
          text: '⚠️ File media tidak ditemukan di server.'
        });
      }
    }

  } catch (error) {
    log.error(`Tugas detail error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal mengambil detail tugas:\n${error.message}`
    });
  }
};

const handleDeleteTugas = async (sock, from, taskId) => {
  try {
    if (!taskId) {
      await sock.sendMessage(from, {
        text: '❌ *Format salah!*\n\nGunakan: .deletetugas [ID_TUGAS]\nContoh: .deletetugas ABC123\n\nLihat ID di .listtugas'
      });
      return;
    }

    const task = await schoolDb.getTaskById(taskId, from);

    if (!task) {
      await sock.sendMessage(from, {
        text: `❌ *Tugas tidak ditemukan!*\n\nID "${taskId}" tidak ditemukan atau bukan milik Anda.\nHanya pemilik yang bisa menghapus tugas.`
      });
      return;
    }

    // ✅ HAPUS FILE JIKA ADA
    if (task.fileInfo && task.fileInfo.filePath) {
      try {
        await fs.unlink(task.fileInfo.filePath);
        log.debug(`Deleted file: ${task.fileInfo.filePath}`);
      } catch (error) {
        log.warn(`Failed to delete file: ${error.message}`);
      }
    }

    // ✅ HAPUS DARI DATABASE
    const success = await schoolDb.deleteTask(taskId, from);

    if (success) {
      await sock.sendMessage(from, {
        text: `✅ *TUGAS BERHASIL DIHAPUS!*\n\n📋 ID: ${taskId}\n📝 Deskripsi: ${task.description}\n\nTugas telah dihapus permanen dari sistem.`
      });
      log.command(from.split('@')[0], 'deletetugas', taskId);
    } else {
      throw new Error('Gagal menghapus tugas dari database');
    }

  } catch (error) {
    log.error(`Delete tugas error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal menghapus tugas:\n${error.message}`
    });
  }
};

const sendTaskList = async (sock, from, tasks, filter) => {
  let message = `📚 *DAFTAR TUGAS${filter ? ` (${filter.toUpperCase()})` : ''}*\n\n`;
  
  tasks.forEach((task, index) => {
    const date = new Date(task.timestamp).toLocaleDateString('id-ID');
    const desc = task.description ? 
      (task.description.length > 25 ? task.description.substring(0, 25) + '...' : task.description) 
      : '-';
    
    message += `${index + 1}. 🆔 *${task.id}*\n`;
    message += `   📝 ${desc}\n`;
    message += `   📅 ${date}\n`;
    
    if (task.subject && task.subject !== 'Umum') {
      message += `   📚 ${task.subject}\n`;
    }
    
    if (task.deadline) {
      const deadlineStr = new Date(task.deadline).toLocaleDateString('id-ID');
      const today = new Date();
      const daysLeft = Math.ceil((new Date(task.deadline) - today) / (1000 * 60 * 60 * 24));
      const status = getDeadlineStatus(daysLeft);
      message += `   ⏰ ${deadlineStr} ${status}\n`;
    }
    
    if (task.fileInfo && task.fileInfo.fileName) {
      message += `   📎 ${task.fileInfo.fileName}\n`;
    }
    
    message += `\n`;
  });

  message += `📊 *Total: ${tasks.length} tugas*\n\n`;
  message += `🔍 *Perintah:*\n`;
  message += `.tugas [ID] - Lihat detail\n`;
  message += `.deletetugas [ID] - Hapus tugas\n`;
  message += `💡 *Contoh:* .tugas ${tasks[0].id}`;

  await sock.sendMessage(from, { text: message });
};

const sendTaskDetail = async (sock, from, task) => {
  let detailMessage = `📋 *DETAIL TUGAS LENGKAP*\n\n`;
  
  detailMessage += `🆔 *ID Tugas:* ${task.id}\n`;
  detailMessage += `📝 *Deskripsi:* ${task.description || '-'}\n`;
  detailMessage += `📚 *Mata Pelajaran:* ${task.subject || 'Umum'}\n`;
  detailMessage += `📂 *Tipe:* ${task.type}\n`;
  detailMessage += `👤 *Diupload oleh:* ${task.sender.split('@')[0]}\n`;
  detailMessage += `📅 *Tanggal Upload:* ${new Date(task.timestamp).toLocaleString('id-ID')}\n`;
  
  if (task.deadline) {
    const deadlineStr = new Date(task.deadline).toLocaleDateString('id-ID');
    const today = new Date();
    const daysLeft = Math.ceil((new Date(task.deadline) - today) / (1000 * 60 * 60 * 24));
    const status = getDeadlineStatus(daysLeft);
    
    detailMessage += `⏰ *Deadline:* ${deadlineStr}\n`;
    detailMessage += `📅 *Sisa Waktu:* ${daysLeft} hari ${status}\n`;
  }

  if (task.fileInfo && task.fileInfo.fileName) {
    detailMessage += `\n📎 *File Terlampir:*\n`;
    detailMessage += `   📁 Nama: ${task.fileInfo.fileName}\n`;
    detailMessage += `   💾 Ukuran: ${formatBytes(task.fileInfo.fileSize)}\n`;
    detailMessage += `   📄 Tipe: ${task.fileInfo.mimeType}\n`;
  }

  detailMessage += `\n⚡ *Status:* ${getTaskStatus(task)}`;
  detailMessage += `\n\n💡 *Actions:*\n`;
  detailMessage += `• .listtugas - Kembali ke daftar\n`;
  detailMessage += `• .deletetugas ${task.id} - Hapus tugas ini\n`;
  detailMessage += `• .upload - Tambah tugas baru`;

  await sock.sendMessage(from, { text: detailMessage });
  log.success(`Task detail sent for ID: ${task.id}`);
};

const sendMediaFile = async (sock, from, task) => {
  const { filePath, mimeType, fileName } = task.fileInfo;
  
  try {
    if (task.type === 'image') {
      await sock.sendMessage(from, {
        image: { url: filePath },
        caption: `📷 Gambar untuk tugas: ${task.description.substring(0, 50)}...`
      });
    } else if (task.type === 'video') {
      await sock.sendMessage(from, {
        video: { url: filePath },
        caption: `🎥 Video untuk tugas: ${task.description.substring(0, 50)}...`
      });
    } else if (task.type === 'audio') {
      await sock.sendMessage(from, {
        audio: { url: filePath },
        mimetype: mimeType
      });
    } else if (task.type === 'document') {
      await sock.sendMessage(from, {
        document: { url: filePath },
        fileName: fileName,
        mimetype: mimeType,
        caption: `📄 File untuk tugas: ${task.description.substring(0, 50)}...`
      });
    }
  } catch (error) {
    log.error(`Failed to send media: ${error.message}`);
    throw new Error('Gagal mengirim file media');
  }
};

const getDeadlineStatus = (daysLeft) => {
  if (daysLeft < 0) return '❌ TERLAMBAT';
  if (daysLeft === 0) return '⚠️ HARI INI';
  if (daysLeft === 1) return '🚨 BESOK';
  if (daysLeft <= 3) return '🔥 MENDESAK';
  if (daysLeft <= 7) return '📝 PERLU DIPRIORITASKAN';
  return '✅ MASIH WAKTU';
};

const getTaskStatus = (task) => {
  if (task.deadline) {
    const daysLeft = calculateDaysLeft(task.deadline);
    return getDeadlineStatus(daysLeft);
  }
  return '✅ AKTIF';
};

const calculateDaysLeft = (deadline) => {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const timeDiff = deadlineDate - now;
  const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
  return daysLeft;
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

module.exports = {
  handleListTugas,
  handleTugasDetail,
  handleDeleteTugas
};