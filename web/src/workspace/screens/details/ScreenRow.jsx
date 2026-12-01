import { useLocale } from '../../../i18n';
import { screenValue } from './screen-model';

export function ScreenRow({ area, row, icon: Icon, settings }) {
  const { t } = useLocale();
  const key = `workspace:screens.${area}.rows.${row}`;
  return (
    <div className="platformRow">
      <span className="glyph">
        <Icon />
      </span>
      <div>
        <strong>{t(key + '.title')}</strong>
        <small>{t(key + '.detail')}</small>
      </div>
      <span className="end">{screenValue(area, row, t, settings)}</span>
    </div>
  );
}
