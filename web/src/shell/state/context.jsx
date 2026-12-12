import { useCompletionNotifications } from '../../services/notifications/state/use-completion-notifications';
import React, { createContext, useContext } from 'react';
import { LocaleProvider } from '../../i18n';
import { identity } from '../../identity/client';
import { useSession } from '../../services/chat/session/use-session';
import { useAppearance } from './appearance';
import { useConversations } from './conversations';
import { useNavigation } from '../routing/use-navigation';
const Context = createContext(null);
export function WorkspaceProvider({ account, children }) {
  const route = useNavigation(),
    session = useSession(route.id),
    appearance = useAppearance(session);
  const notifications = useCompletionNotifications(account, session, route, appearance);
  const chats = useConversations(session, route, appearance.t);
  const signOut = () => session.guarded('signout', () => identity.signOut());
  return (
    <LocaleProvider locale={appearance.lang}>
      <Context.Provider value={{ route, session, appearance, chats, account, signOut, notifications }}>
        {children}
      </Context.Provider>
    </LocaleProvider>
  );
}
export function useWorkspace() {
  return useContext(Context);
}
