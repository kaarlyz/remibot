// utils/database.js - COMPATIBLE WITH YOUR CONFIG
const fs = require('fs');
const path = require('path');
const CONFIG = require('../config/config');
const { log } = require('./logger');

// ✅ FUNGSI BARU: Normalisasi timestamp
const normalizeTimestamp = (timestamp) => {
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === 'string') return new Date(timestamp);
  if (typeof timestamp === 'number') return new Date(timestamp);
  return new Date(); // fallback
};

// ✅ FUNGSI BARU: Normalisasi data upload
const normalizeUpload = (upload) => {
  if (!upload) return null;
  
  return {
    ...upload,
    timestamp: normalizeTimestamp(upload.timestamp),
    deadline: upload.deadline ? normalizeTimestamp(upload.deadline) : null
  };
};

// ✅ FUNGSI BARU: Normalisasi reminder
const normalizeReminder = (reminder) => {
  if (!reminder) return null;
  
  return {
    ...reminder,
    deadline: normalizeTimestamp(reminder.deadline),
    createdAt: reminder.createdAt ? normalizeTimestamp(reminder.createdAt) : new Date(),
    lastSent: reminder.lastSent ? normalizeTimestamp(reminder.lastSent) : null
  };
};

// ✅ STRUCTURE DATABASE YANG LENGKAP
const DEFAULT_DB_STRUCTURE = {
  broadcasts: {},
  responses: [],
  uploads: [],
  unsubscribed: {},
  reminders: [],    // ✅ BARU: untuk fitur reminder
  students: [],     // ✅ BARU: untuk daftar siswa
  settings: {       // ✅ BARU: untuk pengaturan
    reminderHour: 16, // jam 16:00
    reminderDays: [1, 2] // 1 dan 2 hari sebelum deadline
  }
};

// ✅ BUAT FOLDER DATA JIKA BELUM ADA
const ensureDataDir = () => {
  const dataDir = path.dirname(CONFIG.dbFile);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    log.system(`Created data directory: ${dataDir}`);
  }
};

// Broadcast Database Functions
const loadDatabase = () => {
  try {
    ensureDataDir();
    
    if (!fs.existsSync(CONFIG.dbFile)) {
      return DEFAULT_DB_STRUCTURE;
    }

    const data = fs.readFileSync(CONFIG.dbFile, 'utf8').trim();
    if (!data) return DEFAULT_DB_STRUCTURE;

    const parsed = JSON.parse(data);
    
    // ✅ NORMALISASI: Convert semua timestamp
    const normalizedUploads = (parsed.uploads || []).map(normalizeUpload);
    const normalizedReminders = (parsed.reminders || []).map(normalizeReminder);
    
    return {
      broadcasts: parsed.broadcasts || {},
      responses: parsed.responses || [],
      uploads: normalizedUploads,
      unsubscribed: parsed.unsubscribed || {},
      reminders: normalizedReminders,
      students: parsed.students || [],
      settings: parsed.settings || DEFAULT_DB_STRUCTURE.settings
    };
  } catch (error) {
    log.error(`Failed to load database: ${error.message}`);
    return DEFAULT_DB_STRUCTURE;
  }
};

const saveDatabase = (db) => {
  try {
    ensureDataDir();
    
    // ✅ VALIDASI STRUCTURE LENGKAP
    const validatedDb = {
      broadcasts: db.broadcasts || {},
      responses: db.responses || [],
      uploads: db.uploads || [],
      unsubscribed: db.unsubscribed || {},
      reminders: db.reminders || [],
      students: db.students || [],
      settings: db.settings || DEFAULT_DB_STRUCTURE.settings
    };
    
    fs.writeFileSync(CONFIG.dbFile, JSON.stringify(validatedDb, null, 2));
    return true;
  } catch (error) {
    log.error(`Failed to save database: ${error.message}`);
    return false;
  }
};

// ✅ UPLOAD FUNCTIONS dengan timestamp yang benar
const addUpload = (uploadData) => {
  const db = loadDatabase();
  
  // ✅ PASTIKAN: timestamp adalah Date object sebelum disimpan
  const normalizedData = {
    ...uploadData,
    timestamp: normalizeTimestamp(uploadData.timestamp),
    deadline: uploadData.deadline ? normalizeTimestamp(uploadData.deadline) : null
  };
  
  db.uploads.push(normalizedData);
  const success = saveDatabase(db);
  if (success) {
    log.success(`Upload saved: ${uploadData.id} by ${uploadData.sender}`);
  }
  return success;
};

const getUploadsBySender = (sender) => {
  const db = loadDatabase();
  return db.uploads
    .filter(upload => upload.sender === sender)
    .map(normalizeUpload)
    .sort((a, b) => b.timestamp - a.timestamp);
};

const getUploadById = (id, sender = null) => {
  const db = loadDatabase();
  const upload = db.uploads.find(upload => 
    upload.id === id.toUpperCase() && (!sender || upload.sender === sender)
  );
  return upload ? normalizeUpload(upload) : null;
};

const getUploadsBySubject = (sender, subject) => {
  const db = loadDatabase();
  return db.uploads
    .filter(upload => 
      upload.sender === sender && 
      upload.subject && 
      upload.subject.toLowerCase().includes(subject.toLowerCase())
    )
    .map(normalizeUpload)
    .sort((a, b) => b.timestamp - a.timestamp);
};

const getAllUploads = () => {
  const db = loadDatabase();
  return db.uploads
    .map(normalizeUpload)
    .sort((a, b) => b.timestamp - a.timestamp);
};

// ✅ REMINDER FUNCTIONS
const addReminder = (reminderData) => {
  const db = loadDatabase();
  
  const normalizedData = {
    ...reminderData,
    deadline: normalizeTimestamp(reminderData.deadline),
    createdAt: new Date(),
    sent: false,
    lastSent: null
  };
  
  // Hapus reminder lama untuk task yang sama
  db.reminders = db.reminders.filter(r => r.taskId !== reminderData.taskId);
  
  db.reminders.push(normalizedData);
  const success = saveDatabase(db);
  if (success) {
    log.success(`Reminder added for task: ${reminderData.taskId}`);
  }
  return success;
};

const getDueReminders = () => {
  const db = loadDatabase();
  const now = new Date();
  
  return db.reminders
    .filter(reminder => {
      if (reminder.sent) return false;
      
      const deadline = normalizeTimestamp(reminder.deadline);
      const daysUntilDeadline = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
      
      // ✅ Kirim reminder 2 hari dan 1 hari sebelum deadline
      return daysUntilDeadline <= 2 && daysUntilDeadline >= 0;
    })
    .map(normalizeReminder);
};

const markReminderSent = (taskId) => {
  const db = loadDatabase();
  
  const reminderIndex = db.reminders.findIndex(r => r.taskId === taskId);
  if (reminderIndex !== -1) {
    db.reminders[reminderIndex].sent = true;
    db.reminders[reminderIndex].lastSent = new Date();
    saveDatabase(db);
    log.success(`Reminder marked as sent for task: ${taskId}`);
    return true;
  }
  return false;
};

// ✅ STUDENT MANAGEMENT FUNCTIONS
const addStudent = (studentNumber) => {
  const db = loadDatabase();
  
  // Cek jika sudah terdaftar
  if (db.students.includes(studentNumber)) {
    return false;
  }
  
  db.students.push(studentNumber);
  const success = saveDatabase(db);
  if (success) {
    log.success(`Student registered: ${studentNumber}`);
  }
  return success;
};

const removeStudent = (studentNumber) => {
  const db = loadDatabase();
  
  const initialLength = db.students.length;
  db.students = db.students.filter(student => student !== studentNumber);
  
  if (db.students.length === initialLength) {
    return false; // Student not found
  }
  
  const success = saveDatabase(db);
  if (success) {
    log.success(`Student removed: ${studentNumber}`);
  }
  return success;
};

const getRegisteredStudents = () => {
  const db = loadDatabase();
  return db.students || [];
};

// ✅ SETTINGS FUNCTIONS
const updateSettings = (newSettings) => {
  const db = loadDatabase();
  db.settings = { ...db.settings, ...newSettings };
  return saveDatabase(db);
};

const getSettings = () => {
  const db = loadDatabase();
  return db.settings || DEFAULT_DB_STRUCTURE.settings;
};

// Existing broadcast functions...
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
    saveDatabase(DEFAULT_DB_STRUCTURE);
    return true;
  } catch (err) {
    log.error(`Clear DB error: ${err.message}`);
    return false;
  }
};

// Sent Members Management
const loadSentMembers = () => {
  try {
    ensureDataDir();
    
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
    ensureDataDir();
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

// ✅ FUNGSI BARU: Clean up data yang corrupt
const cleanupCorruptedData = () => {
  try {
    const db = loadDatabase();
    let cleanedCount = 0;
    
    // Filter out entries dengan timestamp invalid
    db.uploads = db.uploads.filter(upload => {
      if (!upload || !upload.id || !upload.sender) {
        cleanedCount++;
        return false;
      }
      
      const timestamp = normalizeTimestamp(upload.timestamp);
      if (isNaN(timestamp.getTime())) {
        cleanedCount++;
        return false;
      }
      
      return true;
    });
    
    // Clean reminders
    db.reminders = db.reminders.filter(reminder => {
      if (!reminder || !reminder.taskId) {
        cleanedCount++;
        return false;
      }
      
      const deadline = normalizeTimestamp(reminder.deadline);
      if (isNaN(deadline.getTime())) {
        cleanedCount++;
        return false;
      }
      
      return true;
    });
    
    if (cleanedCount > 0) {
      saveDatabase(db);
      log.system(`Cleaned ${cleanedCount} corrupted entries`);
    }
    
    return cleanedCount;
  } catch (error) {
    log.error(`Cleanup error: ${error.message}`);
    return 0;
  }
};

// ✅ FUNGSI BARU: Get semua tugas yang memiliki deadline
const getTasksWithDeadlines = () => {
  const db = loadDatabase();
  return db.uploads
    .filter(upload => upload.deadline && new Date(upload.deadline) > new Date())
    .map(normalizeUpload)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
};

// ✅ JALANKAN CLEANUP SAAT MODULE DILOAD
cleanupCorruptedData();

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
  checkAndAutoReset,
  
  // Upload functions
  addUpload,
  getUploadsBySender,
  getUploadById,
  getUploadsBySubject,
  getAllUploads,
  getTasksWithDeadlines,
  
  // ✅ REMINDER & STUDENT FUNCTIONS
  addReminder,
  getDueReminders,
  markReminderSent,
  addStudent,
  removeStudent,
  getRegisteredStudents,
  updateSettings,
  getSettings,
  
  // Utility functions
  cleanupCorruptedData,
  normalizeTimestamp,
  normalizeUpload
};