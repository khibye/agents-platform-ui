import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useLocale } from "../../../i18n";
import { useWorkspace } from "../../../shell/state/context";
import { TitleSearch } from "../../../ui/titles/search/title-search";

export function ArchivedRows({ query }) {
  const { t, locale } = useLocale();
  const { chats } = useWorkspace();
  const [failed, setFailed] = useState(false);
  const search = new TitleSearch(query, locale);
  const archived = chats.chats.filter(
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
            search.active
              ? "chat:history.noMatches"
              : "chat:history.noArchived",
          )}
        </small>
      )}
      {archived.map((chat) => (
        <button
          key={chat.id}
          className="thread"
          aria-disabled={Boolean(chats.operation)}
          data-hint={t("common:actions.restore")}
          aria-label={t("chat:history.restore", { title: chat.title })}
          onClick={() => restore(chat)}
        >
          <span dir="auto">{chat.title}</span>
          <RotateCcw aria-hidden="true" />
        </button>
      ))}
      {chats.operation?.action === "restore" && (
        <small role="status">{t("chat:management.restorePending")}</small>
      )}
      {failed && (
        <small role="alert">{t("chat:management.restoreFailed")}</small>
      )}
    </div>
  );
}
