import { Globe2, Sun, Moon } from 'lucide-react';
import { Icon } from '../../../../ui/controls/icon/button';
import { useWorkspace } from '../../../state/context';
import { PreferencesPopover } from './preferences/PreferencesPopover';

export function WorkspaceControls() {
  const {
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
      <PreferencesPopover />
    </div>
  );
}
