import { useLocale } from "../../i18n";
import { HomePage } from "../home/HomePage";
import { workspaceName } from "../destinations";
import { Connections } from "../screens/collections/Connections";
import { Notifications } from "../screens/notifications/Notifications";
const collections = {
  Notifications,
  Connections,
};

function CollectionSurface({ area, children }) {
  const { t } = useLocale();
  return (
    <main className="hub">
      <h1>{workspaceName(area, t)}</h1>
      {children}
    </main>
  );
}

export function Workspace({ area, ...props }) {
  const Collection = collections[area];
  if (!Collection) return <HomePage {...props} />;
  return (
    <CollectionSurface area={area}>
      <Collection {...props} />
    </CollectionSurface>
  );
}
