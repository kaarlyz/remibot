// ui/designSystem.js - CENTRALIZED DESIGN SYSTEM & UI BUILDER FOR REMIBOT NEXT
const { EMOJIS, createCard, createAlert, formatBytes, formatUptime } = require('./formatter');
const { sendInteractiveButtons } = require('./buttons');
const { sendInteractiveList } = require('./lists');
const { log } = require('../utils/logger');

class UI {
  /**
   * Send reaction emoji to message
   */
  static async react(sock, jid, msgKey, emoji = '⏳') {
    try {
      if (!msgKey) return;
      await sock.sendMessage(jid, { react: { text: emoji, key: msgKey } });
    } catch (e) {
      log.debug(`Failed to react emoji: ${e.message}`);
    }
  }

  /**
   * Clear reaction emoji
   */
  static async clearReact(sock, jid, msgKey) {
    await this.react(sock, jid, msgKey, '');
  }

  /**
   * Send Error Alert Response
   */
  static async sendError(sock, jid, title, message, quoted = null) {
    const text = createAlert('error', title, message);
    return sock.sendMessage(jid, { text }, { quoted });
  }

  /**
   * Send Success Alert Response
   */
  static async sendSuccess(sock, jid, title, message, quoted = null) {
    const text = createAlert('success', title, message);
    return sock.sendMessage(jid, { text }, { quoted });
  }

  /**
   * Send Warning Alert Response
   */
  static async sendWarning(sock, jid, title, message, quoted = null) {
    const text = createAlert('warning', title, message);
    return sock.sendMessage(jid, { text }, { quoted });
  }

  /**
   * Send Info Response
   */
  static async sendInfo(sock, jid, title, message, quoted = null) {
    const text = createAlert('info', title, message);
    return sock.sendMessage(jid, { text }, { quoted });
  }

  /**
   * Send Card Response
   */
  static async sendCard(sock, jid, options, quoted = null) {
    const text = createCard(options);
    return sock.sendMessage(jid, { text }, { quoted });
  }

  /**
   * Send Interactive Buttons
   */
  static async sendButtons(sock, jid, payload, options = {}) {
    return sendInteractiveButtons(sock, jid, payload, options);
  }

  /**
   * Send Interactive List / Selectable Menu
   */
  static async sendList(sock, jid, payload, options = {}) {
    return sendInteractiveList(sock, jid, payload, options);
  }
}

module.exports = {
  UI,
  EMOJIS,
  createCard,
  createAlert,
  formatBytes,
  formatUptime
};
