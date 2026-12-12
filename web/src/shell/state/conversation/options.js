export function conversationOptions(chat, fromList, route, t, { remove, operation, unfile }) {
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
    ...(chat.folderId ? [{ id: 'unfile', label: t('folders:removeFromFolder'), action: unfile, disabled: Boolean(operation) }] : []),
    { id: 'share', label: t('chat:actions.share'), disabled: true },
    { id: 'export', label: t('chat:actions.export'), disabled: true },
    {
      id: 'archive',
      groupStart: true,
      label: t(operation?.id === chat.id && operation.action === 'archive'
        ? 'chat:management.archivePending' : 'chat:actions.archive'),
      action: () => remove(chat),
      disabled: disabled || Boolean(operation),
      restoreFocus: true,
    },
    {
      id: 'delete',
      opensDialog: true,
      label: t('chat:actions.delete'),
      action: () => {
        setTarget(chat.id);
        open('Delete');
      },
      disabled: disabled || Boolean(operation),
    },
  ];
}
