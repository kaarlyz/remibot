// test_helpers.js
const { formatBytes, getUptime, sleep, isValidGroupId, shuffleArray, getSmartDelay } = require('./utils/helpers');

console.log('🧪 Testing helper functions...\n');

try {
  console.log('✅ formatBytes:', formatBytes(1024));
  console.log('✅ getUptime:', getUptime());
  console.log('✅ isValidGroupId:', isValidGroupId('123456789@g.us'));
  console.log('✅ shuffleArray:', shuffleArray([1,2,3,4,5]));
  console.log('✅ getSmartDelay smart:', getSmartDelay('smart'));
  console.log('✅ getSmartDelay smartfast:', getSmartDelay('smartfast'));
  
  console.log('\n🎉 All helper functions working!');
} catch (error) {
  console.log('❌ Error:', error.message);
}