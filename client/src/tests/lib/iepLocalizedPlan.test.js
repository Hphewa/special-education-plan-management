import { describe, it, expect } from 'vitest';
import { mergeLocalizedPlan } from '../../lib/iepLocalizedPlan.js';

const canonicalPlan = {
  planTitle: 'Reading Support Plan',
  studentName: 'Alice Smith',
  academicYear: '2024',
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  planStatus: 'ACTIVE',
  strengths: 'Good memory',
  challenges: 'Reading speed',
  priorityAreas: [
    { category: 'Reading', description: 'Improve phonics' },
  ],
  goals: [
    {
      goalTitle: 'Read 50 words per minute',
      goalDescription: 'Practice daily',
      goalCategory: 'Reading',
      baselineValue: '20',
      targetValue: '50',
      measurementUnit: 'Words per minute',
      measurementMethod: 'Timed test',
      reviewDate: '2024-06-01',
      currentValue: '30',
      progressPercent: 40,
      goalStatus: 'In Progress',
    },
  ],
};

describe('mergeLocalizedPlan', () => {
  it('returns canonicalPlan when language is "en"', () => {
    const result = mergeLocalizedPlan({ planTitle: 'Ignored' }, canonicalPlan, 'en');
    expect(result).toBe(canonicalPlan);
  });

  it('returns canonicalPlan when localizedPlan is null', () => {
    const result = mergeLocalizedPlan(null, canonicalPlan, 'si');
    expect(result).toBe(canonicalPlan);
  });

  it('returns null when both plans are null', () => {
    const result = mergeLocalizedPlan(null, null, 'si');
    expect(result).toBeNull();
  });

  it('returns localizedPlan when canonicalPlan is null', () => {
    const local = { planTitle: 'Local plan' };
    const result = mergeLocalizedPlan(local, null, 'si');
    expect(result).toBe(local);
  });

  it('merges sinhala plan title from localized key', () => {
    const localizedPlan = { planTitle: 'කියවීමේ සහාය සැලැස්ම' };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.planTitle).toBe('කියවීමේ සහාය සැලැස්ම');
  });

  it('merges sinhala plan title from localized label key', () => {
    const localizedPlan = { 'සැලැස්ම ශීර්ෂය': 'කියවීමේ සහාය සැලැස්ම' };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.planTitle).toBe('කියවීමේ සහාය සැලැස්ම');
  });

  it('falls back to canonical planTitle when localized plan has none', () => {
    const localizedPlan = { strengths: 'හොඳ මතකය' };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.planTitle).toBe('Reading Support Plan');
  });

  it('merges goals from localized plan', () => {
    const localizedPlan = {
      goals: [{ goalTitle: 'මිනිත්තුවකට වචන 50 කියවන්න' }],
    };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.goals[0].goalTitle).toBe('මිනිත්තුවකට වචන 50 කියවන්න');
  });

  it('falls back to canonical goal fields when localized goal is missing them', () => {
    const localizedPlan = {
      goals: [{ goalTitle: 'ඉලක්කය' }],
    };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.goals[0].goalDescription).toBe('Practice daily');
    expect(result.goals[0].baselineValue).toBe('20');
  });

  it('merges priority areas from localized plan', () => {
    const localizedPlan = {
      priorityAreas: [{ category: 'කියවීම', description: 'ෆොනික්ස් වැඩිදියුණු කරන්න' }],
    };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.priorityAreas[0].category).toBe('කියවීම');
    expect(result.priorityAreas[0].description).toBe('ෆොනික්ස් වැඩිදියුණු කරන්න');
  });

  it('uses canonical priorityAreas when localized has none', () => {
    const localizedPlan = { planTitle: 'ඉලක්කය' };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'si');
    expect(result.priorityAreas).toHaveLength(1);
    expect(result.priorityAreas[0].category).toBe('Reading');
  });

  it('works with Tamil language', () => {
    const localizedPlan = { planTitle: 'வாசிப்பு ஆதரவு திட்டம்' };
    const result = mergeLocalizedPlan(localizedPlan, canonicalPlan, 'ta');
    expect(result.planTitle).toBe('வாசிப்பு ஆதரவு திட்டம்');
  });
});
