import { list, record, string } from '../../../transport/parse/validation.ts';

export function argumentLabel(key: string): string {
  const text = key.replace(/[_-]+/g, ' ').replace(/\s+id$/i, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function kindOf(value: unknown): string {
  if (Number.isSafeInteger(value)) return 'integer';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string' || typeof value === 'boolean') return typeof value;
  return 'json';
}

function bound(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function argumentFields(value: unknown, args: Record<string, unknown>) {
  const declared = list(value ?? []).map((raw) => record(raw));
  const entries = Object.entries(args).filter(
    ([key]) => !declared.length || declared.some((field) => field.key === key),
  );
  return entries.map(([key, value]) => {
    const field = declared.find((entry) => entry.key === key);
    return {
      key,
      kind: field ? string(field.kind) : kindOf(value),
      label: field ? string(field.label) : argumentLabel(key),
      required: field?.required === true,
      min: bound(field?.min),
      max: bound(field?.max),
      options: Array.isArray(field?.options) ? field.options : [],
    };
  });
}
