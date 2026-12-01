import { HistoryItem } from '../../rows/item';

export function ChatRows({ chats, history }) {
  return chats.map((chat) => (
    <HistoryItem
      key={chat.id}
      {...history}
      chat={chat}
      current={chat.id === history.selected}
      editing={chat.id === history.rowEdit}
    />
  ));
}
