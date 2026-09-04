// index.js - REMIBOT NEXT MAIN ENTRY POINT
const connectionManager = require('./core/connection/connectionManager');
const shutdownManager = require('./core/lifecycle/shutdownManager');
const { log } = require('./utils/logger');

// Setup graceful shutdown handlers
shutdownManager.setup(connectionManager);

// Launch Connection Lifecycle
connectionManager.start().catch(err => {
  log.error(`Critical Failure starting RemiBot Next: ${err.message}`);
  process.exit(1);
});