/**
 * Jest Configuration for Access Control Tests
 */

module.exports = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.test.js"],
  collectCoverageFrom: [
    "lib/**/*.js",
    "models/**/*.js",
    "app/api/**/*.js",
    "!**/node_modules/**",
    "!**/__tests__/**",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov", "html"],
  verbose: true,
  testTimeout: 30000, // 30 seconds for database operations
  setupFilesAfterEnv: ["<rootDir>/__tests__/setup.js"],
};
