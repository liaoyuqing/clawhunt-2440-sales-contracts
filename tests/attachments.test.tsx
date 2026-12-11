import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ContractDetailPage } from '../src/pages/ContractDetailPage';

const FIXED_NOW = new Date('2026-12-10T09:00:00+08:00');

async function renderDetailWithAttachments() {
  render(
    <ContractDetailPage id="c1001" role="supervisor" onBack={vi.fn()} now={FIXED_NOW} />,
  );
  return screen.findByTestId('attachments');
}

describe('合同附件', () => {
  it('[ATT] 合同 PDF、已签署 PDF、报价审批记录、对外报价单四类全部渲染', async () => {
    const section = await renderDetailWithAttachments();
    expect(within(section).getByText('招商合同 HT-2026-0007.pdf')).toBeInTheDocument();
    expect(within(section).getByText('已签署合同 HT-2026-0007.pdf')).toBeInTheDocument();
    expect(within(section).getByText('报价审批记录 BJ-2026-0031.pdf')).toBeInTheDocument();
    expect(
      within(section).getByText('对外报价单 BJ-2026-0031 第 3 版.pdf'),
    ).toBeInTheDocument();
    expect(within(section).getAllByText(/^合同 PDF ·/)).toHaveLength(1);
    expect(within(section).getAllByText(/^已签署 PDF ·/)).toHaveLength(1);
    expect(within(section).getAllByText(/^报价审批记录 ·/)).toHaveLength(1);
    expect(within(section).getAllByText(/^对外报价单 ·/)).toHaveLength(1);
  });

  it('[ATT] visibility 分别显示内部归档与签署文件标记', async () => {
    const section = await renderDetailWithAttachments();
    expect(within(section).getAllByText('内部归档')).toHaveLength(1);
    expect(within(section).getAllByText('签署文件')).toHaveLength(3);
  });

  it('[ATT] 点击预览生成 300 秒有效的预签名链接', async () => {
    const user = userEvent.setup();
    const section = await renderDetailWithAttachments();
    await user.click(within(section).getAllByRole('button', { name: '预览' })[0]);
    const url = await screen.findByTestId('presigned-url');
    expect(screen.getByText('在线预览链接')).toBeInTheDocument();
    expect(url.textContent).toContain('X-Amz-Expires=300');
    expect(url.textContent).toContain('X-Amz-Signature=');
    expect(url.textContent).toContain('/c1001/c1001-att-contract.pdf');
    expect(screen.getByText(/300 秒内有效/)).toBeInTheDocument();
  });

  it('[ATT] 预签名链接使用 https 与 RFC 6761 保留域 .invalid（不可解析）', async () => {
    const user = userEvent.setup();
    const section = await renderDetailWithAttachments();
    await user.click(within(section).getAllByRole('button', { name: '预览' })[0]);
    const link = await screen.findByTestId('presigned-url');
    const parsed = new URL((link.textContent ?? '').trim());
    expect(parsed.protocol).toBe('https:');
    expect(parsed.hostname.endsWith('.invalid')).toBe(true);
  });

  it('[ATT] 点击下载生成下载预签名链接', async () => {
    const user = userEvent.setup();
    const section = await renderDetailWithAttachments();
    await user.click(within(section).getAllByRole('button', { name: '下载' })[0]);
    const url = await screen.findByTestId('presigned-url');
    expect(screen.getByText('下载链接')).toBeInTheDocument();
    expect(url.textContent).toContain('c1001-att-contract.pdf');
  });

  it('[ATT] 连续两次预览同一附件得到不同的随机签名', async () => {
    const user = userEvent.setup();
    const section = await renderDetailWithAttachments();
    const firstPreview = within(section).getAllByRole('button', { name: '预览' })[0];
    await user.click(firstPreview);
    const firstLink = (await screen.findByTestId('presigned-url')).textContent ?? '';
    await user.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByTestId('presigned-url')).not.toBeInTheDocument());

    await user.click(within(section).getAllByRole('button', { name: '预览' })[0]);
    const secondLink = (await screen.findByTestId('presigned-url')).textContent ?? '';
    const firstSignature = new URL(firstLink.trim()).searchParams.get('X-Amz-Signature');
    const secondSignature = new URL(secondLink.trim()).searchParams.get('X-Amz-Signature');
    expect(firstSignature).toBeTruthy();
    expect(secondSignature).toBeTruthy();
    expect(firstSignature).not.toBe(secondSignature);
  });

  it('[ATT] 每个附件行都提供预览与下载入口', async () => {
    const section = await renderDetailWithAttachments();
    expect(within(section).getAllByRole('button', { name: '预览' })).toHaveLength(4);
    expect(within(section).getAllByRole('button', { name: '下载' })).toHaveLength(4);
    expect(section.textContent).toContain('内部归档');
  });
});
