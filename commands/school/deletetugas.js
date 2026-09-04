// commands/school/deletetugas.js - DELETE TASK COMMAND
const fs = require('fs').promises;
const { SchoolRepository } = require('../../database/repository');
const { isOwner, isAdmin } = require('../../permissions/auth');
const { UI } = require('../../ui/designSystem');
const { log } = require('../../utils/logger');

module.exports = {
  name: 'deletetugas',
  aliases: ['hapustugas', 'delete'],
  description: 'Menghapus tugas sekolah dan media lampirannya',
  category: 'school',
  permission: 'USER',
  execute: async (sock, { from, args, sender, msg }) => {
    const taskId = (args || '').trim().toUpperCase();

    if (!taskId) {
      return UI.sendWarning(
        sock,
        from,
        'Format Salah',
        'Gunakan: *.deletetugas [ID_TUGAS]*\nContoh: *.deletetugas A1B2C3*',
        msg
      );
    }

    const tasks = SchoolRepository.getTasks();
    const taskIndex = tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
      return UI.sendError(
        sock,
        from,
        'Tugas Tidak Ditemukan',
        `Tugas dengan ID *${taskId}* tidak ditemukan.`,
        msg
      );
    }

    const task = tasks[taskIndex];
    const isTaskOwner = task.sender === sender;
    const isBotAdmin = await isAdmin(sock, sender, from);

    if (!isTaskOwner && !isBotAdmin) {
      return UI.sendError(
        sock,
        from,
        'Akses Ditolak',
        'Hanya pembuat tugas atau admin yang dapat menghapus tugas ini.',
        msg
      );
    }

    // Delete media file if exists
    if (task.fileInfo && task.fileInfo.filePath) {
      try {
        await fs.unlink(task.fileInfo.filePath);
        log.debug(`Deleted task file: ${task.fileInfo.filePath}`);
      } catch (err) {
        log.debug(`Failed deleting task file: ${err.message}`);
      }
    }

    // Delete task & reminder from repo
    tasks.splice(taskIndex, 1);
    SchoolRepository.saveTasks(tasks);

    const reminders = SchoolRepository.getReminders();
    const updatedReminders = reminders.filter(r => r.taskId !== taskId);
    SchoolRepository.saveReminders(updatedReminders);

    await UI.sendSuccess(
      sock,
      from,
      'Tugas Berhasil Dihapus',
      `📋 ID: *${taskId}*\n📝 Deskripsi: ${task.description}\n\nTugas telah dihapus permanen dari sistem.`,
      msg
    );
  }
};
