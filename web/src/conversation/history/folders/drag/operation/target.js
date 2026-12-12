import { dropChat } from '../policy.js';
import { folderMoveTarget } from '../../../../folders/placement/policy.js';

export function resolveDrop(snapshot, source, parentId) {
  if (source.kind === 'chat') return dropChat(snapshot.chats, snapshot.folders, source.id, parentId);
  const folder = folderMoveTarget(snapshot.folders, source.id, parentId);
  return folder && folder.revision === source.revision ? folder : null;
}
