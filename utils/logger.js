// utils/logger.js - ENHANCED VERSION
const chalk = require('chalk');
const fs = require('fs').promises;
const path = require('path');

// ✅ LOG CONFIGURATION
const LOG_CONFIG = {
  debug: process.env.DEBUG === 'true',
  logToFile: process.env.LOG_TO_FILE === 'true',
  logDir: './logs',
  maxFileSize: 5 * 1024 * 1024, // 5MB
  colors: {
    info: chalk.hex('#3498db'),    // Blue
    success: chalk.hex('#2ecc71'), // Green
    error: chalk.hex('#e74c3c'),   // Red
    warning: chalk.hex('#f39c12'), // Orange
    system: chalk.hex('#9b59b6'),  // Purple
    debug: chalk.hex('#95a5a6'),   // Gray
    broadcast: chalk.hex('#1abc9c'), // Teal
    school: chalk.hex('#e67e22'),   // Carrot
    database: chalk.hex('#34495e')  // Dark blue
  }
};

// ✅ BANNER WITH VERSION & FEATURES
const showBanner = () => {
  console.clear();
  console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════╗
║                WhatsApp Bot - KIMMY v4.0             ║
║                  Ultimate School Edition             ║
║                                                       ║
║  ✨  AI Copilot Integration                          ║
║  📚  School Management System                       ║
║  🎨  Image to Anime Converter                        ║
║  📱  Fake iPhone Chat Maker                         ║
║  📢  Advanced Broadcast System                      ║
║  🔔  Smart Reminder System                          ║
║  🛡️   Anti-Ban Protection                           ║
║  📊  Smart Analytics                                ║
║  🔄  Auto Restart & Recovery                        ║
║  ⚡  Optimized Performance                          ║
║                                                       ║
║  🔍  Debug Mode: ${LOG_CONFIG.debug ? 'ON' : 'OFF'}                          ║
║  📝  File Logging: ${LOG_CONFIG.logToFile ? 'ON' : 'OFF'}                        ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `));
};

// ✅ TIMESTAMP FORMATTER
const getTimestamp = () => {
  return new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// ✅ LOG FILE MANAGEMENT
const ensureLogDir = async () => {
  try {
    await fs.access(LOG_CONFIG.logDir);
  } catch {
    await fs.mkdir(LOG_CONFIG.logDir, { recursive: true });
  }
};

const getLogFileName = () => {
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  return `bot-${date}.log`;
};

const writeToLogFile = async (level, message) => {
  if (!LOG_CONFIG.logToFile) return;
  
  try {
    await ensureLogDir();
    const logFile = path.join(LOG_CONFIG.logDir, getLogFileName());
    const logEntry = `[${getTimestamp()}] [${level.toUpperCase()}] ${message}\n`;
    
    await fs.appendFile(logFile, logEntry, 'utf8');
  } catch (error) {
    console.error('Failed to write to log file:', error.message);
  }
};

// ✅ FORMATTED LOGGER WITH EMOJI
const log = {
  // Basic log levels
  info: (msg) => {
    const formatted = `${LOG_CONFIG.colors.info('ℹ')} ${chalk.blue('[INFO]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('info', msg);
  },
  
  success: (msg) => {
    const formatted = `${LOG_CONFIG.colors.success('✓')} ${chalk.green('[SUCCESS]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('success', msg);
  },
  
  error: (msg) => {
    const formatted = `${LOG_CONFIG.colors.error('✗')} ${chalk.red('[ERROR]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('error', msg);
  },
  
  warning: (msg) => {
    const formatted = `${LOG_CONFIG.colors.warning('⚠')} ${chalk.yellow('[WARNING]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('warning', msg);
  },
  
  warn: (msg) => {
    // Alias for warning
    const formatted = `${LOG_CONFIG.colors.warning('⚠')} ${chalk.yellow('[WARNING]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('warning', msg);
  },
  
  system: (msg) => {
    const formatted = `${LOG_CONFIG.colors.system('⚙')} ${chalk.magenta('[SYSTEM]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('system', msg);
  },
  
  debug: (msg) => {
    if (!LOG_CONFIG.debug) return;
    const formatted = `${LOG_CONFIG.colors.debug('🐛')} ${chalk.gray('[DEBUG]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('debug', msg);
  },

  // ✅ MODULE-SPECIFIC LOGGING
  broadcast: {
    start: (sessionId, total, groupName = 'Unknown') => {
      const msg = `Session ${sessionId} started for ${total} members in "${groupName}"`;
      const formatted = `${LOG_CONFIG.colors.broadcast('📢')} ${chalk.cyan('[BROADCAST]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('broadcast', msg);
    },
    
    progress: (sessionId, current, total, success, failed) => {
      const percentage = ((current / total) * 100).toFixed(1);
      const msg = `Session ${sessionId}: ${current}/${total} (${percentage}%) | ✓${success} ✗${failed}`;
      const formatted = `${LOG_CONFIG.colors.broadcast('📤')} ${chalk.cyan('[BROADCAST]')} ${chalk.white(msg)}`;
      console.log(formatted);
    },
    
    complete: (sessionId, success, failed, skipped, duration) => {
      const msg = `Session ${sessionId} completed in ${duration}s: ${success} sent, ${failed} failed, ${skipped} skipped`;
      const formatted = `${LOG_CONFIG.colors.broadcast('✅')} ${chalk.cyan('[BROADCAST]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('broadcast', msg);
    },
    
    pause: (sessionId) => {
      const msg = `Session ${sessionId} paused`;
      const formatted = `${LOG_CONFIG.colors.broadcast('⏸️')} ${chalk.cyan('[BROADCAST]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('broadcast', msg);
    },
    
    resume: (sessionId) => {
      const msg = `Session ${sessionId} resumed`;
      const formatted = `${LOG_CONFIG.colors.broadcast('▶️')} ${chalk.cyan('[BROADCAST]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('broadcast', msg);
    }
  },

  // ✅ SCHOOL MODULE LOGGING
  school: {
    command: (user, command, args) => {
      const shortArgs = args ? (args.length > 20 ? args.substring(0, 20) + '...' : args) : '';
      const msg = `Command from ${user}: ${command} ${shortArgs}`;
      const formatted = `${LOG_CONFIG.colors.school('⌨️')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },

    upload: (id, sender, description) => {
      const user = sender.split('@')[0];
      const shortDesc = description.length > 30 ? description.substring(0, 30) + '...' : description;
      const msg = `Upload ${id} by ${user}: ${shortDesc}`;
      const formatted = `${LOG_CONFIG.colors.school('📤')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },
    
    reminder: (taskId, daysLeft, recipients) => {
      const msg = `Reminder for ${taskId} (${daysLeft} days left) sent to ${recipients} recipients`;
      const formatted = `${LOG_CONFIG.colors.school('🔔')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },
    
    roster: (day, user) => {
      const msg = `Roster viewed for ${day || 'all days'} by ${user}`;
      const formatted = `${LOG_CONFIG.colors.school('📅')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },
    
    register: (user, target = 'self') => {
      const msg = `Student registered: ${user} (${target})`;
      const formatted = `${LOG_CONFIG.colors.school('👤')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },

    studentList: (user, count) => {
      const msg = `Student list viewed by ${user}: ${count} students`;
      const formatted = `${LOG_CONFIG.colors.school('👥')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },

    stats: (user, stats) => {
      const msg = `Database stats viewed by ${user}: ${stats.tasks} tasks, ${stats.students} students`;
      const formatted = `${LOG_CONFIG.colors.school('📊')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },

    info: (user) => {
      const msg = `School info viewed by ${user}`;
      const formatted = `${LOG_CONFIG.colors.school('ℹ️')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    },

    databaseClear: (user) => {
      const msg = `⚠️ Database cleared by ${user}`;
      const formatted = `${LOG_CONFIG.colors.school('🔥')} ${chalk.hex('#e67e22')('[SCHOOL]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('school', msg);
    }
  },

  // ✅ DATABASE LOGGING
  database: {
    save: (operation, data) => {
      const msg = `DB ${operation}: ${typeof data === 'string' ? data : JSON.stringify(data).substring(0, 50)}`;
      const formatted = `${LOG_CONFIG.colors.database('💾')} ${chalk.hex('#34495e')('[DATABASE]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('database', msg);
    },
    
    load: (operation, count) => {
      const msg = `DB ${operation}: loaded ${count} records`;
      const formatted = `${LOG_CONFIG.colors.database('📂')} ${chalk.hex('#34495e')('[DATABASE]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('database', msg);
    },
    
    cleanup: (removedCount) => {
      const msg = `DB cleanup: removed ${removedCount} corrupted entries`;
      const formatted = `${LOG_CONFIG.colors.database('🧹')} ${chalk.hex('#34495e')('[DATABASE]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('database', msg);
    }
  },

  // ✅ NETWORK & PERFORMANCE LOGGING
  network: {
    request: (url, method) => {
      const msg = `${method} request to ${url}`;
      const formatted = `${chalk.hex('#3498db')('🌐')} ${chalk.blue('[NETWORK]')} ${chalk.white(msg)}`;
      console.log(formatted);
      writeToLogFile('network', msg);
    },
    
    response: (url, statusCode, duration) => {
      const statusColor = statusCode >= 400 ? chalk.red : statusCode >= 300 ? chalk.yellow : chalk.green;
      const msg = `Response from ${url}: ${statusCode} (${duration}ms)`;
      const formatted = `${chalk.hex('#3498db')('📡')} ${chalk.blue('[NETWORK]')} ${statusColor(statusCode)} ${chalk.white(`in ${duration}ms`)}`;
      console.log(formatted);
      writeToLogFile('network', msg);
    }
  },

  // ✅ COMMAND LOGGING
  command: (user, command, args = '') => {
    const shortArgs = args.length > 20 ? args.substring(0, 20) + '...' : args;
    const msg = `Command from ${user}: ${command} ${shortArgs}`;
    const formatted = `${chalk.hex('#f1c40f')('⌨️')} ${chalk.yellow('[COMMAND]')} ${chalk.white(msg)}`;
    console.log(formatted);
    writeToLogFile('command', msg);
  },

  // ✅ MESSAGE LOGGING
  message: (type, from, to = '') => {
    const fromUser = from.split('@')[0];
    const toUser = to ? to.split('@')[0] : '';
    const direction = to ? '→' : '←';
    const msg = to ? `${fromUser} ${direction} ${toUser}` : `${direction} ${fromUser}`;
    const formatted = `${chalk.hex('#2ecc71')('💬')} ${chalk.green('[MESSAGE]')} ${chalk.white(`${type} ${msg}`)}`;
    console.log(formatted);
    writeToLogFile('message', `${type} ${msg}`);
  }
};

// ✅ LOG FILE MANAGEMENT COMMANDS
const logUtils = {
  listLogFiles: async () => {
    try {
      await ensureLogDir();
      const files = await fs.readdir(LOG_CONFIG.logDir);
      return files.filter(file => file.endsWith('.log'));
    } catch (error) {
      return [];
    }
  },
  
  readLogFile: async (filename) => {
    try {
      const filePath = path.join(LOG_CONFIG.logDir, filename);
      const content = await fs.readFile(filePath, 'utf8');
      return content;
    } catch (error) {
      throw new Error(`Cannot read log file: ${error.message}`);
    }
  },
  
  clearOldLogs: async (daysOld = 7) => {
    try {
      await ensureLogDir();
      const files = await fs.readdir(LOG_CONFIG.logDir);
      const cutoff = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
      
      let deletedCount = 0;
      for (const file of files) {
        if (file.endsWith('.log')) {
          const filePath = path.join(LOG_CONFIG.logDir, file);
          const stats = await fs.stat(filePath);
          if (stats.mtimeMs < cutoff) {
            await fs.unlink(filePath);
            deletedCount++;
          }
        }
      }
      
      log.system(`Cleared ${deletedCount} log files older than ${daysOld} days`);
      return deletedCount;
    } catch (error) {
      log.error(`Failed to clear old logs: ${error.message}`);
      return 0;
    }
  }
};

// ✅ EXPORT EVERYTHING
module.exports = { 
  showBanner, 
  log,
  logUtils,
  LOG_CONFIG
};