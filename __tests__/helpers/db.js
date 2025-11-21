/**
 * Database Test Helpers
 */

const mongoose = require("mongoose");
const path = require("path");

// Load test environment variables
require("dotenv").config({ path: path.join(__dirname, "../../.env.test") });

const TEST_DB_URI =
  process.env.TEST_MONGODB_URI ||
  process.env.MONGODB_URI ||
  "mongodb://localhost:27017/testcrud_test";

/**
 * Connect to test database
 */
async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return; // Already connected
  }

  try {
    await mongoose.connect(TEST_DB_URI);
    console.log("✓ Connected to test database");
  } catch (error) {
    console.error("✗ Failed to connect to test database:", error.message);
    throw error;
  }
}

/**
 * Disconnect from test database
 */
async function disconnectFromDatabase() {
  if (mongoose.connection.readyState === 0) {
    return; // Already disconnected
  }

  try {
    await mongoose.disconnect();
    console.log("✓ Disconnected from test database");
  } catch (error) {
    console.error(
      "✗ Failed to disconnect from test database:",
      error.message
    );
    throw error;
  }
}

/**
 * Clear all collections in test database
 */
async function clearDatabase() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Database not connected");
  }

  // Don't clear production database
  if (TEST_DB_URI.includes("testcrud") && !TEST_DB_URI.includes("_test")) {
    throw new Error(
      "Safety check: Will not clear database that doesn't end with '_test'"
    );
  }

  const collections = mongoose.connection.collections;

  for (const key in collections) {
    await collections[key].deleteMany({});
  }

  console.log("✓ Cleared test database");
}

module.exports = {
  connectToDatabase,
  disconnectFromDatabase,
  clearDatabase,
};
