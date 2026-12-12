import { Tooltips } from '../../ui/hints/TooltipLayer';
import { usePointerFeedback } from '../../ui/controls/pointer/use-pointer-feedback';
import { useKeyboardNavigation } from '../../ui/controls/focus/use-keyboard-navigation';
import { useWorkspace } from '../state/context';
import { WorkspaceContent } from './content/WorkspaceContent';
import { Notice } from './feedback/status';
import { Toolbar } from './navigation/toolbar/Toolbar';
import { WorkspaceDialog } from './dialog';

import { SkipToContent } from './navigation/SkipToContent';
import { WorkspaceRail } from './navigation/rail/WorkspaceRail';
import { useRailDisclosure } from './navigation/rail/disclosure/use-rail-disclosure';

export function WorkspaceShell() {
  const disclosure = useRailDisclosure();
  usePointerFeedback();
  useKeyboardNavigation();
  const {
    route,
    appearance: { lang },
  } = useWorkspace();
  return (
    <>
      <Tooltips key={[route.area, route.id, lang].join('/')} />
      <SkipToContent />
      <Toolbar disclosure={disclosure} />
      <WorkspaceRail disclosure={disclosure} />
      <Notice />
      <WorkspaceContent />
      <WorkspaceDialog />
    </>
  );
}
