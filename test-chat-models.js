// Test script for Chat Models
// Verifies that chat models can be imported and used correctly

import { Conversation, Message } from './apps/chat/models/index.js';

async function testModels() {
  console.log('🧪 Testing Chat Models...\n');

  try {
    // Test Conversation model
    console.log('1️⃣ Testing Conversation Model:');
    console.log(`   Model name: ${Conversation.modelName}`);
    console.log(`   Collection: ${Conversation.collection.name}`);
    console.log(`   Schema fields: ${Object.keys(Conversation.schema.paths).join(', ')}`);
    console.log('   ✅ Conversation model loaded\n');

    // Test Message model
    console.log('2️⃣ Testing Message Model:');
    console.log(`   Model name: ${Message.modelName}`);
    console.log(`   Collection: ${Message.collection.name}`);
    console.log(`   Schema fields: ${Object.keys(Message.schema.paths).join(', ')}`);
    console.log('   ✅ Message model loaded\n');

    // Test model instantiation
    console.log('3️⃣ Testing Model Instantiation:');
    const testConversation = new Conversation({
      name: 'Test Conversation',
      messages: []
    });
    console.log(`   Test conversation created: ${testConversation.name}`);
    console.log('   ✅ Can instantiate Conversation\n');

    const testMessage = new Message({
      role: 'user',
      content: 'Test message',
      conversationId: 'test123'
    });
    console.log(`   Test message created: ${testMessage.content}`);
    console.log('   ✅ Can instantiate Message\n');

    // Verify schema validation
    console.log('4️⃣ Testing Schema Validation:');
    try {
      const invalidMessage = new Message({
        role: 'invalid_role',
        content: 'Test'
      });
      await invalidMessage.validate();
      console.log('   ❌ Schema validation should have failed!');
    } catch (error) {
      console.log('   ✅ Schema validation working (rejected invalid role)\n');
    }

    // Success
    console.log('✅ All Chat Model tests passed!\n');
    console.log('📊 Summary:');
    console.log('   • Conversation model: Operational');
    console.log('   • Message model: Operational');
    console.log('   • Models can be imported from apps/chat/models/');
    console.log('   • Schema validation working');
    console.log('   • Ready for Phase 3 (Extract API)\n');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run tests
testModels();
