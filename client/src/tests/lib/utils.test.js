import { describe, it, expect } from 'vitest';
import { cls, formatDate, formatDateTime, parseTags, safeMessage } from '../../lib/utils.js';

describe('cls', () => {
  it('joins truthy class names', () => {
    expect(cls('foo', 'bar')).toBe('foo bar');
  });

  it('filters out falsy values', () => {
    expect(cls('foo', null, undefined, false, '', 'bar')).toBe('foo bar');
  });

  it('returns empty string when all falsy', () => {
    expect(cls(null, false, '')).toBe('');
  });
});

describe('formatDate', () => {
  it('returns "-" for null or undefined', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate(undefined)).toBe('-');
    expect(formatDate('')).toBe('-');
  });

  it('returns "-" for an invalid date string', () => {
    expect(formatDate('not-a-date')).toBe('-');
  });

  it('returns a formatted string for a valid date', () => {
    const result = formatDate('2024-01-15');
    expect(typeof result).toBe('string');
    expect(result).not.toBe('-');
  });
});

describe('formatDateTime', () => {
  it('returns "-" for empty input', () => {
    expect(formatDateTime('')).toBe('-');
  });

  it('returns a string for a valid date', () => {
    const result = formatDateTime('2024-01-15T10:30:00');
    expect(typeof result).toBe('string');
    expect(result).not.toBe('-');
  });
});

describe('parseTags', () => {
  it('splits a comma-separated string into trimmed tags', () => {
    expect(parseTags('reading, math, writing')).toEqual(['reading', 'math', 'writing']);
  });

  it('removes empty entries', () => {
    expect(parseTags('reading,,math')).toEqual(['reading', 'math']);
  });

  it('returns empty array for empty string', () => {
    expect(parseTags('')).toEqual([]);
  });

  it('returns empty array for null or undefined', () => {
    expect(parseTags(null)).toEqual([]);
    expect(parseTags(undefined)).toEqual([]);
  });
});

describe('safeMessage', () => {
  it('extracts message from response.data.message', () => {
    const error = { response: { data: { message: 'Not found' } } };
    expect(safeMessage(error)).toBe('Not found');
  });

  it('falls back to response.data.error', () => {
    const error = { response: { data: { error: 'Unauthorized' } } };
    expect(safeMessage(error)).toBe('Unauthorized');
  });

  it('falls back to error.message', () => {
    const error = { message: 'Network error' };
    expect(safeMessage(error)).toBe('Network error');
  });

  it('uses the fallback string when nothing is found', () => {
    expect(safeMessage(null)).toBe('Something went wrong. Please try again.');
    expect(safeMessage(null, 'Custom fallback')).toBe('Custom fallback');
  });
});
