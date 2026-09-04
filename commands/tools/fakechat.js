// commands/tools/fakechat.js - FAKE IPHONE CHAT MAKER COMMAND
const ImageService = require('../../services/media/imageService');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'iqc',
  aliases: ['fakeiphonechat', 'fakechat'],
  description: 'Membuat screenshot percakapan iPhone bergaya realistis',
  category: 'tools',
  permission: 'USER',
  execute: async (sock, { from, args, msg }) => {
    const text = (args || '').trim();

    if (!text) {
      return UI.sendInfo(
        sock,
        from,
        'Fake iPhone Chat Maker',
        '📱 *FAKE IPHONE CHAT*\n\n' +
        'Gunakan: *.iqc [teks percakapan]*\n\n' +
        'Contoh:\n.iqc Halo! Apa kabar hari ini? 🌟',
        msg
      );
    }

    await UI.react(sock, from, msg.key, '⏳');

    try {
      const chatData = await ImageService.createFakeIphoneChat(text);
      await UI.clearReact(sock, from, msg.key);

      await sock.sendMessage(
        from,
        {
          image: { url: chatData.imageUrl },
          caption: `✨ *iPhone Chat berhasil dibuat!*\n\n` +
                   `💬 Teks: ${text}\n` +
                   `📶 Carrier: ${chatData.carrier}\n` +
                   `🔋 Battery: ${chatData.battery}%\n` +
                   `⏰ Time: ${chatData.time}`
        },
        { quoted: msg }
      );
    } catch (error) {
      await UI.clearReact(sock, from, msg.key);
      await UI.sendError(sock, from, 'Gagal Fake Chat', error.message, msg);
    }
  }
};
