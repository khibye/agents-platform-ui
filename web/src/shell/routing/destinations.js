export const destinations = [
  { path: '/', area: 'Workspace' },
  { path: '/workspace', area: 'Workspace' },
  { path: '/design/message-actions', area: 'Message design' },
  { path: '/conversations', area: 'Workspace' },
  { path: '/chat/:id', area: 'Single agent' },
  { path: '/orchestration', area: 'Orchestration' },
  { path: '/preferences', area: 'Preferences' },
  { path: '/notifications', area: 'Notifications' },
  { path: '/connections', area: 'Connections' },
  { path: '*', area: 'Workspace' },
];
export function pathFor(area, id) {
  if (area === 'Single agent') return id ? '/chat/' + encodeURIComponent(id) : '/workspace?history=1';
  return destinations.find((d) => d.area === area && d.path !== '/')?.path || '/workspace';
}
