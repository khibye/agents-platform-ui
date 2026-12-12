import { ChatPresentation } from './transition/ChatPresentation';
import { Thread } from '../../../conversation/thread';
import { LoadingStatus } from '../../layout/feedback/status';
import { useWorkspace } from '../../state/context';
import { Overlay } from '../../../conversation/dialogs/overlay';
import { ConnectMcp } from '../../../conversation/dialogs/views/connection/ConnectMcp';

export function ExistingConversation() {
  const {
    route,
    session,
    appearance,
    account,
    chats: { thread, agent, rename, options },
  } = useWorkspace();
  const { lang, t } = appearance;
  if (thread && !thread.loaded) return <LoadingStatus chat />;
  if (!thread || !agent)
    return (
      <main>
        <h1>{t('chat:thread.unavailable')}</h1>
        <button className="new" onClick={() => route.open('New')}>
          {t('chat:thread.new')}
        </button>
      </main>
    );
  return (
    <>
    <ChatPresentation identity={[thread.id, agent.id, thread.instance].join('-')} entry={route.chatEntry}>
    <Thread
      key={[thread.id, agent.id, thread.instance].join('-')}
      chat={thread}
      agent={agent}
      account={account}
      session={session}
      lang={lang}
      t={t}
      options={options}
      modal={route.modal}
      close={route.close}
      rename={async (title) => {
        if (await rename(thread, title)) route.close();
      }}
      onCreate={(id) => route.nav('Single agent', id, true)}
    />
    </ChatPresentation>
    {agent.connection && (
      <Overlay active={session.error === 'common:agents.reconnect'} modal="Credentials"
        onClose={() => session.setError('')}>
        <div className="contextPanel">
          <h2 id="panel-heading">{agent.name}</h2>
          <ConnectMcp key={agent.id} connection={agent.connection} t={t}
            onReady={() => session.setError('')} onCancel={() => session.setError('')} />
        </div>
      </Overlay>
    )}
    </>
  );
}
