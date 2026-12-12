export function dropChat(chats, folders, chatId, folderId) {
  const chat = chats.find((item) => item.id === chatId);
  if (!chat || chat.archived || chat.id === 'draft') return null;
  if (folderId !== null && !folders.some((folder) => folder.id === folderId)) return null;
  return (chat.folderId ?? null) === folderId ? null : chat;
}

export function edgeVelocity(point, rect) {
  if (point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom) return 0;
  const edge = Math.min(48, (rect.bottom - rect.top) / 4);
  if (point.y < rect.top + edge) return -Math.ceil(9 * (1 - (point.y - rect.top) / edge));
  if (point.y > rect.bottom - edge) return Math.ceil(9 * (1 - (rect.bottom - point.y) / edge));
  return 0;
}
