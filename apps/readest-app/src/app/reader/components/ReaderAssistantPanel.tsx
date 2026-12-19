import { useEffect, useId, useRef, useState } from 'react';
import Script from 'next/script';
import { LuSparkles } from 'react-icons/lu';
import Button from '@/components/Button';
import { useTranslation } from '@/hooks/useTranslation';
import { getBookProgress } from '@/store/readerProgressStore';
import { eventDispatcher } from '@/utils/event';
import {
  READER_ASSISTANT_SELECTION,
  type ReaderAssistantContext,
  type ReaderAssistantSelection,
} from '@/services/readerAssistant';

const PINKY_ORIGIN = 'https://linfamily.pages.dev';
const PINKY_URL = PINKY_ORIGIN + '/pinky/';
// Old origin kept until the previous Worker is deleted in the Cloudflare dashboard.
const PILOT_ORIGINS = [
  'https://cozy-reader.darren710404.workers.dev',
  'https://aiebook.darren710404.workers.dev',
  'https://ai-ebook-reader-pilot.darren710404.workers.dev',
];
type PinkyIntro = {
  show: (options: {
    app: string;
    version: string;
    role: string;
    description: string;
    avatarUrl?: string;
  }) => boolean;
};

export default function ReaderAssistantPanel({
  bookKey,
  bookTitle,
}: {
  bookKey: string;
  bookTitle: string;
}) {
  const _ = useTranslation();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [context, setContext] = useState<ReaderAssistantContext | null>(null);
  const [sharedText, setSharedText] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const sent = useRef(false);
  const openPanel = () => {
    if (!dialog.current?.open) dialog.current?.showModal();
  };
  const showIntro = () => {
    (window as Window & { PinkyLIntro?: PinkyIntro }).PinkyLIntro?.show({
      app: 'ebook-reader',
      version: '20261206-1',
      role: '閱讀助手',
      avatarUrl: '/pinky-l/pinky-l.webp',
      description:
        '在閱讀頁反白詞語或句子，選 Pinky-L，就能解釋、翻譯、追問和語音朗讀。只有確認後才會分享選取文字。',
    });
  };
  const sendSelection = () => {
    if (sharedText === null || sent.current || !frame.current?.contentWindow) return;
    sent.current = true;
    frame.current.contentWindow.postMessage(
      { type: 'pinky-l-selection', text: sharedText },
      PINKY_ORIGIN,
    );
  };
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== PINKY_ORIGIN ||
        event.source !== frame.current?.contentWindow ||
        event.data?.type !== 'pinky-l-ready'
      )
        return;
      sendSelection();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
    // The active, explicitly consented selection is the only transmitted value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedText]);

  useEffect(() => {
    const onSelection = ({ detail }: CustomEvent<ReaderAssistantSelection>) => {
      if (detail.bookKey !== bookKey) return;
      sent.current = false;
      setSharedText(null);
      const progress = getBookProgress(bookKey);
      setContext({
        version: 1,
        source: 'ebook',
        documentId: bookKey,
        title: bookTitle,
        chapter: progress?.sectionLabel,
        location: detail.location ?? progress?.location,
        selection: detail.text,
      });
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    eventDispatcher.on(READER_ASSISTANT_SELECTION, onSelection);
    return () => eventDispatcher.off(READER_ASSISTANT_SELECTION, onSelection);
  }, [bookKey, bookTitle]);

  return (
    <>
      <Script src='/pinky-l/onboarding.v1.js' strategy='afterInteractive' onReady={showIntro} />
      <Button icon={<LuSparkles size={18} />} label='Pinky-L 閱讀助手' onClick={openPanel} />
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className='eink-bordered bg-base-100 text-base-content fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-dvh w-full max-w-sm overflow-y-auto border-s p-6 backdrop:bg-black/25'
        onClose={() => {
          setContext(null);
          setSharedText(null);
          sent.current = false;
        }}
      >
        <div className='mb-4 flex items-center justify-between gap-4'>
          <h2 id={titleId} className='text-lg font-semibold'>
            Pinky-L 閱讀助手
          </h2>
          <form method='dialog'>
            <button className='btn btn-ghost'>{_('Close')}</button>
          </form>
        </div>
        <p className='mb-3 font-medium'>{bookTitle}</p>
        {context?.chapter && <p className='mb-2 text-sm'>{context.chapter}</p>}
        {context?.selection && (
          <blockquote
            dir='auto'
            className='border-base-300 mb-4 whitespace-pre-wrap border-s-2 ps-3'
          >
            {context.selection}
          </blockquote>
        )}
        {sharedText === null ? (
          <div className='space-y-3'>
            <p className='text-sm'>
              選取文字後可解釋、翻譯並繼續語音或文字對話。AI 使用 LF 授權帳號。
            </p>
            <p className='text-sm'>
              按下開啟才會將最多 320 字的選取文字傳給 LinFamily 的 Pinky-L。書名、書籍
              ID、章節、閱讀進度及整本書不會傳送。
            </p>
            <button
              className='btn btn-primary w-full'
              onClick={() => {
                if (!PILOT_ORIGINS.includes(window.location.origin)) {
                  window.open(PINKY_URL, '_blank', 'noopener,noreferrer');
                  return;
                }
                sent.current = false;
                setSharedText((context?.selection || '').trim().slice(0, 320));
              }}
            >
              {context?.selection ? '同意分享選字並開啟 Pinky-L' : '開啟 Pinky-L'}
            </button>
          </div>
        ) : (
          <iframe
            ref={frame}
            title='Pinky-L 閱讀助手'
            src={PINKY_URL}
            allow='microphone'
            referrerPolicy='origin'
            onLoad={sendSelection}
            className='h-[65dvh] min-h-80 w-full rounded-lg border'
          />
        )}
        <p className='mt-3 text-xs'>
          如果內嵌登入受瀏覽器限制，可{' '}
          <a className='link' href={PINKY_URL} target='_blank' rel='noopener noreferrer'>
            另開 Pinky-L
          </a>
          （不會帶入選字）。
        </p>
      </dialog>
    </>
  );
}
