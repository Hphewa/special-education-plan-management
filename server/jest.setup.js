import { jest } from "@jest/globals";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} from "./tests/setup/testDb.js";

const isIntegrationRun = process.argv.some((arg) => arg.includes("tests/integration"));

jest.setTimeout(30000);

if (isIntegrationRun) {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });
}
