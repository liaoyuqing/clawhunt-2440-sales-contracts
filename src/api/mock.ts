import { buildSeed } from './seed';
import type { ContractApi } from './contractApi';
import type {
  ContractDetail,
  ContractSummary,
  ListQuery,
  Viewer,
} from './types';

const LINK_TTL_SECONDS = 300;

let store: ContractDetail[] = buildSeed();

export function resetMockData(now: Date = new Date()): void {
  store = buildSeed(now);
}

export function getMockStore(): ContractDetail[] {
  return store;
}

function find(contractId: string): ContractDetail {
  const found = store.find((item) => item.id === contractId);
  if (!found) {
    throw new Error(`CONTRACT_NOT_FOUND: ${contractId}`);
  }
  return found;
}

function scopeToViewer(items: ContractDetail[], viewer: Viewer): ContractDetail[] {
  // 数据范围由后端负责；顾问仅能看到本人线索下的合同。
  if (viewer.role === 'consultant') {
    return items.filter((item) => item.ownerId === viewer.userId);
  }
  return items;
}

function toSummary(item: ContractDetail): ContractSummary {
  const {
    id,
    contractNo,
    companyName,
    unitName,
    startDate,
    endDate,
    firstYearAmountFen,
    totalAmountFen,
    status,
    ownerId,
    ownerName,
    signInitiatedAt,
  } = item;
  return {
    id,
    contractNo,
    companyName,
    unitName,
    startDate,
    endDate,
    firstYearAmountFen,
    totalAmountFen,
    status,
    ownerId,
    ownerName,
    signInitiatedAt,
  };
}

function assertWritable(viewer: Viewer, action: string): void {
  if (viewer.role === 'consultant' && action === 'void') {
    throw new Error('FORBIDDEN: 顾问无权作废合同');
  }
}

function isoCompact(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function randomSignature(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  let fallback = '';
  while (fallback.length < 32) {
    fallback += Math.floor(Math.random() * 0x100000000)
      .toString(16)
      .padStart(8, '0');
  }
  return fallback.slice(0, 32);
}

export const mockApi: ContractApi = {
  async listContracts(query: ListQuery, viewer: Viewer) {
    let items = scopeToViewer(store, viewer);
    if (query.status) {
      items = items.filter((item) => item.status === query.status);
    }
    if (query.startMonth) {
      items = items.filter((item) => item.startDate.startsWith(query.startMonth as string));
    }
    if (query.keyword) {
      const keyword = query.keyword.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.companyName.toLowerCase().includes(keyword) ||
          item.contractNo.toLowerCase().includes(keyword),
      );
    }
    return { items: items.map(toSummary), total: items.length };
  },

  async listStartMonths(viewer: Viewer) {
    const months = scopeToViewer(store, viewer).map((item) => item.startDate.slice(0, 7));
    return Array.from(new Set(months)).sort();
  },

  async getContract(id: string, viewer: Viewer) {
    const scoped = scopeToViewer(store, viewer).find((item) => item.id === id);
    if (!scoped) {
      return null;
    }
    return JSON.parse(JSON.stringify(scoped)) as ContractDetail;
  },

  async urgeSigner(contractId: string) {
    const contract = find(contractId);
    if (contract.status !== 'signing') {
      throw new Error('INVALID_STATE: 仅签署中的合同可以催签');
    }
    contract.lastUrgedAt = new Date().toISOString();
    return { lastUrgedAt: contract.lastUrgedAt };
  },

  async startSigning(contractId, input) {
    const contract = find(contractId);
    if (contract.status !== 'draft') {
      throw new Error('INVALID_STATE: 仅草稿可以发起签署');
    }
    contract.status = 'signing';
    contract.signInitiatedAt = new Date().toISOString();
    contract.signDeadline = input.deadline;
    contract.lastUrgedAt = null;
  },

  async revokeSigning(contractId, reason) {
    const contract = find(contractId);
    if (contract.status !== 'signing') {
      throw new Error('INVALID_STATE: 仅签署中可以撤销签署');
    }
    if (!reason.trim()) {
      throw new Error('VALIDATION: 撤销原因必填');
    }
    contract.status = 'revoked';
    contract.signDeadline = null;
  },

  async voidContract(contractId, reason, viewer) {
    assertWritable(viewer, 'void');
    const contract = find(contractId);
    if (!reason.trim()) {
      throw new Error('VALIDATION: 作废原因必填');
    }
    contract.status = 'voided';
    contract.signDeadline = null;
  },

  async createAttachmentLink(contractId, attachmentId, kind) {
    const contract = find(contractId);
    const attachment = contract.attachments.find((item) => item.id === attachmentId);
    if (!attachment) {
      throw new Error(`ATTACHMENT_NOT_FOUND: ${attachmentId}`);
    }
    const expiresAt = new Date(Date.now() + LINK_TTL_SECONDS * 1000);
    // 签名每次调用随机生成（32 位十六进制，crypto 不可用时回退 Math.random），
    // 不落库、不可复用或推断；保留 X-Amz-* 参数与 300 秒 TTL 以维持链接契约形状。
    const signature = randomSignature();
    // 仅用于界面展示的 mock 预签名链接：.invalid 是 RFC 6761 保留域，不可解析；
    // 前端只展示文本、从不发起请求，避免真实外泄或混合内容风险。
    const url =
      `https://files.mock.invalid/${contractId}/${attachmentId}.pdf` +
      `?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=${LINK_TTL_SECONDS}` +
      `&X-Amz-Date=${isoCompact(expiresAt)}&X-Amz-Signature=${signature}`;
    return {
      url,
      expiresAt: expiresAt.toISOString(),
      ttlSeconds: LINK_TTL_SECONDS,
      kind,
    };
  },
};
