
import { jest } from "@jest/globals";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} from "./tests/setup/testDb.js";


const cliArgs = process.argv.slice(2);
const isUnitOnlyRun =
  cliArgs.some((arg) => arg.includes("tests/unit")) &&
  !cliArgs.some((arg) => arg.includes("tests/integration"));

beforeAll(async () => {
  if (isUnitOnlyRun) return;

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { jest } from "@jest/globals";

let mongoServer;
const shouldUseTestDb = String(process.env.USE_TEST_DB || "false").toLowerCase() === "true";

jest.setTimeout(20000);

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
  process.env.NODE_ENV = "test";
  process.env.GOOGLE_CALENDAR_ENABLED = "false";

  if (!shouldUseTestDb) {
    return;
  }

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {

  if (isUnitOnlyRun || mongoose.connection.readyState === 0) return;

  if (!shouldUseTestDb || mongoose.connection.readyState === 0) {
    return;
  }

  const collections = mongoose.connection.collections;

  for (const key in collections) {
    const collection = collections[key];
    if (collection) {
      await collection.deleteMany({});
    }
  }
});

afterAll(async () => {

  if (isUnitOnlyRun || mongoose.connection.readyState === 0) return;
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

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


process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_123";
process.env.JWT_EXPIRES_IN = "7d";
process.env.APP_URL = "http://localhost:3000";


  if (!shouldUseTestDb) {
    return;
  }

  if (mongoose.connection.readyState !== 0) {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  }

  if (mongoServer) {
  await mongoServer.stop();
  }
});

