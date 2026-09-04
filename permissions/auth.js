// permissions/auth.js - CENTRAL AUTHORIZATION & PERMISSION SYSTEM
const config = require('../config/config');
const { log } = require('../utils/logger');

const ROLES = {
  USER: 'USER',
  ADMIN: 'ADMIN',
  OWNER: 'OWNER'
};

const ROLE_HIERARCHY = {
  USER: 1,
  ADMIN: 2,
  OWNER: 3
};

/**
 * Normalizes phone numbers / JIDs to digits only for accurate matching
 * Example: '628123456789@s.whatsapp.net' -> '628123456789'
 */
const normalizeJidNumber = (jid) => {
  if (!jid) return '';
  const cleaned = jid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
  return cleaned;
};

/**
 * Check if sender is Bot Owner
 */
const isOwner = (senderJid) => {
  const number = normalizeJidNumber(senderJid);
  if (!number) return false;
  
  const configuredOwners = config.ownerNumbers.map(normalizeJidNumber);
  return configuredOwners.includes(number);
};

/**
 * Check if sender is Bot Admin or Owner
 */
const isAdmin = async (sock, senderJid, groupJid = null) => {
  if (isOwner(senderJid)) return true;
  
  const number = normalizeJidNumber(senderJid);
  const configuredAdmins = config.adminNumbers.map(normalizeJidNumber);
  if (configuredAdmins.includes(number)) return true;
  
  // If in group context, check group admin status
  if (groupJid && groupJid.endsWith('@g.us')) {
    try {
      const metadata = await sock.groupMetadata(groupJid);
      const participant = metadata.participants.find(p => normalizeJidNumber(p.id) === number);
      if (participant && (participant.admin === 'admin' || participant.admin === 'superadmin')) {
        return true;
      }
    } catch (err) {
      log.debug(`Failed to check group admin for ${senderJid} in ${groupJid}: ${err.message}`);
    }
  }
  
  return false;
};

/**
 * Get user role for given context
 */
const getUserRole = async (sock, senderJid, groupJid = null) => {
  if (isOwner(senderJid)) return ROLES.OWNER;
  if (await isAdmin(sock, senderJid, groupJid)) return ROLES.ADMIN;
  return ROLES.USER;
};

/**
 * Check if user meets required command permission level
 */
const hasPermission = async (sock, senderJid, requiredPermission = ROLES.USER, groupJid = null) => {
  const userRole = await getUserRole(sock, senderJid, groupJid);
  const userLevel = ROLE_HIERARCHY[userRole] || 1;
  const requiredLevel = ROLE_HIERARCHY[requiredPermission] || 1;
  
  return userLevel >= requiredLevel;
};

module.exports = {
  ROLES,
  ROLE_HIERARCHY,
  normalizeJidNumber,
  isOwner,
  isAdmin,
  getUserRole,
  hasPermission
};
