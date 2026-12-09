export type ContractStatus =
  | 'draft'
  | 'signing'
  | 'signed'
  | 'refused'
  | 'expired'
  | 'revoked'
  | 'voided';

export const CONTRACT_STATUSES: ContractStatus[] = [
  'draft',
  'signing',
  'signed',
  'refused',
  'expired',
  'revoked',
  'voided',
];

export type Role = 'consultant' | 'supervisor' | 'center_owner';

export interface Viewer {
  role: Role;
  userId: string;
  name: string;
}

export type SignerState = 'pending' | 'signed' | 'refused';

export interface SignerProgress {
  id: string;
  party: string;
  title: string;
  state: SignerState;
  actedAt: string | null;
}

export type PaymentCycle = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export type AttachmentKind =
  | 'contract_pdf'
  | 'signed_pdf'
  | 'quote_approval'
  | 'external_quote';

export type AttachmentVisibility = 'internal' | 'signing';

export interface ContractAttachment {
  id: string;
  name: string;
  kind: AttachmentKind;
  visibility: AttachmentVisibility;
  sizeKb: number;
  updatedAt: string;
}

export interface ContractSummary {
  id: string;
  contractNo: string;
  companyName: string;
  unitName: string;
  startDate: string;
  endDate: string;
  firstYearAmountFen: number;
  totalAmountFen: number;
  status: ContractStatus;
  ownerId: string;
  ownerName: string;
  signInitiatedAt: string | null;
}

export interface ContractDetail extends ContractSummary {
  signerName: string;
  signerTitle: string;
  seatCount: number;
  paymentCycle: PaymentCycle;
  rentFreeDays: number;
  monthlyRentFen: number;
  depositFen: number;
  quoteNo: string;
  quoteVersion: number;
  signers: SignerProgress[];
  signDeadline: string | null;
  lastUrgedAt: string | null;
  attachments: ContractAttachment[];
  needsManualReview: boolean;
}

export interface ListQuery {
  status?: ContractStatus;
  startMonth?: string;
  keyword?: string;
}

export interface PresignedLink {
  url: string;
  expiresAt: string;
  ttlSeconds: number;
  kind: 'preview' | 'download';
}
