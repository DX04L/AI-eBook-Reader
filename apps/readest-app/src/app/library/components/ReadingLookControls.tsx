import clsx from 'clsx';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { useThemeStore } from '@/store/themeStore';
import { useSettingsStore } from '@/store/settingsStore';
import { saveSysSettings } from '@/helpers/settings';
import type { ThemeMode } from '@/styles/themes';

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

/** Reading background and Chinese font pickers, shown in the top-right View menu. */
const ReadingLookControls: React.FC = () => {
  const _ = useTranslation();
  const { envConfig } = useEnv();
  const readerThemeColor = useThemeStore((s) => s.readerThemeColor);
  const readerThemeMode = useThemeStore((s) => s.readerThemeMode);
  const setScopedThemeColor = useThemeStore((s) => s.setScopedThemeColor);
  const setScopedThemeMode = useThemeStore((s) => s.setScopedThemeMode);
  const settings = useSettingsStore((s) => s.settings);
  const cjkFont = settings.globalViewSettings?.defaultCJKFont;

  const setCjkFont = (font: string) =>
    saveSysSettings(envConfig, 'globalViewSettings', {
      ...settings.globalViewSettings,
      defaultCJKFont: font,
    });

  return (
    <div className='flex flex-col gap-4 px-4 py-3'>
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
  );
};

export default ReadingLookControls;
