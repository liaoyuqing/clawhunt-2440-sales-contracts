import type { ContractStatus } from '../api/types';

export interface StatusMeta {
  label: string;
  fg: string;
  bg: string;
  border: string;
}

/** 七种状态各用一种颜色，色值互不相同。 */
export const STATUS_META: Record<ContractStatus, StatusMeta> = {
  draft: { label: '草稿', fg: '#475569', bg: '#e2e8f0', border: '#cbd5e1' },
  signing: { label: '签署中', fg: '#1d4ed8', bg: '#e0eaff', border: '#b2c7ff' },
  signed: { label: '已签约', fg: '#067647', bg: '#d1fadf', border: '#a6e9c3' },
  refused: { label: '已拒签', fg: '#b54708', bg: '#fef0c7', border: '#f7d488' },
  expired: { label: '已过期', fg: '#6d28d9', bg: '#ede9fe', border: '#d3c8fe' },
  revoked: { label: '已撤销', fg: '#b42318', bg: '#fee4e2', border: '#fbc9c5' },
  voided: { label: '已作废', fg: '#334155', bg: '#cbd5e1', border: '#94a3b8' },
};

export function statusLabel(status: ContractStatus): string {
  return STATUS_META[status].label;
}
