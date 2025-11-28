// test_bot.js - SINGLE FILE VERSION FOR TESTING
const { 
  default: makeWASocket, 
  DisconnectReason, 
  useMultiFileAuthState,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const chalk = require('chalk');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const axios = require('axios');

// Simple logger
const log = {
  info: (msg) => console.log(chalk.blue('ℹ [INFO]'), chalk.white(msg)),
  success: (msg) => console.log(chalk.green('✓ [SUCCESS]'), chalk.white(msg)),
  error: (msg) => console.log(chalk.red('✗ [ERROR]'), chalk.white(msg)),
  debug: (msg) => console.log(chalk.gray('🐛 [DEBUG]'), chalk.white(msg))
};

// Simple menu handler
const handleMenu = async (sock, from) => {
  await sock.sendMessage(from, { 
    text: '✅ *BOT WORKS!*\n\nMenu command berhasil!\n\nCoba command lain:\n.status\n.listgrub' 
  });
  log.success('Menu sent successfully');
};

async function startBot() {
  log.info('Starting test bot...');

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
      log.success('Bot connected!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || !msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    
    if (body === '.menu') {
      log.info(`Command received: ${body}`);
      await handleMenu(sock, from);
    }
  });
}

startBot();