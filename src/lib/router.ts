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

const SAFE_INTERNAL_PATH = /^\/sales\/contracts(\/[^/?#]+(\/sign-wizard)?)?\/?$/;

/** 仅允许本应用内部的合同路由；外部 URL、协议跳转、查询串与哈希一律拒绝。 */
export function isSafeInternalPath(to: string): boolean {
  return SAFE_INTERNAL_PATH.test(to);
}

export function detailPath(id: string): string {
  return `/sales/contracts/${encodeURIComponent(id)}`;
}

/** 草稿态「发起签署」进入的签署向导路由；向导本体由后续工单承接，本单以占位画板呈现。 */
export function signWizardPath(id: string): string {
  return `/sales/contracts/${encodeURIComponent(id)}/sign-wizard`;
}
