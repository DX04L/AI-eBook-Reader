import clsx from 'clsx';
import React, { useCallback, useEffect, useRef } from 'react';
import { FaHeadphones } from 'react-icons/fa6';
import { RiArrowLeftSLine, RiArrowRightSLine } from 'react-icons/ri';
import { RiArrowGoBackLine, RiArrowGoForwardLine } from 'react-icons/ri';
import { RiArrowLeftDoubleLine, RiArrowRightDoubleLine } from 'react-icons/ri';
import { useReaderStore } from '@/store/readerStore';
import { useTranslation } from '@/hooks/useTranslation';
import type { FooterBarChildProps } from './types';
import { getNavigationIcon } from './utils';
import Button from '@/components/Button';
import PageJumpInput from './PageJumpInput';

const DesktopFooterBar: React.FC<FooterBarChildProps> = ({
  bookKey,
  gridInsets,
  progressValid,
  progressFraction,
  navigationHandlers,
  forceMobileLayout,
  pinned,
  onSpeakText,
}) => {
  const _ = useTranslation();
  const { hoveredBookKey, getView, getViewState, getProgress, getViewSettings } = useReaderStore();
  const view = getView(bookKey);
  const progress = getProgress(bookKey);
  const viewState = getViewState(bookKey);
  const viewSettings = getViewSettings(bookKey);

  const [progressValue, setProgressValue] = React.useState(
    progressValid ? progressFraction * 100 : 0,
  );

  const rangeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pinned && hoveredBookKey !== bookKey) {
      if (rangeInputRef.current && document.activeElement === rangeInputRef.current) {
        rangeInputRef.current.blur();
      }
    }
  }, [hoveredBookKey, bookKey, pinned]);

  // Synced during render, so a footer shown after page turns shows the current
  // position in the commit that shows it.
  const [shownFraction, setShownFraction] = React.useState<number | null>(null);
  if (progressValid && progressFraction !== shownFraction) {
    setShownFraction(progressFraction);
    setProgressValue(progressFraction * 100);
  }

  // The page label previews the slider while it is dragged, until the reader
  // relocates and reports the real page.
  const [previewFraction, setPreviewFraction] = React.useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewFraction(null);
  }, [progress]);

  const handleProgressChange = useCallback(
    (value: number) => {
      setProgressValue(value);
      setPreviewFraction(value / 100);
      navigationHandlers.onProgressChange(value);
    },
    [navigationHandlers],
  );

  const isMobile = window.innerWidth < 640 || window.innerHeight < 640;

  return (
    // overflow-y-hidden: `overflow-x-auto` alone makes the y axis `auto` too,
    // and the buttons' 44px touch halos reach 6px past this 32px row, so the
    // wheel scrolled the whole row up 6px (#7985).
    <div
      dir={viewSettings?.rtl ? 'rtl' : 'ltr'}
      className={clsx(
        'h-8 w-full items-center gap-x-1 overflow-x-auto overflow-y-hidden px-3 sm:gap-x-4 sm:px-4',
        pinned ? 'bg-base-100 flex shrink-0' : 'hidden',
        !forceMobileLayout && 'sm:flex',
      )}
      style={{
        bottom: isMobile ? `${gridInsets.bottom * 0.33}px` : '0px',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      {!viewSettings?.showPaginationButtons && (
        <Button
          icon={getNavigationIcon(
            viewSettings?.rtl,
            <RiArrowLeftDoubleLine />,
            <RiArrowRightDoubleLine />,
          )}
          onClick={navigationHandlers.onPrevSection}
          className={pinned ? 'hidden sm:flex' : undefined}
          label={_('Previous Section')}
        />
      )}
      {!viewSettings?.showPaginationButtons && (
        <Button
          icon={getNavigationIcon(viewSettings?.rtl, <RiArrowLeftSLine />, <RiArrowRightSLine />)}
          onClick={navigationHandlers.onPrevPage}
          label={_('Previous Page')}
        />
      )}
      <Button
        icon={getNavigationIcon(viewSettings?.rtl, <RiArrowGoBackLine />, <RiArrowGoForwardLine />)}
        onClick={navigationHandlers.onGoBack}
        className={pinned ? 'hidden sm:flex' : undefined}
        label={_('Go Back')}
        disabled={!view?.history.canGoBack}
      />
      <Button
        icon={getNavigationIcon(viewSettings?.rtl, <RiArrowGoForwardLine />, <RiArrowGoBackLine />)}
        onClick={navigationHandlers.onGoForward}
        className={pinned ? 'hidden sm:flex' : undefined}
        label={_('Go Forward')}
        disabled={!view?.history.canGoForward}
      />
      <PageJumpInput bookKey={bookKey} previewFraction={previewFraction} className='mx-2 text-sm' />
      <input
        ref={rangeInputRef}
        type='range'
        className='text-base-content mx-2 min-w-0 flex-1'
        min={0}
        max={100}
        aria-label={_('Jump to Location')}
        value={progressValue}
        onChange={(e) => handleProgressChange(parseInt(e.target.value, 10))}
      />
      <Button
        icon={<FaHeadphones className={viewState?.ttsEnabled ? 'text-blue-500' : ''} />}
        onClick={onSpeakText!}
        className={pinned ? 'hidden sm:flex' : undefined}
        label={_('Speak')}
      />
      {!viewSettings?.showPaginationButtons && (
        <Button
          icon={getNavigationIcon(viewSettings?.rtl, <RiArrowRightSLine />, <RiArrowLeftSLine />)}
          onClick={navigationHandlers.onNextPage}
          label={_('Next Page')}
        />
      )}
      {!viewSettings?.showPaginationButtons && (
        <Button
          icon={getNavigationIcon(
            viewSettings?.rtl,
            <RiArrowRightDoubleLine />,
            <RiArrowLeftDoubleLine />,
          )}
          onClick={navigationHandlers.onNextSection}
          className={pinned ? 'hidden sm:flex' : undefined}
          label={_('Next Section')}
        />
      )}
    </div>
  );
};

// Memoized so a footer that keeps its props (hidden, between page turns) skips
// its panels and buttons.
export default React.memo(DesktopFooterBar);
