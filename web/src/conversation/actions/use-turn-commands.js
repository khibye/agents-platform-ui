import { useStartTurn } from "./use-start-turn";
import { useDraft } from "../compose/input/use-draft";
import { useMessageEdit } from "./editing/use-message-edit";
export function useTurnCommands(props, writer, scroll) {
  const { chat, lang, session } = props;
  const { bottom, detach, attach, dismissPreview } = scroll;
  const start = useStartTurn(props);
  const lock = (action) => session.guarded(chat.id, action);
  const control = (data) => lock(() => session.control(chat, data));
  const queue = (data) =>
    lock(() => session.queue(chat, { ...data, locale: lang }));
  const draft = useDraft(chat, queue, writer, session.setError);
  const messageEdit = useMessageEdit(props, writer, {
    onBegin: () => {
      detach();
      dismissPreview();
    },
    onSaved: attach,
  });

  async function submit(prompt) {
    if (draft.editing)
      return session.queue(chat, {
        action: "save",
        id: draft.editing,
        text: prompt,
        locale: lang,
      });
    if (chat.state === "running")
      return session.queue(chat, { action: "add", text: prompt, locale: lang });
    bottom();
    return start(prompt);
  }
  async function send(event) {
    event.preventDefault();
    const prompt = draft.text.trim();
    if (!prompt || chat.state === "approval" || messageEdit.editor) return;
    draft.finishing.current = !!draft.editing;
    if (await lock(() => submit(prompt))) draft.sent(draft.text);
    draft.finishing.current = false;
  }
  async function steer(item) {
    const payload = item ? { queue_id: item.id } : { text: draft.text.trim() };
    if (
      await lock(() => {
        bottom();
        return session.control(chat, { action: "steer", ...payload });
      })
    ) {
      if (!item) draft.input("");
    }
  }
  const mark = (key) =>
    lock(() =>
      session.metadata(chat, {
        bookmark: { key, active: !chat.bookmarks.includes(key) },
      }),
    );
  return { draft, queue, send, control, steer, mark, messageEdit };
}
