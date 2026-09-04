// services/ai/aiService.js - AI COPILOT SERVICE WITH FALLBACKS
const axios = require('axios');
const config = require('../../config/config');
const { log } = require('../../utils/logger');

class AIService {
  static async queryCopilot(prompt) {
    if (!prompt || !prompt.trim()) {
      throw new Error('Prompt/pertanyaan tidak boleh kosong.');
    }

    try {
      const url = `${config.aiEndpoints.copilot}?text=${encodeURIComponent(prompt)}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (RemiBot-Next/4.5)',
          'Accept': 'application/json'
        },
        timeout: config.reqTimeout
      });

      if (response.data && response.data.status && response.data.result) {
        return response.data.result;
      }

      if (typeof response.data === 'string' && response.data.trim()) {
        return response.data;
      }

      throw new Error('API AI mengembalikan respon kosong.');
    } catch (error) {
      log.error(`AI Copilot service error: ${error.message}`);
      throw new Error(`Gagal menghubungi AI Copilot: ${error.message}`);
    }
  }
}

module.exports = AIService;
