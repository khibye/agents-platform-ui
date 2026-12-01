import * as Dialog from '@radix-ui/react-dialog';
import { ListTodo } from 'lucide-react';
import { useLocale } from '../../../../i18n';
import { UnresolvedPoints } from './points';
import { ReadingHeader } from './header';
import './styles/sheet.css';
import './styles/content.css';

export function UnresolvedDialog({ points }) {
  const { t } = useLocale();
  return (
    <Dialog.Root modal={false}>
      <Dialog.Trigger className="unresolvedTrigger">
        <ListTodo size={15} aria-hidden="true" />
        {t('chat:response.unresolvedCount', { count: points.length })}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content className="readingSheet">
          <ReadingHeader count={points.length} />
          <UnresolvedPoints points={points} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
