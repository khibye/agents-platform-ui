import * as Dialog from '@radix-ui/react-dialog';
import { Grip, X } from 'lucide-react';
import { useLocale } from '../../../../i18n';

import { useMovement } from './movement/use-movement';

export function ReadingHeader({ count }) {
  const { t } = useLocale();
  const movement = useMovement();
  return (
    <div className="readingHeader" {...movement.header}>
      <div>
        <Dialog.Title>{t('chat:response.unresolved')}</Dialog.Title>
        <Dialog.Description>{t('chat:response.itemsInReply', { count })}</Dialog.Description>
      </div>
      <button
        type="button"
        className="readingMove"
        aria-label={t('chat:response.movePanel')}
        data-hint={t('chat:response.movePanelHelp')}
        aria-description={t('chat:response.movePanelHelp')}
        {...movement.handle}
      >
        <Grip size={18} aria-hidden="true" />
      </button>
      <Dialog.Close className="readingClose" aria-label={t('common:actions.close')}>
        <X size={17} aria-hidden="true" />
      </Dialog.Close>
    </div>
  );
}
