import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Role } from '../src/api/types';
import { ContractListPage } from '../src/pages/ContractListPage';

async function renderList(role: Role = 'supervisor') {
  const onOpenContract = vi.fn();
  render(<ContractListPage role={role} onOpenContract={onOpenContract} />);
  await screen.findByText('HT-2026-0007');
  return onOpenContract;
}

describe('招商合同列表', () => {
  it('[LIST] 主管视角渲染 9 列表头且文字与工单一致', async () => {
    await renderList('supervisor');
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual([
      '合同编号',
      '企业名',
      '空间单元',
      '起止日期',
      '首年金额',
      '合同总额',
      '状态',
      '负责人',
      '发起签署时间',
    ]);
  });

  it('[LIST] 顾问视角只有 8 列（负责人列为主管视角专属）', async () => {
    await renderList('consultant');
    const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toHaveLength(8);
    expect(headers).not.toContain('负责人');
  });

  it('[LIST] 七种状态各用一种不同颜色标签', async () => {
    await renderList('supervisor');
    const statuses = ['draft', 'signing', 'signed', 'refused', 'expired', 'revoked', 'voided'];
    for (const status of statuses) {
      expect(document.querySelectorAll(`.status-tag--${status}`).length).toBeGreaterThan(0);
    }
    const colors = new Set(
      Array.from(document.querySelectorAll<HTMLElement>('.status-tag')).map(
        (tag) => tag.style.backgroundColor,
      ),
    );
    expect(colors.size).toBe(7);
  });

  it('[LIST] 状态筛选只保留签署中合同', async () => {
    const user = userEvent.setup();
    await renderList('supervisor');
    await user.selectOptions(screen.getByLabelText('状态'), 'signing');
    await waitFor(() => expect(screen.queryByText('HT-2026-0008')).not.toBeInTheDocument());
    expect(screen.getByText('HT-2026-0007')).toBeInTheDocument();
    expect(screen.getByText('HT-2026-0014')).toBeInTheDocument();
  });

  it('[LIST] 起租月份筛选命中 2026-03 的两份合同', async () => {
    const user = userEvent.setup();
    await renderList('supervisor');
    await user.selectOptions(screen.getByLabelText('起租月份'), '2026-03');
    await waitFor(() => expect(screen.queryByText('HT-2026-0007')).not.toBeInTheDocument());
    expect(screen.getByText('HT-2026-0014')).toBeInTheDocument();
    expect(screen.getByText('HT-2026-0015')).toBeInTheDocument();
    expect(screen.queryByText('HT-2026-0008')).not.toBeInTheDocument();
  });

  it('[LIST] 关键词筛选命中企业名', async () => {
    const user = userEvent.setup();
    await renderList('supervisor');
    await user.type(screen.getByPlaceholderText('搜索合同编号或企业名'), '云栖');
    await waitFor(() => expect(screen.queryByText('HT-2026-0008')).not.toBeInTheDocument());
    expect(screen.getByText('HT-2026-0007')).toBeInTheDocument();
  });

  it('[LIST] 状态与关键词同时生效时取交集', async () => {
    const user = userEvent.setup();
    await renderList('supervisor');
    await user.selectOptions(screen.getByLabelText('状态'), 'signing');
    await user.type(screen.getByPlaceholderText('搜索合同编号或企业名'), '澜庭');
    await waitFor(() => expect(screen.queryByText('HT-2026-0007')).not.toBeInTheDocument());
    expect(screen.getByText('HT-2026-0014')).toBeInTheDocument();
    expect(screen.queryByText('HT-2026-0008')).not.toBeInTheDocument();
  });

  it('[LIST] 顾问只看到本人线索下的合同，主管看到全部', async () => {
    await renderList('consultant');
    const consultantRows = ['HT-2026-0007', 'HT-2026-0008', 'HT-2026-0011', 'HT-2026-0015'];
    for (const contractNo of consultantRows) {
      expect(screen.getByText(contractNo)).toBeInTheDocument();
    }
    for (const contractNo of ['HT-2026-0009', 'HT-2026-0014', 'HT-2026-0016']) {
      expect(screen.queryByText(contractNo)).not.toBeInTheDocument();
    }
    expect(screen.getByText(/共 4 条/)).toBeInTheDocument();
  });

  it('[LIST] 金额按分转千分位字符串展示', async () => {
    await renderList('supervisor');
    expect(screen.getByText('583,200.00')).toBeInTheDocument();
    expect(screen.getByText('1,166,400.00')).toBeInTheDocument();
  });

  it('[LIST] 点击合同编号进入详情', async () => {
    const user = userEvent.setup();
    const onOpenContract = await renderList('supervisor');
    await user.click(screen.getByRole('button', { name: 'HT-2026-0007' }));
    expect(onOpenContract).toHaveBeenCalledWith('c1001');
  });
});
