// commands/school/upload.js - TASK UPLOAD COMMAND WITH MEDIA & DEADLINE SUPPORT
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const config = require('../../config/config');
const { SchoolRepository } = require('../../database/repository');
const { extractDeadline, removeDeadlineFromText, extractSubject, getFileExtension, getMimeType } = require('../../school/utils/schoolUtils');
const { UI } = require('../../ui/designSystem');
const { log } = require('../../utils/logger');

const SUPPORTED_MEDIA = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  documentMessage: 'document',
  stickerMessage: 'sticker'
};

const generateShortId = () => crypto.randomBytes(3).toString('hex').toUpperCase();

module.exports = {
  name: 'upload',
  aliases: [],
  description: 'Upload tugas sekolah beserta deadline dan media pendukung',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, body, msg, args }) => {
    const text = args || '';
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const hasQuotedMedia = quoted && SUPPORTED_MEDIA[Object.keys(quoted)[0]];
    const directMediaKey = msg.message ? Object.keys(msg.message).find(k => SUPPORTED_MEDIA[k]) : null;

    if (!text && !hasQuotedMedia && !directMediaKey) {
      return UI.sendInfo(
        sock,
        from,
        'Cara Upload Tugas',
        `📤 *FORMAT UPLOAD TUGAS:*\n\n` +
        `• *.upload [deskripsi] deadline [tanggal]*\n\n` +
        `📝 *Contoh:* \n.upload Tugas Matematika bab 3 deadline 25/12/2026\n.upload Essay Bahasa Indonesia deadline besok\n\n` +
        `📎 *Dengan Gambar/File:* Kirim gambar/file dengan caption *.upload [deskripsi]* atau reply file dengan *.upload [deskripsi]*`,
        msg
      );
    }

    await UI.react(sock, from, msg.key, '⏳');

    const shortId = generateShortId();
    const deadline = extractDeadline(text);
    const cleanText = removeDeadlineFromText(text);

    let taskData = {
      id: shortId,
      sender: from,
      timestamp: new Date().toISOString(),
      type: 'text',
      category: 'tugas',
      description: cleanText || 'Tugas tanpa deskripsi',
      fileInfo: {},
      subject: extractSubject(cleanText),
      deadline: deadline ? deadline.toISOString() : null
    };

    // Process media if present
    if (hasQuotedMedia || directMediaKey) {
      try {
        let mediaBuffer, mediaType, fileName, fileSize;
        
        if (hasQuotedMedia) {
          const mediaKey = Object.keys(quoted)[0];
          mediaType = SUPPORTED_MEDIA[mediaKey];
          mediaBuffer = await downloadMediaMessage(
            {
              key: { remoteJid: from, id: msg.message.extendedTextMessage.contextInfo.stanzaId },
              message: quoted
            },
            'buffer',
            {}
          );
          fileName = quoted[mediaKey].fileName || `file_${Date.now()}`;
          fileSize = quoted[mediaKey].fileLength || mediaBuffer.length;
        } else {
          mediaType = SUPPORTED_MEDIA[directMediaKey];
          mediaBuffer = await downloadMediaMessage(msg, 'buffer', {});
          fileName = msg.message[directMediaKey].fileName || `file_${Date.now()}`;
          fileSize = msg.message[directMediaKey].fileLength || mediaBuffer.length;
        }

        if (!mediaBuffer || mediaBuffer.length === 0) {
          throw new Error('Buffer file media kosong.');
        }

        if (fileSize > config.school.maxFileSize) {
          throw new Error('Ukuran file melebihi batas 50MB.');
        }

        await fs.mkdir(config.school.uploadDir, { recursive: true });
        const fileExt = getFileExtension(fileName, mediaType);
        const safeFileName = `${shortId}.${fileExt}`;
        const filePath = path.join(config.school.uploadDir, safeFileName);

        await fs.writeFile(filePath, mediaBuffer);

        taskData.type = mediaType;
        taskData.fileInfo = {
          fileName,
          filePath,
          fileSize,
          fileExt,
          mimeType: getMimeType(fileExt)
        };
      } catch (err) {
        log.error(`Upload media error: ${err.message}`);
        await UI.clearReact(sock, from, msg.key);
        return UI.sendError(sock, from, 'Gagal Mengolah Media', err.message, msg);
      }
    }

    // Save task to SchoolRepository
    const tasks = SchoolRepository.getTasks();
    tasks.push(taskData);
    SchoolRepository.saveTasks(tasks);

    // Save reminder if deadline present
    if (deadline) {
      const reminders = SchoolRepository.getReminders();
      reminders.push({
        taskId: shortId,
        taskDescription: taskData.description,
        deadline: deadline.toISOString(),
        sender: from,
        subject: taskData.subject,
        sent: false,
        createdAt: new Date().toISOString()
      });
      SchoolRepository.saveReminders(reminders);
    }

    await UI.clearReact(sock, from, msg.key);

    let messageBody = `📋 *ID Tugas:* ${taskData.id}\n` +
                      `📝 *Deskripsi:* ${taskData.description}\n` +
                      `📚 *Mata Pelajaran:* ${taskData.subject}\n` +
                      `📅 *Tanggal Upload:* ${new Date(taskData.timestamp).toLocaleDateString('id-ID')}\n`;

    if (deadline) {
      const daysLeft = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
      messageBody += `⏰ *Deadline:* ${new Date(deadline).toLocaleDateString('id-ID')} (${daysLeft} hari lagi)\n`;
    }

    if (taskData.fileInfo.fileName) {
      messageBody += `📎 *File:* ${taskData.fileInfo.fileName}\n`;
    }

    await UI.sendButtons(
      sock,
      from,
      {
        title: '✅ TUGAS BERHASIL DIUPLOAD',
        body: messageBody,
        footer: 'Ketik .tugas [ID] untuk detail',
        buttons: [
          { id: `.tugas ${shortId}`, text: '🔍 Detail Tugas' },
          { id: '.listtugas', text: '📋 Daftar Tugas' }
        ]
      },
      { quoted: msg }
    );
  }
};
