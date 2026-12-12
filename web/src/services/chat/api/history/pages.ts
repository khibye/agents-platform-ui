import type { HttpClient } from '../../../transport/http/client';
import { parseHistoryPage } from '../../schema/messages/page';

export interface PageQuery { before?: string; after?: string; around?: string }
export class HistoryPages {
  constructor(private readonly http: HttpClient) {}
  async read(id: string, query: PageQuery, signal?: AbortSignal) {
    const params = new URLSearchParams({ ...query, limit: '40' });
    return parseHistoryPage(await this.http.json('/v1/threads/' + encodeURIComponent(id) + '/messages?' + params, 'GET', undefined, signal));
  }
}
