// ui/buttons.js - INTERACTIVE BUTTONS GENERATOR FOR @whiskeysockets/baileys@7.0.0-rc14
//
// Implementation strategy:
//   1. PRIMARY: interactiveMessage with quick_reply / cta_url nativeFlow via relayMessage
//      - sock.user.id MUST be used as userJid
//   2. FALLBACK: plain text if relayMessage throws or is unavailable
//
const { generateWAMessageFromContent, proto } = require('@whiskeysockets/baileys');
const { log } = require('../utils/logger');

/**
 * Send an Interactive Buttons message or fallback to plain text.
 * Buttons format: [{ id: '.cmd', text: 'Button Text' }, ...]
 */
const sendInteractiveButtons = async (
  sock,
  jid,
  { header = '', title = '', body, footer = '', buttons = [] },
  options = {}
) => {
  // ─── PRIMARY: interactiveMessage via relayMessage ─────────────────────────
  try {
    const userJid = sock.user?.id;
    if (!userJid) throw new Error('sock.user.id not available — socket not connected');

    const nativeButtons = buttons.map(btn => {
      if (btn.type === 'url') {
        return {
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({
            display_text:  btn.text,
            url:           btn.url,
            merchant_url:  btn.url,
          }),
        };
      }
      // Default: quick_reply
      return {
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({
          display_text: btn.text,
          id:           btn.id || btn.text,
        }),
      };
    });

    const interactiveMessage = proto.Message.InteractiveMessage.create({
      body:   proto.Message.InteractiveMessage.Body.create({ text: body || '' }),
      footer: proto.Message.InteractiveMessage.Footer.create({ text: footer || '' }),
      header: proto.Message.InteractiveMessage.Header.create({
        title:           header || title || '',
        hasVideoMessage: false,
      }),
      nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
        buttons: nativeButtons,
      }),
    });

    const msgOptions = { userJid };
    if (options.quoted) msgOptions.quoted = options.quoted;

    const waMessage = generateWAMessageFromContent(
      jid,
      { interactiveMessage },
      msgOptions
    );

    await sock.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id });
    log.info(`Interactive buttons sent to ${jid.split('@')[0]}`);
    return true;

  } catch (err) {
    log.warning(`Interactive buttons via relayMessage failed (${err.message}), using text fallback`);
  }

  // ─── FALLBACK: plain text ─────────────────────────────────────────────────
  try {
    let text = '';
    if (header || title) text += `*${header || title}*\n\n`;
    if (body)            text += `${body}`;

    if (buttons?.length) {
      text += `\n\n📌 *PILIHAN:*\n`;
      buttons.forEach(btn => {
        if (btn.type === 'url') {
          text += `• *${btn.text}*: ${btn.url}\n`;
        } else {
          text += `• *${btn.text}* — \`${btn.id}\`\n`;
        }
      });
    }
    if (footer) text += `\n_${footer}_`;

    const sendOpts = options.quoted ? { quoted: options.quoted } : {};
    await sock.sendMessage(jid, { text }, sendOpts);
    return false;
  } catch (fallbackErr) {
    log.error(`Button text fallback also failed: ${fallbackErr.message}`);
    return false;
  }
};

module.exports = { sendInteractiveButtons };
