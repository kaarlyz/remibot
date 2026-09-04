// ui/formatter.js - TEXT & CARD FORMATTING UTILITIES FOR REMIBOT NEXT
const EMOJIS = {
  BOT: '🤖',
  SCHOOL: '📚',
  TASK: '📋',
  SCHEDULE: '📅',
  UPLOAD: '📤',
  AI: '🧠',
  TOOLS: '🛠️',
  ANIME: '🎨',
  CHAT: '💬',
  BROADCAST: '📢',
  SYSTEM: '⚙️',
  STATUS: '📊',
  SUCCESS: '✅',
  ERROR: '❌',
  WARNING: '⚠️',
  INFO: 'ℹ️',
  TIP: '💡',
  DEADLINE: '⏰',
  REGISTER: '🔔',
  USER: '👤',
  ADMIN: '🛡️',
  OWNER: '👑',
  SEARCH: '🔍',
  PING: '🏓',
  BULLET: '•',
  ARROW: '▸'
};

/**
 * Clean card header/footer decorator
 */
const createCard = ({ title, body, footer, status }) => {
  let card = `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┈━╮\n`;
  if (title) card += `        ${title}\n`;
  card += `╰┈━──────────────────────────────╯\n\n`;
  
  if (status) {
    card += `${EMOJIS.STATUS} *Status:* ${status}\n\n`;
  }
  
  card += body;
  
  if (footer) {
    card += `\n\n${EMOJIS.TIP} ${footer}`;
  }
  
  return card;
};

/**
 * Alert card for error/warning/success
 */
const createAlert = (type, title, message) => {
  const icons = {
    success: EMOJIS.SUCCESS,
    error: EMOJIS.ERROR,
    warning: EMOJIS.WARNING,
    info: EMOJIS.INFO
  };
  
  const icon = icons[type] || EMOJIS.INFO;
  return `${icon} *${title}*\n\n${message}`;
};

/**
 * Format bytes to readable string (e.g. 5.2 MB)
 */
const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Format uptime to string
 */
const formatUptime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hours}h ${minutes}m ${secs}s`;
};

module.exports = {
  EMOJIS,
  createCard,
  createAlert,
  formatBytes,
  formatUptime
};
