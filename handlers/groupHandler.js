const fs = require('fs');
const { loadDatabase, getResponsesBySession, clearDatabase, resetSentMembers, loadSentMembers } = require('../utils/database');
const { createVCardFromResponses, backupDatabase, initializeFiles } = require('../utils/fileManager');
const { log } = require('../utils/logger');
const { getGroupInfo, sleep } = require('../utils/helpers'); // ✅ Import yang diperlukan
const CONFIG = require('../config/config');

const handleListGroups = async (sock, from) => {
  try {
    const groups = await sock.groupFetchAllParticipating();
    const groupList = Object.values(groups);

    if (groupList.length === 0) {
      await sock.sendMessage(from, {
        text: '❌ *Tidak ada grup yang ditemukan!*\n\nBot belum bergabung ke grup manapun.'
      });
      return;
    }

    await sock.sendMessage(from, {
      text: `📊 *Memuat daftar ${groupList.length} grup...*`
    });

    let response = `╭━━━━『 *DAFTAR GRUP* 』━━━━╮\n\n`;
    response += `📈 Total Grup: *${groupList.length}*\n\n`;

    for (let i = 0; i < groupList.length; i++) {
      const group = groupList[i];
      const info = await getGroupInfo(sock, group.id);

      if (info) {
        response += `━━━━━━━━━━━━━━━━━━\n`;
        response += `*${i + 1}. ${info.nama}*\n\n`;
        response += `🆔 *ID:* ${info.id}\n`;
        response += `🔗 *Invite:* ${info.inviteLink}\n`;
        response += `👥 *Members:* ${info.jumlahMember} | *Admins:* ${info.jumlahAdmin}\n`;
        response += `📅 *Dibuat:* ${info.dibuat}\n`;
        
        if (info.deskripsi && info.deskripsi !== 'No description') {
          response += `📝 *Deskripsi:* ${info.deskripsi.substring(0, 100)}${info.deskripsi.length > 100 ? '...' : ''}\n`;
        }
        response += `\n`;
      }

      // Progress update every 5 groups
      if ((i + 1) % 5 === 0) {
        await sock.sendMessage(from, {
          text: `⏳ Memproses... (${i + 1}/${groupList.length} grup)`
        });
      }

      await sleep(500); // Reduce rate limiting
    }

    response += `╰━━━━━━━━━━━━━━━━━━━╯\n\n`;
    response += `💡 *Tips:* Salin ID grup untuk digunakan di command .bc\n`;
    response += `📋 Contoh: .bc|${groupList[0]?.id}|Pesan|{smart}`;

    await sock.sendMessage(from, { text: response });
    log.success(`Group list sent: ${groupList.length} groups`);

  } catch (error) {
    log.error(`List groups error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal memuat daftar grup:\n${error.message}`
    });
  }
};

const handleBroadcastList = async (sock, from) => {
  try {
    const db = loadDatabase();
    const broadcasts = Object.entries(db.broadcasts);

    if (broadcasts.length === 0) {
      await sock.sendMessage(from, {
        text: '📭 *Tidak ada riwayat broadcast!*\n\nMulai broadcast pertama dengan command:\n.bc|ID_GRUP|Pesan|Delay'
      });
      return;
    }

    let response = `╭━━━━『 *RIWAYAT BROADCAST* 』━━━━╮\n\n`;
    response += `📊 Total Session: *${broadcasts.length}*\n\n`;

    // Sort by timestamp (newest first)
    const sortedBroadcasts = broadcasts.sort(([,a], [,b]) => b.timestamp - a.timestamp);

    sortedBroadcasts.forEach(([sessionId, data], index) => {
      const responses = getResponsesBySession(sessionId);
      const date = new Date(data.timestamp).toLocaleString('id-ID');
      const status = data.active ? '🟢 Active' : data.paused ? '⏸️ Paused' : '✅ Completed';

      response += `━━━━━━━━━━━━━━━━━━\n`;
      response += `*${index + 1}. ${data.groupName}*\n\n`;
      response += `🆔 ${sessionId}\n`;
      response += `📅 ${date}\n`;
      response += `📈 Status: ${status}\n`;
      response += `💌 Responses: ${responses.length} contacts\n`;
      
      if (data.stats) {
        response += `📤 Stats: ✓${data.stats.success || 0} ✗${data.stats.failed || 0} ⏭️${data.stats.skipped || 0}\n`;
      }
      
      response += `\n`;
    });

    response += `╰━━━━━━━━━━━━━━━━━━━╯\n\n`;
    response += `💡 Gunakan: .bcexport SESSION_ID\n`;
    response += `Untuk export kontak responders ke VCF`;

    await sock.sendMessage(from, { text: response });
    log.success('Broadcast history sent');

  } catch (error) {
    log.error(`Broadcast list error: ${error.message}`);
    await sock.sendMessage(from, {
      text: '❌ Gagal memuat riwayat broadcast.'
    });
  }
};

const handleBroadcastExport = async (sock, from, sessionId) => {
  try {
    if (!sessionId) {
      await sock.sendMessage(from, {
        text: '❌ *Session ID diperlukan!*\n\n' +
              'Usage: .bcexport SESSION_ID\n\n' +
              'Contoh: .bcexport BC_1732847392847\n\n' +
              'Dapatkan Session ID dari: .bclist'
      });
      return;
    }

    const responses = getResponsesBySession(sessionId);

    if (responses.length === 0) {
      await sock.sendMessage(from, {
        text: `❌ *Tidak ada responses untuk session:* ${sessionId}\n\n` +
              'Pastikan session ID benar dan ada responses yang tercatat.'
      });
      return;
    }

    await sock.sendMessage(from, {
      text: `📊 *Membuat file VCF...*\n\n` +
            `Ditemukan: ${responses.length} responders\n` +
            `Session: ${sessionId}\n\n` +
            `_Processing..._`
    });

    const vcfContent = createVCardFromResponses(responses);
    const fileName = `responders_${sessionId}_${Date.now()}.vcf`;
    const filePath = `./data/${fileName}`;

    // Ensure data directory exists
    if (!fs.existsSync('./data')) {
      fs.mkdirSync('./data');
    }

    fs.writeFileSync(filePath, vcfContent.trim());

    await sock.sendMessage(from, {
      document: fs.readFileSync(filePath),
      fileName: fileName,
      mimetype: 'text/vcard',
      caption: `✅ *EXPORT BERHASIL!*\n\n` +
              `📊 Session: ${sessionId}\n` +
              `👥 Total Responders: ${responses.length}\n` +
              `📁 File: ${fileName}\n` +
              `📅 Exported: ${new Date().toLocaleString('id-ID')}\n\n` +
              `📲 *Cara Import:*\n` +
              `1. Download file VCF\n` +
              `2. Buka aplikasi Contacts\n` +
              `3. Pilih Import from storage\n` +
              `4. Pilih file ${fileName}\n` +
              `5. Selesai! ✅`
    });

    log.success(`Exported ${responses.length} responders for session ${sessionId}`);

    // Cleanup after 30 seconds
    setTimeout(() => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          log.debug('Temporary VCF file cleaned up');
        }
      } catch (err) {
        log.debug('Failed to delete temporary VCF file');
      }
    }, 30000);

  } catch (error) {
    log.error(`Export error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal export:\n${error.message}\n\nPastikan session ID valid.`
    });
  }
};

const handleSaveAll = async (sock, from) => {
  try {
    const db = loadDatabase();

    if (db.responses.length === 0) {
      await sock.sendMessage(from, {
        text: '📭 *Tidak ada data responses!*\n\n' +
              'Lakukan broadcast terlebih dahulu dan tunggu responses dari member.'
      });
      return;
    }

    await sock.sendMessage(from, {
      text: `📊 *Mengekspor SEMUA responders...*\n\n` +
            `Total: ${db.responses.length} kontak\n` +
            `Session: ${Object.keys(db.broadcasts).length} broadcast\n\n` +
            `_Creating backup & exporting..._`
    });

    // Create backup before clearing
    const backupFile = backupDatabase();
    
    const vcfContent = createVCardFromResponses(db.responses);
    const fileName = `all_responders_${Date.now()}.vcf`;
    const filePath = `./data/${fileName}`;

    if (!fs.existsSync('./data')) {
      fs.mkdirSync('./data');
    }

    fs.writeFileSync(filePath, vcfContent.trim());

    await sock.sendMessage(from, {
      document: fs.readFileSync(filePath),
      fileName: fileName,
      mimetype: 'text/vcard',
      caption: `✅ *EXPORT ALL COMPLETE!*\n\n` +
              `👥 Total Responders: ${db.responses.length}\n` +
              `📁 File: ${fileName}\n` +
              `💾 Backup: ${backupFile ? 'Created' : 'Failed'}\n` +
              `🗑️ Database: Cleared\n\n` +
              `📲 *Import Instructions:*\n` +
              `• Download VCF file\n` +
              `• Open Contacts app\n` +
              `• Import from storage\n` +
              `• Select this file\n` +
              `• Done! ✨\n\n` +
              `_File akan otomatis terhapus dalam 30 menit_`
    });

    if (clearDatabase()) {
      log.success(`Exported ${db.responses.length} contacts and cleared database`);
    }

    // Cleanup after 30 minutes
    setTimeout(() => {
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          log.debug('Export file cleaned up after 30 minutes');
        }
      } catch (err) {
        log.debug('Failed to delete export file');
      }
    }, 30 * 60 * 1000);

  } catch (error) {
    log.error(`SaveAll error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Export failed:\n${error.message}\n\nCoba lagi nanti.`
    });
  }
};

const handleResetFilter = async (sock, from) => {
  try {
    const sentData = loadSentMembers();
    const count = sentData.members.length;

    if (count === 0) {
      await sock.sendMessage(from, {
        text: '✅ *Filter sudah kosong!*\n\nTidak ada member yang perlu di-reset.'
      });
      return;
    }

    await sock.sendMessage(from, {
      text: `🔄 *Mereset duplicate filter...*\n\nAkan menghapus ${count} members dari sent list.`
    });

    resetSentMembers();

    await sock.sendMessage(from, {
      text: `✅ *FILTER RESET BERHASIL!*\n\n` +
            `🗑️ Dihapus: ${count} members\n` +
            `📊 Status: Semua member dapat menerima broadcast lagi\n` +
            `🛡️ Anti-duplicate: Active\n\n` +
            `_Auto-reset berikutnya dalam 7 hari_`
    });

    log.success(`Filter reset: ${count} members cleared`);

  } catch (error) {
    log.error(`Reset filter error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Gagal reset filter:\n${error.message}`
    });
  }
};

const handleInitFiles = async (sock, from) => {
  try {
    await sock.sendMessage(from, { 
      text: '🛠️ *Initializing system files...*\n\n' +
            'Membuat/memperbaiki file yang diperlukan...'
    });
    
    if (initializeFiles()) {
      await sock.sendMessage(from, { 
        text: '✅ *System files initialized successfully!*\n\n' +
              '📁 File yang dibuat/diperbaiki:\n' +
              '• broadcast_responses.json\n' +
              '• sent_members.json\n' +
              '• /data directory\n\n' +
              '🚀 *System ready for operation!*'
      });
    } else {
      await sock.sendMessage(from, { 
        text: '❌ Gagal initialize files!\n\nPeriksa permissions folder.'
      });
    }
  } catch (error) {
    log.error(`Init files error: ${error.message}`);
    await sock.sendMessage(from, { 
      text: `❌ Init failed:\n${error.message}` 
    });
  }
};

module.exports = {
  handleListGroups,
  handleBroadcastList,
  handleSaveAll,
  handleResetFilter,
  handleBroadcastExport,
  handleInitFiles
};