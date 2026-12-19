import clsx from 'clsx';
import { useMemo, useState } from 'react';
import {
  MdAdd,
  MdOutlineCollectionsBookmark,
  MdOutlineDoneAll,
  MdOutlineEventNote,
} from 'react-icons/md';
import { Book } from '@/types/book';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { useThemeStore } from '@/store/themeStore';
import { useSettingsStore } from '@/store/settingsStore';
import { saveSysSettings } from '@/helpers/settings';
import BookCover from '@/components/BookCover';
import BookContextMenuPopup, { type BookContextMenuItem } from './BookContextMenuPopup';
import type { ThemeMode } from '@/styles/themes';

export type HomeView = 'books' | 'plan' | 'finished';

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

// Chinese reading fonts. Noto Sans TC is the sans face closest to Microsoft
// JhengHei that every platform can load; the reader's Font panel has the rest.
const READING_FONTS: { label: string; font: string }[] = [
  { label: 'Sans (JhengHei-like)', font: 'Noto Sans TC' },
  { label: 'Kai', font: 'LXGW WenKai TC' },
];

interface HomeSidePanelProps {
  books: Book[];
  view: HomeView;
  activeShelf: string | null;
  planBadge?: string | null;
  onSelectView: (view: HomeView) => void;
  onSelectShelf: (shelf: string) => void;
  onOpenBook: (book: Book) => void;
  onImport: (anchor: HTMLElement) => void;
  onShowDetails?: (book: Book) => void;
  className?: string;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}> = ({ icon, label, trailing, active, onClick, onContextMenu }) => (
  <button
    type='button'
    onClick={onClick}
    onContextMenu={onContextMenu}
    aria-current={active ? 'page' : undefined}
    className={clsx(
      'flex min-h-11 w-full items-center gap-4 rounded-e-full py-1.5 pe-4 ps-6 text-start text-sm',
      active
        ? 'bg-primary/15 text-primary eink-bordered font-medium'
        : 'text-base-content/85 hover:bg-base-300/60',
    )}
  >
    <span className='flex w-6 shrink-0 justify-center text-xl'>{icon}</span>
    <span className='min-w-0 grow truncate'>{label}</span>
    {trailing != null && <span className='shrink-0 text-xs opacity-80'>{trailing}</span>}
  </button>
);

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='text-base-content/70 px-6 pb-1 pt-5 text-sm font-medium'>{children}</div>
);

const Thumb: React.FC<{ book?: Book }> = ({ book }) =>
  book ? (
    <span className='block h-8 w-6 overflow-hidden rounded-sm shadow-sm'>
      <BookCover mode='grid' book={book} />
    </span>
  ) : (
    <span className='bg-base-300 block h-8 w-6 rounded-sm' />
  );

const percentOf = (book: Book) =>
  book.progress && book.progress[1] > 0
    ? Math.round((book.progress[0] / book.progress[1]) * 100)
    : null;

const HomeSidePanel: React.FC<HomeSidePanelProps> = ({
  books,
  view,
  activeShelf,
  planBadge,
  onSelectView,
  onSelectShelf,
  onOpenBook,
  onImport,
  onShowDetails,
  className,
}) => {
  const _ = useTranslation();
  const { envConfig } = useEnv();
  const readerThemeColor = useThemeStore((s) => s.readerThemeColor);
  const readerThemeMode = useThemeStore((s) => s.readerThemeMode);
  const setScopedThemeColor = useThemeStore((s) => s.setScopedThemeColor);
  const setScopedThemeMode = useThemeStore((s) => s.setScopedThemeMode);
  const settings = useSettingsStore((s) => s.settings);

  // Desktop right-click menus (Play Books / Material convention): the same
  // in-app popup the bookshelf uses, so keyboard and pointer behave alike.
  const [menu, setMenu] = useState<{ x: number; y: number; items: BookContextMenuItem[] } | null>(
    null,
  );
  const menuFor = (items: BookContextMenuItem[]) => (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, items });
  };
  const cjkFont = settings.globalViewSettings?.defaultCJKFont;

  const liveBooks = useMemo(() => books.filter((b) => !b.deletedAt), [books]);
  const finishedCount = useMemo(
    () => liveBooks.filter((b) => b.readingStatus === 'finished').length,
    [liveBooks],
  );
  const recent = useMemo(
    () =>
      liveBooks
        .filter((b) => b.progress && b.readingStatus !== 'finished')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 4),
    [liveBooks],
  );
  const shelves = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of liveBooks) {
      const top = book.groupName?.split('/')[0]?.trim();
      if (top) map.set(top, [...(map.get(top) ?? []), book]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [liveBooks]);

  const setCjkFont = (font: string) =>
    saveSysSettings(envConfig, 'globalViewSettings', {
      ...settings.globalViewSettings,
      defaultCJKFont: font,
    });

  return (
    <nav
      aria-label={_('Home')}
      className={clsx('flex h-full w-64 shrink-0 flex-col overflow-y-auto pb-4 pt-2', className)}
    >
      <div className='flex items-center gap-3 px-6 pb-3 pt-2'>
        <img src='/icon.svg' alt='' className='h-8 w-8 shrink-0' />
        <div className='min-w-0'>
          <div className='truncate text-lg font-semibold leading-tight'>Cozy Reader</div>
          <div className='text-base-content/60 truncate text-xs'>AI eBook Reader</div>
        </div>
      </div>

      <div className='px-4 pb-3'>
        <button
          type='button'
          className='btn btn-contrast h-11 min-h-11 w-full justify-start gap-3 rounded-2xl ps-4 shadow-sm'
          onClick={(e) => onImport(e.currentTarget)}
        >
          <MdAdd size={22} />
          {_('Import Books')}
        </button>
      </div>

      <NavItem
        icon={<MdOutlineCollectionsBookmark />}
        label={_('Books')}
        trailing={liveBooks.length}
        active={view === 'books' && !activeShelf}
        onClick={() => onSelectView('books')}
        onContextMenu={menuFor([{ text: _('Open'), action: () => onSelectView('books') }])}
      />
      <NavItem
        icon={<MdOutlineEventNote />}
        label={_('Reading Plans')}
        trailing={planBadge}
        active={view === 'plan'}
        onClick={() => onSelectView('plan')}
        onContextMenu={menuFor([{ text: _('Open'), action: () => onSelectView('plan') }])}
      />
      <NavItem
        icon={<MdOutlineDoneAll />}
        label={_('Finished')}
        trailing={finishedCount}
        active={view === 'finished'}
        onClick={() => onSelectView('finished')}
        onContextMenu={menuFor([{ text: _('Open'), action: () => onSelectView('finished') }])}
      />

      {recent.length > 0 && (
        <>
          <SectionLabel>{_('Continue Reading')}</SectionLabel>
          {recent.map((book) => (
            <NavItem
              key={book.hash}
              icon={<Thumb book={book} />}
              label={book.title}
              trailing={percentOf(book) != null ? `${percentOf(book)}%` : null}
              onClick={() => onOpenBook(book)}
              onContextMenu={menuFor([
                { text: _('Open'), action: () => onOpenBook(book) },
                ...(onShowDetails
                  ? [{ text: _('Show Book Details'), action: () => onShowDetails(book) }]
                  : []),
              ])}
            />
          ))}
        </>
      )}

      <SectionLabel>{_('Shelves')}</SectionLabel>
      {shelves.length > 0 ? (
        shelves.map(([name, shelfBooks]) => (
          <NavItem
            key={name}
            icon={<Thumb book={shelfBooks[0]} />}
            label={name}
            trailing={shelfBooks.length}
            active={view === 'books' && activeShelf === name}
            onClick={() => onSelectShelf(name)}
            onContextMenu={menuFor([{ text: _('Open Shelf'), action: () => onSelectShelf(name) }])}
          />
        ))
      ) : (
        <p className='text-base-content/60 px-6 py-1 text-xs'>
          {_('Group books into shelves from a book’s menu.')}
        </p>
      )}

      <div className='mt-auto flex flex-col gap-4 px-6 pt-6'>
        <div>
          <div className='text-base-content/70 pb-2 text-sm font-medium'>
            {_('Reading Background')}
          </div>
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
        <div>
          <div className='text-base-content/70 pb-2 text-sm font-medium'>{_('Chinese Font')}</div>
          <div className='join w-full' role='radiogroup' aria-label={_('Chinese Font')}>
            {READING_FONTS.map((f) => (
              <button
                key={f.font}
                type='button'
                role='radio'
                aria-checked={cjkFont === f.font}
                onClick={() => setCjkFont(f.font)}
                className={clsx(
                  'join-item btn btn-sm eink-bordered h-11 min-h-11 grow',
                  cjkFont === f.font ? 'btn-contrast' : 'btn-ghost border-base-content/20',
                )}
                style={{ fontFamily: `"${f.font}", sans-serif` }}
              >
                {_(f.label)}
              </button>
            ))}
          </div>
        </div>
      </div>
      {menu && (
        <BookContextMenuPopup
          position={{ x: menu.x, y: menu.y }}
          items={menu.items}
          onClose={() => setMenu(null)}
        />
      )}
    </nav>
  );
};

export default HomeSidePanel;
