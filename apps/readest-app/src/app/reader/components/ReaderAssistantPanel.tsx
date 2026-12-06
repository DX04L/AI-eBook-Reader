import { useEffect, useId, useRef, useState } from 'react';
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

  useEffect(() => {
    const onSelection = ({ detail }: CustomEvent<ReaderAssistantSelection>) => {
      if (detail.bookKey !== bookKey) return;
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
      dialog.current?.showModal();
    };
    eventDispatcher.on(READER_ASSISTANT_SELECTION, onSelection);
    return () => eventDispatcher.off(READER_ASSISTANT_SELECTION, onSelection);
  }, [bookKey, bookTitle]);

  return (
    <>
      <Button
        icon={<LuSparkles size={18} />}
        label={_('AI Assistant')}
        onClick={() => dialog.current?.showModal()}
      />
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className='eink-bordered bg-base-100 text-base-content fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-dvh w-full max-w-sm overflow-y-auto border-s p-6 backdrop:bg-black/25'
        onClose={() => setContext(null)}
      >
        <div className='mb-4 flex items-center justify-between gap-4'>
          <h2 id={titleId} className='text-lg font-semibold'>
            {_('AI Assistant')}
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
        <p role='status'>{_('Assistant is not connected.')}</p>
      </dialog>
    </>
  );
}
