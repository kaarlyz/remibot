const fs = require('fs').promises;
const path = require('path');

const RESTART_FILE = path.join(__dirname, '../restart_pending.json');

class RestartManager {
  // ✅ TAMBAHKAN: alias untuk saveRestartRequest
  static async addPendingRestart(chatId) {
    return this.saveRestartRequest(chatId);
  }

  static async saveRestartRequest(chatId) {
    try {
      const requests = { 
        chatId, 
        timestamp: Date.now(),
        pending: true 
      };
      
      await fs.writeFile(RESTART_FILE, JSON.stringify(requests, null, 2));
      console.log(`✅ Saved restart request from ${chatId}`);
    } catch (error) {
      console.error('❌ Failed to save restart request:', error);
    }
  }

  static async getPendingRequest() {
    try {
      const data = await fs.readFile(RESTART_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist - this is normal
        return null;
      }
      console.error('❌ Error reading restart file:', error);
      return null;
    }
  }

  static async clearPendingRequest() {
    try {
      await fs.unlink(RESTART_FILE);
      console.log('✅ Cleared restart pending file');
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error('❌ Error clearing restart file:', error);
      }
    }
  }
}

module.exports = RestartManager;