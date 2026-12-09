import { useState } from 'react';
import { Button, Dialog } from 'tdesign-react';
import type { ContractDetail, Role } from '../../api/types';
import { formatDate } from '../../lib/format';
import { canVoidContract, VOIDABLE_STATUSES } from '../../lib/roles';
import { ReasonDialog } from './ReasonDialog';

interface ContractActionsProps {
  contract: ContractDetail;
  role: Role;
  onStart: (deadline: string, signerCount: number) => void | Promise<void>;
  onRevoke: (reason: string) => void | Promise<void>;
  onVoid: (reason: string) => void | Promise<void>;
}

type DialogKind = 'start' | 'revoke' | 'void' | null;

function defaultDeadline(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(23, 59, 0, 0);
  return date;
}

export function ContractActions({ contract, role, onStart, onRevoke, onVoid }: ContractActionsProps) {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const canVoid = canVoidContract(role);
  const voidable = canVoid && (VOIDABLE_STATUSES as readonly string[]).includes(contract.status);
  const deadline = defaultDeadline();

  return (
    <div className="detail-actions-bar" data-testid="detail-actions">
      <span className="detail-actions-bar__label">合同操作</span>
      {contract.status === 'draft' ? (
        <Button theme="primary" onClick={() => setDialog('start')}>
          发起签署
        </Button>
      ) : null}
      {contract.status === 'signing' ? (
        <Button theme="warning" variant="outline" onClick={() => setDialog('revoke')}>
          撤销签署
        </Button>
      ) : null}
      {voidable ? (
        <Button theme="danger" onClick={() => setDialog('void')}>
          作废
        </Button>
      ) : null}
      {!canVoid ? (
        <span className="detail-actions-bar__hint">
          当前为顾问视角：作废仅主管与会所负责人可执行
        </span>
      ) : null}
      {canVoid && !voidable && contract.status === 'voided' ? (
        <span className="detail-actions-bar__hint">该合同已作废，不可重复操作</span>
      ) : null}

      <Dialog
        visible={dialog === 'start'}
        header="发起签署"
        width={520}
        confirmBtn="发送签署邀请"
        cancelBtn="取消"
        onClose={() => setDialog(null)}
        onConfirm={() => {
          onStart(deadline.toISOString(), contract.signers.length);
          setDialog(null);
        }}
      >
        <p className="dialog-note">
          将向 {contract.signers.length} 位签署方发送签署邀请，截止日期为{' '}
          {formatDate(deadline)} 23:59。
        </p>
        <p className="dialog-note">
          发起后可在签署进度中查看每位签署方的状态与时间，并在 24 小时窗口内催签一次。
        </p>
      </Dialog>

      <ReasonDialog
        visible={dialog === 'revoke'}
        title="撤销签署"
        fieldLabel="撤销原因"
        placeholder="例如：企业调整入驻时间，需重新确认租期"
        confirmText="确认撤销"
        onCancel={() => setDialog(null)}
        onSubmit={(reason) => {
          onRevoke(reason);
          setDialog(null);
        }}
      />

      <ReasonDialog
        visible={dialog === 'void'}
        title="作废合同"
        fieldLabel="作废原因"
        placeholder="例如：重复建单，已由 HT-2026-0018 重新签约"
        confirmText="确认作废"
        secondConfirmText={`作废后合同不可恢复，所有签署方将收到作废通知。确认作废 ${contract.contractNo}？`}
        onCancel={() => setDialog(null)}
        onSubmit={(reason) => {
          onVoid(reason);
          setDialog(null);
        }}
      />
    </div>
  );
}
