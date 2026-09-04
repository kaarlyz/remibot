// database/repository.js - ATOMIC JSON DATABASE ABSTRACTION LAYER
const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const { log } = require('../utils/logger');

/**
 * Atomic File Writer
 * Writes content to a temporary file first, then renames it atomically to the target file.
 * Prevents file corruption if the process crashes mid-write.
 */
const atomicWriteJsonSync = (filePath, data) => {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(36).substring(2, 7)}.tmp`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
    return true;
  } catch (error) {
    if (fs.existsSync(tmpPath)) {
      try { fs.unlinkSync(tmpPath); } catch (e) {}
    }
    log.error(`Atomic write failed for ${filePath}: ${error.message}`);
    return false;
  }
};

const safeReadJsonSync = (filePath, defaultData = {}) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      atomicWriteJsonSync(filePath, defaultData);
      return defaultData;
    }
    const content = fs.readFileSync(filePath, 'utf8').trim();
    if (!content) return defaultData;
    return JSON.parse(content);
  } catch (error) {
    log.error(`Safe read failed for ${filePath}: ${error.message}`);
    return defaultData;
  }
};

// ============================================
// BROADCAST & SYSTEM DATABASE REPOSITORY
// ============================================

const DEFAULT_BROADCAST_DB = {
  broadcasts: {},
  responses: [],
  uploads: [],
  unsubscribed: {},
  reminders: [],
  students: [],
  settings: {
    reminderHour: 16,
    reminderDays: [1, 2]
  }
};

class SystemRepository {
  static getDb() {
    return safeReadJsonSync(config.dbFile, DEFAULT_BROADCAST_DB);
  }

  static saveDb(data) {
    return atomicWriteJsonSync(config.dbFile, data);
  }

  static addBroadcastSession(sessionId, groupName, totalMembers) {
    const db = this.getDb();
    db.broadcasts = db.broadcasts || {};
    db.broadcasts[sessionId] = {
      groupName,
      totalMembers,
      timestamp: Date.now(),
      active: true,
      paused: false,
      stats: { success: 0, failed: 0, skipped: 0, sent: 0 }
    };
    this.saveDb(db);
  }

  static updateBroadcastStats(sessionId, stats) {
    const db = this.getDb();
    if (db.broadcasts && db.broadcasts[sessionId]) {
      db.broadcasts[sessionId].stats = { ...db.broadcasts[sessionId].stats, ...stats };
      this.saveDb(db);
    }
  }

  static completeBroadcastSession(sessionId, finalStats) {
    const db = this.getDb();
    if (db.broadcasts && db.broadcasts[sessionId]) {
      db.broadcasts[sessionId].active = false;
      db.broadcasts[sessionId].completedAt = Date.now();
      db.broadcasts[sessionId].stats = finalStats;
      this.saveDb(db);
    }
  }

  static addResponse(sessionId, phoneNumber, name, message) {
    const db = this.getDb();
    db.responses = db.responses || [];
    db.responses.push({
      sessionId,
      phoneNumber,
      name: name || 'Unknown',
      message,
      timestamp: Date.now()
    });
    this.saveDb(db);
  }

  static getResponsesBySession(sessionId) {
    const db = this.getDb();
    return (db.responses || []).filter(r => r.sessionId === sessionId);
  }

  static getSentMembers() {
    return safeReadJsonSync(config.sentMembersFile, { members: [], lastReset: Date.now() });
  }

  static saveSentMembers(data) {
    return atomicWriteJsonSync(config.sentMembersFile, data);
  }

  static addSentMember(phoneNumber) {
    const sent = this.getSentMembers();
    sent.members = sent.members || [];
    if (!sent.members.includes(phoneNumber)) {
      sent.members.push(phoneNumber);
      this.saveSentMembers(sent);
    }
  }

  static isMemberSent(phoneNumber) {
    const sent = this.getSentMembers();
    return (sent.members || []).includes(phoneNumber);
  }

  static resetSentMembers() {
    return this.saveSentMembers({ members: [], lastReset: Date.now() });
  }

  static checkAndAutoResetSentMembers() {
    const sent = this.getSentMembers();
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (!sent.lastReset || (Date.now() - sent.lastReset) > sevenDays) {
      this.resetSentMembers();
      log.system('Auto-reset sent members (7 days interval)');
    }
  }

  static getUnsubscribedUsers() {
    const db = this.getDb();
    return db.unsubscribed || {};
  }

  static setUnsubscribed(phoneNumber, isUnsubscribed) {
    const db = this.getDb();
    db.unsubscribed = db.unsubscribed || {};
    if (isUnsubscribed) {
      db.unsubscribed[phoneNumber] = true;
    } else {
      delete db.unsubscribed[phoneNumber];
    }
    this.saveDb(db);
  }
}

// ============================================
// SCHOOL DATABASE REPOSITORY
// ============================================

const SCHOOL_DB_DIR = path.join(process.cwd(), 'school', 'database');
const SCHOOL_PATHS = {
  tasks: path.join(SCHOOL_DB_DIR, 'tasks.json'),
  students: path.join(SCHOOL_DB_DIR, 'students.json'),
  reminders: path.join(SCHOOL_DB_DIR, 'reminders.json'),
  subjects: path.join(SCHOOL_DB_DIR, 'subjects.json'),
  roster: path.join(SCHOOL_DB_DIR, 'roster', 'roster.json')
};

class SchoolRepository {
  static getTasks() {
    return safeReadJsonSync(SCHOOL_PATHS.tasks, []);
  }

  static saveTasks(tasks) {
    return atomicWriteJsonSync(SCHOOL_PATHS.tasks, tasks);
  }

  static getStudents() {
    return safeReadJsonSync(SCHOOL_PATHS.students, []);
  }

  static saveStudents(students) {
    return atomicWriteJsonSync(SCHOOL_PATHS.students, students);
  }

  static getReminders() {
    return safeReadJsonSync(SCHOOL_PATHS.reminders, []);
  }

  static saveReminders(reminders) {
    return atomicWriteJsonSync(SCHOOL_PATHS.reminders, reminders);
  }

  static getRoster() {
    return safeReadJsonSync(SCHOOL_PATHS.roster, {
      senin: [], selasa: [], rabu: [], kamis: [], jumat: [], sabtu: []
    });
  }

  static saveRoster(roster) {
    return atomicWriteJsonSync(SCHOOL_PATHS.roster, roster);
  }

  static getSubjects() {
    return safeReadJsonSync(SCHOOL_PATHS.subjects, [
      { id: 'matematika', name: 'Matematika' },
      { id: 'fisika', name: 'Fisika' },
      { id: 'kimia', name: 'Kimia' },
      { id: 'biologi', name: 'Biologi' },
      { id: 'bahasa', name: 'Bahasa Indonesia' },
      { id: 'inggris', name: 'Bahasa Inggris' },
      { id: 'sejarah', name: 'Sejarah' },
      { id: 'geografi', name: 'Geografi' },
      { id: 'ekonomi', name: 'Ekonomi' },
      { id: 'seni', name: 'Seni Budaya' },
      { id: 'pjok', name: 'PJOK' },
      { id: 'agama', name: 'Agama' },
      { id: 'pkn', name: 'PKN' },
      { id: 'informatika', name: 'Informatika' }
    ]);
  }
}

module.exports = {
  atomicWriteJsonSync,
  safeReadJsonSync,
  SystemRepository,
  SchoolRepository
};
