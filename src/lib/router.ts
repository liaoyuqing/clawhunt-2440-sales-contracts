export type Route = { name: 'list' } | { name: 'detail'; id: string };

export function parseRoute(pathname: string): Route {
  const match = pathname.match(/^\/sales\/contracts\/([^/]+)\/?$/);
  if (match) {
    return { name: 'detail', id: decodeURIComponent(match[1]) };
  }
  return { name: 'list' };
}

export function listPath(): string {
  return '/sales/contracts';
}

export function detailPath(id: string): string {
  return `/sales/contracts/${id}`;
}
