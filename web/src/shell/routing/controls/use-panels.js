import { useState } from 'react';

const dialogs = new Set(['New', 'Agents', 'Delete', 'MoveChat']);
export const isWorkspaceDialog = (name) => dialogs.has(name);

export function usePanels() {
  const [panel, setPanel] = useState({ modal: '', stage: null });
  const [target, setTarget] = useState(null);
  const [rowEdit, editRow] = useState(null);
  const close = () => setPanel({ modal: '', stage: null });
  function show(modal) {
    setPanel((current) => ({
      modal,
      stage: modal === 'Agents' && current.modal === 'New' ? 'forward' : null,
    }));
  }
  const chooserBack = panel.stage === 'forward'
    ? () => setPanel({ modal: 'New', stage: 'back' }) : null;
  return { ...panel, show, target, setTarget, rowEdit, editRow, close, chooserBack };
}
