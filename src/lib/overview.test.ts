import { describe, expect, it } from 'vitest';
import { bloodFigure, doseCount, nextUp, partOfDay } from './overview';

describe('next up', () => {
  it('is the case review on 5 Nov for this record, not the report due date', () => {
    expect(nextUp()).toEqual({ date: '2026-11-05', label: 'Case review' });
  });

  it('picks a planned dose when it comes first', () => {
    const milestones = [{ label: 'Next case review', date: '2026-11-20', status: 'planned' }];
    const doses = [
      { number: 6, date: '2026-10-01', status: 'given' },
      { number: 7, date: '2026-11-06', status: 'planned' },
    ];
    expect(nextUp(milestones, doses, '2026-10-30')).toEqual({ date: '2026-11-06', label: 'Dose 7' });
  });

  it('only looks after as_of, and returns nothing when nothing is planned', () => {
    const doses = [{ number: 7, date: '2026-10-30', status: 'planned' }];
    expect(nextUp([], doses, '2026-10-30')).toBeNull();
    expect(nextUp([], [], '2026-10-30')).toBeNull();
  });
});

describe('dose count', () => {
  it('counts given doses and finds the next planned one', () => {
    expect(doseCount()).toEqual({ given: 6, total: 8, next: '2026-11-06' });
  });

  it('has no next dose when none is planned', () => {
    const doses = [{ number: 1, date: '2026-06-12', status: 'given' }];
    expect(doseCount(doses, '2026-10-30')).toEqual({ given: 1, total: 1, next: null });
  });
});

describe('blood figure', () => {
  it('shows the latest value and the change since the previous draw', () => {
    expect(bloodFigure()).toEqual({
      value: '126',
      change: { arrow: '↑', amount: 52 },
      latestBelow: false,
      previousBelow: false,
    });
  });

  it('shows a fall without judging it', () => {
    const results = [
      { date: '2026-06-01', value: 410 },
      { date: '2026-07-01', value: 160 },
    ];
    expect(bloodFigure(results, 50)?.change).toEqual({ arrow: '↓', amount: 250 });
  });

  it('shows no arrow for no change', () => {
    const results = [
      { date: '2026-06-01', value: 80 },
      { date: '2026-07-01', value: 80 },
    ];
    expect(bloodFigure(results, 50)?.change).toEqual({ arrow: '', amount: 0 });
  });

  it('shows "<50" and no change when the latest is below detection', () => {
    const results = [
      { date: '2026-06-01', value: 160 },
      { date: '2026-07-01', value: null },
    ];
    expect(bloodFigure(results, 50)).toEqual({
      value: '<50',
      change: null,
      latestBelow: true,
      previousBelow: false,
    });
  });

  it('shows no change when the previous draw was below detection', () => {
    const results = [
      { date: '2026-07-01', value: 74 },
      { date: '2026-06-01', value: null },
    ];
    expect(bloodFigure(results, 50)).toMatchObject({ value: '74', change: null, previousBelow: true });
  });

  it('has nothing to show without results', () => {
    expect(bloodFigure([], 50)).toBeNull();
  });
});

describe('greeting', () => {
  it('splits the day at 12 and 18', () => {
    expect(partOfDay(0)).toBe('morning');
    expect(partOfDay(11)).toBe('morning');
    expect(partOfDay(12)).toBe('afternoon');
    expect(partOfDay(17)).toBe('afternoon');
    expect(partOfDay(18)).toBe('evening');
    expect(partOfDay(23)).toBe('evening');
  });
});
