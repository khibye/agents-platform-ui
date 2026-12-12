import React from "react";
import { RunMark, useRowStatus } from "./status/RunMark";
import { Actions } from "../../../ui/controls/menu/Actions.jsx";
import { EditableTitle } from "../../../ui/titles/heading/EditableTitle.jsx";
import { ListTitle } from "../../../ui/titles/list/ListTitle.jsx";
export function HistoryItem({
  rowRef,
  chat,
  t,
  current,
  editing,
  editRow,
  rename,
  select,
  options,
  drag,
}) {
  const status = useRowStatus(chat, t);
  async function save(title) {
    if (await rename(chat, title)) editRow(null);
  }
  function beginDrag(event) {
    if (
      editing ||
      event.target.closest(
        'button:not(.thread), input, textarea, [contenteditable="true"], [role="menu"]',
      )
    )
      return;
    drag?.start(event, chat);
  }
  return (
    <div
      onPointerDown={beginDrag}
      onContextMenu={(event) => {
        if (drag?.active === chat.id) event.preventDefault();
      }}
      ref={rowRef}
      className={"historyItem " + (current ? "current" : "")}
      data-history-chat={chat.id}
      data-dragging={drag?.active === chat.id || undefined}
      data-moving={drag?.moving === chat.id || undefined}
      data-moved={drag?.moved === chat.id || undefined}
      aria-busy={drag?.moving === chat.id || undefined}
    >
      {editing ? (
        <EditableTitle
          as="span"
          editing
          title={chat.title}
          label={t("chat:actions.rename")}
          onCancel={() => editRow(null)}
          onSave={save}
        />
      ) : (
        <button
          className={"thread " + (current ? "chosen" : "")}
          aria-current={current ? "page" : undefined}
          aria-description={status}
          onDragStart={(event) => event.preventDefault()}
          onClick={() => select(chat.id)}
        >
          <ListTitle title={chat.title} />
          {status && <RunMark state={chat.state} />}
        </button>
      )}
      {!editing && (
        <Actions
          historyRow
          label={t("chat:thread.optionsFor", { title: chat.title })}
          items={options(chat, true)}
        />
      )}
    </div>
  );
}
