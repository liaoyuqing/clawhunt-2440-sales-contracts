import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { api } from '../src/api/client';
import { detailPath, isSafeInternalPath, parseRoute, signWizardPath } from '../src/lib/router';
import { viewerForRole } from '../src/lib/roles';
import { SignWizardPage } from '../src/pages/SignWizardPage';

describe('签署向导占位页', () => {
  it('[WIZARD] 路由解析识别 /sales/contracts/:id/sign-wizard', () => {
    expect(parseRoute('/sales/contracts/c1002/sign-wizard')).toEqual({
      name: 'signWizard',
      id: 'c1002',
    });
    expect(signWizardPath('c1002')).toBe('/sales/contracts/c1002/sign-wizard');
    // 详情路由不能被向导路由抢占。
    expect(parseRoute('/sales/contracts/c1002')).toEqual({ name: 'detail', id: 'c1002' });
  });

  it('[WIZARD] 内部路径白名单允许合同路由并拒绝外部/协议跳转', () => {
    expect(isSafeInternalPath('/sales/contracts/c1002/sign-wizard')).toBe(true);
    expect(isSafeInternalPath('/sales/contracts/c1002')).toBe(true);
    expect(isSafeInternalPath('/sales/contracts')).toBe(true);
    expect(isSafeInternalPath('https://attacker.com/login')).toBe(false);
    expect(isSafeInternalPath('//attacker.com')).toBe(false);
    expect(isSafeInternalPath('/\\attacker.com')).toBe(false);
    expect(isSafeInternalPath('javascript:alert(1)')).toBe(false);
    expect(detailPath('c 1')).toBe('/sales/contracts/c%201');
    expect(isSafeInternalPath(detailPath('c 1'))).toBe(true);
    expect(isSafeInternalPath(detailPath('c/1'))).toBe(false);
  });

  it('[WIZARD] 路径白名单拒绝编码斜杠、点段、反斜杠与双编码', () => {
    const blocked = [
      '/sales/contracts/c%2F1002',
      '/sales/contracts/..%2F..%2Fetc',
      '/sales/contracts/%2e%2e/',
      '/sales/contracts/c%5C1002',
      '/sales/contracts/c1002%23',
      '/sales/contracts/%252e%252e/',
    ];
    for (const path of blocked) {
      expect(isSafeInternalPath(path)).toBe(false);
    }
    expect(isSafeInternalPath('/sales/contracts/c1002')).toBe(true);
    expect(isSafeInternalPath('/sales/contracts/c-1002_x')).toBe(true);
    expect(isSafeInternalPath('/sales/contracts/c1002/sign-wizard')).toBe(true);
    expect(isSafeInternalPath('sales/contracts/c1002')).toBe(false);
    expect(isSafeInternalPath(42 as unknown as string)).toBe(false);
    expect(isSafeInternalPath(null as unknown as string)).toBe(false);
  });

  it('[WIZARD] 占位画板展示合同、签署方与对接点，且不推进状态', async () => {
    render(<SignWizardPage id="c1002" role="consultant" onBack={vi.fn()} />);
    const page = await screen.findByTestId('sign-wizard');
    expect(page).toHaveTextContent('签署向导占位画板');
    expect(screen.getByTestId('wizard-title')).toHaveTextContent('发起签署 · 签署向导');
    expect(screen.getByTestId('wizard-contract-id')).toHaveTextContent('c1002');
    expect(screen.getByTestId('wizard-route')).toHaveTextContent('/sales/contracts/c1002/sign-wizard');
    expect(screen.getByTestId('wizard-signer-count')).toHaveTextContent('3 位');
    expect(screen.getAllByTestId('wizard-signer')).toHaveLength(3);
    expect(page).toHaveTextContent('S3-SALES-052');
    expect(page).toHaveTextContent('api.startSigning');
    const action = screen.getByTestId('wizard-primary-action');
    expect(action).toHaveAttribute('disabled');
    expect(action.className).toContain('t-is-disabled');
    expect(screen.queryByRole('button', { name: '发送签署邀请' })).not.toBeInTheDocument();

    const before = await api.getContract('c1002', viewerForRole('consultant'));
    expect(before?.status).toBe('draft');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const after = await api.getContract('c1002', viewerForRole('consultant'));
    expect(after?.status).toBe('draft');
  });

  it('[WIZARD] 草稿态点击「发起签署」进入向导路由且合同仍为草稿', async () => {
    const originBefore = window.location.origin;
    window.history.pushState({}, '', '/sales/contracts/c1002?role=supervisor');
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('basic-info');
    expect(screen.queryByRole('button', { name: '发送签署邀请' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '发起签署' }));
    const wizard = await screen.findByTestId('sign-wizard');
    expect(window.location.pathname).toBe('/sales/contracts/c1002/sign-wizard');
    expect(window.location.origin).toBe(originBefore);
    expect(wizard).toHaveTextContent('签署向导占位画板');

    const contract = await api.getContract('c1002', viewerForRole('supervisor'));
    expect(contract?.status).toBe('draft');
    expect(contract?.signInitiatedAt).toBeNull();
  });
});
