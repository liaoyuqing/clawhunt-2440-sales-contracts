import type {
  ContractDetail,
  ContractSummary,
  ListQuery,
  PresignedLink,
  Viewer,
} from './types';

/**
 * 前端与后端之间的唯一契约。真实接口就绪后，只替换 src/api/client.ts 中的适配实例，
 * 页面与组件不需要改动。
 */
export interface ContractApi {
  listContracts(
    query: ListQuery,
    viewer: Viewer,
  ): Promise<{ items: ContractSummary[]; total: number }>;
  listStartMonths(viewer: Viewer): Promise<string[]>;
  getContract(id: string, viewer: Viewer): Promise<ContractDetail | null>;
  urgeSigner(contractId: string, viewer: Viewer): Promise<{ lastUrgedAt: string }>;
  startSigning(
    contractId: string,
    input: { deadline: string; signerCount: number },
    viewer: Viewer,
  ): Promise<void>;
  revokeSigning(contractId: string, reason: string, viewer: Viewer): Promise<void>;
  voidContract(contractId: string, reason: string, viewer: Viewer): Promise<void>;
  createAttachmentLink(
    contractId: string,
    attachmentId: string,
    kind: 'preview' | 'download',
    viewer: Viewer,
  ): Promise<PresignedLink>;
}
