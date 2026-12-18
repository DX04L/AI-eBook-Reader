/**
 * Reading Plan Engine (AI eBook Reader).
 *
 * Book-agnostic: a template is an ordered list of reading units (chapters,
 * sections, lessons) with a relative weight. The engine splits the units into
 * N daily portions of similar weight, tracks which days are checked off, and
 * reports where the reader stands against the calendar. The Bible plan is the
 * first template; any other book can supply its own units.
 *
 * Pure functions only: no storage, no DOM, so it can be tested and reused.
 */

export interface PlanUnit {
  /** Stable id within the template, e.g. `GEN.1`. */
  id: string;
  /** Short label of the group this unit belongs to, e.g. `創世記`. */
  group: string;
  /** Number of the unit inside its group, e.g. chapter 1. */
  index: number;
  /** In-book location the reader can open, e.g. `text/b01.xhtml#c1`. */
  href: string;
  /** Relative reading effort (characters, minutes...). Must be > 0. */
  weight: number;
}

export interface PlanTemplate {
  id: string;
  title: string;
  /** Book title used to find the book in the library. */
  bookTitle: string;
  units: PlanUnit[];
}

export interface PlanDay {
  /** 0-based day number in the plan. */
  day: number;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Index range [start, end) into template.units. */
  start: number;
  end: number;
  label: string;
}

export interface ReadingPlan {
  id: string;
  templateId: string;
  title: string;
  /** Local start date, YYYY-MM-DD. */
  startDate: string;
  totalDays: number;
  /** Daily reminder time, HH:MM (local). */
  remindTime: string;
  /** Day number -> ISO time it was checked off. */
  completed: Record<number, string>;
  createdAt: string;
}

export interface PlanStatus {
  /** Today's 0-based day number, clamped to the plan (-1 before it starts). */
  todayDay: number;
  doneCount: number;
  /** Days up to and including today that are not done yet. */
  behind: number;
  /** First day not done, or null when finished. */
  nextDay: number | null;
  percent: number;
  finished: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

export const toLocalDate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseLocalDate = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};

export const addDays = (date: string, days: number): string => {
  const d = parseLocalDate(date);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
};

export const daysBetween = (from: string, to: string): number =>
  Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / 86_400_000);

/** Readable range label: `創世記 1–3`, `創世記 50 – 出埃及記 2`, `詩篇 23`. */
export const formatUnitRange = (units: PlanUnit[], start: number, end: number): string => {
  const first = units[start];
  const last = units[end - 1];
  if (!first || !last) return '';
  if (first === last) return `${first.group} ${first.index}`;
  if (first.group === last.group) return `${first.group} ${first.index}–${last.index}`;
  return `${first.group} ${first.index} – ${last.group} ${last.index}`;
};

/**
 * Splits units into `totalDays` contiguous portions of near-equal weight.
 * Each portion closes at the unit boundary nearest its share of the total,
 * and every day gets at least one unit while units remain.
 */
export const splitUnits = (units: PlanUnit[], totalDays: number): Array<[number, number]> => {
  const days = Math.max(1, Math.min(Math.floor(totalDays), units.length));
  const total = units.reduce((sum, u) => sum + Math.max(1, u.weight), 0);
  const ranges: Array<[number, number]> = [];
  let start = 0;
  let acc = 0;
  for (let day = 0; day < days; day++) {
    const remainingDays = days - day;
    if (remainingDays === 1) {
      ranges.push([start, units.length]);
      break;
    }
    const target = (total * (day + 1)) / days;
    let end = start;
    // Always take one unit, then keep going while it brings us closer to target,
    // leaving at least one unit for each remaining day.
    acc += Math.max(1, units[end]!.weight);
    end++;
    while (end < units.length - (remainingDays - 1)) {
      const next = acc + Math.max(1, units[end]!.weight);
      if (Math.abs(next - target) >= Math.abs(acc - target)) break;
      acc = next;
      end++;
    }
    ranges.push([start, end]);
    start = end;
  }
  return ranges;
};

export const buildSchedule = (
  template: PlanTemplate,
  startDate: string,
  totalDays: number,
): PlanDay[] =>
  splitUnits(template.units, totalDays).map(([start, end], day) => ({
    day,
    date: addDays(startDate, day),
    start,
    end,
    label: formatUnitRange(template.units, start, end),
  }));

export const getPlanStatus = (
  plan: ReadingPlan,
  schedule: PlanDay[],
  today: string,
): PlanStatus => {
  const total = schedule.length;
  const offset = daysBetween(plan.startDate, today);
  const todayDay = offset < 0 ? -1 : Math.min(offset, total - 1);
  const isDone = (d: number) => Boolean(plan.completed[d]);
  const doneCount = schedule.filter((d) => isDone(d.day)).length;
  let behind = 0;
  for (let d = 0; d <= todayDay; d++) if (!isDone(d)) behind++;
  const next = schedule.find((d) => !isDone(d.day));
  return {
    todayDay,
    doneCount,
    behind,
    nextDay: next ? next.day : null,
    percent: total ? Math.round((doneCount / total) * 100) : 0,
    finished: total > 0 && doneCount === total,
  };
};

const icsEscape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/**
 * iCalendar file with one timed event per plan day and a reminder at the event
 * time. Calendar apps (Apple Calendar, Google Calendar) deliver the reminders,
 * so they work even when the reader is closed. Times are floating local time.
 */
export const buildPlanICS = (plan: ReadingPlan, schedule: PlanDay[], appUrl?: string): string => {
  const [hh, mm] = plan.remindTime.split(':');
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI eBook Reader//Reading Plan//ZH',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${icsEscape(plan.title)}`,
  ];
  for (const day of schedule) {
    const date = day.date.replace(/-/g, '');
    const start = `${date}T${pad(Number(hh))}${pad(Number(mm))}00`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${plan.id}-d${day.day}@ai-ebook-reader`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      'DURATION:PT30M',
      `SUMMARY:${icsEscape(`${plan.title} 第 ${day.day + 1} 天：${day.label}`)}`,
      ...(appUrl ? [`URL:${appUrl}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(`今天讀 ${day.label}`)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
};
