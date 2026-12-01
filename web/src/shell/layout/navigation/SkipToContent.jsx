import { useLocale } from '../../../i18n';

const contentId = 'workspace-content';
export const contentTarget = { id: contentId, tabIndex: -1 };

function focusContent(event) {
  event.preventDefault();
  document.getElementById(contentId)?.focus();
}

export function SkipToContent() {
  const { t } = useLocale();
  return (
    <a href={'#' + contentId} className="skipToContent" onClick={focusContent}>
      {t('common:navigation.skip')}
    </a>
  );
}
