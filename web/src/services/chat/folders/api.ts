import type { HttpClient } from '../../transport/http/client';
import type { Folder } from './domain/folder';
import { integer, list, record, string } from '../../transport/parse/validation.ts';

const collection = '/v1/folders';

export class FolderApi {
  private http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  create(name: string, parentId: string | null) {
    return this.http.json(collection, 'POST', { name, parent_id: parentId });
  }

  update(folder: Folder, changes: { name: string } | { parent_id: string | null }) {
    return this.http.json(this.path(folder), 'PATCH', { revision: folder.revision, ...changes });
  }

  remove(folder: Folder) {
    return this.http.json(this.path(folder) + '?revision=' + folder.revision, 'DELETE');
  }

  async deletePreview(folder: Folder, signal: AbortSignal) {
    const data = record(await this.http.json(this.path(folder) + '/delete-preview?revision=' + folder.revision, 'GET', undefined, signal));
    const preview = { scope: string(data.scope), folders: integer(data.folders), chats: integer(data.chats) };
    if (!preview.scope || preview.folders < 1 || preview.chats < 0) {
      throw new Error('Invalid folder deletion preview.');
    }
    return preview;
  }

  async removeTree(folder: Folder, scope: string) {
    const path = this.path(folder) + '?revision=' + folder.revision + '&recursive=true&scope=' + encodeURIComponent(scope);
    const data = record(await this.http.json(path, 'DELETE'));
    return { chatIds: list(data.deleted_chat_ids).map(string), folderIds: list(data.deleted_folder_ids).map(string) };
  }

  private path(folder: Folder) {
    return collection + '/' + encodeURIComponent(folder.id);
  }
}
