import { integer, record, string } from '../../../transport/parse/validation.ts';

export function folder(value: unknown) {
  const row = record(value);
  return {
    id: string(row.id),
    name: string(row.name),
    parentId: row.parent_id == null ? null : string(row.parent_id),
    revision: integer(row.revision),
  };
}

export type Folder = ReturnType<typeof folder>;
