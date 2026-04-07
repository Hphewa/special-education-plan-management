import { jest } from "@jest/globals";

jest.setTimeout(30000);

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_123";
process.env.JWT_EXPIRES_IN = "7d";
process.env.APP_URL = "http://localhost:3000";
process.env.GOOGLE_CALENDAR_ENABLED = "false";
 