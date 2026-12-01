import { Globe2, Settings2, Sun, Moon } from 'lucide-react';
import { Icon } from '../../../../ui/controls/icon/button';
import { useWorkspace } from '../../../state/context';

export function WorkspaceControls() {
  const {
    route,
    appearance: { t, he, dark, language, theme },
  } = useWorkspace();
  return (
    <div className="tools">
      <Icon
        icon={Globe2}
        label={t('common:navigation.changeLanguage')}
        click={() => language(he ? 'en' : 'he')}
      />
      <Icon
        icon={dark ? Sun : Moon}
        label={t('common:navigation.appearance')}
        click={() => theme(!dark)}
      />
      <Icon
        icon={Settings2}
        current={route.area === 'Preferences' ? 'page' : undefined}
        label={t('common:navigation.preferences')}
        click={() => route.nav('Preferences')}
      />
    </div>
  );
}
