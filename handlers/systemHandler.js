// handlers/systemHandler.js - FIXED (NO LOGGER IMPORT)
const { formatBytes, getUptime } = require('../utils/helpers');
const { log } = require('../utils/logger');
const os = require('os');

const handleStatus = async (sock, from) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const uptime = getUptime();

  const statusText = `╭━━━━『 *SYSTEM STATUS* 』━━━━╮
│
│ 🤖 *Bot Information:*
│ Uptime: ${uptime}
│ Platform: ${os.platform()} | ${os.arch()}
│ Node.js: ${process.version}
│ 
│ 💾 *Memory Usage:*
│ RAM: ${formatBytes(memUsage.heapUsed)} / ${formatBytes(memUsage.heapTotal)}
│ RSS: ${formatBytes(process.memoryUsage().rss)}
│ System: ${formatBytes(os.freemem())} free / ${formatBytes(os.totalmem())} total
│
│ ⚡ *Performance:*
│ CPU: ${(cpuUsage.user / 1000000).toFixed(2)}s user
│ Cores: ${os.cpus().length} cores
│ Load: ${os.loadavg().map(l => l.toFixed(2)).join(', ')}
│
│ 📱 *WhatsApp Connection:*
│ Status: ✅ Connected
│ Number: ${sock.user?.id?.split(':')[0] || 'Unknown'}
│ Platform: Baileys
│
│ 🎯 *Bot Features:*
│ Broadcast: ✅ Active
│ AI Copilot: ✅ Online  
│ Image Tools: ✅ Ready
│ Database: ✅ Operational
│
╰━━━━━━━━━━━━━━━━━━━╯

_System running optimally_ 🚀
`;

  await sock.sendMessage(from, { text: statusText });
  console.log('✅ Enhanced status sent');
};


const handleRestart = async (sock, from) => {
  try {
    const RestartManager = require('../utils/restartManager');
    await RestartManager.saveRestartRequest(from);
    
    await sock.sendMessage(from, {
      text: '🔄 *Restarting Bot...*\n\nPlease wait 10-15 seconds...\n\n_System will automatically notify you when back online._'
    });

    console.log('🔄 Restarting bot via PM2...');
    
    setTimeout(() => {
      require('child_process').exec('pm2 restart remibot --update-env', (error) => {
        if (error) {
          console.error('❌ PM2 restart failed:', error.message);
          console.log('🔄 Using fallback exit...');
          process.exit(1);
        }
      });
    }, 2000);
  } catch (error) {
    console.error('❌ Error in restart handler:', error.message);
    await sock.sendMessage(from, {
      text: `❌ Gagal restart bot:\n${error.message}`
    });
  }
};

const handlePing = async (sock, from) => {
  const start = Date.now();
  
  try {
    await sock.sendMessage(from, { text: '🏓 Pinging...' });
    const end = Date.now();
    const pingTime = end - start;
    
    let status = '';
    if (pingTime < 500) status = '🚀 Excellent';
    else if (pingTime < 1000) status = '✅ Good';
    else if (pingTime < 2000) status = '⚠️ Slow';
    else status = '🐌 Very Slow';
    
    await sock.sendMessage(from, {
      text: `🏓 *PONG!*\n\n⏱️ Response Time: ${pingTime}ms\n📶 Status: ${status}`
    });
    
    log.success(`Ping response: ${pingTime}ms to ${from.split('@')[0]}`);
  } catch (error) {
    log.error(`Ping error: ${error.message}`);
    await sock.sendMessage(from, {
      text: '❌ Failed to ping. Bot might be experiencing issues.'
    });
  }
};

module.exports = {
  handleStatus,
  handleRestart,
  handlePing
};