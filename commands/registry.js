// commands/registry.js - CENTRALIZED REGISTRY-BASED COMMAND SYSTEM
const { hasPermission, ROLES } = require('../permissions/auth');
const { UI } = require('../ui/designSystem');
const { log } = require('../utils/logger');

class CommandRegistry {
  constructor() {
    this.commands = new Map();
    this.aliases = new Map();
  }

  /**
   * Register a command into the registry
   */
  register(command) {
    if (!command.name || typeof command.execute !== 'function') {
      log.error(`Invalid command structure: ${command.name || 'unnamed'}`);
      return;
    }

    const name = command.name.toLowerCase();
    this.commands.set(name, command);

    if (command.aliases && Array.isArray(command.aliases)) {
      command.aliases.forEach(alias => {
        this.aliases.set(alias.toLowerCase(), name);
      });
    }

    log.debug(`Registered command: .${name} (${command.category || 'general'})`);
  }

  /**
   * Find a command by name or alias
   */
  findCommand(cmdStr) {
    const cleanCmd = cmdStr.toLowerCase().trim();
    if (this.commands.has(cleanCmd)) {
      return this.commands.get(cleanCmd);
    }
    if (this.aliases.has(cleanCmd)) {
      const realName = this.aliases.get(cleanCmd);
      return this.commands.get(realName);
    }
    return null;
  }

  /**
   * Execute a command with full error boundary and permission verification
   */
  async dispatch(sock, { from, body, msg, sender, isGroup, args, cleanCmd }) {
    const command = this.findCommand(cleanCmd);

    if (!command) {
      log.warning(`Unknown command: .${cleanCmd} from ${sender.split('@')[0]}`);
      await UI.sendWarning(
        sock,
        from,
        'Command Tidak Dikenal',
        `Command *.${cleanCmd}* tidak ditemukan.\n\nKetik *.menu* untuk melihat daftar command yang tersedia.`,
        msg
      );
      return;
    }

    // Permission Verification
    const requiredPerm = command.permission || ROLES.USER;
    const isAllowed = await hasPermission(sock, sender, requiredPerm, from);

    if (!isAllowed) {
      log.warning(`Permission denied for .${cleanCmd} by ${sender.split('@')[0]} (requires ${requiredPerm})`);
      await UI.sendError(
        sock,
        from,
        'Akses Ditolak',
        `Anda tidak memiliki izin untuk menggunakan perintah *.${cleanCmd}*.\n\nPeran yang dibutuhkan: *${requiredPerm}*`,
        msg
      );
      return;
    }

    // Command Execution Error Boundary
    try {
      log.command(sender.split('@')[0], cleanCmd, args);
      await command.execute(sock, {
        from,
        body,
        msg,
        sender,
        isGroup,
        args,
        cleanCmd
      });
    } catch (error) {
      log.error(`Command execution error (.${cleanCmd}): ${error.message}`);
      console.error(error.stack);

      await UI.sendError(
        sock,
        from,
        'Terjadi Kesalahan',
        `Maaf, terjadi kesalahan saat menjalankan perintah *.${cleanCmd}*.\n\n_Tim developer telah mencatat kendala ini._`,
        msg
      );
    }
  }
}

const registry = new CommandRegistry();
module.exports = registry;
