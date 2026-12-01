export function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Unexpected response format.');
  return value as Record<string, unknown>;
}
export function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Expected a list in the service response.');
  return value;
}
export function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Expected text in the service response.');
  return value;
}
export function integer(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value))
    throw new Error('Expected an integer in the service response.');
  return value;
}

export function timestamp(value: unknown): number {
  const time = integer(value);
  if (!Number.isFinite(new Date(time).getTime())) {
    throw new Error('Invalid message timestamp in the service response.');
  }
  return time;
}
