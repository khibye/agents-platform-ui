import { integer, list, record, string } from '../../transport/parse/validation.ts';
import { argumentFields } from './approval/fields.ts';
import { actionText, argumentDetails } from './approval/presentation.ts';

export function parseInterrupt(value: unknown) {
  if (value == null) return null;
  const data = record(value);
  const configs = list(data.review_configs ?? []).map((value) => record(value));
  const actions = list(data.action_requests).map((value) => {
    const item = record(value),
      display = record(item.display || {}),
      name = string(item.name);
    const review = configs.find((c) => c.action_name === name);
    const allowed = list(review?.allowed_decisions ?? ['approve', 'edit', 'reject']).map(string);
    const args = record(item.args);
    const fields = argumentFields(display.fields, args);
    return {
      name,
      args,
      ...actionText(name, string(item.description ?? ''), display),
      subtitle: string(display.subtitle ?? ''),
      fields,
      details: argumentDetails(args, fields),
      allowed,
    };
  });
  if (!actions.length)
    throw new Error('The service requested approval without providing an action.');
  return {
    id: string(data.id),
    revision: integer(data.revision),
    actions,
    consequence: String(data.consequence || ''),
  };
}
