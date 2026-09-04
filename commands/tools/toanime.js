// commands/tools/toanime.js - IMAGE TO ANIME CONVERTER COMMAND
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const ImageService = require('../../services/media/imageService');
const { UI } = require('../../ui/designSystem');
const { log } = require('../../utils/logger');

module.exports = {
  name: 'toanime',
  aliases: ['anime'],
  description: 'Mengubah foto manusia/pemandangan biasa menjadi gaya anime',
  category: 'tools',
  permission: 'USER',
  execute: async (sock, { from, args, msg }) => {
    let imageUrl = (args || '').trim();
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const hasQuotedImage = quoted?.imageMessage;
    const directImage = msg.message?.imageMessage;

    if (!imageUrl && !hasQuotedImage && !directImage) {
      return UI.sendInfo(
        sock,
        from,
        'Cara Pakai Image to Anime',
        '🎨 *IMAGE TO ANIME CONVERTER*\n\n' +
        '1. *Reply gambar* dengan caption *.toanime*\n' +
        '2. Kirim gambar langsung dengan caption *.toanime*\n' +
        '3. Atau ketik: *.toanime [URL_GAMBAR]*',
        msg
      );
    }

    await UI.react(sock, from, msg.key, '⏳');

    try {
      if (hasQuotedImage || directImage) {
        let buffer;
        if (hasQuotedImage) {
          buffer = await downloadMediaMessage(
            {
              key: { remoteJid: from, id: msg.message.extendedTextMessage.contextInfo.stanzaId },
              message: quoted
            },
            'buffer',
            {}
          );
        } else {
          buffer = await downloadMediaMessage(msg, 'buffer', {});
        }

        if (!buffer || buffer.length === 0) {
          throw new Error('Buffer gambar kosong.');
        }

        imageUrl = await ImageService.uploadImageBuffer(buffer);
      }

      const result = await ImageService.convertToAnime(imageUrl);
      await UI.clearReact(sock, from, msg.key);

      await sock.sendMessage(
        from,
        {
          image: result.buffer,
          caption: `🎨 *BERHASIL CONVERT TO ANIME!* ✨\n\nSize: ${(result.buffer.length / 1024).toFixed(2)} KB`
        },
        { quoted: msg }
      );
    } catch (error) {
      await UI.clearReact(sock, from, msg.key);
      await UI.sendError(sock, from, 'Gagal Convert Anime', error.message, msg);
    }
  }
};
