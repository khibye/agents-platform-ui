/** Only stable categories reach the UI. Internal service details remain diagnostic. */
export function errorKey(error: unknown, scope?: string): string {
  if (error instanceof DOMException && error.name === 'TimeoutError')
    return 'errors:service.connection';
  if (error instanceof TypeError) return 'errors:service.connection';
  const status =
    typeof error === 'object' && error !== null && 'status' in error ? Number(error.status) : null;
  switch (status) {
    case 400:
    case 422:
      return 'errors:service.invalidRequest';
    case 401:
      return 'errors:service.unauthorized';
    case 403:
      return 'errors:service.denied';
    case 404:
    case 410:
      return 'errors:service.missing';
    case 409:
    case 412:
      return scope === 'folders' ? 'errors:service.folderConflict' : 'errors:service.conflict';
    case 428:
      return 'common:agents.reconnect';
    case 429:
      return 'errors:service.rateLimited';
    case null:
      return 'errors:service.invalidResponse';
    default:
      return 'errors:service.unavailable';
  }
}
