// school/database/schoolDatabase.js - CENTRALIZED SCHOOL DATABASE
const fs = require('fs').promises;
const path = require('path');
const { log } = require('../../utils/logger');

// ✅ PATHS UNTUK SEMUA DATABASE SCHOOL
const DB_PATHS = {
  tasks: path.join(__dirname, 'tasks.json'),
  students: path.join(__dirname, 'students.json'),
  reminders: path.join(__dirname, 'reminders.json'),
  subjects: path.join(__dirname, 'subjects.json'),
  roster: path.join(__dirname, 'roster', 'roster.json')
};

// ✅ DEFAULT DATA STRUCTURE
const DEFAULT_DATA = {
  tasks: [],
  students: [],
  reminders: [],
  subjects: [
    { id: 'matematika', name: 'Matematika', color: '#e74c3c' },
    { id: 'fisika', name: 'Fisika', color: '#3498db' },
    { id: 'kimia', name: 'Kimia', color: '#9b59b6' },
    { id: 'biologi', name: 'Biologi', color: '#2ecc71' },
    { id: 'bahasa', name: 'Bahasa Indonesia', color: '#f1c40f' },
    { id: 'inggris', name: 'Bahasa Inggris', color: '#e67e22' },
    { id: 'sejarah', name: 'Sejarah', color: '#34495e' },
    { id: 'geografi', name: 'Geografi', color: '#1abc9c' },
    { id: 'ekonomi', name: 'Ekonomi', color: '#d35400' },
    { id: 'seni', name: 'Seni Budaya', color: '#8e44ad' },
    { id: 'pjok', name: 'PJOK', color: '#27ae60' },
    { id: 'agama', name: 'Agama', color: '#c0392b' },
    { id: 'pkn', name: 'PKN', color: '#2980b9' },
    { id: 'informatika', name: 'Informatika', color: '#16a085' }
  ]
};

// ✅ UTILITY FUNCTIONS
const ensureDbDir = async (filePath) => {
  const dir = path.dirname(filePath);
  try {
    await fs.access(dir);
  } catch {
    await fs.mkdir(dir, { recursive: true });
    log.system(`Created database directory: ${dir}`);
  }
};

const readDatabase = async (dbType) => {
  try {
    await ensureDbDir(DB_PATHS[dbType]);
    
    try {
      await fs.access(DB_PATHS[dbType]);
    } catch {
      // Create file with default data if doesn't exist
      await fs.writeFile(DB_PATHS[dbType], JSON.stringify(DEFAULT_DATA[dbType] || [], null, 2));
      return DEFAULT_DATA[dbType] || [];
    }

    const data = await fs.readFile(DB_PATHS[dbType], 'utf8');
    if (!data.trim()) {
      return DEFAULT_DATA[dbType] || [];
    }
    
    return JSON.parse(data);
  } catch (error) {
    log.error(`Failed to read ${dbType} database: ${error.message}`);
    return DEFAULT_DATA[dbType] || [];
  }
};

const writeDatabase = async (dbType, data) => {
  try {
    await ensureDbDir(DB_PATHS[dbType]);
    await fs.writeFile(DB_PATHS[dbType], JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    log.error(`Failed to write ${dbType} database: ${error.message}`);
    return false;
  }
};

// ✅ NORMALIZATION FUNCTIONS
const normalizeTimestamp = (timestamp) => {
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp === 'string') return new Date(timestamp);
  if (typeof timestamp === 'number') return new Date(timestamp);
  return new Date();
};

const normalizeTask = (task) => {
  if (!task) return null;
  return {
    ...task,
    timestamp: normalizeTimestamp(task.timestamp),
    deadline: task.deadline ? normalizeTimestamp(task.deadline) : null
  };
};

const normalizeReminder = (reminder) => {
  if (!reminder) return null;
  return {
    ...reminder,
    deadline: normalizeTimestamp(reminder.deadline),
    createdAt: reminder.createdAt ? normalizeTimestamp(reminder.createdAt) : new Date(),
    lastSent: reminder.lastSent ? normalizeTimestamp(reminder.lastSent) : null
  };
};

// ✅ TASK MANAGEMENT FUNCTIONS
const addTask = async (taskData) => {
  try {
    const tasks = await readDatabase('tasks');
    const normalizedData = {
      ...taskData,
      timestamp: normalizeTimestamp(taskData.timestamp),
      deadline: taskData.deadline ? normalizeTimestamp(taskData.deadline) : null
    };
    
    tasks.push(normalizedData);
    const success = await writeDatabase('tasks', tasks);
    
    if (success) {
      log.database.save('task', `ID: ${taskData.id} by ${taskData.sender.split('@')[0]}`);
    }
    return success;
  } catch (error) {
    log.error(`Add task error: ${error.message}`);
    return false;
  }
};

const getTasksBySender = async (sender) => {
  try {
    const tasks = await readDatabase('tasks');
    return tasks
      .filter(task => task.sender === sender)
      .map(normalizeTask)
      .sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    log.error(`Get tasks by sender error: ${error.message}`);
    return [];
  }
};

const getTaskById = async (id, sender = null) => {
  try {
    const tasks = await readDatabase('tasks');
    const task = tasks.find(task => 
      task.id === id.toUpperCase() && (!sender || task.sender === sender)
    );
    return task ? normalizeTask(task) : null;
  } catch (error) {
    log.error(`Get task by ID error: ${error.message}`);
    return null;
  }
};

const getTasksBySubject = async (sender, subject) => {
  try {
    const tasks = await readDatabase('tasks');
    return tasks
      .filter(task => 
        task.sender === sender && 
        task.subject && 
        task.subject.toLowerCase().includes(subject.toLowerCase())
      )
      .map(normalizeTask)
      .sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    log.error(`Get tasks by subject error: ${error.message}`);
    return [];
  }
};

const getAllTasks = async () => {
  try {
    const tasks = await readDatabase('tasks');
    return tasks
      .map(normalizeTask)
      .sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    log.error(`Get all tasks error: ${error.message}`);
    return [];
  }
};

const deleteTask = async (id, sender) => {
  try {
    const tasks = await readDatabase('tasks');
    const initialLength = tasks.length;
    
    const updatedTasks = tasks.filter(task => 
      !(task.id === id && task.sender === sender)
    );
    
    if (updatedTasks.length === initialLength) {
      return false; // No task deleted
    }
    
    const success = await writeDatabase('tasks', updatedTasks);
    
    if (success) {
      log.database.save('task_delete', `ID: ${id} by ${sender.split('@')[0]}`);
    }
    return success;
  } catch (error) {
    log.error(`Delete task error: ${error.message}`);
    return false;
  }
};

const getTasksWithDeadlines = async () => {
  try {
    const tasks = await readDatabase('tasks');
    return tasks
      .filter(task => task.deadline && new Date(task.deadline) > new Date())
      .map(normalizeTask)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  } catch (error) {
    log.error(`Get tasks with deadlines error: ${error.message}`);
    return [];
  }
};

// ✅ STUDENT MANAGEMENT FUNCTIONS
const addStudent = async (studentNumber) => {
  try {
    const students = await readDatabase('students');
    
    // Check if already registered
    if (students.includes(studentNumber)) {
      return false;
    }
    
    students.push(studentNumber);
    const success = await writeDatabase('students', students);
    
    if (success) {
      log.database.save('student', studentNumber.split('@')[0]);
    }
    return success;
  } catch (error) {
    log.error(`Add student error: ${error.message}`);
    return false;
  }
};

const removeStudent = async (studentNumber) => {
  try {
    const students = await readDatabase('students');
    const initialLength = students.length;
    
    const updatedStudents = students.filter(student => student !== studentNumber);
    
    if (updatedStudents.length === initialLength) {
      return false; // Student not found
    }
    
    const success = await writeDatabase('students', updatedStudents);
    
    if (success) {
      log.database.save('student_remove', studentNumber.split('@')[0]);
    }
    return success;
  } catch (error) {
    log.error(`Remove student error: ${error.message}`);
    return false;
  }
};

const getStudents = async () => {
  try {
    return await readDatabase('students');
  } catch (error) {
    log.error(`Get students error: ${error.message}`);
    return [];
  }
};

// ✅ REMINDER MANAGEMENT FUNCTIONS
const addReminder = async (reminderData) => {
  try {
    const reminders = await readDatabase('reminders');
    
    const normalizedData = {
      ...reminderData,
      deadline: normalizeTimestamp(reminderData.deadline),
      createdAt: new Date(),
      sent: false,
      lastSent: null
    };
    
    // Remove old reminder for same task
    const filteredReminders = reminders.filter(r => r.taskId !== reminderData.taskId);
    filteredReminders.push(normalizedData);
    
    const success = await writeDatabase('reminders', filteredReminders);
    
    if (success) {
      log.database.save('reminder', `Task: ${reminderData.taskId}`);
    }
    return success;
  } catch (error) {
    log.error(`Add reminder error: ${error.message}`);
    return false;
  }
};

const getDueReminders = async () => {
  try {
    const reminders = await readDatabase('reminders');
    const now = new Date();
    
    return reminders
      .filter(reminder => {
        if (reminder.sent) return false;
        
        const deadline = normalizeTimestamp(reminder.deadline);
        const daysUntilDeadline = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        
        return daysUntilDeadline <= 2 && daysUntilDeadline >= 0;
      })
      .map(normalizeReminder);
  } catch (error) {
    log.error(`Get due reminders error: ${error.message}`);
    return [];
  }
};

const markReminderSent = async (taskId) => {
  try {
    const reminders = await readDatabase('reminders');
    
    const updatedReminders = reminders.map(reminder => 
      reminder.taskId === taskId 
        ? { ...reminder, sent: true, lastSent: new Date() }
        : reminder
    );
    
    const success = await writeDatabase('reminders', updatedReminders);
    
    if (success) {
      log.database.save('reminder_sent', `Task: ${taskId}`);
    }
    return success;
  } catch (error) {
    log.error(`Mark reminder sent error: ${error.message}`);
    return false;
  }
};

// ✅ ROSTER MANAGEMENT FUNCTIONS
const getRoster = async () => {
  try {
    await ensureDbDir(DB_PATHS.roster);
    
    try {
      await fs.access(DB_PATHS.roster);
    } catch {
      // Create default empty roster if doesn't exist
      const defaultRoster = {
        senin: [],
        selasa: [],
        rabu: [],
        kamis: [],
        jumat: [],
        sabtu: []
      };
      await fs.writeFile(DB_PATHS.roster, JSON.stringify(defaultRoster, null, 2));
      return defaultRoster;
    }

    const data = await fs.readFile(DB_PATHS.roster, 'utf8');
    if (!data.trim()) {
      return {
        senin: [],
        selasa: [],
        rabu: [],
        kamis: [],
        jumat: [],
        sabtu: []
      };
    }
    
    return JSON.parse(data);
  } catch (error) {
    log.error(`Get roster error: ${error.message}`);
    return {
      senin: [],
      selasa: [],
      rabu: [],
      kamis: [],
      jumat: [],
      sabtu: []
    };
  }
};

const updateRoster = async (rosterData) => {
  try {
    await ensureDbDir(DB_PATHS.roster);
    const success = await fs.writeFile(DB_PATHS.roster, JSON.stringify(rosterData, null, 2));
    
    if (success) {
      log.database.save('roster', 'Updated roster data');
    }
    return success;
  } catch (error) {
    log.error(`Update roster error: ${error.message}`);
    return false;
  }
};

// ✅ SUBJECT MANAGEMENT FUNCTIONS
const getSubjects = async () => {
  try {
    return await readDatabase('subjects');
  } catch (error) {
    log.error(`Get subjects error: ${error.message}`);
    return DEFAULT_DATA.subjects;
  }
};

const addSubject = async (subjectData) => {
  try {
    const subjects = await readDatabase('subjects');
    
    // Check if subject already exists
    if (subjects.find(s => s.id === subjectData.id)) {
      return false;
    }
    
    subjects.push(subjectData);
    const success = await writeDatabase('subjects', subjects);
    
    if (success) {
      log.database.save('subject', subjectData.name);
    }
    return success;
  } catch (error) {
    log.error(`Add subject error: ${error.message}`);
    return false;
  }
};

// ✅ DATABASE MAINTENANCE FUNCTIONS
const cleanupDatabase = async () => {
  try {
    let cleanedCount = 0;
    
    // Clean tasks
    const tasks = await readDatabase('tasks');
    const validTasks = tasks.filter(task => {
      if (!task || !task.id || !task.sender) {
        cleanedCount++;
        return false;
      }
      
      const timestamp = normalizeTimestamp(task.timestamp);
      if (isNaN(timestamp.getTime())) {
        cleanedCount++;
        return false;
      }
      
      return true;
    });
    
    if (validTasks.length !== tasks.length) {
      await writeDatabase('tasks', validTasks);
    }
    
    // Clean reminders
    const reminders = await readDatabase('reminders');
    const validReminders = reminders.filter(reminder => {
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
    
    if (validReminders.length !== reminders.length) {
      await writeDatabase('reminders', validReminders);
    }
    
    if (cleanedCount > 0) {
      log.database.cleanup(cleanedCount);
    }
    
    return cleanedCount;
  } catch (error) {
    log.error(`Database cleanup error: ${error.message}`);
    return 0;
  }
};

const getDatabaseStats = async () => {
  try {
    const tasks = await readDatabase('tasks');
    const students = await readDatabase('students');
    const reminders = await readDatabase('reminders');
    const roster = await getRoster();
    
    let rosterCount = 0;
    Object.values(roster).forEach(day => {
      rosterCount += day.length;
    });
    
    return {
      tasks: tasks.length,
      students: students.length,
      reminders: reminders.length,
      rosterDays: Object.keys(roster).length,
      rosterClasses: rosterCount,
      subjects: (await getSubjects()).length
    };
  } catch (error) {
    log.error(`Get database stats error: ${error.message}`);
    return null;
  }
};

// ✅ INITIALIZE DATABASE ON LOAD
const initializeDatabase = async () => {
  try {
    // DISABLED cleanup for now to prevent data loss
    // await cleanupDatabase();
    const stats = await getDatabaseStats();
    log.system(`School database initialized: ${stats.tasks} tasks, ${stats.students} students, ${stats.reminders} reminders`);
  } catch (error) {
    log.error(`Database initialization error: ${error.message}`);
  }
};

// Initialize when module loads
initializeDatabase();

module.exports = {
  // Task functions
  addTask,
  getTasksBySender,
  getTaskById,
  getTasksBySubject,
  getAllTasks,
  deleteTask,
  getTasksWithDeadlines,
  
  // Student functions
  addStudent,
  removeStudent,
  getStudents,
  
  // Reminder functions
  addReminder,
  getDueReminders,
  markReminderSent,
  
  // Roster functions
  getRoster,
  updateRoster,
  
  // Subject functions
  getSubjects,
  addSubject,
  
  // Maintenance functions
  cleanupDatabase,
  getDatabaseStats,
  
  // Utility functions
  normalizeTimestamp,
  normalizeTask
};