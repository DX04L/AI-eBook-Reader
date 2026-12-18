import clsx from 'clsx';
import { useEffect, useMemo, useState } from 'react';
import { Book } from '@/types/book';
import { useTranslation } from '@/hooks/useTranslation';
import { useReadingPlanStore } from '@/store/readingPlanStore';
import {
  buildPlanICS,
  buildSchedule,
  getPlanStatus,
  toLocalDate,
  type ReadingPlan,
} from '@/services/readingPlan/engine';
import {
  getBibleTemplate,
  getPlanTemplate,
  PLAN_DURATIONS,
} from '@/services/readingPlan/templates';

interface ReadingPlanViewProps {
  books: Book[];
  onImportBible: () => Promise<void>;
  onOpen: (bookHash: string, href: string) => void;
}

const downloadText = (filename: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Today's portion, how far behind the reader is, and the plan as a checklist. */
export const usePlanSummary = () => {
  const { plans, init } = useReadingPlanStore();
  useEffect(() => init(), [init]);
  const plan = plans[0] ?? null;
  return useMemo(() => {
    if (!plan) return null;
    const template = getPlanTemplate(plan.templateId);
    if (!template) return null;
    const schedule = buildSchedule(template, plan.startDate, plan.totalDays);
    const status = getPlanStatus(plan, schedule, toLocalDate(new Date()));
    return { plan, template, schedule, status };
  }, [plan]);
};

const ReadingPlanView: React.FC<ReadingPlanViewProps> = ({ books, onImportBible, onOpen }) => {
  const _ = useTranslation();
  const { addPlan, removePlan, setDayDone } = useReadingPlanStore();
  const summary = usePlanSummary();
  const [days, setDays] = useState<number>(90);
  const [startDate, setStartDate] = useState(() => toLocalDate(new Date()));
  const [remindTime, setRemindTime] = useState('07:00');
  const [importing, setImporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const template = getBibleTemplate();
  const bible = books.find((b) => !b.deletedAt && b.title === template.bookTitle);

  const importBible = async () => {
    setImporting(true);
    try {
      await onImportBible();
    } finally {
      setImporting(false);
    }
  };

  const startPlan = async () => {
    const plan: ReadingPlan = {
      id: `${template.id}-${Date.now()}`,
      templateId: template.id,
      title: _('Extreme Bible Reading'),
      startDate,
      totalDays: days,
      remindTime,
      completed: {},
      createdAt: new Date().toISOString(),
    };
    addPlan(plan);
    if (!bible) await importBible();
  };

  const open = (href: string) => {
    if (bible) onOpen(bible.hash, href);
    else importBible();
  };

  const bibleRow = (
    <div className='bg-base-100 eink-bordered flex flex-wrap items-center gap-3 rounded-xl p-4'>
      <div className='min-w-0 grow'>
        <div className='font-medium'>{template.bookTitle}</div>
        <div className='text-base-content/70 text-sm'>
          {_('Chinese Union Version (1919), public domain · 66 books, 1189 chapters')}
        </div>
      </div>
      {bible ? (
        <span className='text-success text-sm'>{_('In your library')}</span>
      ) : (
        <button className='btn btn-contrast btn-sm' disabled={importing} onClick={importBible}>
          {importing ? _('Importing…') : _('Add to Library')}
        </button>
      )}
    </div>
  );

  if (!summary) {
    return (
      <div className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 sm:px-6'>
        <h1 className='text-2xl font-semibold'>{_('Extreme Bible Reading')}</h1>
        <p className='text-base-content/80'>
          {_('Read the whole Bible in one to three months. Check off each day and get reminders.')}
        </p>
        {bibleRow}
        <div className='bg-base-100 eink-bordered flex flex-col gap-4 rounded-xl p-4'>
          <div>
            <div className='pb-2 text-sm font-medium'>{_('Duration')}</div>
            <div className='flex flex-wrap gap-2'>
              {PLAN_DURATIONS.map((d) => (
                <button
                  key={d}
                  className={clsx(
                    'btn btn-sm min-h-11',
                    d === days ? 'btn-contrast' : 'btn-ghost eink-bordered',
                  )}
                  onClick={() => setDays(d)}
                >
                  {_('{{months}} month(s) · {{days}} days', { months: d / 30, days: d })}
                </button>
              ))}
            </div>
          </div>
          <div className='flex flex-wrap gap-4'>
            <label className='flex flex-col gap-1 text-sm'>
              {_('Start Date')}
              <input
                type='date'
                className='input input-bordered input-sm eink-bordered'
                value={startDate}
                onChange={(e) => e.target.value && setStartDate(e.target.value)}
              />
            </label>
            <label className='flex flex-col gap-1 text-sm'>
              {_('Daily Reminder')}
              <input
                type='time'
                className='input input-bordered input-sm eink-bordered'
                value={remindTime}
                onChange={(e) => e.target.value && setRemindTime(e.target.value)}
              />
            </label>
          </div>
          <button className='btn btn-primary min-h-11' onClick={startPlan}>
            {_('Start Plan')}
          </button>
        </div>
      </div>
    );
  }

  const { plan, schedule, status } = summary;
  const today = status.todayDay >= 0 ? schedule[status.todayDay] : schedule[0];
  const focus = status.nextDay != null ? schedule[status.nextDay] : null;
  const statusText = status.finished
    ? _('Plan complete. Well done!')
    : status.todayDay < 0
      ? _('Starts on {{date}}', { date: plan.startDate })
      : status.behind > 1
        ? _('Day {{day}} of {{total}} · {{count}} days behind', {
            day: status.todayDay + 1,
            total: schedule.length,
            count: status.behind - 1,
          })
        : _('Day {{day}} of {{total}} · on track', {
            day: status.todayDay + 1,
            total: schedule.length,
          });

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 sm:px-6'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <h1 className='text-2xl font-semibold'>{plan.title}</h1>
        <span className='text-base-content/70 text-sm'>
          {_('{{done}} / {{total}} days · {{percent}}%', {
            done: status.doneCount,
            total: schedule.length,
            percent: status.percent,
          })}
        </span>
      </div>
      <progress
        className='progress progress-primary h-2 w-full'
        value={status.doneCount}
        max={schedule.length}
      />
      <div className='text-sm'>{statusText}</div>

      {focus && (
        <div className='bg-base-100 eink-bordered flex flex-col gap-3 rounded-xl p-4'>
          <div className='text-base-content/70 text-sm'>
            {focus.day === today?.day ? _('Today') : _('Next: Day {{day}}', { day: focus.day + 1 })}
          </div>
          <div className='text-xl font-semibold'>{focus.label}</div>
          <div className='flex flex-wrap gap-2'>
            <button
              className='btn btn-contrast min-h-11'
              onClick={() => open(summary.template.units[focus.start]!.href)}
            >
              {_('Start Reading')}
            </button>
            <button
              className='btn btn-ghost eink-bordered min-h-11'
              onClick={() => setDayDone(plan.id, focus.day, true)}
            >
              {_('Mark as Read')}
            </button>
          </div>
        </div>
      )}

      {bibleRow}

      <div className='flex flex-wrap gap-2'>
        <button
          className='btn btn-ghost btn-sm eink-bordered min-h-11'
          onClick={() =>
            downloadText(
              'reading-plan.ics',
              buildPlanICS(plan, schedule, window.location.origin),
              'text/calendar',
            )
          }
          title={_('Adds a daily reminder at {{time}} to Apple or Google Calendar', {
            time: plan.remindTime,
          })}
        >
          {_('Add Reminders to Calendar (.ics)')}
        </button>
        <button
          className={clsx('btn btn-sm min-h-11', confirmDelete ? 'btn-error' : 'btn-ghost')}
          onClick={() => (confirmDelete ? removePlan(plan.id) : setConfirmDelete(true))}
          onBlur={() => setConfirmDelete(false)}
        >
          {confirmDelete ? _('Tap again to delete plan and progress') : _('Delete Plan')}
        </button>
      </div>

      <ol className='flex flex-col'>
        {schedule.map((d) => {
          const done = Boolean(plan.completed[d.day]);
          return (
            <li
              key={d.day}
              className={clsx(
                'border-base-300 flex min-h-12 items-center gap-3 border-b py-1',
                d.day === status.todayDay && 'bg-primary/5',
              )}
            >
              <input
                type='checkbox'
                className='checkbox checkbox-sm'
                checked={done}
                aria-label={_('Day {{day}} done', { day: d.day + 1 })}
                onChange={(e) => setDayDone(plan.id, d.day, e.target.checked)}
              />
              <span className='text-base-content/60 w-20 shrink-0 text-xs'>
                {_('Day {{day}}', { day: d.day + 1 })}
                <br />
                {d.date.slice(5)}
              </span>
              <button
                className={clsx(
                  'min-w-0 grow truncate text-start text-sm hover:underline',
                  done && 'text-base-content/50 line-through',
                )}
                onClick={() => open(summary.template.units[d.start]!.href)}
              >
                {d.label}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default ReadingPlanView;
