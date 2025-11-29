// school/handlers/uploadHandler.js - UPLOAD HANDLER
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { log } = require('../../utils/logger');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const schoolDb = require('../database/schoolDatabase');
const { extractDeadline, removeDeadlineFromText, extractSubject, getFileExtension, getMimeType } = require('../utils/schoolUtils');

const UPLOAD_DIR = path.join(process.cwd(), 'school', 'uploads');

const SUPPORTED_MEDIA_TYPES = {
  imageMessage: 'image',
  videoMessage: 'video', 
  audioMessage: 'audio',
  documentMessage: 'document',
  stickerMessage: 'sticker'
};

const ensureUploadDir = async () => {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    log.system(`Created upload directory: ${UPLOAD_DIR}`);
  }
};

const generateShortId = () => {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
};

const handleUpload = async (sock, from, msg, text) => {
  try {
    await ensureUploadDir();
    
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const hasMedia = quoted && SUPPORTED_MEDIA_TYPES[Object.keys(quoted)[0]];
    const directMedia = msg.message && SUPPORTED_MEDIA_TYPES[Object.keys(msg.message)[0]];

    // ✅ ALLOW TEXT-ONLY UPLOADS NOW!
    if (!text && !hasMedia && !directMedia) {
      await showUploadHelp(sock, from);
      return;
    }

    await sock.sendMessage(from, {
      react: { text: '⏳', key: msg.key }
    });

    const shortId = generateShortId();
    
    // ✅ IMPROVED DEADLINE EXTRACTION
    const deadline = extractDeadline(text);
    const cleanText = removeDeadlineFromText(text);
    
    let uploadData = {
      id: shortId,
      sender: from,
      timestamp: new Date(),
      type: 'text',
      category: 'tugas',
      description: cleanText || 'Tugas tanpa deskripsi',
      fileInfo: {},
      subject: extractSubject(cleanText),
      deadline: deadline
    };

    if (hasMedia || directMedia) {
      await processMediaUpload(sock, from, msg, uploadData, hasMedia, directMedia);
    }

    // ✅ VALIDASI DEADLINE
    if (deadline) {
      const daysLeft = calculateDaysLeft(deadline);
      if (daysLeft < 0) {
        throw new Error('Deadline tidak boleh di masa lalu!');
      }
      if (daysLeft > 365) {
        throw new Error('Deadline maksimal 1 tahun dari sekarang!');
      }
    }

    // ✅ SIMPAN KE SCHOOL DATABASE (BUKAN UTILS/DATABASE!)
    const success = await schoolDb.addTask(uploadData);
    
    if (!success) {
      throw new Error('Gagal menyimpan ke database');
    }

    // ✅ TAMBAH REMINDER JIKA ADA DEADLINE
    if (deadline) {
      const reminderData = {
        taskId: shortId,
        taskDescription: uploadData.description,
        deadline: deadline,
        sender: from,
        subject: uploadData.subject,
        sent: false
      };
      await schoolDb.addReminder(reminderData);
    }

    let responseMessage = `✅ *TUGAS BERHASIL DIUPLOAD!*\n\n📋 *ID Tugas:* ${uploadData.id}\n📝 *Deskripsi:* ${uploadData.description}\n📚 *Mata Pelajaran:* ${uploadData.subject || 'Umum'}\n📅 *Tanggal Upload:* ${uploadData.timestamp.toLocaleDateString('id-ID')}`;

    if (deadline) {
      const daysLeft = calculateDaysLeft(deadline);
      const deadlineStr = new Date(deadline).toLocaleDateString('id-ID');
      responseMessage += `\n⏰ *Deadline:* ${deadlineStr} (${daysLeft} hari lagi)`;
    }

    if (uploadData.fileInfo.fileName) {
      responseMessage += `\n📎 *File:* ${uploadData.fileInfo.fileName}`;
    }

    responseMessage += `\n\n💡 *Perintah lanjutan:*\n.tugas ${uploadData.id} - Lihat detail\n.deletetugas ${uploadData.id} - Hapus tugas`;

    await sock.sendMessage(from, { text: responseMessage });

    log.school.upload(shortId, from, uploadData.description);

  } catch (error) {
    log.error(`Upload error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ *Upload Gagal!*\n\nError: ${error.message}`
    });
  } finally {
    try {
      await sock.sendMessage(from, {
        react: { text: '', key: msg.key }
      });
    } catch (e) {
      log.debug('Failed to clear reaction');
    }
  }
};

const processMediaUpload = async (sock, from, msg, uploadData, hasMedia, directMedia) => {
  try {
    let mediaBuffer;
    let mediaType;
    let fileName;
    let fileSize;

    if (hasMedia) {
      const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const mediaKey = Object.keys(quoted)[0];
      mediaType = SUPPORTED_MEDIA_TYPES[mediaKey];
      
      mediaBuffer = await downloadMediaMessage(
        {
          key: { 
            remoteJid: from, 
            id: msg.message.extendedTextMessage.contextInfo.stanzaId 
          },
          message: quoted
        },
        'buffer',
        {}
      );

      const mediaInfo = quoted[mediaKey];
      fileName = mediaInfo.fileName || `file_${Date.now()}`;
      fileSize = mediaInfo.fileLength || mediaBuffer.length;

    } else if (directMedia) {
      const mediaKey = Object.keys(msg.message)[0];
      mediaType = SUPPORTED_MEDIA_TYPES[mediaKey];
      
      mediaBuffer = await downloadMediaMessage(msg, 'buffer', {});

      const mediaInfo = msg.message[mediaKey];
      fileName = mediaInfo.fileName || `file_${Date.now()}`;
      fileSize = mediaInfo.fileLength || mediaBuffer.length;
    }

    if (!mediaBuffer || mediaBuffer.length === 0) {
      throw new Error('Gagal mendownload file media');
    }

    if (fileSize > 50 * 1024 * 1024) {
      throw new Error('File terlalu besar (maksimal 50MB)');
    }

    const fileExt = getFileExtension(fileName, mediaType);
    const safeFileName = `${uploadData.id}.${fileExt}`;
    const filePath = path.join(UPLOAD_DIR, safeFileName);

    await fs.writeFile(filePath, mediaBuffer);

    uploadData.type = mediaType;
    uploadData.fileInfo = {
      fileName: fileName,
      filePath: filePath,
      fileSize: fileSize,
      fileExt: fileExt,
      mimeType: getMimeType(fileExt)
    };

    log.success(`Media saved: ${safeFileName}`);

  } catch (error) {
    log.error(`Media processing error: ${error.message}`);
    throw new Error(`Gagal memproses media: ${error.message}`);
  }
};

const calculateDaysLeft = (deadline) => {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const timeDiff = deadlineDate - now;
  const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
  return daysLeft;
};

const showUploadHelp = async (sock, from) => {
  const helpText = 
`📤 *CARA UPLOAD TUGAS*

*📝 Format Upload:*
.upload [deskripsi] deadline [tanggal]

*🎯 Contoh:*
.upload Tugas Matematika bab 3 deadline 25/12/2024
.upload Essay Bahasa Indonesia kumpul 20/12/2024
.upload Laporan Praktikum Fisika

*📎 Upload dengan File:*
- Kirim file/gambar dengan caption: .upload [deskripsi]
- Atau reply file dengan: .upload [deskripsi]

*📅 Format Tanggal:*
- DD/MM/YYYY (25/12/2024)
- DD-MM-YYYY (25-12-2024)
- besok, lusa, senin, selasa, dll.

*🔔 Fitur Otomatis:*
- Auto-detection mata pelajaran
- Reminder 1 & 2 hari sebelum deadline
- Penyimpanan file terlampir

*💡 Tips:* Gunakan deadline agar dapat reminder otomatis!`;

  await sock.sendMessage(from, { text: helpText });
};

module.exports = {
  handleUpload
};