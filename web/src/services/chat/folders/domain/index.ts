import { list, record } from '../../../transport/parse/validation.ts';
import { summary } from '../../cache/index.ts';
import { folder } from './folder.ts';

export function historyIndex(value: unknown) {
  const data = record(value);
  return {
    items: list(data.threads).map(summary),
    folders: list(data.folders ?? []).map(folder),
  };
}
