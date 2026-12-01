import { useLocale } from '../../../../i18n';
import { usePageDestinations } from './items/use-page-destinations';
import { groups } from './items/destinations';
import { RailDestination } from './items/RailDestination';

export function WorkspaceRail({ disclosure }) {
  const destination = usePageDestinations(disclosure.close);
  const { t } = useLocale();
  return (
    <nav
      id="workspace-pages"
      ref={disclosure.panel}
      className="workspaceRail"
      data-open={disclosure.open}
      aria-label={t('common:navigation.pages')}
    >
      <div className="railDestinations">
        {groups.map((areas) => (
          <div className="railGroup" key={areas[0]}>
            {areas.map((area) => (
              <RailDestination
                area={area}
                key={area}
                destination={destination(area)}
                showHint={!disclosure.open}
              />
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
