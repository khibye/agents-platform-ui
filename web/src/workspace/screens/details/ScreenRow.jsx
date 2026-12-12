import { useLocale } from '../../../i18n';
import { screenValue } from './screen-model';

export function ScreenRow({ area, row, icon: Icon, settings }) {
  const { t } = useLocale();
  const key = `workspace:screens.${area}.rows.${row}`;
  const account = area === 'Preferences' && row === 'account';
  const value = screenValue(area, row, t, settings);
  return (
    <div className="platformRow">
      <span className="glyph">
        <Icon />
      </span>
      <div>
        <strong>{t(key + '.title')}</strong>
        <small>{account ? <bdi>{value}</bdi> : t(key + '.detail')}</small>
      </div>
      {account ? (
        <button className="signOutAction" type="button" onClick={settings.signOut}>
          {t('common:account.signOut')}
        </button>
      ) : <span className="end">{value}</span>}
    </div>
  );
}
