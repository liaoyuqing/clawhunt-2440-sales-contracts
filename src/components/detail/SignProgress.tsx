import { Button, Tag } from 'tdesign-react';
import type { ContractDetail, SignerState } from '../../api/types';
import { formatCountdown, formatDateTime } from '../../lib/format';
import { getUrgeState } from '../../lib/urge';

const SIGNER_STATE_LABEL: Record<SignerState, string> = {
  pending: '待签署',
  signed: '已签署',
  refused: '已拒签',
};

const SIGNER_STATE_THEME: Record<SignerState, 'default' | 'success' | 'danger'> = {
  pending: 'default',
  signed: 'success',
  refused: 'danger',
};

interface SignProgressProps {
  contract: ContractDetail;
  now: Date;
  onUrge: () => void;
}

export function SignProgress({ contract, now, onUrge }: SignProgressProps) {
  const isSigning = contract.status === 'signing';
  const deadline = contract.signDeadline ? new Date(contract.signDeadline) : null;
  const remainingMs = deadline ? deadline.getTime() - now.getTime() : 0;
  const urgeState = getUrgeState(contract.lastUrgedAt, now);

  return (
    <section className="panel sign-panel" data-testid="sign-progress" aria-label="签署进度">
      <header className="panel__header">
        <h2 className="panel__title">签署进度</h2>
        <span className="panel__hint">{`${contract.signers.length} 个签署方`}</span>
      </header>
      <ol className="signer-steps">
        {contract.signers.map((signer, index) => (
          <li className={`signer-step signer-step--${signer.state}`} key={signer.id}>
            <span className="signer-step__index">{index + 1}</span>
            <div className="signer-step__body">
              <div className="signer-step__line">
                <span className="signer-step__party">{signer.party}</span>
                <Tag size="small" theme={SIGNER_STATE_THEME[signer.state]} variant="light">
                  {SIGNER_STATE_LABEL[signer.state]}
                </Tag>
              </div>
              <div className="signer-step__meta">
                <span>{signer.title}</span>
                <span>{signer.actedAt ? formatDateTime(signer.actedAt) : '等待签署'}</span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {isSigning ? (
        <div className="sign-meta">
          <div className="sign-meta__row">
            <span className="sign-meta__label">签署截止</span>
            <span className="sign-meta__value">
              {deadline ? formatDateTime(deadline) : '未设置'}
            </span>
            <span className="sign-meta__countdown" data-testid="sign-countdown">
              {remainingMs > 0 ? `距截止 ${formatCountdown(remainingMs)}` : '已超过截止时间'}
            </span>
          </div>
          <div className="sign-meta__actions">
            <Button
              theme="primary"
              variant="outline"
              size="small"
              data-testid="urge-button"
              disabled={!urgeState.canUrge}
              onClick={onUrge}
            >
              催签
            </Button>
            {urgeState.canUrge ? (
              <span className="sign-meta__hint">
                {contract.lastUrgedAt
                  ? `上次催签 ${formatDateTime(contract.lastUrgedAt)}，已超过 24 小时，可再次催签`
                  : '尚未催签，可发起催签提醒'}</span>
            ) : (
              <span className="sign-meta__hint sign-meta__hint--warning" data-testid="urge-next">
                {`24 小时内已催签，下次可催签 ${formatDateTime(urgeState.nextUrgeAt as Date)}`}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="sign-meta__hint">当前状态为「{contract.status === 'draft' ? '草稿' : '非签署中'}」，签署进度仅供查看。</p>
      )}
    </section>
  );
}
