// handlers/commandHandler.js - OPTIMIZED WITH SEPARATED SCHOOL HANDLER
const menuHandler = require('./menuHandler');
const aiHandler = require('./aiHandler');
const imageHandler = require('./imageHandler');
const chatHandler = require('./chatHandler');
const systemHandler = require('./systemHandler');
const broadcastHandler = require('./broadcastHandler');
const groupHandler = require('./groupHandler');
const { handleSchoolCommand } = require('../school/handlers/commandschoolHandler'); // ✅ SCHOOL HANDLER TERPISAH
const { log } = require('../utils/logger');

// ✅ SCHOOL COMMANDS LIST UNTUK ROUTING YANG EFEKTIF
const SCHOOL_COMMANDS = [
  // Task Management
  'upload', 'listtugas', 'tugas', 'deletetugas', 'hapustugas', 'delete',
  // Roster Management  
  'roster', 'jadwal', 'statsjadwal', 'rosterstats', 'carijadwal', 'searchroster',
  // Student Management
  'daftar', 'register', 'siswa', 'students', 'deadline',
  // System & Statistics
  'stats', 'statistik', 'info', 'cleardb', 'updateroster',
  // Menu & Help
  'schoolmenu', 'schoolhelp', 'schoolstart', 'adminmenu'
];

// ✅ COMMAND MAPPING UNTUK NON-SCHOOL COMMANDS
const COMMAND_CONFIG = {
  // Menu commands
  'menu': { handler: menuHandler.handleMenu, args: 'none' },
  'help': { handler: handleHelpCommand, args: 'optional' },
  'quickstart': { handler: menuHandler.handleQuickStart, args: 'none' },
  'start': { handler: menuHandler.handleQuickStart, args: 'none' },

  // AI commands
  'copilot': { handler: aiHandler.handleCopilot, args: 'required' },
  'ai': { handler: aiHandler.handleCopilot, args: 'required' },
  'think': { handler: aiHandler.handleCopilot, args: 'required' },

  // Image commands  
  'toanime': { handler: imageHandler.handleToAnime, args: 'media' },
  'anime': { handler: imageHandler.handleToAnime, args: 'media' },

  // Chat commands
  'iqc': { handler: chatHandler.handleFakeIphoneChat, args: 'media' },
  'fakeiphonechat': { handler: chatHandler.handleFakeIphoneChat, args: 'media' },
  'fakechat': { handler: chatHandler.handleFakeIphoneChat, args: 'media' },

  // System commands
  'status': { handler: systemHandler.handleStatus, args: 'none' },
  'restart': { handler: systemHandler.handleRestart, args: 'none' },
  'ping': { handler: systemHandler.handlePing || ((sock, from) => sock.sendMessage(from, { text: '🏓 Pong!' })), args: 'none' },

  // Group commands
  'listgrub': { handler: groupHandler.handleListGroups, args: 'none' },
  'listgroup': { handler: groupHandler.handleListGroups, args: 'none' },
  'groups': { handler: groupHandler.handleListGroups, args: 'none' },

  // Broadcast commands
  'bc': { handler: handleBroadcastCommand, args: 'required' },
  'broadcast': { handler: handleBroadcastCommand, args: 'required' },
  'bclist': { handler: broadcastHandler.handleBroadcastList, args: 'none' },
  'bcpause': { handler: broadcastHandler.handleBroadcastPause, args: 'optional' },
  'bcresume': { handler: broadcastHandler.handleBroadcastResume, args: 'optional' },
  'bcstop': { handler: broadcastHandler.handleBroadcastStop, args: 'optional' },
  'bcexport': { handler: broadcastHandler.handleBroadcastExport, args: 'optional' },
  'saveall': { handler: broadcastHandler.handleSaveAll, args: 'none' },
  'resetfilter': { handler: broadcastHandler.handleResetFilter, args: 'none' }
};

// ✅ VALIDATION FUNCTIONS
function isValidCommand(body) {
  return body && (body.startsWith('.') || body.startsWith('!'));
}

function extractCommandParts(body, msg) {
  const prefix = body[0];
  const commandStr = body.slice(1).trim();
  const [cmd, ...args] = commandStr.split(' ');
  const cleanCmd = cmd.toLowerCase();
  const remainingArgs = args.join(' ');

  return { 
    prefix, 
    cleanCmd, 
    remainingArgs,
    fullCommand: commandStr
  };
}

function isSchoolCommand(cleanCmd) {
  return SCHOOL_COMMANDS.includes(cleanCmd);
}

function shouldProcessMediaUpload(msg, body) {
  const hasMedia = msg.message?.imageMessage || 
                   msg.message?.videoMessage || 
                   msg.message?.documentMessage || 
                   msg.message?.audioMessage;
  return hasMedia && body.startsWith('.upload');
}

// ✅ DYNAMIC HANDLERS
async function handleBroadcastCommand(sock, from, args, msg, body) {
  const parts = body.split('|');
  if (parts.length < 2) {
    return sock.sendMessage(from, {
      text: '❌ *Format Broadcast Salah!*\n\n' +
            'Gunakan: .bc|GROUP_ID|PESAN|DELAY\n\n' +
            '📝 *Contoh:*\n' +
            '.bc|group123|Halo semua member|smart\n' +
            '.bc|group456|Penting! Baca ini|smartfast\n\n' +
            '⏰ *Delay Modes:*\n' +
            '• smart → 12-15 detik (aman)\n' +
            '• smartfast → 5-10 detik (cepat)\n' +
            '• smartultra → 0.5-3 detik (sangat cepat)\n\n' +
            '💡 *Tips:* Gunakan .listgrub untuk melihat GROUP_ID'
    });
  }
  return broadcastHandler.handleBroadcast(sock, from, parts.slice(1), args, body);
}

async function handleHelpCommand(sock, from, args) {
  if (args) {
    return menuHandler.handleCommandHelp(sock, from, args.toLowerCase());
  } else {
    return menuHandler.handleQuickStart(sock, from);
  }
}

// ✅ ERROR HANDLERS
async function handleUnknownCommand(sock, from, command) {
  log.warning(`Unknown command: ${command} from ${from.split('@')[0]}`);
  
  const errorText = 
`❌ *Command tidak dikenal:* ${command}

🤖 *Command yang tersedia:*
• .menu - Menu utama
• .schoolmenu - Menu sekolah  
• .help - Bantuan lengkap
• .quickstart - Panduan cepat

💡 *Tips:* Pastikan penulisan command benar dan coba .help untuk daftar lengkap.`;

  await sock.sendMessage(from, { text: errorText });
}

async function handleCommandError(sock, from, error, command) {
  log.error(`Command handler error: ${error.message}`);
  
  console.error('Command Error Details:', {
    command: command?.split(' ')[0] || 'Unknown',
    from: from.split('@')[0],
    error: error.message,
    stack: error.stack
  });

  const errorMessage = 
`❌ *Terjadi Error*

*Command:* ${command?.split(' ')[0] || 'Unknown'}
*Error:* ${error.message}

🔄 Silakan coba lagi atau gunakan command lain.
💡 Jika error berlanjut, hubungi developer.`;

  try {
    await sock.sendMessage(from, { text: errorMessage });
  } catch (sendError) {
    log.error(`Failed to send error message: ${sendError.message}`);
  }
}

function validateArgs(commandConfig, args, cleanCmd) {
  if (commandConfig.args === 'required' && !args.trim()) {
    throw new Error(`Command *${cleanCmd}* membutuhkan argumen.\n\nContoh: .${cleanCmd} [argumen]`);
  }
  
  if (commandConfig.args === 'media') {
    // Media validation handled in individual handlers
    return true;
  }
  
  return true;
}

// ✅ MAIN COMMAND HANDLER YANG DISEDERHANAKAN
const handleCommand = async (sock, from, body, msg) => {
  try {
    // ✅ VALIDASI AWAL
    if (!isValidCommand(body)) return;

    const { cleanCmd, remainingArgs, fullCommand } = extractCommandParts(body, msg);
    
    log.info(`Command: ${cleanCmd} from ${from.split('@')[0]}, Args: ${remainingArgs.substring(0, 50)}${remainingArgs.length > 50 ? '...' : ''}`);

    // ✅ ROUTE SCHOOL COMMANDS KE SCHOOL HANDLER TERPISAH
    if (isSchoolCommand(cleanCmd)) {
      return await handleSchoolCommand(sock, from, body, msg);
    }

    // ✅ CARI HANDLER DARI CONFIG (UNTUK NON-SCHOOL COMMANDS)
    const commandConfig = COMMAND_CONFIG[cleanCmd];

    if (commandConfig) {
      // ✅ VALIDASI ARGUMEN
      validateArgs(commandConfig, remainingArgs, cleanCmd);

      // ✅ EKSEKUSI HANDLER BERDASARKAN TIPE
      if (commandConfig.handler === 'dynamic') {
        // Handler dynamic sudah ditangani di mapping sebagai function langsung
        await commandConfig.handler(sock, from, remainingArgs, msg, body);
      } else if (['toanime', 'anime', 'iqc', 'fakeiphonechat', 'fakechat'].includes(cleanCmd)) {
        // ✅ HANDLER DENGAN MEDIA SUPPORT
        await commandConfig.handler(sock, from, msg, remainingArgs);
      } else {
        // ✅ HANDLER STANDARD
        await commandConfig.handler(sock, from, remainingArgs);
      }
      
      log.success(`Command ${cleanCmd} executed successfully for ${from.split('@')[0]}`);
    } else {
      // ✅ COMMAND TIDAK DIKENAL
      await handleUnknownCommand(sock, from, cleanCmd);
    }

  } catch (error) {
    // ✅ ERROR HANDLING
    await handleCommandError(sock, from, error, body);
  }
};

// ✅ EXPORT HANDLER
module.exports = { 
  handleCommand,
  
  // ✅ EXPORT UNTUK TESTING (optional)
  _private: {
    COMMAND_CONFIG,
    SCHOOL_COMMANDS,
    handleBroadcastCommand,
    handleHelpCommand,
    handleUnknownCommand,
    handleCommandError,
    validateArgs,
    isSchoolCommand
  }
};