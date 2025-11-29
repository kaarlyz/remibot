// school/utils/schoolUtils.js - SCHOOL UTILITY FUNCTIONS
const extractSubject = (text) => {
  const subjects = {
    'matematika': 'Matematika',
    'fisika': 'Fisika', 
    'kimia': 'Kimia',
    'biologi': 'Biologi',
    'bahasa': 'Bahasa Indonesia',
    'inggris': 'Bahasa Inggris',
    'sejarah': 'Sejarah',
    'geografi': 'Geografi',
    'ekonomi': 'Ekonomi',
    'sosiologi': 'Sosiologi',
    'seni': 'Seni Budaya',
    'pjok': 'PJOK',
    'agama': 'Agama',
    'pkn': 'PKN',
    'informatika': 'Informatika'
  };

  if (!text) return 'Umum';
  
  const textLower = text.toLowerCase();
  for (const [key, subject] of Object.entries(subjects)) {
    if (textLower.includes(key)) {
      return subject;
    }
  }
  
  return 'Umum';
};

const extractDeadline = (text) => {
  if (!text) return null;
  
  const now = new Date();
  
  // ✅ DETECT RELATIVE DAYS
  const relativeDays = {
    'besok': 1,
    'lusa': 2,
    'hari ini': 0,
    'today': 0,
    'tomorrow': 1
  };
  
  for (const [key, days] of Object.entries(relativeDays)) {
    if (text.toLowerCase().includes(key)) {
      const deadline = new Date(now);
      deadline.setDate(now.getDate() + days);
      deadline.setHours(23, 59, 59, 0); // Set to end of day
      return deadline;
    }
  }
  
  // ✅ DETECT SPECIFIC DATES
  const datePatterns = [
    /deadline\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /batas\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /tenggat\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /kumpul\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /dl\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /due\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i,
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/ // General date pattern
  ];
  
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      const dateStr = match[1] || match[0];
      let dateParts;
      
      if (dateStr.includes('/')) {
        dateParts = dateStr.split('/');
      } else if (dateStr.includes('-')) {
        dateParts = dateStr.split('-');
      } else {
        continue;
      }
      
      if (dateParts.length === 3) {
        const day = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]) - 1;
        const year = parseInt(dateParts[2]);
        
        // Validate date
        if (day < 1 || day > 31 || month < 0 || month > 11 || year < now.getFullYear()) {
          continue;
        }
        
        const deadline = new Date(year, month, day, 23, 59, 59);
        
        // Pastikan deadline di masa depan atau hari ini
        if (deadline >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
          return deadline;
        }
      }
    }
  }
  
  return null;
};

const removeDeadlineFromText = (text) => {
  if (!text) return '';
  
  const patternsToRemove = [
    /deadline\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /batas\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /tenggat\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /kumpul\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /dl\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /due\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/i,
    /deadline\s+(besok|lusa|hari ini|today|tomorrow)/i,
    /batas\s+(besok|lusa|hari ini|today|tomorrow)/i,
    /tenggat\s+(besok|lusa|hari ini|today|tomorrow)/i,
    /kumpul\s+(besok|lusa|hari ini|today|tomorrow)/i
  ];
  
  let cleanText = text;
  for (const pattern of patternsToRemove) {
    cleanText = cleanText.replace(pattern, '').trim();
  }
  
  // Remove extra spaces
  cleanText = cleanText.replace(/\s+/g, ' ').trim();
  
  return cleanText;
};

const getFileExtension = (fileName, mediaType) => {
  if (fileName && fileName.includes('.')) {
    return fileName.split('.').pop().toLowerCase();
  }
  
  const extensions = {
    image: 'jpg',
    video: 'mp4',
    audio: 'mp3',
    document: 'pdf',
    sticker: 'webp'
  };
  
  return extensions[mediaType] || 'bin';
};

const getMimeType = (ext) => {
  const mimeTypes = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    mp4: 'video/mp4',
    mp3: 'audio/mpeg',
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain'
  };
  
  return mimeTypes[ext] || 'application/octet-stream';
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

module.exports = {
  extractSubject,
  extractDeadline,
  removeDeadlineFromText,
  getFileExtension,
  getMimeType,
  formatBytes
};