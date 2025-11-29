// config/config.js - TAMBAHKAN SETTING UNTUK SCHOOL FEATURES
module.exports = {
  authDir: 'auth_info_baileys',
  minDelay: 1000,
  maxDelay: 5000,
  reqTimeout: 30000,
  maxRetries: 3,
  dbFile: './data/broadcast_responses.json',
  sentMembersFile: './data/sent_members.json',
  
  // ✅ TAMBAHAN UNTUK SCHOOL FEATURES
  school: {
    uploadDir: './uploads',
    maxFileSize: 50 * 1024 * 1024, // 50MB
    reminderHour: 16, // 4 PM
    reminderDays: [1, 2] // 1 dan 2 hari sebelum deadline
  },
  
  // AI API Endpoints
  aiEndpoints: {
    copilot: 'https://api.yupra.my.id/api/ai/copilot-think',
    toAnime: 'https://zelapioffciall.koyeb.app/imagecreator/toanime',
    fakeIphone: 'https://brat.siputzx.my.id/iphone-quoted',

   // 🆕 MULTIPLE ANIME APIs FOR FALLBACK
    animeApis: [
      'https://zelapioffciall.koyeb.app/imagecreator/toanime',
      'https://api.itsrose.site/image/anime', 
      'https://anime-api.cyclic.app/toanime',
      'https://api.lolhuman.xyz/api/ephoto1/anime?apikey=dannlaina'
    ]
  },
  
  // Broadcast delay modes
  delayModes: {
    smart: { min: 12000, max: 15000 },
    smartfast: { min: 5000, max: 10000 },
    smartultra: { min: 500, max: 3000 }
  }
};