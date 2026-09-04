// ui/lists.js - LIST MESSAGE GENERATOR FOR @whiskeysockets/baileys@7.0.0-rc14
//
// DIAGNOSIS RESULT (2026-08-23):
//   - interactiveMessage + nativeFlowMessage via relayMessage → SILENTLY DROPPED
//     by WA server on personal accounts. No delivery event, no error.
//   - listMessage via generateWAMessageFromContent + relayMessage → to be tested
//   - Plain text via sock.sendMessage → WORKS (status 2 confirmed)
//
// STRATEGY:
//   1. PRIMARY: proto.Message.ListMessage via generateWAMessageFromContent + relayMessage
//      This is the legacy list format (pre-nativeFlow) that WhatsApp still supports
//      on personal accounts.
//   2. FALLBACK: formatted plain text via sock.sendMessage()
//
const { generateWAMessageFromContent, proto } = require('@whiskeysockets/baileys');
const { log } = require('../utils/logger');

/**
 * Send a WhatsApp List Message (SINGLE_SELECT) or fallback to plain text.
 *
 * sections format:
 *   [{ title: 'Section', rows: [{ id: '.cmd', title: 'Title', description: 'Desc' }] }]
 */
const sendInteractiveList = async (
  sock,
  jid,
  { buttonText = 'Pilih Menu', title = '', body, footer = '', sections = [] },
  options = {}
) => {
  // ─── PRIMARY: listMessage via relayMessage ────────────────────────────────
  // proto.Message.ListMessage is the pre-nativeFlow list format.
  // It renders as a tappable list with a button in personal WA accounts.
  try {
    const userJid = sock.user?.id;
    if (!userJid) throw new Error('sock.user.id not available');

    const listMessage = proto.Message.ListMessage.create({
      title,
      description: body || '',
      footerText: footer || '',
      buttonText,
      listType: proto.Message.ListMessage.ListType.SINGLE_SELECT,
      sections: sections.map(sec => ({
        title: sec.title,
        rows: sec.rows.map(r => ({
          rowId: r.id,
          title: r.title,
          description: r.description || '',
        })),
      })),
    });

    const msgOptions = { userJid };
    if (options.quoted) msgOptions.quoted = options.quoted;

    const waMessage = generateWAMessageFromContent(
      jid,
      { listMessage },
      msgOptions
    );

    log.info(`[UI] listMessage payload → jid=${jid} msgId=${waMessage.key.id} sections=${sections.length}`);
    await sock.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id });
    log.info(`[UI] listMessage relayed to ${jid.split('@')[0]}`);
    return true;

  } catch (err) {
    log.warning(`[UI] listMessage failed (${err.message}), falling back to plain text`);
  }

  // ─── FALLBACK: plain text ─────────────────────────────────────────────────
  try {
    let text = '';
    if (title)  text += `*${title}*\n\n`;
    if (body)   text += `${body}\n`;
    text += `\n📋 *DAFTAR PILIHAN:*\n`;
    sections.forEach(sec => {
      text += `\n📂 *${sec.title.toUpperCase()}*\n`;
      sec.rows.forEach(r => {
        text += `▸ *${r.title}* (\`${r.id}\`)\n`;
        if (r.description) text += `  _${r.description}_\n`;
      });
    });
    if (footer) text += `\n_${footer}_`;

    const sendOpts = options.quoted ? { quoted: options.quoted } : {};
    await sock.sendMessage(jid, { text }, sendOpts);
    log.info(`[UI] Text fallback menu sent to ${jid.split('@')[0]}`);
    return false;
  } catch (fallbackErr) {
    log.error(`[UI] Text fallback also failed: ${fallbackErr.message}`);
    return false;
  }
};

module.exports = { sendInteractiveList };
