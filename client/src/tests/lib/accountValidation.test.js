import { describe, it, expect } from 'vitest';
import {
  isValidEmail,
  isStrongPassword,
  isValidPhone,
  validateLoginForm,
  validateForgotPasswordForm,
  validateChangePasswordForm,
  validateCreateUserForm,
} from '../../lib/accountValidation.js';

describe('isValidEmail', () => {
  it('accepts a valid email', () => {
    expect(isValidEmail('teacher@school.com')).toBe(true);
  });

  it('rejects missing @ symbol', () => {
    expect(isValidEmail('teacherschool.com')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidEmail('')).toBe(false);
  });
});

describe('isStrongPassword', () => {
  it('accepts a valid strong password', () => {
    expect(isStrongPassword('Secret@123')).toBe(true);
  });

  it('rejects password shorter than 8 characters', () => {
    expect(isStrongPassword('Ab@1')).toBe(false);
  });

  it('rejects password without uppercase letter', () => {
    expect(isStrongPassword('secret@123')).toBe(false);
  });

  it('rejects password without a number', () => {
    expect(isStrongPassword('Secret@abc')).toBe(false);
  });

  it('rejects password without special character', () => {
    expect(isStrongPassword('Secret123')).toBe(false);
  });
});

describe('isValidPhone', () => {
  it('accepts a valid 10-digit phone number', () => {
    expect(isValidPhone('0123456789')).toBe(true);
  });

  it('accepts empty/null (phone is optional)', () => {
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone(null)).toBe(true);
  });

  it('rejects a phone number that is too short', () => {
    expect(isValidPhone('12345')).toBe(false);
  });

  it('rejects letters in phone number', () => {
    expect(isValidPhone('012abc789')).toBe(false);
  });
});

describe('validateLoginForm', () => {
  it('returns no errors for valid input', () => {
    expect(validateLoginForm({ email: 'user@test.com', password: 'pass' })).toEqual({});
  });

  it('returns error for empty email', () => {
    const errors = validateLoginForm({ email: '', password: 'pass' });
    expect(errors.email).toBeDefined();
  });

  it('returns error for invalid email format', () => {
    const errors = validateLoginForm({ email: 'bademail', password: 'pass' });
    expect(errors.email).toBeDefined();
  });

  it('returns error for empty password', () => {
    const errors = validateLoginForm({ email: 'user@test.com', password: '' });
    expect(errors.password).toBeDefined();
  });
});

describe('validateForgotPasswordForm', () => {
  it('returns no errors for a valid email', () => {
    expect(validateForgotPasswordForm({ email: 'user@test.com' })).toEqual({});
  });

  it('returns error for empty email', () => {
    const errors = validateForgotPasswordForm({ email: '' });
    expect(errors.email).toBeDefined();
  });
});

describe('validateChangePasswordForm', () => {
  const valid = {
    currentPassword: 'OldPass@1',
    newPassword: 'NewPass@1',
    confirmPassword: 'NewPass@1',
  };

  it('returns no errors for valid input', () => {
    expect(validateChangePasswordForm(valid)).toEqual({});
  });

  it('returns error when currentPassword is empty', () => {
    const errors = validateChangePasswordForm({ ...valid, currentPassword: '' });
    expect(errors.currentPassword).toBeDefined();
  });

  it('returns error when newPassword is weak', () => {
    const errors = validateChangePasswordForm({ ...valid, newPassword: 'weak', confirmPassword: 'weak' });
    expect(errors.newPassword).toBeDefined();
  });

  it('returns error when passwords do not match', () => {
    const errors = validateChangePasswordForm({ ...valid, confirmPassword: 'Different@1' });
    expect(errors.confirmPassword).toBeDefined();
  });
});

describe('validateCreateUserForm', () => {
  const valid = {
    fullName: 'Jane Doe',
    email: 'jane@school.com',
    phone: '',
    password: 'Secret@123',
    role: 'TEACHER',
  };

  it('returns no errors for valid input', () => {
    expect(validateCreateUserForm(valid)).toEqual({});
  });

  it('returns error for missing full name', () => {
    const errors = validateCreateUserForm({ ...valid, fullName: '' });
    expect(errors.fullName).toBeDefined();
  });

  it('returns error for missing role', () => {
    const errors = validateCreateUserForm({ ...valid, role: '' });
    expect(errors.role).toBeDefined();
  });

  it('returns error for invalid phone', () => {
    const errors = validateCreateUserForm({ ...valid, phone: '123' });
    expect(errors.phone).toBeDefined();
  });
});
