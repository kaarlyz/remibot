// services/media/imageService.js - MEDIA PROCESSING & CONVERSION SERVICE
const axios = require('axios');
const FormData = require('form-data');
const config = require('../../config/config');
const { log } = require('../../utils/logger');

class ImageService {
  /**
   * Upload image buffer to temporary file host (tmpfiles.org)
   */
  static async uploadImageBuffer(buffer, filename = `image_${Date.now()}.jpg`) {
    try {
      const form = new FormData();
      form.append('file', buffer, { filename });

      const response = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
        headers: form.getHeaders(),
        timeout: 30000
      });

      if (response.data?.data?.url) {
        // Replace to direct download URL format
        return response.data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
      }

      throw new Error('Gagal mengunggah gambar ke server temporer');
    } catch (error) {
      log.error(`Upload image error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Convert image URL to Anime style using active fallback APIs
   */
  static async convertToAnime(imageUrl) {
    if (!imageUrl || !imageUrl.startsWith('http')) {
      throw new Error('URL Gambar tidak valid.');
    }

    const apis = config.aiEndpoints.animeApis;
    let lastError = '';

    for (const endpoint of apis) {
      try {
        const fullUrl = `${endpoint}?url=${encodeURIComponent(imageUrl)}`;
        log.info(`Trying Anime API: ${endpoint}`);

        const response = await axios.get(fullUrl, {
          responseType: 'arraybuffer',
          timeout: 30000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            'Accept': 'image/*'
          }
        });

        if (!response.data || response.data.length < 1000) {
          throw new Error('Respon gambar kosong atau terlalu kecil');
        }

        const buffer = Buffer.from(response.data);
        const headerHex = buffer.slice(0, 4).toString('hex').toUpperCase();
        const validHeaders = ['FFD8FF', '89504E47', '47494638', '52494646'];

        if (!validHeaders.some(h => headerHex.startsWith(h))) {
          throw new Error('Format buffer bukan gambar valid');
        }

        return { buffer, apiUsed: endpoint };
      } catch (err) {
        lastError = err.message;
        log.warning(`Anime API failed (${endpoint}): ${err.message}`);
        continue;
      }
    }

    throw new Error(`Semua server anime converter sedang gagal. Error terakhir: ${lastError}`);
  }

  /**
   * Create Fake iPhone Chat image
   */
  static async createFakeIphoneChat(text) {
    if (!text || !text.trim()) {
      throw new Error('Teks percakapan tidak boleh kosong.');
    }

    try {
      const currentTime = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
      });
      const carriers = ['Telkomsel', 'Indosat', 'XL', 'AXIS', '3'];
      const randomCarrier = carriers[Math.floor(Math.random() * carriers.length)];
      const battery = Math.floor(30 + Math.random() * 65);

      const url = `${config.aiEndpoints.fakeIphone}?time=${encodeURIComponent(currentTime)}&batteryPercentage=${battery}&carrierName=${encodeURIComponent(randomCarrier)}&messageText=${encodeURIComponent(text)}&emojiStyle=apple`;

      return {
        imageUrl: url,
        carrier: randomCarrier,
        battery,
        time: currentTime
      };
    } catch (error) {
      log.error(`Fake iPhone chat error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = ImageService;
