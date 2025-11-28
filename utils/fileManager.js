const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { log } = require('./logger');
const CONFIG = require('../config/config');

const initializeFiles = () => {
  try {
    // Create data directory if not exists
    if (!fs.existsSync('./data')) {
      fs.mkdirSync('./data');
    }

    // Initialize broadcast_responses.json
    if (!fs.existsSync(CONFIG.dbFile)) {
      const initialDb = { broadcasts: {}, responses: [] };
      fs.writeFileSync(CONFIG.dbFile, JSON.stringify(initialDb, null, 2));
      log.success('Created broadcast_responses.json');
    }

    // Initialize sent_members.json
    if (!fs.existsSync(CONFIG.sentMembersFile)) {
      const initialSent = { members: [], lastReset: Date.now() };
      fs.writeFileSync(CONFIG.sentMembersFile, JSON.stringify(initialSent, null, 2));
      log.success('Created sent_members.json');
    }

    return true;
  } catch (error) {
    log.error(`Failed to initialize files: ${error.message}`);
    return false;
  }
};

const uploadImage = async (buffer) => {
  try {
    const form = new FormData();
    form.append('file', buffer, { filename: `image_${Date.now()}.jpg` });

    const response = await axios.post('https://tmpfiles.org/api/v1/upload', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });

    if (response.data?.data?.url) {
      return response.data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
    }

    throw new Error('Upload failed');
  } catch (error) {
    log.error(`Upload error: ${error.message}`);
    throw error;
  }
};

const createVCardFromResponses = (responses) => {
  return responses.map((contact) => {
    const phoneNumber = contact.phoneNumber;
    const contactName = contact.name || `Contact_${Math.floor(1000 + Math.random() * 9000)}`;
    const escapedName = ('' + contactName).replace(/[\\:,;]/g, '');

    return `BEGIN:VCARD
VERSION:3.0
FN:${escapedName}
TEL;type=CELL;type=VOICE;waid=${phoneNumber}:+${phoneNumber}
NOTE:BC Response - ${new Date(contact.timestamp).toLocaleString('id-ID')}
END:VCARD`;
  }).join('\n\n');
};

// New: Backup database
const backupDatabase = () => {
  try {
    if (fs.existsSync(CONFIG.dbFile)) {
      const backupFile = `${CONFIG.dbFile}.backup.${Date.now()}`;
      fs.copyFileSync(CONFIG.dbFile, backupFile);
      log.success(`Database backed up to: ${backupFile}`);
      return backupFile;
    }
  } catch (error) {
    log.error(`Backup failed: ${error.message}`);
  }
  return null;
};

module.exports = {
  initializeFiles,
  uploadImage,
  createVCardFromResponses,
  backupDatabase
};