import { argumentLabel } from './fields.ts';

export function actionText(name: string, description: string, display: Record<string, unknown>) {
  const nativeDump = /^Tool execution requires approval\b/i.test(description);
  return {
    title: typeof display.title === 'string' ? display.title : argumentLabel(name),
    description: nativeDump ? '' : description,
  };
}

export function argumentDetails(
  args: Record<string, unknown>,
  fields: readonly { key: string; label: string }[],
) {
  return Object.entries(args).map(([key, value]) => ({
    key,
    label: fields.find((field) => field.key === key)?.label ?? argumentLabel(key),
    value,
  }));
}
