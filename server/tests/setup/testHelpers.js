import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../../src/models/userModel.js";

export async function createTestUser(overrides = {}) {
  const uniqueId = new mongoose.Types.ObjectId().toString();

  const user = await User.create({
    fullName: overrides.fullName || "Test Teacher",
    email: overrides.email || `user-${uniqueId}@example.com`,
    passwordHash: overrides.passwordHash || "hashed-password",
    role: overrides.role || "TEACHER",
    isActive: overrides.isActive ?? true,
    ...overrides,
  });

  return user;
}

export function generateTestToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
}

export async function createAuthenticatedUser(overrides = {}) {
  const user = await createTestUser(overrides);
  const token = generateTestToken(user);

  return { user, token };
}

export function buildAuthHeader(token) {
  return `Bearer ${token}`;
}
