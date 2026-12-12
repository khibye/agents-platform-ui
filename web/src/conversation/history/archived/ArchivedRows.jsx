import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useLocale } from "../../../i18n";
import { useWorkspace } from "../../../shell/state/context";
import { TitleSearch } from "../../../ui/titles/search/title-search";
import { AgentAvatar } from "../../../ui/icons/agent-avatar/AgentAvatar";

export function ArchivedRows({ query, visibleChats, filtering }) {
  const { t, locale } = useLocale();
  const { chats, session } = useWorkspace();
  const [failed, setFailed] = useState(false);
  const search = new TitleSearch(query, locale);
  const archived = visibleChats.filter(
    (chat) => chat.archived && search.matches(chat.title),
  );

  async function restore(chat) {
    if (chats.operation) return;
    setFailed(false);
    if (!(await chats.restore(chat))) setFailed(true);
  }

  return (
    <div
      className="archivedRows"
      aria-busy={chats.operation?.action === "restore"}
    >
      {!archived.length && (
        <small>
          {t(
            search.active || filtering
              ? "chat:history.noMatches"
              : "chat:history.noArchived",
          )}
        </small>
      )}
      {archived.map((chat) => {
        const agent = session.agents.find(item => item.id === chat.agentId);
        return (
          <button
            key={chat.id}
            className="thread"
            data-history-chat={chat.id}
            aria-disabled={Boolean(chats.operation)}
            data-hint={t("common:actions.restore")}
            aria-label={t("chat:history.restore", { title: chat.title })}
            onClick={() => restore(chat)}
          >
            <span className="archivedChatIdentity">
              <AgentAvatar image={agent?.image} fallback={null} name={agent?.names?.[locale] || agent?.name} />
              <bdi>{chat.title}</bdi>
            </span>
            <RotateCcw aria-hidden="true" />
          </button>
        );
      })}
      {chats.operation?.action === "restore" && (
        <small role="status">{t("chat:management.restorePending")}</small>
      )}
      {failed && (
        <small role="alert">{t("chat:management.restoreFailed")}</small>
      )}
    </div>
  );
}
