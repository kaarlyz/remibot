// commands/system/restart.js - RESTART COMMAND (OWNER/ADMIN ONLY)
const RestartManager = require('../../utils/restartManager');
const { UI } = require('../../ui/designSystem');
const { log } = require('../../utils/logger');
const { exec } = require('child_process');

module.exports = {
  name: 'restart',
  aliases: ['reboot'],
  description: 'Restart sistem bot melalui PM2',
  category: 'system',
  permission: 'ADMIN',
  execute: async (sock, { from, msg }) => {
    await RestartManager.saveRestartRequest(from);
    
    await UI.sendInfo(
      sock,
      from,
      'Restart Sistem',
      '🔄 *Memulai Ulang Bot...*\n\nSistem sedang melakukan restart melalui PM2.\nNotifikasi akan dikirim otomatis saat bot kembali online (10-15 detik).',
      msg
    );

    log.system('Restart initiated via command by admin/owner');

    setTimeout(() => {
      exec('pm2 restart remibot --update-env', (error) => {
        if (error) {
          log.error(`PM2 restart failed: ${error.message}. Fallback exit(1).`);
          process.exit(1);
        }
      });
    }, 2000);
  }
};
