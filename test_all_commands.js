// test_all_commands.js
const { handleCommand } = require('./handlers/commandHandler');
const { log } = require('./utils/logger');

// Mock objects
const mockSock = {
  user: { id: 'test@bot' },
  sendMessage: async (from, message) => {
    console.log('📤 SEND TO:', from);
    if (message.text) console.log('   TEXT:', message.text.substring(0, 100) + (message.text.length > 100 ? '...' : ''));
    if (message.image) console.log('   IMAGE:', message.image.url ? 'URL provided' : 'Buffer provided');
    if (message.document) console.log('   DOCUMENT:', message.fileName);
    return Promise.resolve();
  },
  groupMetadata: async () => ({
    id: 'test-group@g.us',
    subject: 'Test Group',
    participants: [{ id: 'user1@test' }, { id: 'user2@test' }],
    desc: 'Test description',
    owner: 'admin@test',
    creation: Date.now() / 1000
  }),
  groupInviteCode: async () => 'TESTINVITE123'
};

const mockMsg = {
  key: { 
    fromMe: true, 
    remoteJid: 'test@user.com',
    id: 'test123'
  },
  message: { conversation: '' },
  pushName: 'Test User'
};

async function testAllCommands() {
  console.log('🧪 COMPREHENSIVE COMMAND TEST\n');
  
  const testCases = [
    { command: '.menu', desc: 'Main menu' },
    { command: '.status', desc: 'System status' },
    { command: '.listgrub', desc: 'Group list' },
    { command: '.bclist', desc: 'Broadcast history' },
    { command: '.saveall', desc: 'Export all' },
    { command: '.resetfilter', desc: 'Reset filter' },
    { command: '.init', desc: 'Init files' },
    { command: '.restart', desc: 'Restart bot' },
    { command: '.bcexport TEST123', desc: 'Export session' },
    { command: '.bc|123456789@g.us|Test message|{smart}', desc: 'Broadcast' },
    { command: '.copilot Hello AI', desc: 'AI Copilot' },
    { command: '.toanime', desc: 'Image to anime (no image)' },
    { command: '.iqc Hello iPhone', desc: 'Fake iPhone chat' },
    { command: '.fakeiphonechat Test message', desc: 'Fake iPhone chat alt' },
    { command: '.bcpause SESSION123', desc: 'Pause broadcast' },
    { command: '.bcresume SESSION123', desc: 'Resume broadcast' }
  ];

  for (const test of testCases) {
    console.log(`\n🔹 Testing: ${test.desc}`);
    console.log(`   Command: "${test.command}"`);
    
    // Update mock message dengan command yang sedang di-test
    mockMsg.message.conversation = test.command;
    
    try {
      await handleCommand(mockSock, 'test@user.com', test.command, mockMsg);
      console.log('   ✅ SUCCESS');
    } catch (error) {
      console.log('   ❌ FAILED:', error.message);
      // Tampilkan stack trace untuk debug detail
      if (error.stack) {
        const stackLines = error.stack.split('\n');
        console.log('      ', stackLines[1].trim());
      }
    }
    
    // Delay kecil antara test
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n🎉 COMMAND TEST COMPLETED');
}

testAllCommands().catch(console.error);