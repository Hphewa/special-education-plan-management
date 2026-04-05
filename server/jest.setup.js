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
