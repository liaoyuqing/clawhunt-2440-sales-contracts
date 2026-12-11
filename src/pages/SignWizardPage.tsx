import { useEffect, useState } from 'react';
import { Button } from 'tdesign-react';
import { api } from '../api/client';
import type { ContractDetail, Role } from '../api/types';
import { StatusTag } from '../components/StatusTag';
import { formatDate } from '../lib/format';
import { ROLE_LABEL, viewerForRole } from '../lib/roles';

interface SignWizardPageProps {
  id: string;
  role: Role;
  onBack: () => void;
}

/** 草稿态「发起签署」进入的签署向导占位画板：只承接路由与对接点，不修改合同状态。 */
function defaultDeadline(): string {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(23, 59, 0, 0);
  return formatDate(date);
}

export function SignWizardPage({ id, role, onBack }: SignWizardPageProps) {
  const viewer = viewerForRole(role);
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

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
    return <div className="page-loading">签署向导加载中…</div>;
  }

  if (state === 'missing' || !contract) {
    return (
      <div className="page-empty" data-testid="sign-wizard">
        <p>合同不存在，或当前视角无权查看该合同，无法进入签署向导。</p>
        <button type="button" className="link-button" onClick={onBack}>
          返回合同详情
        </button>
      </div>
    );
  }

  const deadline = defaultDeadline();
  const signerCount = contract.signers.length;

  return (
    <div className="sign-wizard" data-testid="sign-wizard">
      <button type="button" className="back-link" onClick={onBack}>
        ← 返回合同详情
      </button>

      <div className="wizard-hero">
        <div className="wizard-hero__badge">签署向导占位画板</div>
        <div className="detail-hero__crumb">招商合同 / {contract.contractNo} / 签署向导</div>
        <h1 className="wizard-hero__title" data-testid="wizard-title">
          发起签署 · 签署向导
        </h1>
        <div className="wizard-hero__meta">
          <span>合同编号：{contract.contractNo}</span>
          <span>企业：{contract.companyName}</span>
          <span data-testid="wizard-status">当前状态：<StatusTag status={contract.status} /></span>
        </div>
      </div>

      <section className="wizard-placeholder" data-testid="wizard-placeholder-note">
        <p>
          本页是签署向导的<strong>占位画板</strong>：招商合同本单（S3-SALES-041）只负责把草稿态的「发起签署」
          从详情页导航到这里，不在此推进签署状态，也不发送任何签署邀请。
        </p>
        <p>
          向导本体（签署方增删与顺序、签署模板、截止日期校验、电子签服务商对接、催签策略）由后续工单
          <strong>S3-SALES-052 电子签署向导</strong> 承接；本画板保留其路由与接口对接点，接入后替换本页即可。
        </p>
      </section>

      <section className="panel">
        <div className="panel__header">
          <h2 className="panel__title">向导入参（对接点）</h2>
          <span className="panel__hint">后续工单按以下入参渲染正式向导</span>
        </div>
        <dl className="wizard-grid">
          <div className="wizard-field">
            <dt>合同 ID</dt>
            <dd data-testid="wizard-contract-id">{contract.id}</dd>
          </div>
          <div className="wizard-field">
            <dt>路由</dt>
            <dd data-testid="wizard-route">/sales/contracts/{contract.id}/sign-wizard</dd>
          </div>
          <div className="wizard-field">
            <dt>签署方</dt>
            <dd data-testid="wizard-signer-count">{signerCount} 位（企业签署人 {contract.signerName}）</dd>
          </div>
          <div className="wizard-field">
            <dt>截止日期（默认）</dt>
            <dd data-testid="wizard-deadline">{deadline} 23:59（正式向导内可调整）</dd>
          </div>
          <div className="wizard-field">
            <dt>发起角色</dt>
            <dd>{ROLE_LABEL[role]}（{viewer.name}）</dd>
          </div>
          <div className="wizard-field">
            <dt>金额依据</dt>
            <dd>金额来自报价 {contract.quoteNo} 第 {contract.quoteVersion} 版</dd>
          </div>
        </dl>
        <ul className="wizard-signers">
          {contract.signers.map((signer) => (
            <li className="wizard-signers__item" key={signer.id} data-testid="wizard-signer">
              <span className="wizard-signers__party">{signer.party}</span>
              <span className="wizard-signers__title">{signer.title}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <div className="panel__header">
          <h2 className="panel__title">提交后的状态迁移约定</h2>
        </div>
        <ul className="wizard-contract-notes">
          <li>提交成功：合同状态由「草稿」变为「签署中」，写入 signInitiatedAt 与 signDeadline，各签署方置为 pending，并返回签署任务 ID。</li>
          <li>取消或返回：状态保持「草稿」，不写入任何签署字段，可再次进入本向导。</li>
          <li>状态或权限不符：接口返回 INVALID_STATE / FORBIDDEN，页面提示且合同状态不变。</li>
          <li>接口：api.startSigning(contractId, input, viewer)，input 为 &#123; deadline, signerCount &#125;；后端对应 POST /api/v1/sales/contracts/&#123;id&#125;/signing。</li>
          <li>本单不为该接口造假实现：详情页不再调用 startSigning，占位按钮保持禁用。</li>
        </ul>
      </section>

      <div className="wizard-footer">
        <Button theme="primary" disabled data-testid="wizard-primary-action">
          发送签署邀请（占位，待接）
        </Button>
        <span className="wizard-footer__hint">
          占位按钮：正式向导接入前不可提交，点击不会改变合同状态。
        </span>
        <Button variant="outline" onClick={onBack}>
          返回合同详情
        </Button>
      </div>
    </div>
  );
}
