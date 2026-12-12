import { screenRows } from '../screens/details/screen-model';
import { ScreenSurface } from '../screens/details/ScreenSurface';
import { ScreenRow } from '../screens/details/ScreenRow';
import { destinationIcons } from '../destinations';

export const areas = Object.keys(screenRows).map((area) => [area, destinationIcons[area]]);
export function PlatformScreen({ area, dark, principal, signOut }) {
  return (
    <ScreenSurface area={area}>
      {Object.entries(screenRows[area]).map(([row, Icon]) => (
        <ScreenRow key={row} area={area} row={row} icon={Icon} settings={{ dark, principal, signOut }} />
      ))}
    </ScreenSurface>
  );
}
