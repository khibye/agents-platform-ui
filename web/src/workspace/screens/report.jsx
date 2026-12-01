import { useLocale } from '../../i18n';
import './report.css';
const sample = { central: 4, north: 2, west: 3 };

export function SampleReport() {
  const { t, formatNumber } = useLocale();
  return (
    <figure className="sampleReport">
      <figcaption>{t('workspace:report.caption')}</figcaption>
      {Object.entries(sample).map(([branch, count]) => (
        <div key={branch}>
          {t(`workspace:report.${branch}`)}
          <i data-copies={count} />
          {formatNumber(count)}
        </div>
      ))}
    </figure>
  );
}
