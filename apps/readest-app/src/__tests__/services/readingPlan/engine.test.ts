import { describe, expect, it } from 'vitest';
import {
  buildPlanICS,
  buildSchedule,
  getPlanStatus,
  splitUnits,
  type PlanTemplate,
  type ReadingPlan,
} from '@/services/readingPlan/engine';
import { getBibleTemplate } from '@/services/readingPlan/templates';

const tpl = (weights: number[]): PlanTemplate => ({
  id: 't',
  title: 'T',
  bookTitle: 'T',
  units: weights.map((weight, i) => ({
    id: `A.${i + 1}`,
    group: i < 3 ? '甲' : '乙',
    index: i < 3 ? i + 1 : i - 2,
    href: `a.xhtml#c${i + 1}`,
    weight,
  })),
});

const plan = (over: Partial<ReadingPlan> = {}): ReadingPlan => ({
  id: 'p',
  templateId: 't',
  title: '極限讀經',
  startDate: '2026-12-01',
  totalDays: 3,
  remindTime: '07:00',
  completed: {},
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('reading plan engine', () => {
  it('covers every unit exactly once, contiguously, one portion per day', () => {
    const units = getBibleTemplate().units;
    expect(units).toHaveLength(1189);
    for (const days of [30, 60, 90]) {
      const ranges = splitUnits(units, days);
      expect(ranges).toHaveLength(days);
      expect(ranges[0]![0]).toBe(0);
      expect(ranges.at(-1)![1]).toBe(units.length);
      ranges.forEach(([s, e], i) => {
        expect(e).toBeGreaterThan(s);
        if (i > 0) expect(s).toBe(ranges[i - 1]![1]);
      });
    }
  });

  it('balances daily reading by weight', () => {
    const units = getBibleTemplate().units;
    const ranges = splitUnits(units, 90);
    const loads = ranges.map(([s, e]) => units.slice(s, e).reduce((a, u) => a + u.weight, 0));
    const avg = loads.reduce((a, b) => a + b, 0) / loads.length;
    // Psalm 119 is one long unit; everything else stays near the average.
    expect(loads.filter((l) => Math.abs(l - avg) / avg > 0.35).length).toBeLessThanOrEqual(2);
  });

  it('labels ranges inside and across groups', () => {
    const s = buildSchedule(tpl([1, 1, 1, 1, 1, 1]), '2026-12-30', 3);
    expect(s.map((d) => d.label)).toEqual(['甲 1–2', '甲 3 – 乙 1', '乙 2–3']);
    expect(s.map((d) => d.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('reports days behind, next day and completion', () => {
    const t = tpl([1, 1, 1, 1, 1, 1]);
    const s = buildSchedule(t, '2026-12-01', 3);
    expect(getPlanStatus(plan(), s, '2026-11-30')).toMatchObject({ todayDay: -1, behind: 0 });
    expect(getPlanStatus(plan({ completed: { 0: 'x' } }), s, '2026-12-02')).toMatchObject({
      todayDay: 1,
      behind: 1,
      nextDay: 1,
      doneCount: 1,
    });
    expect(
      getPlanStatus(plan({ completed: { 0: 'x', 1: 'x', 2: 'x' } }), s, '2027-02-01'),
    ).toMatchObject({ finished: true, percent: 100, nextDay: null, behind: 0 });
  });

  it('exports one reminder event per day', () => {
    const s = buildSchedule(tpl([1, 1, 1, 1, 1, 1]), '2026-12-01', 3);
    const ics = buildPlanICS(plan(), s);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain('DTSTART:20261203T070000');
    expect(ics).toContain('BEGIN:VALARM');
  });
});
