import type { HttpClient } from '../../transport/http/client';
import type { Folder } from './domain/folder';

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

  private path(folder: Folder) {
    return collection + '/' + encodeURIComponent(folder.id);
  }
}
