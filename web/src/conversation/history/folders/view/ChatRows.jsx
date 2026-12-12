import { ReorderRows } from '../../../../ui/motion/ReorderRows';
import { useFolders } from '../state/context';
import { HistoryItem } from '../../rows/item';

export function ChatRows({ chats, history }) {
  const folders = useFolders();
  return <ReorderRows items={chats}>{(chat, rowRef) => (
    <HistoryItem
      key={chat.id}
      rowRef={rowRef}
      drag={folders?.drag}
      {...history}
      chat={chat}
      select={folders?.tree.searchActive ? history.selectSearchChat : history.select}
      current={chat.id === history.selected}
      editing={chat.id === history.rowEdit}
    />
  )}</ReorderRows>;
}
