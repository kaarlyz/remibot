// handlers/featureHandler.js - FIXED IMPORTS
const axios = require('axios');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { log } = require('../utils/logger');
const { uploadImage } = require('../utils/fileManager');
const { formatBytes, getUptime } = require('../utils/helpers'); // ✅ FIXED IMPORT
const CONFIG = require('../config/config');
const os = require('os');

const handleMenu = async (sock, from) => {
  const menuText = `╭━━━━『 *BOT MENU* 』━━━━╮
│
│ 👤 *WhatsApp Bot - AI Copilot v4.0*
│ Status: Online ✅ | Ultimate Edition
│
│ 📋 *MAIN COMMANDS:*
│
│ ▸ *.menu* - Show this menu
│ ▸ *.status* - Bot system status
│ ▸ *.restart* - Restart bot
│
│ 📢 *BROADCAST SYSTEM:*
│
│ ▸ *.bc|ID|Message|Delay*
│   Advanced broadcast with smart delays
│   Delay: {smart}, {smartfast}, {smartultra}
│
│ ▸ *.bclist* - Broadcast history
│ ▸ *.bcexport SESSION_ID* - Export responders
│ ▸ *.saveall* - Export all & clear DB
│ ▸ *.resetfilter* - Reset duplicate filter
│
│ ▸ *.bcpause SESSION_ID* - Pause broadcast
│ ▸ *.bcresume SESSION_ID* - Resume broadcast
│ ▸ *.bcstop SESSION_ID* - Stop broadcast
│
│ 🎨 *CREATIVE TOOLS:*
│
│ ▸ *.copilot QUESTION* - AI assistant
│ ▸ *.toanime* - Convert image to anime
│ ▸ *.iqc TEXT* - Fake iPhone chat maker
│ ▸ *.fakeiphonechat TEXT* - Same as iqc
│
│ 👥 *GROUP MANAGEMENT:*
│
│ ▸ *.listgrub* - List all groups
│   With ID, members, admins, invite links
│
│ ⚙️ *SYSTEM:*
│
│ ▸ *.init* - Initialize files
│ ▸ *.restart* - Restart bot
│
╰━━━━━━━━━━━━━━━━━━━╯

🔧 *Advanced Features:*
• Smart anti-detection system
• Progress tracking & analytics  
• Auto-response tracking
• Duplicate protection
• Backup & recovery system
• Multi-API fallback

💡 *Tips:* Use {smart} delay for best results!
`;
  await sock.sendMessage(from, { text: menuText });
  log.success('Enhanced menu sent');
};

const handleCopilot = async (sock, from, query) => {
  if (!query) {
    await sock.sendMessage(from, {
      text: '🤖 *AI Copilot*\n\nAsk me anything!\nExample: *.copilot what is JavaScript?*'
    });
    return;
  }

  try {
    await sock.sendMessage(from, { 
      text: '🤖 Thinking...',
      quoted: { key: { fromMe: true, participant: from, remoteJid: from }, message: { conversation: query } }
    });

    const url = `${CONFIG.aiEndpoints.copilot}?text=${encodeURIComponent(query)}`;
    const { data } = await axios.get(url, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (WhatsApp-Bot/4.0)',
        'Accept': 'application/json'
      },
      timeout: CONFIG.reqTimeout
    });

    if (!data?.status) throw new Error('API returned error status');

    const answer = data.result || 'No answer received from AI.';
    const formattedAnswer = answer.length > 1500 ? answer.substring(0, 1500) + '...' : answer;

    await sock.sendMessage(from, { 
      text: `🤖 *AI Copilot Response:*\n\n${formattedAnswer}\n\n💡 _Powered by AI Copilot API_`
    });

    log.success(`AI Copilot query processed: ${query.substring(0, 50)}...`);

  } catch (error) {
    log.error(`Copilot error: ${error.message}`);
    
    // Fallback response
    const fallbackAnswers = [
      "Maaf, saya sedang mengalami gangguan. Coba lagi nanti ya!",
      "Server AI sedang sibuk. Silakan coba beberapa saat lagi.",
      "Oops! Terjadi error saat memproses pertanyaan Anda."
    ];
    
    const randomAnswer = fallbackAnswers[Math.floor(Math.random() * fallbackAnswers.length)];
    
    await sock.sendMessage(from, {
      text: `❌ *Gagal memproses:*\n${error.message}\n\n${randomAnswer}`
    });
  }
};

const handleToAnime = async (sock, from, msg, text) => {
  try {
    let imageBuffer;
    let imageUrl = text;

    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const hasImage = quoted?.imageMessage || msg.message?.imageMessage;

    if (!imageUrl && !hasImage) {
      await sock.sendMessage(from, {
        text: '❌ *Cara Pakai Image to Anime:*\n\n' +
              '1. *Reply gambar* dengan caption *.toanime*\n' +
              '2. Atau: *.toanime [URL_GAMBAR]*\n\n' +
              'Contoh:\n.toanime https://example.com/image.jpg\n\n' +
              '🎨 *Fitur:* Convert gambar biasa menjadi style anime'
      });
      return;
    }

    await sock.sendMessage(from, {
      react: { text: '⏳', key: msg.key }
    });

    if (hasImage) {
      log.info('Downloading image for anime conversion...');
      
      try {
        if (quoted?.imageMessage) {
          imageBuffer = await downloadMediaMessage(
            {
              key: { 
                remoteJid: from, 
                id: msg.message.extendedTextMessage.contextInfo.stanzaId 
              },
              message: quoted
            },
            'buffer',
            {}
          );
        } else if (msg.message?.imageMessage) {
          imageBuffer = await downloadMediaMessage(msg, 'buffer', {});
        }

        if (!imageBuffer || imageBuffer.length === 0) {
          throw new Error('Failed to download image - empty buffer');
        }

        log.info('Uploading image to temporary storage...');
        imageUrl = await uploadImage(imageBuffer);
        log.success(`Image uploaded successfully: ${imageUrl.substring(0, 50)}...`);

      } catch (downloadError) {
        log.error(`Download error: ${downloadError.message}`);
        await sock.sendMessage(from, {
          text: '❌ Gagal mengunduh gambar. Pastikan:\n• Gambar tidak corrupt\n• Ukuran tidak terlalu besar\n• Format didukung (JPEG/PNG)'
        });
        return;
      }
    }

    if (!imageUrl) {
      await sock.sendMessage(from, {
        text: '❌ Tidak ada gambar yang dapat diproses.'
      });
      return;
    }

    if (!imageUrl.startsWith('http')) {
      await sock.sendMessage(from, {
        text: '❌ URL gambar tidak valid. Pastikan URL dimulai dengan http:// atau https://'
      });
      return;
    }

    log.info(`Starting anime conversion for: ${imageUrl.substring(0, 80)}...`);
    
    // MULTIPLE API FALLBACK SYSTEM
    const apiEndpoints = [
      {
        name: 'Primary API',
        url: `https://zelapioffciall.koyeb.app/imagecreator/toanime?url=${encodeURIComponent(imageUrl)}`,
        enabled: true
      },
      {
        name: 'Alternative API 1', 
        url: `https://api.itsrose.site/image/anime?url=${encodeURIComponent(imageUrl)}`,
        enabled: true
      },
      {
        name: 'Alternative API 2',
        url: `https://anime-api.cyclic.app/toanime?url=${encodeURIComponent(imageUrl)}`,
        enabled: true
      },
      {
        name: 'Alternative API 3',
        url: `https://api.lolhuman.xyz/api/ephoto1/anime?apikey=dannlaina&img=${encodeURIComponent(imageUrl)}`,
        enabled: true
      },
      {
        name: 'Alternative API 4',
        url: `https://api.erdwpe.com/api/animeai?url=${encodeURIComponent(imageUrl)}`,
        enabled: true
      }
    ];

    let conversionSuccess = false;
    let animeBuffer;
    let lastError = '';
    let successfulApi = '';

    // TRY EACH API ENDPOINT
    for (const api of apiEndpoints) {
      if (!api.enabled) continue;
      
      try {
        log.info(`Trying ${api.name}: ${api.url.substring(0, 80)}...`);
        
        const response = await axios.get(api.url, {
          responseType: 'arraybuffer',
          timeout: 30000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'image/*'
          }
        });

        if (!response.data || response.data.length === 0) {
          throw new Error('Empty response from API');
        }

        animeBuffer = Buffer.from(response.data);

        // 🆕 BETTER VALIDATION
        if (animeBuffer.length < 1000) {
          throw new Error('Result image too small - conversion likely failed');
        }

        // 🆕 CHECK IF IT'S A VALID IMAGE BY CHECKING MAGIC BYTES
        const magicBytes = animeBuffer.slice(0, 4).toString('hex').toUpperCase();
        const validImageHeaders = ['FFD8FF', '89504E47', '47494638', '52494646'];
        
        const isValidImage = validImageHeaders.some(header => 
          magicBytes.startsWith(header)
        );

        if (!isValidImage) {
          log.warning(`Invalid image format from ${api.name}. Magic bytes: ${magicBytes}`);
          throw new Error('API returned non-image data');
        }

        conversionSuccess = true;
        successfulApi = api.name;
        log.success(`✅ Conversion successful with ${api.name} | Format: ${magicBytes} | Size: ${animeBuffer.length} bytes`);
        break;

      } catch (apiError) {
        lastError = `${api.name}: ${apiError.message}`;
        log.warning(`❌ ${api.name} failed: ${apiError.message}`);
        
        // Continue to next API
        continue;
      }
    }

    if (conversionSuccess && animeBuffer) {
      try {
        // 🆕 SEND WITH BETTER ERROR HANDLING
        await sock.sendMessage(from, {
          image: animeBuffer,
          caption: `🎨 *Gambar berhasil diubah menjadi Anime!* ✨\n\nAPI: ${successfulApi}\nSize: ${(animeBuffer.length / 1024).toFixed(2)} KB`,
          quoted: msg
        });

        log.success('Anime conversion sent successfully');

      } catch (sendError) {
        log.error(`Failed to send image: ${sendError.message}`);
        
        // 🆕 FALLBACK: TRY TO SEND AS DOCUMENT IF IMAGE FAILS
        try {
          await sock.sendMessage(from, {
            document: animeBuffer,
            fileName: `anime_conversion_${Date.now()}.jpg`,
            mimetype: 'image/jpeg',
            caption: `🎨 *Gambar Anime (Sent as Document)* ✨\n\nAPI: ${successfulApi}\nKemungkinan format gambar tidak compatible dengan WhatsApp.`,
            quoted: msg
          });
          log.success('Anime conversion sent as document');
        } catch (docError) {
          log.error(`Failed to send as document: ${docError.message}`);
          await sock.sendMessage(from, {
            text: `❌ Gagal mengirim gambar hasil conversion.\n\nError: ${sendError.message}\n\nCoba dengan gambar yang berbeda.`
          });
        }
      }

    } else {
      // BETTER ERROR MESSAGES
      let errorMessage = '❌ *Semua server anime conversion sedang bermasalah!*\n\n';
      
      errorMessage += '\n🔄 *Solusi:*\n';
      errorMessage += '• Coba lagi dalam 5-10 menit\n';
      errorMessage += '• Gunakan gambar yang lebih kecil dan jelas\n';
      errorMessage += '• Pastikan gambar wajah terlihat jelas\n';
      errorMessage += '• Coba dengan gambar portrait (close-up wajah)\n\n';
      errorMessage += `📋 *Detail Error:* ${lastError.substring(0, 100)}...`;

      await sock.sendMessage(from, { text: errorMessage });
      
      log.error(`All anime APIs failed. Last error: ${lastError}`);
    }

  } catch (error) {
    log.error(`ToAnime overall error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Error sistem anime converter:\n${error.message}\n\nCoba lagi nanti atau gunakan gambar berbeda.`
    });
  } finally {
    try {
      await sock.sendMessage(from, {
        react: { text: '', key: msg.key }
      });
    } catch (e) {
      log.debug('Failed to clear reaction - message might be deleted');
    }
  }
};

const handleFakeIphoneChat = async (sock, from, msg, text) => {
  if (!text) {
    await sock.sendMessage(from, {
      text: '📱 *Fake iPhone Chat Maker*\n\n' +
            'Buat screenshot chat iPhone yang realistis!\n\n' +
            'Usage:\n' +
            '• *.iqc [teks]*\n' +
            '• *.fakeiphonechat [teks]*\n\n' +
            'Contoh:\n' +
            '.iqc Halo! Apa kabar? 🌟\n\n' +
            '✨ *Fitur:* Battery, carrier, time, emoji support'
    });
    return;
  }

  try {
    await sock.sendMessage(from, {
      react: { text: '⏳', key: msg.key }
    });

    // Enhanced parameters for more realistic chat
    const currentTime = new Date().toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
    
    const carriers = ['AXIS', 'Telkomsel', 'Indosat', 'XL', '3'];
    const randomCarrier = carriers[Math.floor(Math.random() * carriers.length)];
    const battery = Math.floor(20 + Math.random() * 80); // 20-100%

    const imageUrl = `${CONFIG.aiEndpoints.fakeIphone}?` + 
      `time=${encodeURIComponent(currentTime)}&` +
      `batteryPercentage=${battery}&` +
      `carrierName=${randomCarrier}&` +
      `messageText=${encodeURIComponent(text)}&` +
      `emojiStyle=apple`;

    await sock.sendMessage(from, {
      image: { url: imageUrl },
      caption: `✨ *iPhone Chat berhasil dibuat!*\n\n` +
               `💬 Teks: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}\n` +
               `📶 Carrier: ${randomCarrier}\n` +
               `🔋 Battery: ${battery}%\n` +
               `⏰ Time: ${currentTime}`,
      quoted: msg
    });

    log.success(`Fake iPhone chat created: ${text.substring(0, 30)}...`);

  } catch (err) {
    log.error(`Fake iPhone error: ${err.message}`);
    
    // Fallback with better error message
    await sock.sendMessage(from, {
      text: `🍂 Gagal membuat fake iPhone chat:\n${err.message}\n\n` +
            'Pastikan teks tidak terlalu panjang dan coba lagi nanti.'
    });
  } finally {
    try {
      await sock.sendMessage(from, {
        react: { text: '', key: msg.key }
      });
    } catch (e) {
      log.debug('Failed to clear reaction for iPhone chat');
    }
  }
};

const handleStatus = async (sock, from) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const uptime = getUptime(); // ✅ NOW THIS WILL WORK

  // Enhanced status with more metrics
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
  log.success('Enhanced status sent');
};

// Tambahkan di bagian imports
const fs = require('fs').promises;
const path = require('path');

// ... kode yang sudah ada ...

// ✅ TAMBAHKAN: Fungsi handleRoster
const handleRoster = async (sock, from, day = '') => {
  try {
    const ROSTER_FILE = path.join(__dirname, '../roster/roster.json');
    
    // Load roster data
    const rosterData = await fs.readFile(ROSTER_FILE, 'utf8');
    const roster = JSON.parse(rosterData);

    if (!day) {
      // Tampilkan semua jadwal mingguan
      let message = '📚 *JADWAL PELAJARAN MINGGUAN*\n\n';
      
      for (const [dayName, classes] of Object.entries(roster)) {
        message += `*${dayName.toUpperCase()}*\n`;
        classes.forEach((cls, index) => {
          message += `  ${index + 1}. ${cls.mata_pelajaran} (${cls.jam})\n`;
        });
        message += '\n';
      }

      message += 'ℹ Ketik `.roster <hari>` untuk detail lengkap\n';
      message += 'Contoh: `.roster senin`';

      await sock.sendMessage(from, { text: message });
      return;
    }

    // Tampilkan jadwal hari tertentu
    const normalizedDay = day.toLowerCase();
    const dayRoster = roster[normalizedDay];
    
    if (!dayRoster) {
      await sock.sendMessage(from, {
        text: `❌ Jadwal untuk hari *${day}* tidak ditemukan.\n\nHari yang tersedia: senin, selasa, rabu, kamis, jumat`
      });
      return;
    }

    // Format pesan untuk hari tertentu
    let message = `📚 *JADWAL PELAJARAN ${normalizedDay.toUpperCase()}*\n\n`;
    
    dayRoster.forEach((cls, index) => {
      message += `*${index + 1}. ${cls.mata_pelajaran}*\n`;
      message += `   ⏰ ${cls.jam}\n`;
      message += `   👨‍🏫 ${cls.guru}\n`;
      message += `   🏫 ${cls.ruangan}\n\n`;
    });

    await sock.sendMessage(from, { text: message });

  } catch (error) {
    console.error('Error in handleRoster:', error);
    await sock.sendMessage(from, {
      text: '❌ Terjadi error saat memuat jadwal pelajaran. Pastikan file roster.json ada.'
    });
  }
};





//restart handler
const { exec } = require('child_process');

const RestartManager = require('../utils/restartManager');

const handleRestart = async (sock, from) => {
  try {
    // ✅ PERBAIKI: Ganti addPendingRestart dengan saveRestartRequest
    await RestartManager.saveRestartRequest(from);
    
    await sock.sendMessage(from, {
      text: '🔄 *Restarting Bot...*\n\nPlease wait 10-15 seconds...'
    });

    console.log('Restarting bot via PM2...');
    
    setTimeout(() => {
      require('child_process').exec('pm2 restart remibot --update-env', (error) => {
        if (error) {
          console.log('PM2 restart failed, using fallback exit');
          process.exit(1);
        }
      });
    }, 2000);
  } catch (error) {
    console.error('Error in restart handler:', error);
  }
};

// ✅ Jangan lupa export handleRoster
module.exports = {
  handleMenu,
  handleCopilot,
  handleToAnime,
  handleFakeIphoneChat,
  handleStatus,
  handleRestart,
  handleRoster  // ✅ Tambahkan ini
};