import User from "../models/userModel.js";

// Strong password: 8+, 1 uppercase, 1 number, 1 special char
export const isStrongPassword = (pw) => {
  const re = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  return re.test(pw);
};

// Phone numeric (Sri Lanka style simple)
export const isValidPhone = (phone) => /^[0-9]{9,12}$/.test(phone);

// Sri Lankan NIC (old: 9 digits + V/X, new: 12 digits)
export const isValidNIC = (nic) => /^(\d{9}[VvXx]|\d{12})$/.test(nic);

// Check user exists & has role
export const ensureUserRole = async (userId, role) => {
  const u = await User.findById(userId);
  if (!u) return { ok: false, message: "User not found" };
  if (u.role !== role) return { ok: false, message: `User must be ${role}` };
  if (!u.isActive) return { ok: false, message: "User account inactive" };
  return { ok: true, user: u };
};
