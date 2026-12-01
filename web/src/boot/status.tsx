import { initialLocale, LocaleProvider, useLocale } from '../i18n';
import './status.css';

type Props = { failed?: boolean; signIn?: () => void };

function StatusCopy({ failed = false, signIn }: Props) {
  const { t } = useLocale();
  const key = signIn
    ? 'common:boot.signedOut'
    : failed
      ? 'common:boot.failed'
      : 'common:boot.connecting';
  return (
    <main className="startupStatus" aria-live="polite">
      <h1>{t('common:brand.name')}</h1>
      <p>{t(key)}</p>
      {signIn && <button onClick={signIn}>{t('common:boot.signIn')}</button>}
      {failed && <button onClick={() => location.reload()}>{t('common:actions.retry')}</button>}
    </main>
  );
}

export function StartupStatus(props: Props) {
  return (
    <LocaleProvider locale={initialLocale()}>
      <StatusCopy {...props} />
    </LocaleProvider>
  );
}
