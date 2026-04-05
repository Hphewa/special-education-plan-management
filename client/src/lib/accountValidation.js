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
  if (!email.trim()) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address.";
  if (!password) errors.password = "Please enter your password.";
  return errors;
}

export function validateForgotPasswordForm({ email }) {
  const errors = {};
  if (!email.trim()) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address.";
  return errors;
}

export function validateResetPasswordForm({ email, token, newPassword, confirmPassword }) {
  const errors = {};
  if (!email.trim()) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address.";
  if (!token.trim()) errors.token = "The password reset link is missing or incomplete.";
  if (!newPassword) errors.newPassword = "Please enter a new password.";
  else if (!isStrongPassword(newPassword)) {
    errors.newPassword = "Password must be at least 8 characters and include an uppercase letter, a number, and a special character.";
  }
  if (!confirmPassword) errors.confirmPassword = "Please confirm the new password.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "The passwords do not match.";
  return errors;
}

export function validateChangePasswordForm({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!currentPassword) errors.currentPassword = "Please enter your current password.";
  if (!newPassword) errors.newPassword = "Please enter a new password.";
  else if (!isStrongPassword(newPassword)) {
    errors.newPassword = "Password must be at least 8 characters and include an uppercase letter, a number, and a special character.";
  }
  if (!confirmPassword) errors.confirmPassword = "Please confirm the new password.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "The passwords do not match.";
  return errors;
}

export function validateCreateUserForm({ fullName, email, phone, password, role }) {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Please enter the full name.";
  if (!email.trim()) errors.email = "Please enter the email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address.";
  if (phone && !isValidPhone(phone)) errors.phone = "Please enter a phone number with 9 to 12 digits.";
  if (!password) errors.password = "Please enter a password.";
  else if (!isStrongPassword(password)) {
    errors.password = "Password must be at least 8 characters and include an uppercase letter, a number, and a special character.";
  }
  if (!role) errors.role = "Please select a role.";
  return errors;
}

export function validateUpdateUserForm({ fullName, phone, role }) {
  const errors = {};
  if (!fullName.trim()) errors.fullName = "Please enter the full name.";
  if (phone && !isValidPhone(phone)) errors.phone = "Please enter a phone number with 9 to 12 digits.";
  if (!role) errors.role = "Please select a role.";
  return errors;
}
