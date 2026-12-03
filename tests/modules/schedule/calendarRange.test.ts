import { describe, expect, it } from 'vitest';
import { boundsForView, monthGrid, weekDays, windowSpanMs } from '@/modules/schedule/utils/calendarRange';

describe('schedule calendar window', () => {
  it('keeps a month inside the 62 day backend limit', () => {
    const bounds = boundsForView('2026-11-23', 'month', 'Europe/Kyiv');
    const span = windowSpanMs(bounds.from, bounds.to);
    expect(span).toBeGreaterThan(0);
    expect(span).toBeLessThanOrEqual(62 * 24 * 60 * 60 * 1000);
    expect(monthGrid('2026-11-23')).toHaveLength(42);
    expect(weekDays('2026-11-23')).toHaveLength(7);
  });
});
