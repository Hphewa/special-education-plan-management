import User from "../models/userModel.js";

const prefixMap = {
  ADMIN: "ADM",
  TEACHER: "TCH",
  PARENT: "PAR",
};

const random4 = () => Math.random().toString(36).substring(2, 6).toUpperCase();

export const generateUniqueUsername = async (role) => {
  const prefix = prefixMap[role] || "USR";
  const year = new Date().getFullYear();

  // try a few times until unique
  for (let i = 0; i < 10; i++) {
    const candidate = `${prefix}-${year}-${random4()}`;
    const exists = await User.findOne({ username: candidate });
    if (!exists) return candidate;
  }
  throw new Error("Could not generate unique username");
};
