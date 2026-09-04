// commands/system/status.js - SYSTEM STATUS COMMAND
const os = require('os');
const config = require('../../config/config');
const { UI, formatBytes, formatUptime } = require('../../ui/designSystem');

module.exports = {
  name: 'status',
  aliases: ['statsystem', 'info'],
  description: 'Menampilkan status performa dan informasi sistem',
  category: 'system',
  permission: 'USER',
  execute: async (sock, { from, msg }) => {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const uptimeStr = formatUptime(process.uptime());

    const body = `╭━━━━『 *SYSTEM OBSERVABILITY* 』━━━━╮\n` +
                 `│\n` +
                 `│ 🤖 *Bot:* ${config.name} v${config.version}\n` +
                 `│ ⏱️ *Uptime:* ${uptimeStr}\n` +
                 `│ 💻 *Platform:* ${os.platform()} (${os.arch()})\n` +
                 `│ 🟢 *Node.js:* ${process.version}\n` +
                 `│\n` +
                 `│ 💾 *Memory:* ${formatBytes(memUsage.heapUsed)} / ${formatBytes(memUsage.heapTotal)}\n` +
                 `│ 📊 *System Free:* ${formatBytes(os.freemem())} / ${formatBytes(os.totalmem())}\n` +
                 `│ ⚡ *CPU Cores:* ${os.cpus().length} Cores | Load: ${os.loadavg().map(l => l.toFixed(2)).join(', ')}\n` +
                 `│\n` +
                 `│ 📱 *Connection:* Baileys Engine (@whiskeysockets/baileys)\n` +
                 `│ 🟢 *Status:* Connected & Operational\n` +
                 `╰━━━━━━━━━━━━━━━━━━━╯`;

    await UI.sendButtons(
      sock,
      from,
      {
        title: '📊 STATUS SISTEM',
        body,
        footer: 'System running optimally',
        buttons: [
          { id: '.ping', text: '🏓 Check Ping' },
          { id: '.menu', text: '🏠 Main Menu' }
        ]
      },
      { quoted: msg }
    );
  }
};
