import clsx from 'clsx';
import { useMemo } from 'react';
import {
  MdOutlineAutoStories,
  MdOutlineCollectionsBookmark,
  MdOutlineEventNote,
} from 'react-icons/md';
import { Book } from '@/types/book';
import { useTranslation } from '@/hooks/useTranslation';
import { useThemeStore } from '@/store/themeStore';
import type { ThemeMode } from '@/styles/themes';

export type HomeView = 'books' | 'plan';

// Reading-area colours offered on the home page. The reader keeps a plain
// colour (no background image); these set the reader theme pair.
const READING_COLORS: {
  id: string;
  label: string;
  color: string;
  mode: ThemeMode;
  swatch: string;
}[] = [
  { id: 'white', label: 'White', color: 'default', mode: 'light', swatch: '#ffffff' },
  { id: 'paper', label: 'Paper', color: 'sepia', mode: 'light', swatch: '#f1e8d0' },
  { id: 'black', label: 'Black', color: 'default', mode: 'dark', swatch: '#222222' },
];

interface HomeSidePanelProps {
  books: Book[];
  view: HomeView;
  activeShelf: string | null;
  planBadge?: string | null;
  onSelectView: (view: HomeView) => void;
  onSelectShelf: (shelf: string) => void;
  className?: string;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, trailing, active, onClick }) => (
  <button
    type='button'
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={clsx(
      'flex min-h-11 w-full items-center gap-4 rounded-e-full py-2 pe-4 ps-6 text-start text-sm',
      active
        ? 'bg-primary/15 text-primary font-medium eink-bordered'
        : 'text-base-content/85 hover:bg-base-300/60',
    )}
  >
    <span className='shrink-0 text-xl'>{icon}</span>
    <span className='min-w-0 grow truncate'>{label}</span>
    {trailing != null && <span className='shrink-0 text-xs opacity-80'>{trailing}</span>}
  </button>
);

const HomeSidePanel: React.FC<HomeSidePanelProps> = ({
  books,
  view,
  activeShelf,
  planBadge,
  onSelectView,
  onSelectShelf,
  className,
}) => {
  const _ = useTranslation();
  const readerThemeColor = useThemeStore((s) => s.readerThemeColor);
  const readerThemeMode = useThemeStore((s) => s.readerThemeMode);
  const setScopedThemeColor = useThemeStore((s) => s.setScopedThemeColor);
  const setScopedThemeMode = useThemeStore((s) => s.setScopedThemeMode);

  const liveBooks = useMemo(() => books.filter((b) => !b.deletedAt), [books]);
  const shelves = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of liveBooks) {
      const top = book.groupName?.split('/')[0]?.trim();
      if (top) counts.set(top, (counts.get(top) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [liveBooks]);

  return (
    <nav
      aria-label={_('Home')}
      className={clsx('flex h-full w-64 shrink-0 flex-col overflow-y-auto pb-4 pt-2', className)}
    >
      <div className='flex items-center gap-3 px-6 pb-4 pt-2'>
        <MdOutlineAutoStories className='text-primary shrink-0 text-2xl' />
        <span className='truncate text-lg font-semibold'>AI eBook Reader</span>
      </div>

      <NavItem
        icon={<MdOutlineCollectionsBookmark />}
        label={_('Books')}
        trailing={liveBooks.length}
        active={view === 'books' && !activeShelf}
        onClick={() => onSelectView('books')}
      />
      <NavItem
        icon={<MdOutlineEventNote />}
        label={_('Reading Plans')}
        trailing={planBadge}
        active={view === 'plan'}
        onClick={() => onSelectView('plan')}
      />

      {shelves.length > 0 && (
        <>
          <div className='text-base-content/70 px-6 pb-1 pt-5 text-sm'>{_('Shelves')}</div>
          {shelves.map(([name, count]) => (
            <NavItem
              key={name}
              icon={<span className='bg-base-300 block h-6 w-5 rounded-sm' />}
              label={name}
              trailing={count}
              active={view === 'books' && activeShelf === name}
              onClick={() => onSelectShelf(name)}
            />
          ))}
        </>
      )}

      <div className='mt-auto px-6 pt-6'>
        <div className='text-base-content/70 pb-2 text-sm'>{_('Reading Background')}</div>
        <div className='flex gap-3' role='radiogroup' aria-label={_('Reading Background')}>
          {READING_COLORS.map((c) => {
            const active = readerThemeColor === c.color && readerThemeMode === c.mode;
            return (
              <button
                key={c.id}
                type='button'
                role='radio'
                aria-checked={active}
                title={_(c.label)}
                onClick={() => {
                  setScopedThemeColor('reader', c.color);
                  setScopedThemeMode('reader', c.mode);
                }}
                className='flex min-h-11 flex-col items-center gap-1 text-xs'
              >
                <span
                  className={clsx(
                    'block h-8 w-8 rounded-full border',
                    active ? 'border-primary ring-primary ring-2' : 'border-base-content/30',
                  )}
                  style={{ backgroundColor: c.swatch }}
                />
                {_(c.label)}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default HomeSidePanel;
