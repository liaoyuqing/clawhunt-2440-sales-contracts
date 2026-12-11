import { useCallback, useEffect, useState } from 'react';
import type { Role } from './api/types';
import { RoleSwitcher } from './components/RoleSwitcher';
import { ContractDetailPage } from './pages/ContractDetailPage';
import { ContractListPage } from './pages/ContractListPage';
import { SignWizardPage } from './pages/SignWizardPage';
import {
  detailPath,
  isSafeInternalPath,
  listPath,
  parseRoute,
  signWizardPath,
} from './lib/router';
import type { Route } from './lib/router';

const ROLE_STORAGE_KEY = 'clawhunt-2440-role';

function isRole(value: string | null): value is Role {
  return value === 'consultant' || value === 'supervisor' || value === 'center_owner';
}

function readInitialRole(): Role {
  const fromQuery = new URLSearchParams(window.location.search).get('role');
  if (isRole(fromQuery)) return fromQuery;
  const stored = window.localStorage.getItem(ROLE_STORAGE_KEY);
  if (isRole(stored)) return stored;
  return 'supervisor';
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [role, setRole] = useState<Role>(readInitialRole);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    // 只接受应用内部路径，非法/外域目标一律回退列表页；始终同源 pushState，不使用 location.assign/replace。
    const target = isSafeInternalPath(to) ? to : listPath();
    window.history.pushState({}, '', target);
    setRoute(parseRoute(window.location.pathname));
  }, []);

  const handleRoleChange = useCallback((next: Role) => {
    setRole(next);
    window.localStorage.setItem(ROLE_STORAGE_KEY, next);
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <span className="brand__mark">MS</span>
            <span className="brand__name">会员空间 · 招商工作台</span>
            <span className="brand__tag">S3-SALES-041</span>
          </div>
          <nav className="app-nav" aria-label="主导航">
            <a
              href={listPath()}
              className={route.name === 'list' ? 'app-nav__link is-active' : 'app-nav__link'}
              onClick={(event) => {
                event.preventDefault();
                navigate(listPath());
              }}
            >
              合同列表
            </a>
          </nav>
          <RoleSwitcher role={role} onChange={handleRoleChange} />
        </div>
      </header>
      <main className="app-main">
        {route.name === 'list' ? (
          <ContractListPage role={role} onOpenContract={(id) => navigate(detailPath(id))} />
        ) : route.name === 'signWizard' ? (
          <SignWizardPage id={route.id} role={role} onBack={() => navigate(detailPath(route.id))} />
        ) : (
          <ContractDetailPage
            id={route.id}
            role={role}
            onBack={() => navigate(listPath())}
            onOpenSignWizard={(id) => navigate(signWizardPath(id))}
          />
        )}
      </main>
    </div>
  );
}
