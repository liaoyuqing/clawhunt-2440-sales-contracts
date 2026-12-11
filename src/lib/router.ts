export type Route =
  | { name: 'list' }
  | { name: 'detail'; id: string }
  | { name: 'signWizard'; id: string };

export function parseRoute(pathname: string): Route {
  const wizard = pathname.match(/^\/sales\/contracts\/([^/]+)\/sign-wizard\/?$/);
  if (wizard) {
    return { name: 'signWizard', id: decodeURIComponent(wizard[1]) };
  }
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

/** 草稿态「发起签署」进入的签署向导路由；向导本体由后续工单承接，本单以占位画板呈现。 */
export function signWizardPath(id: string): string {
  return `/sales/contracts/${id}/sign-wizard`;
}
