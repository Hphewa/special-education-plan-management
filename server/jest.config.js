export default {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup/testSetup.js"],
  testMatch: ["**/*.test.js"],
  collectCoverageFrom: [
    "src/**/*.js",
    "!src/index.js",
    "!src/jobs/**/*.js",
  ],
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/tests/",
  ],
  moduleFileExtensions: ["js", "json"],
  clearMocks: true,
  verbose: true,
};
