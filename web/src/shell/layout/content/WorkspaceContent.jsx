import { PageContent } from '../../routing/pages';
import { useWorkspace } from '../../state/context';
import { PageHeading } from '../navigation/PageHeading';
import { contentTarget } from '../navigation/SkipToContent';
import { HistoryRail } from './HistoryRail';

export function WorkspaceContent() {
  const { route } = useWorkspace();
  return (
    <div className={'shell ' + (route.chatPage ? 'chatShell' : route.historyAtWorkspace ? 'homeShell historyShell' : 'homeShell')}>
      <HistoryRail />
      <div className="work" {...contentTarget}>
        <PageHeading />
        <PageContent />
      </div>
    </div>
  );
}
