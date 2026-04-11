import { describe, it, expect } from 'vitest';
import {
  normalizeStudentRecord,
  validateStudentForm,
  formatSriLankanCurrency,
  studentMatchesQuery,
  categoryLabel,
  getEnrolmentLabel,
  getEnrolmentTone,
  getPaymentStatusLabel,
  getPaymentStatusTone,
  getPaymentMethodLabel,
  getPaymentMethodTone,
  emptyStudentForm,
} from '../../lib/studentProfile.js';

describe('normalizeStudentRecord', () => {
  it('returns null for null input', () => {
    expect(normalizeStudentRecord(null)).toBeNull();
  });

  it('fills in default values for missing fields', () => {
    const result = normalizeStudentRecord({ _id: 's1', fullName: 'Alice' });
    expect(result.studentCode).toBe('');
    expect(result.parentInfo).toEqual({});
    expect(result.profileExtensions).toEqual({});
    expect(result.emergencyUploads).toEqual([]);
    expect(result.paymentSlip).toEqual({});
    expect(result.stripe).toEqual({});
  });

  it('preserves existing fields', () => {
    const student = { _id: 's1', fullName: 'Alice', studentCode: 'STU001' };
    const result = normalizeStudentRecord(student);
    expect(result.fullName).toBe('Alice');
    expect(result.studentCode).toBe('STU001');
  });
});

describe('emptyStudentForm', () => {
  it('returns object with empty string defaults', () => {
    const form = emptyStudentForm();
    expect(form.fullName).toBe('');
    expect(form.gender).toBe('MALE');
    expect(form.category).toBe('SPECIFIC_LEARNING_DISABILITIES');
  });
});

describe('validateStudentForm', () => {
  function validForm(overrides = {}) {
    return {
      fullName: 'Alice Smith',
      dob: '2010-05-15',
      gender: 'FEMALE',
      studentClass: 'Grade 3',
      assignedTeacher: 'teacher1',
      parentUserId: 'parent1',
      parentName: 'Jane Smith',
      parentEmail: 'jane@example.com',
      parentPhone: '0771234567',
      parentNIC: '198512345678',
      parentJob: 'Accountant',
      parentAddress: '123 Main St',
      category: 'SPECIFIC_LEARNING_DISABILITIES',
      categoryOther: '',
      primaryChallenges: 'Reading',
      strengths: 'Math',
      termFeeAmount: '',
      readingLevel: 'Grade 2',
      writingDifficulty: '',
      writingDifficultyNotes: '',
      mathDifficulty: '',
      mathDifficultyNotes: '',
      communicationMode: '',
      sensoryTriggers: '',
      preferredRoutine: '',
      attentionSpanMinutes: '',
      preferredSeating: '',
      reinforcementType: '',
      speechLevel: '',
      therapyFrequency: '',
      keyWordsToPractice: '',
      ...overrides,
    };
  }

  it('returns empty errors for a valid form', () => {
    const errors = validateStudentForm(validForm());
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('requires fullName', () => {
    const errors = validateStudentForm(validForm({ fullName: '' }));
    expect(errors.fullName).toBeTruthy();
  });

  it('requires dob', () => {
    const errors = validateStudentForm(validForm({ dob: '' }));
    expect(errors.dob).toBeTruthy();
  });

  it('rejects future dob', () => {
    const errors = validateStudentForm(validForm({ dob: '2099-01-01' }));
    expect(errors.dob).toMatch(/future/i);
  });

  it('requires parentEmail', () => {
    const errors = validateStudentForm(validForm({ parentEmail: '' }));
    expect(errors.parentEmail).toBeTruthy();
  });

  it('validates parentEmail format', () => {
    const errors = validateStudentForm(validForm({ parentEmail: 'not-an-email' }));
    expect(errors.parentEmail).toBeTruthy();
  });

  it('validates parentNIC format', () => {
    const errors = validateStudentForm(validForm({ parentNIC: '12345' }));
    expect(errors.parentNIC).toMatch(/NIC/i);
  });

  it('accepts 12-digit NIC', () => {
    const errors = validateStudentForm(validForm({ parentNIC: '198512345678' }));
    expect(errors.parentNIC).toBeUndefined();
  });

  it('accepts old-format NIC with V suffix', () => {
    const errors = validateStudentForm(validForm({ parentNIC: '851234567V' }));
    expect(errors.parentNIC).toBeUndefined();
  });

  it('requires categoryOther when category is OTHER', () => {
    const errors = validateStudentForm(validForm({ category: 'OTHER', categoryOther: '' }));
    expect(errors.categoryOther).toBeTruthy();
  });

  it('requires readingLevel for SPECIFIC_LEARNING_DISABILITIES', () => {
    const errors = validateStudentForm(validForm({ readingLevel: '' }));
    expect(errors.readingLevel).toBeTruthy();
  });

  it('requires communicationMode for ASD category', () => {
    const errors = validateStudentForm(validForm({
      category: 'AUTISM_SPECTRUM_DISORDER_ASD',
      communicationMode: '',
      sensoryTriggers: 'Loud noises',
    }));
    expect(errors.communicationMode).toBeTruthy();
  });

  it('validates termFeeAmount when provided', () => {
    const errors = validateStudentForm(validForm({ termFeeAmount: 'abc' }));
    expect(errors.termFeeAmount).toBeTruthy();
  });

  it('accepts numeric termFeeAmount', () => {
    const errors = validateStudentForm(validForm({ termFeeAmount: '5000' }));
    expect(errors.termFeeAmount).toBeUndefined();
  });
});

describe('formatSriLankanCurrency', () => {
  it('formats number as LKR currency', () => {
    const result = formatSriLankanCurrency(5000);
    expect(result).toContain('5,000');
  });

  it('returns "Not set" for null', () => {
    expect(formatSriLankanCurrency(null)).toBe('Not set');
  });

  it('returns "Not set" for empty string', () => {
    expect(formatSriLankanCurrency('')).toBe('Not set');
  });

  it('returns "Not set" for NaN', () => {
    expect(formatSriLankanCurrency('abc')).toBe('Not set');
  });

  it('formats zero', () => {
    const result = formatSriLankanCurrency(0);
    expect(result).not.toBe('Not set');
  });
});

describe('studentMatchesQuery', () => {
  const student = {
    studentCode: 'STU001',
    fullName: 'Alice Smith',
    studentClass: 'Grade 3',
    category: 'ADHD',
    assignedTeacher: { fullName: 'Mr. Brown' },
    parentInfo: { name: 'Jane Smith', email: 'jane@example.com' },
  };

  it('matches by fullName', () => {
    expect(studentMatchesQuery(student, 'Alice')).toBe(true);
  });

  it('matches by studentCode', () => {
    expect(studentMatchesQuery(student, 'STU001')).toBe(true);
  });

  it('matches by teacher name', () => {
    expect(studentMatchesQuery(student, 'Brown')).toBe(true);
  });

  it('matches by parent name', () => {
    expect(studentMatchesQuery(student, 'Jane')).toBe(true);
  });

  it('returns true for empty query', () => {
    expect(studentMatchesQuery(student, '')).toBe(true);
  });

  it('returns false for non-matching query', () => {
    expect(studentMatchesQuery(student, 'xyz_not_found')).toBe(false);
  });

  it('is case insensitive', () => {
    expect(studentMatchesQuery(student, 'alice')).toBe(true);
  });
});

describe('categoryLabel', () => {
  it('returns label for known category', () => {
    expect(categoryLabel('ADHD')).toBe('ADHD');
    expect(categoryLabel('AUTISM_SPECTRUM_DISORDER_ASD')).toBe('Autism spectrum disorder (ASD)');
  });

  it('returns value itself for unknown category', () => {
    expect(categoryLabel('UNKNOWN')).toBe('UNKNOWN');
  });

  it('returns "-" for empty value', () => {
    expect(categoryLabel('')).toBe('-');
  });
});

describe('getEnrolmentLabel and getEnrolmentTone', () => {
  it('returns Active label', () => {
    expect(getEnrolmentLabel('ACTIVE')).toBe('Active');
  });

  it('returns Pending label', () => {
    expect(getEnrolmentLabel('PENDING')).toBe('Pending');
  });

  it('returns "green" tone for ACTIVE', () => {
    expect(getEnrolmentTone('ACTIVE')).toBe('green');
  });

  it('returns "orange" tone for PENDING', () => {
    expect(getEnrolmentTone('PENDING')).toBe('orange');
  });
});

describe('getPaymentStatusLabel and getPaymentStatusTone', () => {
  it('returns correct labels', () => {
    expect(getPaymentStatusLabel('NOT_PAID')).toBe('Not paid');
    expect(getPaymentStatusLabel('APPROVED')).toBe('Approved');
    expect(getPaymentStatusLabel('PAID_AUTO')).toBe('Payment confirmed online');
  });

  it('returns green tone for APPROVED', () => {
    expect(getPaymentStatusTone('APPROVED')).toBe('green');
  });

  it('returns green tone for PAID_AUTO', () => {
    expect(getPaymentStatusTone('PAID_AUTO')).toBe('green');
  });

  it('returns rose tone for REJECTED', () => {
    expect(getPaymentStatusTone('REJECTED')).toBe('rose');
  });

  it('returns orange tone for PENDING_APPROVAL', () => {
    expect(getPaymentStatusTone('PENDING_APPROVAL')).toBe('orange');
  });
});

describe('getPaymentMethodLabel and getPaymentMethodTone', () => {
  it('returns correct labels', () => {
    expect(getPaymentMethodLabel('SLIP')).toBe('Bank slip');
    expect(getPaymentMethodLabel('STRIPE')).toBe('Online payment');
    expect(getPaymentMethodLabel('NONE')).toBe('Not selected');
  });

  it('returns blue tone for STRIPE', () => {
    expect(getPaymentMethodTone('STRIPE')).toBe('blue');
  });

  it('returns orange tone for SLIP', () => {
    expect(getPaymentMethodTone('SLIP')).toBe('orange');
  });
});
