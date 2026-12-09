import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMockStore } from '../src/api/mock';
import type { ContractDetail } from '../src/api/types';
import { SignProgress } from '../src/components/detail/SignProgress';
import { formatDateTime } from '../src/lib/format';
import { useNow } from '../src/lib/useNow';

const NOW = new Date('2026-12-10T09:00:00+08:00');
const HOUR = 3_600_000;

function fixture(overrides: Partial<ContractDetail> = {}): ContractDetail {
  const source = getMockStore().find((item) => item.id === 'c1001');
  if (!source) throw new Error('seed missing');
  return { ...(JSON.parse(JSON.stringify(source)) as ContractDetail), ...overrides };
}

function iso(offsetMs: number): string {
  return new Date(NOW.getTime() + offsetMs).toISOString();
}

afterEach(() => {
  vi.useRealTimers();
});

describe('签署进度与催签窗口', () => {
  it('[AC2] 23 小时内已催签时按钮禁用并显示下次可催签时间', () => {
    const contract = fixture({
      status: 'signing',
      lastUrgedAt: iso(-23 * HOUR),
      signDeadline: iso(10 * HOUR),
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    const button = screen.getByTestId('urge-button');
    expect(button.className).toContain('t-is-disabled');
    expect(button).toHaveAttribute('disabled');
    const nextAt = formatDateTime(new Date(NOW.getTime() + HOUR));
    expect(screen.getByTestId('urge-next')).toHaveTextContent(
      `24 小时内已催签，下次可催签 ${nextAt}`,
    );
  });

  it('[AC2] 恰好 24 小时仍按已催签处理为禁用', () => {
    const contract = fixture({
      status: 'signing',
      lastUrgedAt: iso(-24 * HOUR),
      signDeadline: iso(10 * HOUR),
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    const button = screen.getByTestId('urge-button');
    expect(button.className).toContain('t-is-disabled');
    expect(screen.getByTestId('urge-next')).toHaveTextContent('下次可催签');
  });

  it('[AC2] 25 小时前催签过时按钮恢复可用', async () => {
    const user = userEvent.setup();
    const onUrge = vi.fn();
    const contract = fixture({
      status: 'signing',
      lastUrgedAt: iso(-25 * HOUR),
      signDeadline: iso(10 * HOUR),
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={onUrge} />);
    const button = screen.getByTestId('urge-button');
    expect(button.tagName).toBe('BUTTON');
    expect(screen.queryByTestId('urge-next')).not.toBeInTheDocument();
    await user.click(button);
    expect(onUrge).toHaveBeenCalledTimes(1);
  });

  it('[SIGN] 从未催签时按钮可用并提示可发起催签', () => {
    const contract = fixture({
      status: 'signing',
      lastUrgedAt: null,
      signDeadline: iso(6 * HOUR),
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    expect(screen.getByTestId('urge-button').tagName).toBe('BUTTON');
    expect(screen.getByText(/尚未催签/)).toBeInTheDocument();
  });

  it('[SIGN] 三个签署方各显示状态与时间', () => {
    const contract = fixture({
      status: 'signing',
      signDeadline: iso(10 * HOUR),
      lastUrgedAt: null,
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    expect(screen.getByText('云栖共创科技有限公司')).toBeInTheDocument();
    expect(screen.getByText('会员空间招商中心')).toBeInTheDocument();
    expect(screen.getByText('汇诚企业服务有限公司')).toBeInTheDocument();
    expect(screen.getAllByText('待签署')).toHaveLength(2);
    expect(screen.getByText('已签署')).toBeInTheDocument();
  });

  it('[SIGN] 截止倒计时按剩余时间显示', () => {
    const contract = fixture({
      status: 'signing',
      signDeadline: iso(10 * HOUR),
      lastUrgedAt: null,
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    expect(screen.getByTestId('sign-countdown')).toHaveTextContent('距截止 10:00:00');
  });

  it('[SIGN] 超过截止时间时显示已超时', () => {
    const contract = fixture({
      status: 'signing',
      signDeadline: iso(-1 * HOUR),
      lastUrgedAt: null,
    });
    render(<SignProgress contract={contract} now={NOW} onUrge={vi.fn()} />);
    expect(screen.getByTestId('sign-countdown')).toHaveTextContent('已超过截止时间');
  });
});

describe('倒计时时钟', () => {
  function ClockProbe() {
    const now = useNow();
    return <span data-testid="clock">{String(now.getTime())}</span>;
  }

  it('[SIGN] useNow 每秒刷新驱动倒计时递减', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<ClockProbe />);
    expect(screen.getByTestId('clock')).toHaveTextContent(String(NOW.getTime()));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('clock')).toHaveTextContent(String(NOW.getTime() + 3000));
  });
});