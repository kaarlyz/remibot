// handlers/imageHandler.js
const axios = require('axios');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { log } = require('../utils/logger');
const { uploadImage } = require('../utils/fileManager');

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
      }
    ];

    let conversionSuccess = false;
    let animeBuffer;
    let lastError = '';
    let successfulApi = '';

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

        // Validation
        if (animeBuffer.length < 1000) {
          throw new Error('Result image too small - conversion likely failed');
        }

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
        log.success(`✅ Conversion successful with ${api.name}`);
        break;

      } catch (apiError) {
        lastError = `${api.name}: ${apiError.message}`;
        log.warning(`❌ ${api.name} failed: ${apiError.message}`);
        continue;
      }
    }

    if (conversionSuccess && animeBuffer) {
      try {
        await sock.sendMessage(from, {
          image: animeBuffer,
          caption: `🎨 *Gambar berhasil diubah menjadi Anime!* ✨\n\nAPI: ${successfulApi}\nSize: ${(animeBuffer.length / 1024).toFixed(2)} KB`,
          quoted: msg
        });

        log.success('Anime conversion sent successfully');

      } catch (sendError) {
        log.error(`Failed to send image: ${sendError.message}`);
        
        try {
          await sock.sendMessage(from, {
            document: animeBuffer,
            fileName: `anime_conversion_${Date.now()}.jpg`,
            mimetype: 'image/jpeg',
            caption: `🎨 *Gambar Anime (Sent as Document)* ✨\n\nAPI: ${successfulApi}`,
            quoted: msg
          });
          log.success('Anime conversion sent as document');
        } catch (docError) {
          log.error(`Failed to send as document: ${docError.message}`);
          await sock.sendMessage(from, {
            text: `❌ Gagal mengirim gambar hasil conversion.\n\nError: ${sendError.message}`
          });
        }
      }

    } else {
      let errorMessage = '❌ *Semua server anime conversion sedang bermasalah!*\n\n';
      errorMessage += '\n🔄 *Solusi:*\n';
      errorMessage += '• Coba lagi dalam 5-10 menit\n';
      errorMessage += '• Gunakan gambar yang lebih kecil dan jelas\n';
      errorMessage += `📋 *Detail Error:* ${lastError.substring(0, 100)}...`;

      await sock.sendMessage(from, { text: errorMessage });
      log.error(`All anime APIs failed. Last error: ${lastError}`);
    }

  } catch (error) {
    log.error(`ToAnime overall error: ${error.message}`);
    await sock.sendMessage(from, {
      text: `❌ Error sistem anime converter:\n${error.message}`
    });
  } finally {
    try {
      await sock.sendMessage(from, {
        react: { text: '', key: msg.key }
      });
    } catch (e) {
      log.debug('Failed to clear reaction');
    }
  }
};

module.exports = {
  handleToAnime
};