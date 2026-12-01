export function conversationOptions(chat, fromList, route, t, remove) {
  const { editRow, open, setTarget } = route;
  const disabled = ['running', 'approval'].includes(chat.state) || chat.id === 'draft';
  return [
    {
      id: 'rename',
      label: t('chat:actions.rename'),
      action: () => (fromList ? editRow(chat.id) : open('Rename')),
    },
    {
      id: 'move',
      opensDialog: true,
      label: t('folders:moveChat'),
      disabled: chat.id === 'draft',
      action: () => {
        setTarget(chat.id);
        open('MoveChat');
      },
    },
    { id: 'share', label: t('chat:actions.share'), disabled: true },
    { id: 'export', label: t('chat:actions.export'), disabled: true },
    { id: 'archive', label: t('chat:actions.archive'), action: () => remove(chat), disabled },
    {
      id: 'delete',
      label: t('chat:actions.delete'),
      action: () => {
        setTarget(chat.id);
        open('Delete');
      },
      disabled,
    },
  ];
}
