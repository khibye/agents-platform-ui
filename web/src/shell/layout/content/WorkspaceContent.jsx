import { useLayoutEffect, useRef } from 'react';
import { PageContent } from '../../routing/pages';
import { useWorkspace } from '../../state/context';
import { PageHeading } from '../navigation/PageHeading';
import { contentTarget } from '../navigation/SkipToContent';
import { HistoryRail } from './HistoryRail';

export function WorkspaceContent() {
  const { route } = useWorkspace();
  const work = route.pageScrollRef;
  const previousChatPage = useRef(route.chatPage);
  useLayoutEffect(() => {
    const leaving = previousChatPage.current && !route.chatPage;
    previousChatPage.current = route.chatPage;
    if (!leaving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const motion = work.current.lastElementChild?.animate(
      [{ opacity: .7, translate: '0 4px' }, { opacity: 1, translate: 'none' }],
      { duration: 180, easing: 'cubic-bezier(.2,.72,.28,1)' },
    );
    return () => motion?.cancel();
  }, [route.chatPage, work]);
  return (
    <div className={'shell ' + (route.chatPage ? 'chatShell' : route.historyAtWorkspace ? 'homeShell historyShell' : 'homeShell')}>
      <HistoryRail />
      <div ref={work} className="work" {...contentTarget}>
        <PageHeading />
        <PageContent />
      </div>
    </div>
  );
}
