// commands/system/ping.js - PING RESPONSE TEST
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'ping',
  aliases: ['p'],
  description: 'Menguji waktu respon bot',
  category: 'system',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const start = Date.now();
    await UI.react(sock, from, msg.key, '🏓');
    const end = Date.now();
    const duration = end - start;

    let quality = '🚀 Excellent';
    if (duration > 1500) quality = '🐌 Slow';
    else if (duration > 800) quality = '⚠️ Moderate';

    await UI.sendSuccess(
      sock,
      from,
      'PONG!',
      `⏱️ *Response Time:* ${duration} ms\n📶 *Kualitas Koneksi:* ${quality}`,
      msg
    );
  }
};
