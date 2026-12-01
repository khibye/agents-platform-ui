import { useLocale } from '../../../../i18n';
import { HistoryPanel } from '../../../layout/content/HistoryRail';
import './library.css';

export function ConversationLibrary() {
  const { t } = useLocale();
  return (
    <main className="conversationLibrary">
      <h1>{t('common:navigation.conversations')}</h1>
      <HistoryPanel />
    </main>
  );
}
