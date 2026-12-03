import { describe, expect, it } from 'vitest';
import { PRACTICE_NORM_MINUTES } from '@/modules/practice/constants';
import {
  formatPracticeHours,
  isAtLeastTwoHoursAway,
  isPracticeNormReached,
  practiceProgressPercent,
  recentPracticeQuery,
  slotFitsPracticeNorm,
  upcomingPracticeQuery,
  upcomingSlotsQuery,
} from '@/modules/practice/utils/practiceRules';

describe('practice booking rules', () => {
  const start = new Date('2026-08-15T12:00:00.000Z').getTime();

  it('allows a slot that starts in exactly two hours', () => {
    const now = start - 2 * 60 * 60 * 1000;
    expect(isAtLeastTwoHoursAway('2026-08-15T12:00:00.000Z', now)).toBe(true);
  });

  it('hides a slot that starts in less than two hours', () => {
    const now = start - 2 * 60 * 60 * 1000 + 1;
    expect(isAtLeastTwoHoursAway('2026-08-15T12:00:00.000Z', now)).toBe(false);
  });

  it('keeps the practical norm at exactly 40 hours', () => {
    expect(slotFitsPracticeNorm(PRACTICE_NORM_MINUTES - 60, 60)).toBe(true);
    expect(slotFitsPracticeNorm(PRACTICE_NORM_MINUTES - 60, 120)).toBe(false);
    expect(slotFitsPracticeNorm(PRACTICE_NORM_MINUTES, 60)).toBe(false);
    expect(isPracticeNormReached(PRACTICE_NORM_MINUTES)).toBe(true);
    expect(isPracticeNormReached(PRACTICE_NORM_MINUTES - 1)).toBe(false);
  });

  it('keeps each schedule request inside the 62 day backend window', () => {
    const now = new Date('2026-11-23T15:27:58.872Z').getTime();
    const maxWindow = 62 * 24 * 60 * 60 * 1000;
    for (const query of [upcomingPracticeQuery(now), recentPracticeQuery(now), upcomingSlotsQuery(now)]) {
      const span = new Date(query.to!).getTime() - new Date(query.from!).getTime();
      expect(span).toBeGreaterThan(0);
      expect(span).toBeLessThanOrEqual(maxWindow);
    }
  });

  it('formats completed hours and progress', () => {
    expect(formatPracticeHours(18 * 60)).toBe('18');
    expect(formatPracticeHours(90)).toBe('1,5');
    expect(practiceProgressPercent(18 * 60)).toBe(45);
  });
});
