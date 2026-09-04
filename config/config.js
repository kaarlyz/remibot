// config/config.js - CENTRALIZED CONFIGURATION FOR REMIBOT NEXT
const path = require('path');

module.exports = {
  // Bot Metadata
  name: 'RemiBot Next',
  version: '4.5.0',
  
  // Auth & Connection
  authDir: process.env.AUTH_DIR || 'auth_info_baileys',
  //
  // IMPORTANT — browser field is now handled by connectionManager.js using
  // Browsers.windows('Chrome') from @itsukichan/baileys, which matches the
  // fork's DEFAULT_CONNECTION_CONFIG. This constant is kept for reference only.
  //
  reqTimeout: parseInt(process.env.REQ_TIMEOUT || '30000', 10),
  maxRetries: parseInt(process.env.MAX_RETRIES || '5', 10),
  reconnectInterval: parseInt(process.env.RECONNECT_INTERVAL || '5000', 10),
  
  // Owners & Admins (Nomor WhatsApp tanpa +, contoh: '628123456789')
  ownerNumbers: (process.env.OWNER_NUMBERS || '628123456789').split(',').map(n => n.trim()),
  adminNumbers: (process.env.ADMIN_NUMBERS || '').split(',').map(n => n.trim()).filter(Boolean),
  
  // Databases Paths
  dbFile: process.env.DB_FILE || './data/broadcast_responses.json',
  sentMembersFile: process.env.SENT_MEMBERS_FILE || './data/sent_members.json',
  broadcastQueueFile: process.env.BROADCAST_QUEUE_FILE || './data/broadcast_queue.json',
  
  // School Settings
  school: {
    uploadDir: path.join(process.cwd(), 'school', 'uploads'),
    maxFileSize: 50 * 1024 * 1024, // 50MB
    reminderHour: 16, // 4 PM (16:00)
    reminderDays: [1, 2], // 1 dan 2 hari sebelum deadline
    isTestMode: process.env.REMINDER_TEST_MODE === 'true' // Default false untuk produksi
  },
  
  // External APIs & Services
  aiEndpoints: {
    copilot: process.env.COPILOT_API || 'https://api.yupra.my.id/api/ai/copilot-think',
    toAnime: process.env.TOANIME_API || 'https://zelapioffciall.koyeb.app/imagecreator/toanime',
    fakeIphone: process.env.FAKE_IPHONE_API || 'https://brat.siputzx.my.id/iphone-quoted',
    animeApis: [
      'https://zelapioffciall.koyeb.app/imagecreator/toanime',
      'https://api.itsrose.site/image/anime'
    ]
  },
  
  // Broadcast Delays
  minDelay: 1000,
  maxDelay: 5000,
  delayModes: {
    smart: { min: 12000, max: 15000 },
    smartfast: { min: 5000, max: 10000 },
    smartultra: { min: 500, max: 3000 }
  }
};