import { describe, it, expect, beforeEach } from 'vitest';
import {
  rememberStripeReturnStudent,
  getRememberedStripeReturnStudent,
  clearRememberedStripeReturnStudent,
  extractCheckoutResponsePayload,
  isStripePublishableKey,
} from '../../lib/paymentFlow.js';

beforeEach(() => {
  localStorage.clear();
});

describe('rememberStripeReturnStudent', () => {
  it('stores studentId in localStorage', () => {
    rememberStripeReturnStudent('stu123');
    expect(localStorage.getItem('sep-stripe-return-student-id')).toBe('stu123');
  });

  it('does nothing when studentId is falsy', () => {
    rememberStripeReturnStudent('');
    expect(localStorage.getItem('sep-stripe-return-student-id')).toBeNull();
  });
});

describe('getRememberedStripeReturnStudent', () => {
  it('returns stored studentId', () => {
    localStorage.setItem('sep-stripe-return-student-id', 'stu456');
    expect(getRememberedStripeReturnStudent()).toBe('stu456');
  });

  it('returns empty string when nothing stored', () => {
    expect(getRememberedStripeReturnStudent()).toBe('');
  });
});

describe('clearRememberedStripeReturnStudent', () => {
  it('removes stored studentId', () => {
    localStorage.setItem('sep-stripe-return-student-id', 'stu789');
    clearRememberedStripeReturnStudent();
    expect(localStorage.getItem('sep-stripe-return-student-id')).toBeNull();
  });
});

describe('extractCheckoutResponsePayload', () => {
  it('extracts url from response.data.url', () => {
    const result = extractCheckoutResponsePayload({ data: { url: 'https://checkout.stripe.com/abc' } });
    expect(result.checkoutUrl).toBe('https://checkout.stripe.com/abc');
  });

  it('extracts checkoutUrl from response.data.checkoutUrl', () => {
    const result = extractCheckoutResponsePayload({ data: { checkoutUrl: 'https://stripe.com/pay' } });
    expect(result.checkoutUrl).toBe('https://stripe.com/pay');
  });

  it('falls back to response.url', () => {
    const result = extractCheckoutResponsePayload({ url: 'https://stripe.com/direct' });
    expect(result.checkoutUrl).toBe('https://stripe.com/direct');
  });

  it('extracts sessionId from response.data.sessionId', () => {
    const result = extractCheckoutResponsePayload({ data: { sessionId: 'sess_abc123' } });
    expect(result.sessionId).toBe('sess_abc123');
  });

  it('returns empty strings when response is null', () => {
    const result = extractCheckoutResponsePayload(null);
    expect(result.checkoutUrl).toBe('');
    expect(result.sessionId).toBe('');
  });

  it('trims whitespace from url', () => {
    const result = extractCheckoutResponsePayload({ data: { url: '  https://stripe.com/  ' } });
    expect(result.checkoutUrl).toBe('https://stripe.com/');
  });
});

describe('isStripePublishableKey', () => {
  it('returns true for pk_test_ key', () => {
    expect(isStripePublishableKey('pk_test_abc123')).toBe(true);
  });

  it('returns true for pk_live_ key', () => {
    expect(isStripePublishableKey('pk_live_xyz789')).toBe(true);
  });

  it('returns false for sk_test_ key', () => {
    expect(isStripePublishableKey('sk_test_abc123')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isStripePublishableKey('')).toBe(false);
  });

  it('returns false for null', () => {
    expect(isStripePublishableKey(null)).toBe(false);
  });

  it('is case insensitive', () => {
    expect(isStripePublishableKey('PK_TEST_abc123')).toBe(true);
  });
});
