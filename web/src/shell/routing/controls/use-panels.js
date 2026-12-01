import { useState } from 'react';

const dialogs = new Set(['New', 'Agents', 'Delete', 'MoveChat']);
export const isWorkspaceDialog = (name) => dialogs.has(name);

export function usePanels() {
  const [modal, show] = useState('');
  const [target, setTarget] = useState(null);
  const [rowEdit, editRow] = useState(null);
  return { modal, show, target, setTarget, rowEdit, editRow, close: () => show('') };
}
