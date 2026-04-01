export const ROLE_OPTIONS = [
  { value: "ADMIN", label: "Admin" },
  { value: "TEACHER", label: "Teacher" },
  { value: "PARENT", label: "Parent" },
];

export const ACTIVE_FILTER_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "true", label: "Active only" },
  { value: "false", label: "Inactive only" },
];

export function normalizeUserRecord(user) {
  if (!user) return null;
  return {
    ...user,
    _id: user._id || user.id || "",
    id: user.id || user._id || "",
  };
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

export function isStrongPassword(value) {
  return /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(String(value || ""));
}

export function isValidPhone(value) {
  return !value || /^[0-9]{9,12}$/.test(String(value || "").trim());
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  return errors;
}

export function validateForgotPasswordForm({ email }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  return errors;
}

export function validateResetPasswordForm({ email, token, newPassword, confirmPassword }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (!token.trim()) errors.token = "Reset token is required.";
  if (!newPassword) errors.newPassword = "New password is required.";
  else if (!isStrongPassword(newPassword)) {
    errors.newPassword = "Use 8+ characters with an uppercase letter, number, and special character.";
  }
  if (!confirmPassword) errors.confirmPassword = "Confirm the new password.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export function validateChangePasswordForm({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = "Current password is required.";
  if (!newPassword) errors.newPassword = "New password is required.";
  else if (!isStrongPassword(newPassword)) {
    errors.newPassword = "Use 8+ characters with an uppercase letter, number, and special character.";
  }
  if (!confirmPassword) errors.confirmPassword = "Confirm the new password.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export function validateCreateUserForm({ fullName, email, phone, password, role }) {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Full name is required.";
  if (!email.trim()) errors.email = "Email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (phone && !isValidPhone(phone)) errors.phone = "Phone must be 9 to 12 digits.";
  if (!password) errors.password = "Password is required.";
  else if (!isStrongPassword(password)) {
    errors.password = "Use 8+ characters with an uppercase letter, number, and special character.";
  }
  if (!role) errors.role = "Role is required.";
  return errors;
}

export function validateUpdateUserForm({ fullName, phone, role }) {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Full name is required.";
  if (phone && !isValidPhone(phone)) errors.phone = "Phone must be 9 to 12 digits.";
  if (!role) errors.role = "Role is required.";
  return errors;
}
