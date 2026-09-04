// core/connection/connectionManager.js - LEAK-FREE CONNECTION LIFECYCLE MANAGER

const {
  default: makeWASocket,
  fetchLatestBaileysVersion,
  Browsers,
  DisconnectReason,
  useMultiFileAuthState
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
const config = require('../../config/config');
const EventDispatcher = require('../events/eventDispatcher');
const reminderScheduler = require('../../services/scheduler/reminderScheduler');
const broadcastQueue = require('../../services/broadcast/broadcastQueue');
const RestartManager = require('../../utils/restartManager');
const { log, showBanner } = require('../../utils/logger');

const PAIRING_PHONE = (process.env.PAIRING_PHONE || '').trim().replace(/^\+/, '');
const DEBUG_MODE = process.env.DEBUG_MODE === 'true';

const WA_FAILURE_LOCATIONS = {
  atn: 'Auth Token Network — IP rate-limited for new device registration.',
  cco: 'Connection Coordinator — server rejected device registration from this IP.',
  frc: 'Force Reconnect — session or registration rejected.',
  lla: 'Login limits — too many attempts.',
  edge: 'Edge server routing failure.',
  sms:  'SMS verification issue.',
  int:  'Internal WhatsApp server error.'
};

class ConnectionManager {
  constructor() {
    this.sock = null;
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this._waVersion = null;
  }

  destroyCurrentSocket() {
    if (this.sock) {
      try {
        this.sock.ev.removeAllListeners('connection.update');
        this.sock.ev.removeAllListeners('creds.update');
        this.sock.ev.removeAllListeners('messages.upsert');
        if (typeof this.sock.end === 'function') {
          this.sock.end(new Error('Reconnecting — socket cleanup'));
        }
      } catch (e) {
        log.debug(`Socket cleanup error: ${e.message}`);
      }
      this.sock = null;
    }
  }

  async getWAVersion() {
    if (this._waVersion) return this._waVersion;
    try {
      const { version, isLatest } = await fetchLatestBaileysVersion();
      this._waVersion = version;
      log.info(`WhatsApp Web version: ${version.join('.')} (isLatest: ${isLatest})`);
      return version;
    } catch (e) {
      log.warning(`Failed to fetch latest WA version — using bundled default: ${e.message}`);
      return undefined;
    }
  }

  async start() {
    if (this.isConnecting) return;
    this.isConnecting = true;

    showBanner();
    log.info(`Starting ${config.name} v${config.version} with @whiskeysockets/baileys...`);

    this.destroyCurrentSocket();
    reminderScheduler.stop();

    try {
      const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
      const version = await this.getWAVersion();

      const socketConfig = {
        version,
        logger: pino({ level: DEBUG_MODE ? 'debug' : 'silent' }),
        auth: state,
        // Matching standard reliable browser config
        browser: Browsers.macOS('Desktop'),
        connectTimeoutMs: config.reqTimeout,
        printQRInTerminal: false,
        syncFullHistory: false
      };

      this.sock = makeWASocket(socketConfig);

      // ─── SEND PAIRING CODE REQUEST ────────────────────────────────────────
      // Do this only if phone is provided and session is not yet registered.
      if (PAIRING_PHONE && !state.creds.registered) {
        log.info(`📞 Pairing Code Mode aktif untuk nomor: +${PAIRING_PHONE}`);
        // Wait slightly for socket initialization before requesting
        setTimeout(async () => {
          try {
            if (!this.sock) return;
            const code = await this.sock.requestPairingCode(PAIRING_PHONE);
            log.info('');
            log.success(`╔══════════════════════════════════════════╗`);
            log.success(`║  📱 KODE PAIRING WHATSAPP: ${String(code).padEnd(8)}  ║`);
            log.success(`╚══════════════════════════════════════════╝`);
            log.info(`Masukkan kode di atas di WhatsApp:`);
            log.info(`  ⚙️  Setelan > Perangkat Tertaut > Tambah Perangkat`);
            log.info(`  📲  Pilih "Tautkan dengan Nomor Telepon"`);
            log.info(`  ⌨️   Ketik kode: ${code}`);
            log.info('');
          } catch (e) {
            log.error(`Pairing code request failed: ${e.message}`);
          }
        }, 2000);
      }

      // Register event listeners
      EventDispatcher.setupListeners(this.sock, {
        saveCreds,
        onConnectionUpdate: (update) => this.handleConnectionUpdate(update)
      });

      this.isConnecting = false;
      return this.sock;

    } catch (error) {
      this.isConnecting = false;
      log.error(`Fatal Connection Initialization Error: ${error.message}`);
      this.handleReconnect();
    }
  }

  async handleConnectionUpdate(update) {
    const { connection, lastDisconnect, qr } = update;

    // QR Code Mode
    if (qr && !PAIRING_PHONE) {
      log.info('');
      log.info('╔══════════════════════════════════════════════════════╗');
      log.info('║  📱 SCAN QR CODE UNTUK MENGHUBUNGKAN BOT             ║');
      log.info('╚══════════════════════════════════════════════════════╝');
      console.log('');
      qrcode.generate(qr, { small: true });
      console.log('');
      log.info('⏰ QR expire dalam ~20 detik. Scan sekarang!');
      log.info('💡 Tip: Gunakan PAIRING_PHONE=628xxxx untuk pairing code');
      log.info('');
    }

    // Connection Opened
    if (connection === 'open') {
      this.reconnectAttempts = 0;
      this._waVersion = null; // Refresh version on next reconnect
      log.success(`🚀 ${config.name} connected! Bot siap menerima perintah.`);
      
      reminderScheduler.start(this.sock);
      await broadcastQueue.initRecovery(this.sock);

      setTimeout(async () => {
        try {
          const pending = await RestartManager.getPendingRequest();
          if (pending?.pending) {
            await this.sock.sendMessage(pending.chatId, {
              text: `✅ *Restart Berhasil!*\n\nBot online & siap digunakan! 🚀\nKetik *.menu* untuk membuka menu interaktif.`
            });
            await RestartManager.clearPendingRequest();
          }
        } catch (e) {}
      }, 3000);
    }

    // Connection Closed
    if (connection === 'close') {
      const err = lastDisconnect?.error;
      const statusCode = err?.output?.statusCode;
      const errMessage = err?.message || 'Unknown error';
      const errData = err?.data;
      const location = (errData && typeof errData === 'object') ? errData.location : null;
      const locationHint = location ? (WA_FAILURE_LOCATIONS[location] || `WA server: ${location}`) : null;
      const reason = Object.keys(DisconnectReason).find(k => DisconnectReason[k] === statusCode);

      log.error(`━━━━━━━━━━━━ CONNECTION CLOSED ━━━━━━━━━━━━`);
      log.error(`  Code    : ${statusCode ?? 'N/A'}`);
      log.error(`  Reason  : ${reason ?? 'Unknown'}`);
      log.error(`  Message : ${errMessage}`);
      if (location) log.error(`  Location: ${location} — ${locationHint}`);
      log.error(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

      if (statusCode === 405) {
        log.warning(`⚠️  STATUS 405 — WhatsApp memblokir registrasi device baru dari IP ini.`);
        log.warning(`   INFO: Investigasi cross-project membuktikan environment ini diblokir WhatsApp.`);
        log.warning(`   SOLUSI:`);
        log.warning(`   1. Jalankan di jaringan rumah (Residential IP) atau VPN.`);
        log.warning(`   2. Copy folder 'auth_info_baileys' yang valid dari lokal ke server ini.`);
      }

      if (statusCode === DisconnectReason.loggedOut) {
        log.error('Session Logged Out! Hapus folder auth_info_baileys/ dan restart bot.');
        process.exit(0);
        return;
      }

      this.handleReconnect();
    }
  }

  handleReconnect() {
    this.reconnectAttempts++;
    if (this.reconnectAttempts > config.maxRetries) {
      log.error(`Max reconnect attempts (${config.maxRetries}) reached. Keluar.`);
      process.exit(1);
    }

    log.info(`Reconnecting dalam ${config.reconnectInterval / 1000}s... (${this.reconnectAttempts}/${config.maxRetries})`);
    setTimeout(() => {
      this.start().catch(err => log.error(`Reconnect error: ${err.message}`));
    }, config.reconnectInterval);
  }
}

module.exports = new ConnectionManager();
