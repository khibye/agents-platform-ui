import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useLocale } from '../../../../i18n';

import { useMovement } from './movement/use-movement';

export function ReadingHeader({ count }) {
  const { t } = useLocale();
  const movement = useMovement();
  return (
    <div className="readingHeader" role="group" tabIndex={0} aria-label={t('chat:response.movePanel')} aria-description={t('chat:response.movePanelHelp')} {...movement.header}>
      <div>
        <Dialog.Title>{t('chat:response.unresolved')}</Dialog.Title>
        <Dialog.Description>{t('chat:response.itemsInReply', { count })}</Dialog.Description>
      </div>
      <Dialog.Close className="readingClose" aria-label={t('common:actions.close')}>
        <X size={17} aria-hidden="true" />
      </Dialog.Close>
    </div>
  );
}
