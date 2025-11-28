const fs = require('fs');
const CONFIG = require('../config/config');
const { log } = require('./logger');

// Broadcast Database Functions
const loadDatabase = () => {
  try {
    if (!fs.existsSync(CONFIG.dbFile)) {
      return { broadcasts: {}, responses: [] };
    }

    const data = fs.readFileSync(CONFIG.dbFile, 'utf8').trim();
    if (!data) return { broadcasts: {}, responses: [] };

    const parsed = JSON.parse(data);
    return {
      broadcasts: parsed.broadcasts || {},
      responses: parsed.responses || []
    };
  } catch (error) {
    log.error(`Failed to load database: ${error.message}`);
    return { broadcasts: {}, responses: [] };
  }
};

const saveDatabase = (db) => {
  try {
    const validatedDb = {
      broadcasts: db.broadcasts || {},
      responses: db.responses || []
    };
    fs.writeFileSync(CONFIG.dbFile, JSON.stringify(validatedDb, null, 2));
    return true;
  } catch (error) {
    log.error(`Failed to save database: ${error.message}`);
    return false;
  }
};

const addBroadcastSession = (sessionId, groupName, totalMembers) => {
  const db = loadDatabase();
  db.broadcasts[sessionId] = {
    groupName,
    totalMembers,
    timestamp: Date.now(),
    active: true,
    paused: false,
    stats: { success: 0, failed: 0, skipped: 0, sent: 0 }
  };
  saveDatabase(db);
};

const updateBroadcastStats = (sessionId, stats) => {
  const db = loadDatabase();
  if (db.broadcasts[sessionId]) {
    db.broadcasts[sessionId].stats = { ...db.broadcasts[sessionId].stats, ...stats };
    saveDatabase(db);
  }
};

const completeBroadcastSession = (sessionId, finalStats) => {
  const db = loadDatabase();
  if (db.broadcasts[sessionId]) {
    db.broadcasts[sessionId].active = false;
    db.broadcasts[sessionId].completedAt = Date.now();
    db.broadcasts[sessionId].stats = finalStats;
    saveDatabase(db);
  }
};

const addResponse = (sessionId, phoneNumber, name, message) => {
  const db = loadDatabase();
  const response = {
    sessionId,
    phoneNumber,
    name: name || 'Unknown',
    message,
    timestamp: Date.now()
  };
  db.responses.push(response);
  saveDatabase(db);
  log.success(`Response saved: ${name} (${phoneNumber})`);
};

const getResponsesBySession = (sessionId) => {
  const db = loadDatabase();
  return db.responses.filter(r => r.sessionId === sessionId);
};

const clearDatabase = () => {
  try {
    const empty = { broadcasts: {}, responses: [] };
    saveDatabase(empty);
    return true;
  } catch (err) {
    log.error(`Clear DB error: ${err.message}`);
    return false;
  }
};

// Sent Members Management
const loadSentMembers = () => {
  try {
    if (!fs.existsSync(CONFIG.sentMembersFile)) {
      return { members: [], lastReset: Date.now() };
    }

    const data = fs.readFileSync(CONFIG.sentMembersFile, 'utf8').trim();
    if (!data) return { members: [], lastReset: Date.now() };

    const parsed = JSON.parse(data);
    return {
      members: parsed.members || [],
      lastReset: parsed.lastReset || Date.now()
    };
  } catch (err) {
    log.error(`Failed to load sent members: ${err.message}`);
    return { members: [], lastReset: Date.now() };
  }
};

const saveSentMembers = (obj) => {
  try {
    fs.writeFileSync(CONFIG.sentMembersFile, JSON.stringify(obj, null, 2));
    return true;
  } catch (err) {
    log.error(`Failed to save sent members: ${err.message}`);
    return false;
  }
};

const addSentMember = (phoneNumber) => {
  const sent = loadSentMembers();
  if (!sent.members.includes(phoneNumber)) {
    sent.members.push(phoneNumber);
    saveSentMembers(sent);
  }
};

const isMemberSent = (phoneNumber) => {
  const sent = loadSentMembers();
  return sent.members.includes(phoneNumber);
};

const resetSentMembers = () => {
  const obj = { members: [], lastReset: Date.now() };
  return saveSentMembers(obj);
};

const checkAndAutoReset = () => {
  const sent = loadSentMembers();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  if (!sent.lastReset || (Date.now() - sent.lastReset) > sevenDays) {
    resetSentMembers();
    log.system('Auto-reset sent members (7 days passed)');
  }
};

module.exports = {
  // Broadcast functions
  loadDatabase,
  saveDatabase,
  addBroadcastSession,
  updateBroadcastStats,
  completeBroadcastSession,
  addResponse,
  getResponsesBySession,
  clearDatabase,
  
  // Sent members functions
  loadSentMembers,
  saveSentMembers,
  addSentMember,
  isMemberSent,
  resetSentMembers,
  checkAndAutoReset
};