// commands/init.js - LOADER TO INITIALIZE ALL COMMANDS INTO REGISTRY
const registry = require('./registry');

// Import System Commands
registry.register(require('./system/menu'));
registry.register(require('./system/status'));
registry.register(require('./system/ping'));
registry.register(require('./system/restart'));
registry.register(require('./system/schoolmenu'));

// Import School Commands
registry.register(require('./school/upload'));
registry.register(require('./school/listtugas'));
registry.register(require('./school/tugas'));
registry.register(require('./school/deletetugas'));
registry.register(require('./school/roster'));
registry.register(require('./school/daftar'));
registry.register(require('./school/siswa'));
registry.register(require('./school/stats'));
registry.register(require('./school/cleardb'));

// Import AI Commands
registry.register(require('./ai/copilot'));

// Import Tools Commands
registry.register(require('./tools/toanime'));
registry.register(require('./tools/fakechat'));

// Import Broadcast Commands
registry.register(require('./broadcast/broadcast'));
registry.register(require('./broadcast/bclist'));
registry.register(require('./broadcast/bcpause'));
registry.register(require('./broadcast/bcresume'));
registry.register(require('./broadcast/bcstop'));
registry.register(require('./broadcast/bcexport'));
registry.register(require('./broadcast/saveall'));
registry.register(require('./broadcast/resetfilter'));

module.exports = registry;
