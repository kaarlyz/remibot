// core/lifecycle/shutdownManager.js - GRACEFUL SHUTDOWN & CLEANUP
const reminderScheduler = require('../../services/scheduler/reminderScheduler');
const { log } = require('../../utils/logger');

class ShutdownManager {
  static setup(connectionManager) {
    const handleShutdown = async (signal) => {
      log.info(`👋 Received ${signal}, shutting down gracefully...`);
      
      try {
        reminderScheduler.stop();
        if (connectionManager) {
          connectionManager.destroyCurrentSocket();
        }
        log.success('Clean shutdown completed.');
      } catch (err) {
        log.error(`Shutdown error: ${err.message}`);
      } finally {
        process.exit(0);
      }
    };

    process.on('SIGINT', () => handleShutdown('SIGINT'));
    process.on('SIGTERM', () => handleShutdown('SIGTERM'));

    process.on('uncaughtException', (err) => {
      log.error(`🆘 Uncaught Exception: ${err.message}`);
      console.error(err.stack);
      log.info('Continuing bot execution...');
    });

    process.on('unhandledRejection', (reason, promise) => {
      log.error(`🆘 Unhandled Rejection at ${promise}: ${reason}`);
    });
  }
}

module.exports = ShutdownManager;
