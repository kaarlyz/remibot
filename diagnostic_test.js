// diagnostic_test.js — RemiBot Interactive Message Diagnosis
// Run: node diagnostic_test.js [TARGET_JID]
//
// Tests:
//  1. Plain text via sock.sendMessage                            (baseline)
//  2. interactiveMessage/nativeFlow via relayMessage             (confirmed DROPPED)
//  3. Plain text again                                           (confirm still alive)
//  4. proto.Message.ListMessage via relayMessage                 (← the fix)

const {
  default: makeWASocket,
  useMultiFileAuthState,
  Browsers,
  fetchLatestBaileysVersion,
  generateWAMessageFromContent,
  proto,
  DisconnectReason
} = require('@whiskeysockets/baileys');
const pino = require('pino');

const TARGET_JID = process.argv[2] || null;

async function run() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
  const { version }          = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'warn' }),
    auth: state,
    browser: Browsers.macOS('Desktop'),
    printQRInTerminal: false,
    syncFullHistory: false,
  });

  sock.ev.on('creds.update', saveCreds);

  const sentIds = new Set();
  sock.ev.on('messages.update', updates => {
    for (const u of updates) {
      if (sentIds.has(u.key.id)) {
        console.log(`\n[DELIVERY] msgId=${u.key.id} status=${u.update?.status}`);
      }
    }
  });

  sock.ev.on('connection.update', async update => {
    const { connection, lastDisconnect } = update;

    if (connection !== 'open') {
      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        if (code === DisconnectReason.connectionReplaced) {
          console.log('\n[INFO] connectionReplaced — another session took over.');
          process.exit(0);
        }
        console.error('[ERROR] Closed, code:', code);
        process.exit(1);
      }
      return;
    }

    const userJid  = sock.user.id;                             // 628xxx:74@s.whatsapp.net
    const phoneJid = userJid.split(':')[0] + '@s.whatsapp.net';
    const testJid  = TARGET_JID || phoneJid;

    console.log('\n=== CONNECTION OPEN ===');
    console.log('userJid :', userJid);
    console.log('testJid :', testJid);

    await sleep(1000);

    // ── TEST 1: plain text (baseline) ──────────────────────────────────────
    console.log('\n[TEST 1] Plain text...');
    try {
      const r = await sock.sendMessage(testJid, { text: '🔧 [TEST 1] Plain text — baseline ✅' });
      sentIds.add(r?.key?.id);
      console.log('[TEST 1] Sent. msgId:', r?.key?.id);
    } catch (e) { console.error('[TEST 1] FAILED:', e.message); }

    await sleep(2500);

    // ── TEST 2: interactiveMessage / nativeFlow ────────────────────────────
    console.log('\n[TEST 2] interactiveMessage (nativeFlow single_select)...');
    try {
      const interactiveMessage = proto.Message.InteractiveMessage.create({
        body:   proto.Message.InteractiveMessage.Body.create({ text: 'Body text' }),
        footer: proto.Message.InteractiveMessage.Footer.create({ text: 'Footer' }),
        header: proto.Message.InteractiveMessage.Header.create({ title: 'TEST 2 — nativeFlow', hasVideoMessage: false }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
          buttons: [{
            name: 'single_select',
            buttonParamsJson: JSON.stringify({
              title: 'Open',
              sections: [{ title: 'S1', rows: [{ id: '.ping', title: 'Ping', description: '', header: '' }] }]
            })
          }]
        })
      });
      const wm2 = generateWAMessageFromContent(testJid, { interactiveMessage }, { userJid });
      await sock.relayMessage(testJid, wm2.message, { messageId: wm2.key.id });
      sentIds.add(wm2.key.id);
      console.log('[TEST 2] relayed. msgId:', wm2.key.id, '← Watch for DELIVERY event');
    } catch (e) { console.error('[TEST 2] FAILED:', e.message); }

    await sleep(2500);

    // ── TEST 3: plain text bridge ──────────────────────────────────────────
    console.log('\n[TEST 3] Plain text bridge...');
    try {
      const r = await sock.sendMessage(testJid, { text: '🔧 [TEST 3] If you see this but NOT TEST 2 as interactive → nativeFlow is DROPPED.' });
      sentIds.add(r?.key?.id);
      console.log('[TEST 3] Sent. msgId:', r?.key?.id);
    } catch (e) { console.error('[TEST 3] FAILED:', e.message); }

    await sleep(2500);

    // ── TEST 4: proto.Message.ListMessage (legacy list format) ────────────
    console.log('\n[TEST 4] proto.Message.ListMessage (legacy SINGLE_SELECT)...');
    try {
      const listMessage = proto.Message.ListMessage.create({
        title:       '🤖 RemiBot Next — TEST 4',
        description: 'Pilih menu di bawah untuk memulai.',
        footerText:  'Powered by RemiBot',
        buttonText:  '📂 Buka Menu',
        listType:    proto.Message.ListMessage.ListType.SINGLE_SELECT,
        sections: [
          {
            title: '⚙️ Sistem',
            rows: [
              { rowId: '.ping',   title: '🏓 Ping',   description: 'Test respons bot' },
              { rowId: '.status', title: '📊 Status', description: 'Info sistem & memory' },
            ]
          },
          {
            title: '📚 Sekolah',
            rows: [
              { rowId: '.schoolmenu',  title: '🏫 Menu Sekolah', description: 'Fitur tugas & jadwal' },
              { rowId: '.listtugas',   title: '📋 Daftar Tugas', description: 'Lihat semua tugas' },
            ]
          }
        ]
      });

      const wm4 = generateWAMessageFromContent(testJid, { listMessage }, { userJid });
      console.log('[TEST 4] payload type:', Object.keys(wm4.message));
      console.log('[TEST 4] msgId:', wm4.key.id);

      await sock.relayMessage(testJid, wm4.message, { messageId: wm4.key.id });
      sentIds.add(wm4.key.id);
      console.log('[TEST 4] relayed. ← DOES THIS APPEAR AS INTERACTIVE LIST IN WHATSAPP?');
    } catch (e) { console.error('[TEST 4] FAILED:', e.message); }

    await sleep(2500);

    // ── TEST 5: plain text confirmation ───────────────────────────────────
    console.log('\n[TEST 5] Final confirmation text...');
    try {
      const r = await sock.sendMessage(testJid, {
        text: '🔧 [TEST 5] Diagnosis done.\n\n' +
              '• TEST 1 ✅ visible = plain text works\n' +
              '• TEST 2 visible = nativeFlow works (unlikely)\n' +
              '• TEST 4 visible as list = listMessage works ← target\n' +
              '• TEST 2 missing, TEST 4 missing = WA drops both formats on this account'
      });
      sentIds.add(r?.key?.id);
      console.log('[TEST 5] Sent.');
    } catch (e) { console.error('[TEST 5] FAILED:', e.message); }

    console.log('\n=== Waiting 6s for delivery events... ===');
    await sleep(6000);

    console.log('\n=== DIAGNOSIS COMPLETE ===');
    process.exit(0);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
run().catch(e => { console.error('Fatal:', e); process.exit(1); });
