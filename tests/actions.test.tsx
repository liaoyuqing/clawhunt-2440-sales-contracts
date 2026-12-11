import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api } from '../src/api/client';
import type { Role } from '../src/api/types';
import { ContractDetailPage } from '../src/pages/ContractDetailPage';
import { viewerForRole } from '../src/lib/roles';

const FIXED_NOW = new Date('2026-12-10T09:00:00+08:00');

async function renderDetail(
  id: string,
  role: Role,
  onOpenSignWizard: (contractId: string) => void = vi.fn(),
) {
  render(
    <ContractDetailPage
      id={id}
      role={role}
      onBack={vi.fn()}
      onOpenSignWizard={onOpenSignWizard}
      now={FIXED_NOW}
    />,
  );
  await screen.findByTestId('basic-info');
  return onOpenSignWizard;
}

function statusTagText(): string | null {
  return document.querySelector('.status-tag')?.textContent ?? null;
}

describe('角色与作废权限', () => {
  it('[AC3] 顾问视角没有作废按钮', async () => {
    await renderDetail('c1001', 'consultant');
    expect(screen.queryByRole('button', { name: '作废' })).not.toBeInTheDocument();
    expect(
      screen.getByText('当前为顾问视角：作废仅主管与会所负责人可执行'),
    ).toBeInTheDocument();
  });

  it('[AC3] 主管视角有作废按钮', async () => {
    await renderDetail('c1001', 'supervisor');
    expect(screen.getByRole('button', { name: '作废' })).toBeInTheDocument();
  });

  it('[AC3] 会所负责人视角同样有作废按钮', async () => {
    await renderDetail('c1001', 'center_owner');
    expect(screen.getByRole('button', { name: '作废' })).toBeInTheDocument();
  });

  it('[AC3] 顾问直接调用作废接口会被后端拒绝', async () => {
    await expect(
      api.voidContract('c1001', '越权尝试', viewerForRole('consultant')),
    ).rejects.toThrow(/FORBIDDEN/);
  });
});

describe('合同操作', () => {
  it('[ACTION] 草稿态「发起签署」进入签署向导且不直接改状态', async () => {
    const user = userEvent.setup();
    const startSpy = vi.spyOn(api, 'startSigning');
    const navigate = vi.fn();
    await renderDetail('c1002', 'consultant', navigate);
    await user.click(screen.getByRole('button', { name: '发起签署' }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('c1002');
    expect(screen.queryByRole('button', { name: '发送签署邀请' })).not.toBeInTheDocument();
    expect(startSpy).not.toHaveBeenCalled();
    expect(statusTagText()).toBe('草稿');
  });

  it('[ACTION] 撤销签署原因为空时被拦截且不调用接口', async () => {
    const user = userEvent.setup();
    const revokeSpy = vi.spyOn(api, 'revokeSigning');
    await renderDetail('c1001', 'supervisor');
    await user.click(screen.getByRole('button', { name: '撤销签署' }));
    await user.click(await screen.findByRole('button', { name: '确认撤销' }));
    expect(screen.getByText('请填写撤销原因')).toBeInTheDocument();
    expect(revokeSpy).not.toHaveBeenCalled();
  });

  it('[ACTION] 填写撤销原因后合同变为已撤销', async () => {
    const user = userEvent.setup();
    const revokeSpy = vi.spyOn(api, 'revokeSigning');
    await renderDetail('c1001', 'supervisor');
    await user.click(screen.getByRole('button', { name: '撤销签署' }));
    await user.type(
      screen.getByPlaceholderText(/例如：企业调整入驻时间/),
      '企业调整入驻时间，需重新确认租期',
    );
    await user.click(screen.getByRole('button', { name: '确认撤销' }));
    await waitFor(() => expect(revokeSpy).toHaveBeenCalledTimes(1));
    expect(revokeSpy.mock.calls[0][1]).toBe('企业调整入驻时间，需重新确认租期');
    await waitFor(() => expect(statusTagText()).toBe('已撤销'));
  });

  it('[ACTION] 作废需要原因，且下一步进入二次确认', async () => {
    const user = userEvent.setup();
    const voidSpy = vi.spyOn(api, 'voidContract');
    await renderDetail('c1001', 'supervisor');
    await user.click(screen.getByRole('button', { name: '作废' }));
    await user.click(await screen.findByRole('button', { name: '下一步' }));
    expect(screen.getByText('请填写作废原因')).toBeInTheDocument();
    expect(voidSpy).not.toHaveBeenCalled();
    await user.type(
      screen.getByPlaceholderText(/例如：重复建单/),
      '重复建单，已重新签约',
    );
    await user.click(screen.getByRole('button', { name: '下一步' }));
    expect(await screen.findByText('再次确认')).toBeInTheDocument();
    expect(screen.getByText(/作废后合同不可恢复/)).toBeInTheDocument();
  });

  it('[ACTION] 二次确认取消时不发出作废请求', async () => {
    const user = userEvent.setup();
    const voidSpy = vi.spyOn(api, 'voidContract');
    await renderDetail('c1001', 'supervisor');
    await user.click(screen.getByRole('button', { name: '作废' }));
    await user.type(screen.getByPlaceholderText(/例如：重复建单/), '重复建单');
    await user.click(screen.getByRole('button', { name: '下一步' }));
    await screen.findByText('再次确认');
    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(voidSpy).not.toHaveBeenCalled();
  });

  it('[ACTION] 二次确认后合同变为已作废', async () => {
    const user = userEvent.setup();
    const voidSpy = vi.spyOn(api, 'voidContract');
    await renderDetail('c1001', 'supervisor');
    await user.click(screen.getByRole('button', { name: '作废' }));
    await user.type(screen.getByPlaceholderText(/例如：重复建单/), '重复建单，已重新签约');
    await user.click(screen.getByRole('button', { name: '下一步' }));
    await user.click(await screen.findByRole('button', { name: '确认作废' }));
    await waitFor(() => expect(voidSpy).toHaveBeenCalledTimes(1));
    expect(voidSpy.mock.calls[0][1]).toBe('重复建单，已重新签约');
    await waitFor(() => expect(statusTagText()).toBe('已作废'));
  });
});
