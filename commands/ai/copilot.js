// commands/ai/copilot.js - AI COPILOT COMMAND
const AIService = require('../../services/ai/aiService');
const { UI } = require('../../ui/designSystem');

module.exports = {
  name: 'copilot',
  aliases: ['ai', 'think'],
  description: 'Pertanyaan umum & bantuan tugas AI Copilot',
  category: 'ai',
  permission: 'USER',
  execute: async (sock, { from, args, msg }) => {
    if (!args || !args.trim()) {
      return UI.sendInfo(
        sock,
        from,
        'AI Copilot Assistant',
        '🤖 *AI Copilot*\n\nTanyakan apa saja untuk mendapatkan bantuan!\n\nContoh: *.copilot Jelaskan teori relativitas*',
        msg
      );
    }

    await UI.react(sock, from, msg.key, '⏳');

    try {
      const answer = await AIService.queryCopilot(args);
      const formatted = answer.length > 1800 ? answer.substring(0, 1800) + '...' : answer;

      await UI.clearReact(sock, from, msg.key);
      await UI.sendButtons(
        sock,
        from,
        {
          title: '🤖 RESPONS AI COPILOT',
          body: formatted,
          footer: 'Powered by AI Copilot Engine',
          buttons: [
            { id: '.menu', text: '🏠 Main Menu' }
          ]
        },
        { quoted: msg }
      );
    } catch (error) {
      await UI.clearReact(sock, from, msg.key);
      await UI.sendError(sock, from, 'Gagal AI Copilot', error.message, msg);
    }
  }
};
