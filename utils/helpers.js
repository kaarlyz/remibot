// utils/helpers.js
const os = require('os');
const CONFIG = require('../config/config');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const isValidGroupId = (id) => typeof id === 'string' && id.endsWith('@g.us') && /^\d+@g\.us$/.test(id);

const formatTime = (ms) => {
  const seconds = Math.ceil(ms / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.ceil(seconds / 60)}m`;
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

const getUptime = () => {
  const uptime = process.uptime();
  const hours = Math.floor(uptime / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = Math.floor(uptime % 60);
  return `${hours}h ${minutes}m ${seconds}s`;
};

const shuffleArray = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const getSmartDelay = (mode) => {
  const config = CONFIG.delayModes[mode];
  if (config) {
    return Math.floor(config.min + Math.random() * (config.max - config.min));
  }
  return CONFIG.minDelay;
};

const getGroupInfo = async (sock, groupId) => {
  try {
    const metadata = await sock.groupMetadata(groupId);

    let inviteLink = 'N/A (Admin only)';
    try {
      const code = await sock.groupInviteCode(groupId);
      inviteLink = `https://chat.whatsapp.com/${code}`;
    } catch (err) {
      // Ignore error, just use default
    }

    return {
      id: metadata.id,
      nama: metadata.subject,
      deskripsi: metadata.desc || 'No description',
      jumlahMember: metadata.participants.length,
      jumlahAdmin: metadata.participants.filter(p => p.admin).length,
      pembuat: metadata.owner || 'Unknown',
      dibuat: new Date(metadata.creation * 1000).toLocaleString('id-ID'),
      inviteLink
    };
  } catch (error) {
    return null;
  }
};

const generateSessionId = (prefix = 'BC') => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
};

module.exports = {
  sleep,
  isValidGroupId,
  formatTime,
  formatBytes,
  getUptime,
  shuffleArray,
  getSmartDelay,
  getGroupInfo,
  generateSessionId
};