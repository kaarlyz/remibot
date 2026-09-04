const makeWASocket = require('/home/vallencia/Documents/myfxjournal/server/node_modules/@whiskeysockets/baileys').default;
const { useMultiFileAuthState, Browsers } = require('/home/vallencia/Documents/myfxjournal/server/node_modules/@whiskeysockets/baileys');
const pino = require('pino');

(async () => {
  const { state } = await useMultiFileAuthState('auth_myfx_exact');
  
  const sock = makeWASocket({
    auth: state,
    browser: Browsers.macOS('Desktop'),
    syncFullHistory: false,
    logger: pino({ level: 'info' })
  });

  sock.ev.on('connection.update', (update) => {
    console.log('Update:', update);
    if (update.qr) {
      console.log('SUCCESS: QR generated successfully!');
      process.exit(0);
    }
    if (update.connection === 'close') {
      const code = update.lastDisconnect?.error?.output?.statusCode;
      const data = update.lastDisconnect?.error?.data;
      console.log('FAILED: Connection closed with code:', code, 'data:', data);
      process.exit(1);
    }
  });

  setTimeout(() => {
    console.log('TIMEOUT');
    process.exit(2);
  }, 12000);
})();
