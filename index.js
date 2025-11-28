// index_fixed.js - FIXED MAIN FILE
const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const pino = require('pino');
const chalk = require('chalk');
const qrcode = require('qrcode-terminal');
const RestartManager = require('./utils/restartManager'); // ✅ Tambahkan import

// Simple logger
const log = {
  info: (msg) => console.log(chalk.blue('ℹ [INFO]'), chalk.white(msg)),
  success: (msg) => console.log(chalk.green('✓ [SUCCESS]'), chalk.white(msg)),
  error: (msg) => console.log(chalk.red('✗ [ERROR]'), chalk.white(msg)),
  debug: (msg) => console.log(chalk.gray('🐛 [DEBUG]'), chalk.white(msg))
};

async function startBot() {
  log.info('Starting fixed bot...');

  // Test import commandHandler first
  let handleCommand;
  try {
    handleCommand = require('./handlers/commandHandler').handleCommand;
    log.success('CommandHandler loaded successfully');
  } catch (e) {
    log.error(`Failed to load commandHandler: ${e.message}`);
    process.exit(1);
  }

  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, qr } = update;
    
    if (qr) {
      log.info('Scan QR:');
      qrcode.generate(qr, { small: true });
    }
    
    if (connection === 'open') {
      log.success('Bot connected! Ready for commands.');
      
      // ✅ TAMBAHKAN: Sistem notifikasi restart setelah koneksi terbuka
      setTimeout(async () => {
        try {
          console.log('🔍 Checking for pending restart notifications...');
          const pendingRequest = await RestartManager.getPendingRequest();
          
          if (pendingRequest && pendingRequest.pending) {
            console.log(`📤 Sending restart notification to ${pendingRequest.chatId}`);
            
            await sock.sendMessage(pendingRequest.chatId, {
              text: '✅ *Restart Successful!*\nBot is back online and ready! 🚀'
            });
            
            await RestartManager.clearPendingRequest();
            console.log('✅ Restart notification sent successfully');
          } else {
            console.log('ℹ No pending restart request found');
          }
        } catch (error) {
          if (error.code === 'ENOENT') {
            console.log('ℹ No restart pending file found (normal for first start)');
          } else {
            console.error('❌ Error sending restart notification:', error);
          }
        }
      }, 8000);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    try {
      const msg = messages[0];
      if (!msg.message || !msg.key.fromMe) return;

      const from = msg.key.remoteJid;
      const body = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
      
      if (body.startsWith('.')) {
        log.info(`Command: ${body}`);
        await handleCommand(sock, from, body, msg);
      }
    } catch (error) {
      log.error(`Message processing error: ${error.message}`);
    }
  });
}

startBot().catch(err => {
  log.error(`Bot startup error: ${err.message}`);
});