// commands/broadcast/saveall.js - EXPORT ALL RESPONDERS & CLEAR RESPONSES DB
const fs = require('fs');
const path = require('path');
const { SystemRepository } = require('../../database/repository');
const { createVCardFromResponses } = require('../../utils/fileManager');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'saveall',
  aliases: [],
  description: 'Export seluruh kontak responders ke VCF dan bersihkan database respon',
  category: 'broadcast',
  permission: 'ADMIN',
  execute: async (sock, { from, msg }) => {
    const db = SystemRepository.getDb();
    const responses = db.responses || [];

    if (responses.length === 0) {
      return UI.sendInfo(sock, from, 'Database Kosong', 'Tidak ada data respon kontak yang tersimpan.', msg);
    }

    const vcfContent = createVCardFromResponses(responses);
    const fileName = `all_responders_${Date.now()}.vcf`;
    const filePath = path.join(process.cwd(), 'data', fileName);

    fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
    fs.writeFileSync(filePath, vcfContent.trim());

    db.responses = [];
    SystemRepository.saveDb(db);

    await sock.sendMessage(
      from,
      {
        document: fs.readFileSync(filePath),
        fileName,
        mimetype: 'text/vcard',
        caption: `✅ *EXPORT ALL COMPLETE!*\n\n` +
                 `👥 Total Responders: ${responses.length}\n` +
                 `📁 File: ${fileName}\n` +
                 `🗑️ Database Respon: Cleared & Reset`
      },
      { quoted: msg }
    );

    setTimeout(() => {
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }, 30000);
  }
};
