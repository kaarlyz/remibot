const chalk = require('chalk');

const showBanner = () => {
  console.clear();
  console.log(chalk.cyan(`
╔═══════════════════════════════════════╗
║   WhatsApp Bot - AI Copilot v4.0      ║
║   Ultimate Edition                    ║
║                                       ║
║   ✨ AI Copilot Integration          ║
║   🎨 Image to Anime Converter         ║
║   📱 Fake iPhone Chat Maker          ║
║   📢 Advanced Broadcast System       ║
║   🛡️  Anti-Ban Protection            ║
║   📊 Smart Analytics                 ║
║   🔄 Auto Restart & Recovery         ║
║   ⚡ Optimized Performance           ║
║                                       ║
╚═══════════════════════════════════════╝
  `));
};

const log = {
  info: (msg) => console.log(chalk.blue('ℹ [INFO]'), chalk.white(msg)),
  success: (msg) => console.log(chalk.green('✓ [SUCCESS]'), chalk.white(msg)),
  error: (msg) => console.log(chalk.red('✗ [ERROR]'), chalk.white(msg)),
  warning: (msg) => console.log(chalk.yellow('⚠ [WARNING]'), chalk.white(msg)),
  system: (msg) => console.log(chalk.magenta('⚙ [SYSTEM]'), chalk.white(msg)),
  debug: (msg) => (process.env.DEBUG ? console.log(chalk.gray('🐛 [DEBUG]'), chalk.white(msg)) : undefined),
  
  // New: Broadcast specific logging
  broadcast: {
    start: (sessionId, total) => console.log(chalk.cyan(`📢 [BROADCAST] Session ${sessionId} started for ${total} members`)),
    progress: (current, total, success, failed) => console.log(chalk.blue(`📤 [BROADCAST] Progress: ${current}/${total} | ✓${success} ✗${failed}`)),
    complete: (sessionId, success, failed, skipped) => console.log(chalk.green(`✅ [BROADCAST] Session ${sessionId} completed: ${success} sent, ${failed} failed, ${skipped} skipped`))
  }
};

module.exports = { showBanner, log };