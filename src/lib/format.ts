import type { PaymentCycle } from '../api/types';

const amountFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 金额以「分」存整数，仅在展示时转千分位字符串。 */
export function formatFen(fen: number): string {
  return amountFormatter.format(fen / 100);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(
    date.getHours(),
  )}:${pad2(date.getMinutes())}`;
}

export function formatDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) {
    return '00:00:00';
  }
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return days > 0 ? `${days} 天 ${clock}` : clock;
}

export const PAYMENT_CYCLE_LABEL: Record<PaymentCycle, string> = {
  monthly: '按月付款',
  quarterly: '按季付款',
  semiannual: '半年付',
  annual: '年付',
};
