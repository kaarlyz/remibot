// commands/broadcast/bcexport.js - EXPORT BROADCAST RESPONDERS VCF
const fs = require('fs');
const path = require('path');
const { SystemRepository } = require('../../database/repository');
const { createVCardFromResponses } = require('../../utils/fileManager');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'bcexport',
  aliases: [],
  description: 'Export kontak penjawab broadcast (responders) ke file VCF Contacts',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, args, msg }) => {
    const sessionId = (args || '').trim();
    if (!sessionId) {
      return UI.sendWarning(sock, from, 'Format Salah', 'Gunakan: *.bcexport SESSION_ID*\nLihat ID di *.bclist*', msg);
    }

    const responses = SystemRepository.getResponsesBySession(sessionId);
    if (responses.length === 0) {
      return UI.sendInfo(sock, from, 'Tidak Ada Responses', `Belum ada respon kontak yang tercatat untuk session *${sessionId}*.`, msg);
    }

    const vcfContent = createVCardFromResponses(responses);
    const fileName = `responders_${sessionId}_${Date.now()}.vcf`;
    const filePath = path.join(process.cwd(), 'data', fileName);

    fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
    fs.writeFileSync(filePath, vcfContent.trim());

    await sock.sendMessage(
      from,
      {
        document: fs.readFileSync(filePath),
        fileName,
        mimetype: 'text/vcard',
        caption: `✅ *EXPORT KONTAK BERHASIL!*\n\n` +
                 `📊 Session: ${sessionId}\n` +
                 `👥 Total Responders: ${responses.length}\n` +
                 `📁 File: ${fileName}\n\n` +
                 `📲 *Cara Import:*\n1. Unduh file VCF ini\n2. Buka Contacts / Kontak HP\n3. Pilih Import from storage`
      },
      { quoted: msg }
    );

    // Auto cleanup after 30 seconds
    setTimeout(() => {
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }, 30000);
  }
};
