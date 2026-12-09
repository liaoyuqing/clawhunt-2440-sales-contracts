import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Role } from '../src/api/types';
import { ContractDetailPage } from '../src/pages/ContractDetailPage';

const FIXED_NOW = new Date('2026-12-10T09:00:00+08:00');

function renderDetail(options: { id?: string; role?: Role } = {}) {
  const onBack = vi.fn();
  render(
    <ContractDetailPage
      id={options.id ?? 'c1001'}
      role={options.role ?? 'supervisor'}
      onBack={onBack}
      now={FIXED_NOW}
    />,
  );
  return onBack;
}

describe('合同详情页 - 基本信息与人工复核提示', () => {
  it('[AC1] 详情页金额区域没有可编辑控件', async () => {
    renderDetail();
    const card = await screen.findByTestId('basic-info');
    expect(card.querySelectorAll('input, textarea, select')).toHaveLength(0);
    expect(card.querySelectorAll('[contenteditable="true"], [contenteditable=""]')).toHaveLength(0);
    expect(document.querySelectorAll('input, textarea, select')).toHaveLength(0);
  });

  it('[AC1] 金额区域显示来源报价编号与版本', async () => {
    renderDetail();
    await screen.findByTestId('basic-info');
    expect(screen.getByTestId('quote-source')).toHaveTextContent(
      '金额来自报价 BJ-2026-0031 第 3 版',
    );
  });

  it('[DETAIL] 基本信息 11 个字段全部只读展示', async () => {
    renderDetail();
    const card = await screen.findByTestId('basic-info');
    const labels = [
      '企业名称',
      '签署人',
      '空间单元',
      '工位数',
      '租期',
      '付款周期',
      '免租天数',
      '成交月租',
      '合同总额',
      '首年金额',
      '押金',
    ];
    for (const label of labels) {
      expect(card.textContent).toContain(label);
    }
    expect(card.textContent).toContain('全部字段只读');
    expect(card.textContent).toContain('¥ 48,600.00');
    expect(card.textContent).toContain('¥ 1,166,400.00');
    expect(card.textContent).toContain('¥ 97,200.00');
  });

  it('[AC4] needs_manual_review=true 时顶部出现红色提示条', async () => {
    renderDetail({ id: 'c1001' });
    const banner = await screen.findByTestId('manual-review-banner');
    expect(banner).toHaveAttribute('role', 'alert');
    expect(banner).toHaveTextContent('需人工复核');
    expect(banner).toHaveStyle('background-color: #fef3f2');
  });

  it('[AC4] needs_manual_review=false 时不出现提示条', async () => {
    renderDetail({ id: 'c1002' });
    await screen.findByTestId('basic-info');
    expect(screen.queryByTestId('manual-review-banner')).not.toBeInTheDocument();
  });

  it('[DETAIL] 合同不存在时给出提示并可返回列表', async () => {
    const user = userEvent.setup();
    const onBack = renderDetail({ id: 'not-exist' });
    expect(await screen.findByText(/合同不存在/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '返回合同列表' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
