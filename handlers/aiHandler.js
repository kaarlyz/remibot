// handlers/aiHandler.js
const axios = require('axios');
const { log } = require('../utils/logger');
const CONFIG = require('../config/config');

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

module.exports = {
  handleCopilot
};