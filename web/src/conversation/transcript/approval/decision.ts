type Action = { name: string };
type Choice = 'approve' | 'reject' | 'edit';
export function decision(type: Choice, action: Action, args: unknown) {
  if (type === 'edit') return { type, edited_action: { name: action.name, args } };
  return { type };
}
export function resume(
  interrupt: { id: string; revision: number },
  decisions: ReturnType<typeof decision>[],
) {
  return { action: 'resume', interrupt_id: interrupt.id, revision: interrupt.revision, decisions };
}
