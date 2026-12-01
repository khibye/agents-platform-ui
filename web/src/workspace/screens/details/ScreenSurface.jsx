import { useLocale } from '../../../i18n';
import { destinationIcons } from '../../destinations';
export function ScreenSurface({ area, children }) {
  const { t } = useLocale();
  const Icon = destinationIcons[area];
  const prefix = `workspace:screens.${area}`;
  const title = t(prefix + '.title');
  return (
    <main className="platformPage">
      <div className="areaLabel">
        <Icon />
        {t(prefix + '.label')}
        {area !== 'Preferences' && <span>{t('workspace:status.preview')}</span>}
      </div>
      <h1>{title}</h1>
      <p>{t(prefix + '.subtitle')}</p>
      <section>
        <h2>{t(prefix + '.section')}</h2>
        {children}
      </section>
    </main>
  );
}
