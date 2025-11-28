// test_imports.js
const chalk = require('chalk');

console.log(chalk.blue('🔍 Testing module imports...\n'));

// Test each import separately
try {
  const feature = require('./handlers/featureHandler');
  console.log(chalk.green('✅ featureHandler.js - LOADED'));
  console.log('   Exports:', Object.keys(feature));
} catch (e) {
  console.log(chalk.red('❌ featureHandler.js - FAILED:'), e.message);
}

try {
  const broadcast = require('./handlers/broadcastHandler');
  console.log(chalk.green('✅ broadcastHandler.js - LOADED'));
  console.log('   Exports:', Object.keys(broadcast));
} catch (e) {
  console.log(chalk.red('❌ broadcastHandler.js - FAILED:'), e.message);
}

try {
  const group = require('./handlers/groupHandler');
  console.log(chalk.green('✅ groupHandler.js - LOADED'));
  console.log('   Exports:', Object.keys(group));
} catch (e) {
  console.log(chalk.red('❌ groupHandler.js - FAILED:'), e.message);
}

try {
  const command = require('./handlers/commandHandler');
  console.log(chalk.green('✅ commandHandler.js - LOADED'));
  console.log('   Exports:', Object.keys(command));
} catch (e) {
  console.log(chalk.red('❌ commandHandler.js - FAILED:'), e.message);
}

console.log(chalk.blue('\n📋 Import test completed!'));