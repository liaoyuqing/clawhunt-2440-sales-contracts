import type {
  ContractAttachment,
  ContractDetail,
  ContractStatus,
  PaymentCycle,
  SignerProgress,
  SignerState,
} from './types';

const HOUR = 3_600_000;

interface SeedSpec {
  id: string;
  contractNo: string;
  companyName: string;
  unitName: string;
  seats: number;
  status: ContractStatus;
  ownerId: string;
  ownerName: string;
  startDate: string;
  endDate: string;
  monthlyRentFen: number;
  signerName: string;
  signerTitle: string;
  quoteNo: string;
  quoteVersion: number;
  rentFreeDays: number;
  paymentCycle: PaymentCycle;
  initiatedHoursAgo: number | null;
  deadlineHoursFromNow: number | null;
  urgedHoursAgo: number | null;
  needsManualReview: boolean;
  signerStates: [SignerState, SignerState, SignerState];
}

const PLATFORM_PARTIES = [
  { party: '会员空间招商中心', title: '招商总监 · 陈牧' },
  { party: '汇诚企业服务有限公司', title: '担保方代表 · 罗一舟' },
];

const SPECS: SeedSpec[] = [
  {
    id: 'c1001',
    contractNo: 'HT-2026-0007',
    companyName: '云栖共创科技有限公司',
    unitName: 'A 座 3F · 301-305',
    seats: 12,
    status: 'signing',
    ownerId: 'u-linlan',
    ownerName: '林岚',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    monthlyRentFen: 4_860_000,
    signerName: '张予安',
    signerTitle: '联合创始人',
    quoteNo: 'BJ-2026-0031',
    quoteVersion: 3,
    rentFreeDays: 30,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: 30,
    deadlineHoursFromNow: 20,
    urgedHoursAgo: 3,
    needsManualReview: true,
    signerStates: ['signed', 'pending', 'pending'],
  },
  {
    id: 'c1002',
    contractNo: 'HT-2026-0008',
    companyName: '海岚数智供应链有限公司',
    unitName: 'B 座 5F · 508',
    seats: 8,
    status: 'draft',
    ownerId: 'u-linlan',
    ownerName: '林岚',
    startDate: '2026-02-01',
    endDate: '2027-01-31',
    monthlyRentFen: 3_200_000,
    signerName: '顾云舟',
    signerTitle: '运营负责人',
    quoteNo: 'BJ-2026-0044',
    quoteVersion: 1,
    rentFreeDays: 15,
    paymentCycle: 'monthly',
    initiatedHoursAgo: null,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['pending', 'pending', 'pending'],
  },
  {
    id: 'c1003',
    contractNo: 'HT-2026-0009',
    companyName: '清羽文化传播有限公司',
    unitName: 'A 座 2F · 201',
    seats: 6,
    status: 'signed',
    ownerId: 'u-zhoumu',
    ownerName: '周慕',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    monthlyRentFen: 2_850_000,
    signerName: '叶清和',
    signerTitle: '总经理',
    quoteNo: 'BJ-2026-0025',
    quoteVersion: 2,
    rentFreeDays: 20,
    paymentCycle: 'semiannual',
    initiatedHoursAgo: 240,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'signed', 'signed'],
  },
  {
    id: 'c1004',
    contractNo: 'HT-2026-0010',
    companyName: '衡远精密制造有限公司',
    unitName: 'C 座 1F · 102',
    seats: 20,
    status: 'refused',
    ownerId: 'u-zhoumu',
    ownerName: '周慕',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    monthlyRentFen: 6_120_000,
    signerName: '韩知远',
    signerTitle: '副总经理',
    quoteNo: 'BJ-2026-0038',
    quoteVersion: 2,
    rentFreeDays: 45,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: 96,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'refused', 'pending'],
  },
  {
    id: 'c1005',
    contractNo: 'HT-2026-0011',
    companyName: '拾光教育科技有限公司',
    unitName: 'B 座 4F · 412',
    seats: 10,
    status: 'expired',
    ownerId: 'u-linlan',
    ownerName: '林岚',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    monthlyRentFen: 3_600_000,
    signerName: '沈照',
    signerTitle: '校长',
    quoteNo: 'BJ-2026-0019',
    quoteVersion: 1,
    rentFreeDays: 30,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: 400,
    deadlineHoursFromNow: -48,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'pending', 'pending'],
  },
  {
    id: 'c1006',
    contractNo: 'HT-2026-0012',
    companyName: '沐野生物科技有限公司',
    unitName: 'A 座 6F · 601',
    seats: 16,
    status: 'revoked',
    ownerId: 'u-suche',
    ownerName: '苏澈',
    startDate: '2026-02-01',
    endDate: '2027-12-31',
    monthlyRentFen: 5_200_000,
    signerName: '陆星野',
    signerTitle: '创始人',
    quoteNo: 'BJ-2026-0049',
    quoteVersion: 1,
    rentFreeDays: 30,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: 120,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'pending', 'pending'],
  },
  {
    id: 'c1007',
    contractNo: 'HT-2026-0013',
    companyName: '星屿智能装备有限公司',
    unitName: 'C 座 2F · 205',
    seats: 24,
    status: 'voided',
    ownerId: 'u-suche',
    ownerName: '苏澈',
    startDate: '2026-01-01',
    endDate: '2027-06-30',
    monthlyRentFen: 7_400_000,
    signerName: '方既明',
    signerTitle: '董事长',
    quoteNo: 'BJ-2026-0012',
    quoteVersion: 4,
    rentFreeDays: 60,
    paymentCycle: 'semiannual',
    initiatedHoursAgo: 300,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'signed', 'signed'],
  },
  {
    id: 'c1008',
    contractNo: 'HT-2026-0014',
    companyName: '澜庭设计顾问有限公司',
    unitName: 'B 座 3F · 309',
    seats: 9,
    status: 'signing',
    ownerId: 'u-zhoumu',
    ownerName: '周慕',
    startDate: '2026-03-01',
    endDate: '2027-02-28',
    monthlyRentFen: 4_100_000,
    signerName: '白露',
    signerTitle: '合伙人',
    quoteNo: 'BJ-2026-0051',
    quoteVersion: 2,
    rentFreeDays: 20,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: 50,
    deadlineHoursFromNow: 40,
    urgedHoursAgo: 30,
    needsManualReview: false,
    signerStates: ['signed', 'pending', 'pending'],
  },
  {
    id: 'c1009',
    contractNo: 'HT-2026-0015',
    companyName: '知野农业科技有限公司',
    unitName: 'A 座 1F · 105',
    seats: 5,
    status: 'signed',
    ownerId: 'u-linlan',
    ownerName: '林岚',
    startDate: '2026-03-01',
    endDate: '2027-02-28',
    monthlyRentFen: 1_980_000,
    signerName: '陈畦',
    signerTitle: '总经理',
    quoteNo: 'BJ-2026-0028',
    quoteVersion: 1,
    rentFreeDays: 30,
    paymentCycle: 'monthly',
    initiatedHoursAgo: 500,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['signed', 'signed', 'signed'],
  },
  {
    id: 'c1010',
    contractNo: 'HT-2026-0016',
    companyName: '远舟物流科技有限公司',
    unitName: 'C 座 3F · 310',
    seats: 14,
    status: 'draft',
    ownerId: 'u-zhoumu',
    ownerName: '周慕',
    startDate: '2026-04-01',
    endDate: '2028-03-31',
    monthlyRentFen: 4_650_000,
    signerName: '周行',
    signerTitle: '供应链总监',
    quoteNo: 'BJ-2026-0055',
    quoteVersion: 1,
    rentFreeDays: 30,
    paymentCycle: 'quarterly',
    initiatedHoursAgo: null,
    deadlineHoursFromNow: null,
    urgedHoursAgo: null,
    needsManualReview: false,
    signerStates: ['pending', 'pending', 'pending'],
  },
];

function buildAttachments(spec: SeedSpec): ContractAttachment[] {
  return [
    {
      id: `${spec.id}-att-contract`,
      name: `招商合同 ${spec.contractNo}.pdf`,
      kind: 'contract_pdf',
      visibility: 'signing',
      sizeKb: 842,
      updatedAt: '2026-12-05T10:20:00+08:00',
    },
    {
      id: `${spec.id}-att-signed`,
      name: `已签署合同 ${spec.contractNo}.pdf`,
      kind: 'signed_pdf',
      visibility: 'signing',
      sizeKb: 1265,
      updatedAt: '2026-12-07T16:02:00+08:00',
    },
    {
      id: `${spec.id}-att-approval`,
      name: `报价审批记录 ${spec.quoteNo}.pdf`,
      kind: 'quote_approval',
      visibility: 'internal',
      sizeKb: 310,
      updatedAt: '2026-12-03T09:41:00+08:00',
    },
    {
      id: `${spec.id}-att-quote`,
      name: `对外报价单 ${spec.quoteNo} 第 ${spec.quoteVersion} 版.pdf`,
      kind: 'external_quote',
      visibility: 'signing',
      sizeKb: 268,
      updatedAt: '2026-12-03T09:45:00+08:00',
    },
  ];
}

export function buildSeed(now: Date = new Date()): ContractDetail[] {
  const iso = (offsetMs: number): string => new Date(now.getTime() + offsetMs).toISOString();

  return SPECS.map((spec) => {
    const signers: SignerProgress[] = [
      {
        id: `${spec.id}-signer-1`,
        party: spec.companyName,
        title: `企业签署人 · ${spec.signerTitle}`,
        state: spec.signerStates[0],
        actedAt:
          spec.signerStates[0] === 'pending' || spec.initiatedHoursAgo === null
            ? null
            : iso(-(spec.initiatedHoursAgo - 2) * HOUR),
      },
      {
        id: `${spec.id}-signer-2`,
        party: PLATFORM_PARTIES[0].party,
        title: PLATFORM_PARTIES[0].title,
        state: spec.signerStates[1],
        actedAt:
          spec.signerStates[1] === 'pending' || spec.initiatedHoursAgo === null
            ? null
            : iso(-(spec.initiatedHoursAgo - 6) * HOUR),
      },
      {
        id: `${spec.id}-signer-3`,
        party: PLATFORM_PARTIES[1].party,
        title: PLATFORM_PARTIES[1].title,
        state: spec.signerStates[2],
        actedAt:
          spec.signerStates[2] === 'pending' || spec.initiatedHoursAgo === null
            ? null
            : iso(-(spec.initiatedHoursAgo - 10) * HOUR),
      },
    ];

    return {
      id: spec.id,
      contractNo: spec.contractNo,
      companyName: spec.companyName,
      unitName: spec.unitName,
      seatCount: spec.seats,
      startDate: spec.startDate,
      endDate: spec.endDate,
      monthlyRentFen: spec.monthlyRentFen,
      firstYearAmountFen: spec.monthlyRentFen * 12,
      totalAmountFen: spec.monthlyRentFen * 24,
      depositFen: spec.monthlyRentFen * 2,
      status: spec.status,
      ownerId: spec.ownerId,
      ownerName: spec.ownerName,
      signInitiatedAt:
        spec.initiatedHoursAgo === null ? null : iso(-spec.initiatedHoursAgo * HOUR),
      signerName: spec.signerName,
      signerTitle: spec.signerTitle,
      paymentCycle: spec.paymentCycle,
      rentFreeDays: spec.rentFreeDays,
      quoteNo: spec.quoteNo,
      quoteVersion: spec.quoteVersion,
      signers,
      signDeadline:
        spec.deadlineHoursFromNow === null ? null : iso(spec.deadlineHoursFromNow * HOUR),
      lastUrgedAt: spec.urgedHoursAgo === null ? null : iso(-spec.urgedHoursAgo * HOUR),
      attachments: buildAttachments(spec),
      needsManualReview: spec.needsManualReview,
    };
  });
}
