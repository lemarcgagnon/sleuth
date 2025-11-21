/**
 * Jest Test Setup
 *
 * Runs before all tests
 */

// Increase timeout for database operations
jest.setTimeout(30000);

// Suppress console logs during tests (optional)
// global.console = {
//   ...console,
//   log: jest.fn(),
//   debug: jest.fn(),
//   info: jest.fn(),
//   warn: jest.fn(),
// };

// Set test environment variables
process.env.NODE_ENV = "test";
process.env.TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI || "mongodb://localhost:27017/testcrud_test";

console.log("✓ Test environment initialized");
console.log(`  - Node Environment: ${process.env.NODE_ENV}`);
console.log(`  - Test Database: ${process.env.TEST_MONGODB_URI}`);
