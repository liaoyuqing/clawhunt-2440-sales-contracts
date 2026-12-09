import { Tag } from 'tdesign-react';
import type { ContractStatus } from '../api/types';
import { STATUS_META } from '../lib/status';

export function StatusTag({ status }: { status: ContractStatus }) {
  const meta = STATUS_META[status];
  return (
    <Tag
      className={`status-tag status-tag--${status}`}
      variant="light"
      style={{ color: meta.fg, backgroundColor: meta.bg, borderColor: meta.border }}
    >
      {meta.label}
    </Tag>
  );
}
