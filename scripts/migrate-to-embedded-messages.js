// scripts/migrate-to-embedded-messages.js
// Migration script to move messages from separate collection into conversations

const mongoose = require("mongoose");
require("dotenv").config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB;

async function migrate() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI, {
      dbName: MONGODB_DB,
    });
    console.log("Connected!");

    const db = mongoose.connection.db;

    // Get all conversations
    const conversations = await db.collection("conversations").find().toArray();
    console.log(`Found ${conversations.length} conversations`);

    // Get all messages
    const messages = await db.collection("messages").find().toArray();
    console.log(`Found ${messages.length} old messages`);

    // Migrate messages into conversations
    for (const conv of conversations) {
      // Find all messages for this conversation
      const convMessages = messages
        .filter(
          (msg) =>
            msg.conversationId === conv._id.toString() ||
            msg.conversationId === "default"
        )
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.createdAt || new Date(),
        }));

      // Update conversation with messages
      await db.collection("conversations").updateOne(
        { _id: conv._id },
        {
          $set: {
            messages: convMessages,
          },
        }
      );

      console.log(
        `Migrated ${convMessages.length} messages to conversation: ${conv.name}`
      );
    }

    // Optional: Drop the old messages collection
    console.log("\nMigration complete!");
    console.log(
      "Do you want to delete the old messages collection? (manually delete it if needed)"
    );

    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  } catch (error) {
    console.error("Migration error:", error);
    process.exit(1);
  }
}

migrate();
