import { useState } from 'react';
import { Button, Dialog } from 'tdesign-react';
import { api } from '../../api/client';
import type {
  AttachmentKind,
  ContractAttachment,
  ContractDetail,
  PresignedLink,
  Viewer,
} from '../../api/types';
import { formatDateTime } from '../../lib/format';

const KIND_LABEL: Record<AttachmentKind, string> = {
  contract_pdf: '合同 PDF',
  signed_pdf: '已签署 PDF',
  quote_approval: '报价审批记录',
  external_quote: '对外报价单',
};

const VISIBILITY_LABEL = {
  internal: '内部归档',
  signing: '签署文件',
} as const;

interface AttachmentListProps {
  contract: ContractDetail;
  viewer: Viewer;
}

export function AttachmentList({ contract, viewer }: AttachmentListProps) {
  const [link, setLink] = useState<PresignedLink | null>(null);
  const [linkName, setLinkName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleLink(attachment: ContractAttachment, kind: 'preview' | 'download') {
    setBusyId(attachment.id);
    try {
      const result = await api.createAttachmentLink(contract.id, attachment.id, kind, viewer);
      setLinkName(attachment.name);
      setLink(result);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel attachment-panel" data-testid="attachments" aria-label="附件">
      <header className="panel__header">
        <h2 className="panel__title">附件</h2>
        <span className="panel__hint">预览与下载均由后端签发短时效预签名链接</span>
      </header>
      <ul className="attachment-list">
        {contract.attachments.map((attachment) => (
          <li className="attachment-row" key={attachment.id}>
            <div className="attachment-row__main">
              <span className="attachment-row__name">{attachment.name}</span>
              <span className="attachment-row__meta">
                {KIND_LABEL[attachment.kind]} · {attachment.sizeKb} KB · 更新于{' '}
                {formatDateTime(attachment.updatedAt)}
              </span>
            </div>
            <span className={`visibility-tag visibility-tag--${attachment.visibility}`}>
              {VISIBILITY_LABEL[attachment.visibility]}
            </span>
            <div className="attachment-row__actions">
              <Button
                theme="primary"
                variant="text"
                size="small"
                loading={busyId === attachment.id}
                onClick={() => handleLink(attachment, 'preview')}
              >
                预览
              </Button>
              <Button
                theme="default"
                variant="text"
                size="small"
                onClick={() => handleLink(attachment, 'download')}
              >
                下载
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog
        visible={Boolean(link)}
        header={link?.kind === 'download' ? '下载链接' : '在线预览链接'}
        width={560}
        destroyOnClose
        footer={
          <Button theme="primary" onClick={() => setLink(null)}>
            关闭
          </Button>
        }
        onClose={() => setLink(null)}
      >
        <p className="dialog-file">{linkName}</p>
        <p className="dialog-note">
          链接 {link?.ttlSeconds ?? 300} 秒内有效，到期时间{' '}
          {link ? formatDateTime(link.expiresAt) : ''}。链接由后端签发，前端不持有对象存储密钥。
        </p>
        <code className="presigned-url" data-testid="presigned-url">
          {link?.url ?? ''}
        </code>
      </Dialog>
    </section>
  );
}
