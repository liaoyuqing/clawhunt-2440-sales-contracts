import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { ContractDetail, Role } from '../api/types';
import { AttachmentList } from '../components/detail/AttachmentList';
import { BasicInfoCard } from '../components/detail/BasicInfoCard';
import { ContractActions } from '../components/detail/ContractActions';
import { SignProgress } from '../components/detail/SignProgress';
import { ManualReviewBanner } from '../components/ManualReviewBanner';
import { StatusTag } from '../components/StatusTag';
import { formatDateTime } from '../lib/format';
import { viewerForRole } from '../lib/roles';
import { useNow } from '../lib/useNow';

interface ContractDetailPageProps {
  id: string;
  role: Role;
  now?: Date;
  onBack: () => void;
  /** 草稿态「发起签署」的目标：进入签署向导路由，而不是在详情页弹窗里直接改状态。 */
  onOpenSignWizard?: (contractId: string) => void;
}

export function ContractDetailPage({
  id,
  role,
  now: fixedNow,
  onBack,
  onOpenSignWizard,
}: ContractDetailPageProps) {
  const viewer = viewerForRole(role);
  const now = useNow(fixedNow);
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

  const refresh = useCallback(async () => {
    const data = await api.getContract(id, viewer);
    if (data) {
      setContract(data);
      setState('ready');
    } else {
      setContract(null);
      setState('missing');
    }
  }, [id, viewer]);

  useEffect(() => {
    let active = true;
    setState('loading');
    void api.getContract(id, viewer).then((data) => {
      if (!active) return;
      if (data) {
        setContract(data);
        setState('ready');
      } else {
        setContract(null);
        setState('missing');
      }
    });
    return () => {
      active = false;
    };
  }, [id, viewer]);

  if (state === 'loading') {
    return <div className="page-loading">合同加载中…</div>;
  }

  if (state === 'missing' || !contract) {
    return (
      <div className="page-empty">
        <p>合同不存在，或当前视角无权查看该合同。</p>
        <button type="button" className="link-button" onClick={onBack}>
          返回合同列表
        </button>
      </div>
    );
  }

  return (
    <div className="detail-page">
      <button type="button" className="back-link" onClick={onBack}>
        ← 返回合同列表
      </button>

      <div className="detail-top">
        <div className="detail-hero">
          <div className="detail-hero__main">
            <div className="detail-hero__crumb">招商合同 / {contract.contractNo}</div>
            <h1 className="detail-hero__title">{contract.companyName}</h1>
            <div className="detail-hero__meta">
              <span>负责人：{contract.ownerName}</span>
              <span>
                发起签署：
                {contract.signInitiatedAt ? formatDateTime(contract.signInitiatedAt) : '尚未发起'}
              </span>
              <span>空间单元：{contract.unitName}</span>
            </div>
          </div>
          <StatusTag status={contract.status} />
        </div>
        {contract.needsManualReview ? <ManualReviewBanner /> : null}
      </div>

      <ContractActions
        contract={contract}
        role={role}
        onOpenSignWizard={(contractId) => onOpenSignWizard?.(contractId)}
        onRevoke={async (reason) => {
          await api.revokeSigning(contract.id, reason, viewer);
          await refresh();
        }}
        onVoid={async (reason) => {
          await api.voidContract(contract.id, reason, viewer);
          await refresh();
        }}
      />

      <BasicInfoCard contract={contract} />

      <SignProgress
        contract={contract}
        now={now}
        onUrge={async () => {
          await api.urgeSigner(contract.id, viewer);
          await refresh();
        }}
      />

      <AttachmentList contract={contract} viewer={viewer} />
    </div>
  );
}
