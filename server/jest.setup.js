import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer;
const cliArgs = process.argv.slice(2);
const isUnitOnlyRun =
  cliArgs.some((arg) => arg.includes("tests/unit")) &&
  !cliArgs.some((arg) => arg.includes("tests/integration"));

beforeAll(async () => {
  if (isUnitOnlyRun) return;
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  if (isUnitOnlyRun || mongoose.connection.readyState === 0) return;
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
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
