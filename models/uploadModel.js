// models/uploadModel.js
const mongoose = require('mongoose');

// Schema untuk upload tugas
const uploadSchema = new mongoose.Schema({
  id: {  // ✅ SHORT ID (6 digit)
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  sender: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'audio', 'document', 'sticker'],
    required: true
  },
  category: {
    type: String,
    default: 'tugas'  // ✅ Default ke 'tugas'
  },
  description: {
    type: String,
    required: true
  },
  subject: {  // ✅ Auto-detected subject
    type: String,
    default: 'Umum'
  },
  deadline: {  // ✅ Deadline jika ada
    type: Date,
    default: null
  },
  fileInfo: {
    fileName: String,
    filePath: String,
    fileSize: Number,
    fileExt: String,
    mimeType: String
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  }
}, {
  timestamps: true
});

// Indexes untuk performa
uploadSchema.index({ id: 1, sender: 1 }); // Untuk pencarian by ID
uploadSchema.index({ sender: 1, timestamp: -1 }); // Untuk list tugas
uploadSchema.index({ subject: 1 }); // Untuk filter by subject

// Static methods
uploadSchema.statics.findBySender = function(sender) {
  return this.find({ sender }).sort({ timestamp: -1 });
};

uploadSchema.statics.findBySubject = function(subject) {
  return this.find({ subject: new RegExp(subject, 'i') }).sort({ timestamp: -1 });
};

module.exports = mongoose.model('Upload', uploadSchema);