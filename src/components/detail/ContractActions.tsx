import { useState } from 'react';
import { Button } from 'tdesign-react';
import type { ContractDetail, Role } from '../../api/types';
import { canVoidContract, VOIDABLE_STATUSES } from '../../lib/roles';
import { ReasonDialog } from './ReasonDialog';

interface ContractActionsProps {
  contract: ContractDetail;
  role: Role;
  /** 草稿态「发起签署」只做路由跳转；状态推进由签署向导（后续工单）在提交时完成。 */
  onOpenSignWizard: (contractId: string) => void;
  onRevoke: (reason: string) => void | Promise<void>;
  onVoid: (reason: string) => void | Promise<void>;
}

type DialogKind = 'revoke' | 'void' | null;

export function ContractActions({
  contract,
  role,
  onOpenSignWizard,
  onRevoke,
  onVoid,
}: ContractActionsProps) {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const canVoid = canVoidContract(role);
  const voidable = canVoid && (VOIDABLE_STATUSES as readonly string[]).includes(contract.status);

  return (
    <div className="detail-actions-bar" data-testid="detail-actions">
      <span className="detail-actions-bar__label">合同操作</span>
      {contract.status === 'draft' ? (
        <Button theme="primary" onClick={() => onOpenSignWizard(contract.id)}>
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
