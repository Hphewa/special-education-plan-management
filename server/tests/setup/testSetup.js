import dotenv from "dotenv";
import path from "path";
import { clearTestDb, connectTestDb, disconnectTestDb } from "./testDb.js";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
process.env.STRIPE_SECRET_KEY =
  process.env.STRIPE_SECRET_KEY || "sk_test_placeholder";
process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

beforeAll(async () => {
  await connectTestDb();
});

afterEach(async () => {
  await clearTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});
