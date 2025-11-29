// index.js - COMPATIBLE WITH YOUR CONFIG
const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const pino = require('pino');
const chalk = require('chalk');
const qrcode = require('qrcode-terminal');
const RestartManager = require('./utils/restartManager');
const CONFIG = require('./config/config');

const log = {
  info: (msg) => console.log(chalk.blue('ℹ [INFO]'), chalk.white(msg)),
  success: (msg) => console.log(chalk.green('✓ [SUCCESS]'), chalk.white(msg)),
  error: (msg) => console.log(chalk.red('✗ [ERROR]'), chalk.white(msg)),
  debug: (msg) => console.log(chalk.gray('🐛 [DEBUG]'), chalk.white(msg)),
  system: (msg) => console.log(chalk.yellow('⚙ [SYSTEM]'), chalk.white(msg))
};

// ✅ IMPORT SCHOOL HANDLER UNTUK REMINDER
let schoolHandler;
try {
  schoolHandler = require('./school/handlers/commandschoolHandler');
  log.success('SchoolHandler loaded successfully');
} catch (e) {
  log.error(`Failed to load schoolHandler: ${e.message}`);
  // Tidak exit, karena mungkin fitur sekolah opsional
}

// ✅ REMINDER SCHEDULER
function startReminderScheduler(sock) {
  log.system('Starting reminder scheduler...');
  
  // ✅ REMINDER SCHEDULER - UNTUK TESTING: JALANKAN SETIAP 1 MENIT
  // Ubah interval jika ingin production: ganti ke `if (currentHour === 16 && currentMinute === 0)`
  let reminderCheckCount = 0;
  
  setInterval(async () => {
    try {
      reminderCheckCount++;
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      // ✅ MODE TESTING: Jalankan setiap 1 menit untuk testing
      // PRODUCTION: Ubah ke `if (currentHour === 16 && currentMinute === 0)` untuk jam 16:00
      const isTestMode = true; // ⬅️ UBAH KE FALSE UNTUK PRODUCTION
      
      const shouldRunReminder = isTestMode 
        ? reminderCheckCount % 1 === 0  // Testing: setiap menit
        : (currentHour === 16 && currentMinute === 0); // Production: jam 16:00
      
      if (shouldRunReminder) {
        log.info(`🕓 Running reminder check... (${now.toLocaleTimeString('id-ID')})`);
        
        if (schoolHandler && schoolHandler.checkAndSendReminders) {
          await schoolHandler.checkAndSendReminders(sock);
        } else {
          log.error('Reminder function not available in schoolHandler');
        }
      }
      
      // ✅ Auto-reset sent members check (sekali sehari jam 00:00)
      if (currentHour === 0 && currentMinute === 0) {
        const { checkAndAutoReset } = require('./utils/database');
        checkAndAutoReset();
      }
      
    } catch (error) {
      log.error(`Scheduler error: ${error.message}`);
    }
  }, 60000); // Cek setiap menit
  
  log.success('✅ Reminder scheduler started (TEST MODE: checking setiap 1 menit)');
}

async function startBot() {
  log.info('Starting KimmyBot with your configuration...');

  let handleCommand;
  try {
    handleCommand = require('./handlers/commandHandler').handleCommand;
    log.success('CommandHandler loaded successfully');
  } catch (e) {
    log.error(`Failed to load commandHandler: ${e.message}`);
    process.exit(1);
  }

  const { state, saveCreds } = await useMultiFileAuthState(CONFIG.authDir);

  const sock = makeWASocket({
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ['KimmyBot', 'Chrome', '2.0.0'],
    connectTimeoutMs: CONFIG.reqTimeout || 30000,
    // ✅ OPTIMIZATION: Gunakan setting dari config
    printQRInTerminal: false,
    syncFullHistory: false,
    markOnlineOnConnect: false,
  });

  // ✅ Save credentials
  sock.ev.on('creds.update', saveCreds);

  // ✅ Connection handler
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    
    // QR Code handler
    if (qr) {
      log.info('📱 Scan QR code di bawah ini:');
      console.log(''); // Spacing
      qrcode.generate(qr, { small: true });
      console.log(''); // Spacing
      log.info('QR code akan expire dalam 20 detik, scan sekarang!');
      
      // ✅ Auto clear QR setelah 20 detik
      setTimeout(() => {
        console.log('\n'.repeat(5));
        log.info('QR Code expired. Jika belum sempat scan, restart bot untuk QR baru.');
      }, 20000);
    }
    
    // Connection opened
    if (connection === 'open') {
      log.success('🚀 Bot connected! Ready for commands.');
      
      // ✅ START REMINDER SCHEDULER SETELAH KONEKSI BERHASIL
      startReminderScheduler(sock);
      
      // Restart notification system
      setTimeout(async () => {
        try {
          const pendingRequest = await RestartManager.getPendingRequest();
          
          if (pendingRequest && pendingRequest.pending) {
            log.info(`📤 Sending restart notification to ${pendingRequest.chatId}`);
            
            await sock.sendMessage(pendingRequest.chatId, {
              text: '✅ *Restart Successful!*\n\nBot is back online and ready! 🚀\n\nFitur yang tersedia:\n📚 .roster - Jadwal pelajaran\n📤 .upload - Upload tugas\n📋 .listtugas - Daftar tugas\n🔔 .daftar - Daftar reminder\n🎨 .toanime - Convert ke anime'
            });
            
            await RestartManager.clearPendingRequest();
            log.success('Restart notification sent');
          }
        } catch (error) {
          if (error.code !== 'ENOENT') {
            log.error(`Restart notification error: ${error.message}`);
          }
        }
      }, 3000);
    }
    
    // Connection closed
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      
      // Log disconnect reason
      const reason = Object.keys(DisconnectReason).find(
        key => DisconnectReason[key] === statusCode
      ) || 'Unknown';
      
      log.error(`Connection closed: ${reason} (${statusCode})`);
      
      if (shouldReconnect) {
        const retryDelay = 5000; // 5 detik
        log.info(`Reconnecting in ${retryDelay/1000} seconds...`);
        setTimeout(() => startBot(), retryDelay);
      } else {
        log.error('Logged out! Please delete auth folder and restart.');
        process.exit(0);
      }
    }
  });

  // ✅ Message handler dengan error handling yang lebih baik
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      // Hanya proses messages yang baru
      if (type !== 'notify') return;
      
      const msg = messages[0];
      if (!msg.message) return;

      const from = msg.key.remoteJid;
      const body = msg.message.conversation || 
                   msg.message.extendedTextMessage?.text || 
                   msg.message.imageMessage?.caption ||
                   msg.message.videoMessage?.caption ||
                   msg.message.documentMessage?.caption ||
                   '';
      
      // ✅ Handle commands (dimulai dengan dot) - HANYA SATU KALI!
      if (body.startsWith('.')) {
        log.info(`📨 Command from ${from}: ${body.substring(0, 50)}...`);
        await handleCommand(sock, from, body, msg);
        // TIDAK PERLU handle ulang di bawah, sudah tertangani!
        return;
      }
      
    } catch (error) {
      log.error(`Message processing error: ${error.message}`);
      // Jangan crash bot karena error processing message
    }
  });

  // ✅ Handle errors global
  sock.ev.on('connection.update', (update) => {
    if (update.error) {
      log.error(`Connection error: ${update.error.message}`);
    }
  });

  // ✅ Handle receiving messages
  sock.ev.on('messages.update', (updates) => {
    // Bisa digunakan untuk track status pengiriman pesan
    updates.forEach(update => {
      if (update.update && update.update.status) {
        log.debug(`Message status: ${update.update.status}`);
      }
    });
  });

  return sock;
}

// ✅ Start dengan error handling yang lebih robust
async function main() {
  let retryCount = 0;
  const maxRetries = CONFIG.maxRetries || 3;
  
  while (retryCount < maxRetries) {
    try {
      log.system(`🤖 KimmyBot Starting... (Attempt ${retryCount + 1}/${maxRetries})`);
      await startBot();
      break; // Jika berhasil, keluar dari loop
    } catch (error) {
      retryCount++;
      log.error(`Fatal startup error: ${error.message}`);
      console.error(error.stack);
      
      if (retryCount < maxRetries) {
        const retryDelay = 10000; // 10 detik
        log.info(`Attempting restart in ${retryDelay/1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        log.error(`Failed after ${maxRetries} attempts. Exiting.`);
        process.exit(1);
      }
    }
  }
}

// ✅ Graceful shutdown
process.on('SIGINT', async () => {
  log.info('👋 Shutting down gracefully...');
  
  // Bersihkan resources jika ada
  try {
    // Simpan state terakhir jika diperlukan
    log.success('Clean shutdown completed');
  } catch (error) {
    log.error(`Shutdown error: ${error.message}`);
  }
  
  process.exit(0);
});

process.on('SIGTERM', async () => {
  log.info('🔻 Received SIGTERM, shutting down...');
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  log.error(`🆘 Uncaught exception: ${err.message}`);
  console.error(err.stack);
  // Jangan exit, biarkan bot tetap running
  log.info('Continuing despite uncaught exception...');
});

process.on('unhandledRejection', (reason, promise) => {
  log.error(`🆘 Unhandled rejection at: ${promise}, reason: ${reason}`);
  // Jangan exit, biarkan bot tetap running
});

// ✅ Start the bot
main().catch(err => {
  log.error(`Critical failure: ${err.message}`);
  process.exit(1);
});