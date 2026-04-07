import { describe, it, expect } from 'vitest';
import { getIEPCopy, translateIEPEnum, LANGUAGE_OPTIONS } from '../../lib/iepUiCopy.js';

describe('LANGUAGE_OPTIONS', () => {
  it('contains en, si, ta options', () => {
    const values = LANGUAGE_OPTIONS.map((o) => o.value);
    expect(values).toContain('en');
    expect(values).toContain('si');
    expect(values).toContain('ta');
  });
});

describe('getIEPCopy', () => {
  it('returns English copy for "en"', () => {
    const copy = getIEPCopy('en');
    expect(copy.common.backToPlans).toBe('Back to plans');
    expect(copy.detail.strengths).toBe('Strengths');
  });

  it('returns Sinhala copy for "si"', () => {
    const copy = getIEPCopy('si');
    expect(copy.common.backToPlans).toBe('සැලසුම් වෙත ආපසු');
  });

  it('returns Tamil copy for "ta"', () => {
    const copy = getIEPCopy('ta');
    expect(copy.common.backToPlans).toBe('திட்டங்களுக்கு திரும்பு');
  });

  it('falls back to English for unknown language', () => {
    const copy = getIEPCopy('fr');
    expect(copy.common.backToPlans).toBe('Back to plans');
  });

  it('defaults to English when no language given', () => {
    const copy = getIEPCopy();
    expect(copy.detail.goals).toBe('Goals');
  });

  it('includes progress section', () => {
    const copy = getIEPCopy('en');
    expect(copy.progress.downloadReport).toBe('Download PDF report');
  });

  it('includes languageOptions in common section', () => {
    const copy = getIEPCopy('en');
    expect(copy.common.languageOptions).toBe(LANGUAGE_OPTIONS);
  });
});

describe('translateIEPEnum', () => {
  it('returns original value for English', () => {
    expect(translateIEPEnum('en', 'planStatus', 'DRAFT')).toBe('DRAFT');
  });

  it('returns original value when no value given', () => {
    expect(translateIEPEnum('si', 'planStatus', '')).toBeFalsy();
  });

  it('translates planStatus to Sinhala', () => {
    expect(translateIEPEnum('si', 'planStatus', 'DRAFT')).toBe('කෙටුම්පත');
    expect(translateIEPEnum('si', 'planStatus', 'ACTIVE')).toBe('සක්‍රීය');
    expect(translateIEPEnum('si', 'planStatus', 'CLOSED')).toBe('වසන ලදී');
  });

  it('translates planStatus to Tamil', () => {
    expect(translateIEPEnum('ta', 'planStatus', 'ACTIVE')).toBe('செயலில்');
  });

  it('translates goalStatus to Sinhala', () => {
    expect(translateIEPEnum('si', 'goalStatus', 'In Progress')).toBe('ක්‍රියාත්මක වේ');
  });

  it('translates activityStatus to Sinhala', () => {
    expect(translateIEPEnum('si', 'activityStatus', 'ASSIGNED')).toBe('පවරා ඇත');
    expect(translateIEPEnum('si', 'activityStatus', 'COMPLETED')).toBe('සම්පූර්ණයි');
  });

  it('returns original value when translation not found', () => {
    expect(translateIEPEnum('si', 'planStatus', 'UNKNOWN_STATUS')).toBe('UNKNOWN_STATUS');
  });

  it('returns original value for unknown group', () => {
    expect(translateIEPEnum('si', 'unknownGroup', 'DRAFT')).toBe('DRAFT');
  });
});
