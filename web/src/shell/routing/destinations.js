export const destinations = [
  { path: '/', area: 'Workspace' },
  { path: '/workspace', area: 'Workspace' },
  { path: '/conversations', area: 'Single agent' },
  { path: '/chat/:id', area: 'Single agent' },
  { path: '/orchestration', area: 'Orchestration' },
  { path: '/schedules', area: 'Schedules' },
  { path: '/memory', area: 'Memory' },
  { path: '/preferences', area: 'Preferences' },
  { path: '/approvals', area: 'Approvals' },
  { path: '/notifications', area: 'Notifications' },
  { path: '/connections', area: 'Connections' },
  { path: '/reports', area: 'Reports' },
  { path: '*', area: 'Workspace' },
];
export function pathFor(area, id) {
  if (area === 'Single agent') return id ? '/chat/' + encodeURIComponent(id) : '/conversations';
  return destinations.find((d) => d.area === area && d.path !== '/')?.path || '/workspace';
}
