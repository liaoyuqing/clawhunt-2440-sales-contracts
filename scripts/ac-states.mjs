import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const probePath = path.join(appRoot, 'docs', 'checks', 'ui-probe.json');
const logPath = path.join(appRoot, 'docs', 'checks', 'ac-states.log');

function fail(message) {
  console.error(`AC 台账生成失败：${message}`);
  process.exit(1);
}

const probe = JSON.parse(await readFile(probePath, 'utf8'));
const list = probe.listSupervisor;
const listConsultant = probe.listConsultant;
const detail = probe.detailC1001Supervisor;
const consultant = probe.detailC1001Consultant;
const centerOwner = probe.detailC1001CenterOwner;
const draft = probe.detailC1002Supervisor;
const urgeable = probe.detailC1008Supervisor;
if (!list || !detail || !consultant || !centerOwner || !draft || !urgeable || !listConsultant) {
  fail('ui-probe.json 缺少页面探测数据，请先运行 npm run evidence:screenshots');
}

const rows = [];
function row(ac, item, expected, actual, evidence, ok) {
  const matched = ok === undefined ? String(expected) === String(actual) : ok;
  if (!matched) {
    fail(`${ac} ${item} 期望 ${expected} 实测 ${actual}`);
  }
  rows.push([ac, item, expected, actual, evidence]);
}

row(
  'AC1',
  '详情页金额区可编辑控件数量',
  '0',
  detail.editableControlsInCard,
  'evidence/ac1.png;tests/detail.test.tsx',
);
const quoteOk = detail.quoteSource.startsWith('金额来自报价 BJ-2026-0031 第 3 版');
row('AC1', '金额来源标注（报价编号与版本）', '含“金额来自报价 BJ-2026-0031 第 3 版”', detail.quoteSource, 'evidence/ac1.png', quoteOk);
row(
  'AC2',
  '24 小时内已催签时催签按钮状态',
  'disabled',
  detail.urge.disabled ? 'disabled' : 'enabled',
  'tests/sign-progress.test.tsx;evidence/ac2.png',
);
const nextUrgeShown = /24 小时内已催签，下次可催签 \d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(detail.urge.nextUrgeText);
row(
  'AC2',
  '下次可催签时间提示',
  '24 小时内已催签，下次可催签 YYYY-MM-DD HH:mm',
  detail.urge.nextUrgeText,
  'evidence/ac2.png',
  nextUrgeShown,
);
row(
  'AC2',
  '超过 24 小时的合同催签按钮状态',
  'enabled',
  urgeable.urge.disabled ? 'disabled' : 'enabled',
  'tests/sign-progress.test.tsx',
);
const supervisorHasVoid = detail.actionButtons.some((text) => text === '作废');
const consultantHasVoid = consultant.actionButtons.some((text) => text === '作废');
const centerOwnerHasVoid = centerOwner.actionButtons.some((text) => text === '作废');
row('AC3', '顾问视角作废按钮可见', 'false', String(consultantHasVoid), 'evidence/ac3-consultant.png');
row('AC3', '主管视角作废按钮可见', 'true', String(supervisorHasVoid), 'evidence/ac3-supervisor.png');
row('AC3', '会所负责人视角作废按钮可见', 'true', String(centerOwnerHasVoid), 'tests/actions.test.tsx');
const bannerOk =
  detail.banner !== null &&
  detail.banner.backgroundColor === 'rgb(254, 243, 242)' &&
  detail.banner.borderColor === 'rgb(240, 68, 56)';
row('AC4', 'needs_manual_review=true 顶部红色提示条', '1 条，底色 rgb(254,243,242) 边框 rgb(240,68,56)', bannerOk ? '1 条命中' : '未命中', 'evidence/ac4.png;tests/detail.test.tsx', bannerOk);
row('AC4', 'needs_manual_review=false 提示条数量', '0', draft.banner === null ? 0 : 1, 'tests/detail.test.tsx');

const expectedHeaders = ['合同编号', '企业名', '空间单元', '起止日期', '首年金额', '合同总额', '状态', '负责人', '发起签署时间'];
row('LIST', '主管视角列表列数', '9', list.headers.length, 'evidence/list.png');
row('LIST', '主管视角列名顺序', expectedHeaders.join('/'), list.headers.join('/'), 'evidence/list.png');
row('LIST', '顾问视角列表列数（无负责人列）', '8', listConsultant.headers.length, 'evidence/list-consultant.png');
row('LIST', '顾问视角数据范围条数', '4', listConsultant.rowCount, 'evidence/list-consultant.png');
row('LIST', '七种状态标签颜色组合数', '7', list.distinctTagStyles, 'evidence/status-tags.png');
const moneyOk = list.bodyText.includes('583,200.00') && list.bodyText.includes('1,166,400.00');
row('LIST', '金额千分位展示', '583,200.00 与 1,166,400.00', moneyOk ? '583,200.00/1,166,400.00' : '未命中', 'evidence/list.png', moneyOk);
row('DETAIL', '已签约合同详情页状态标签', '已签约', probe.detailC1003Supervisor.statusTag, 'evidence/detail-signed.png');

const wizard = probe.wizardFromDraft;
const afterWizard = probe.detailC1002AfterWizard;
if (!wizard || !afterWizard) {
  fail('ui-probe.json 缺少签署向导探测数据，请先运行 npm run evidence:screenshots');
}
row(
  'WIZARD',
  '草稿态「发起签署」后进入的路由',
  '/sales/contracts/c1002/sign-wizard',
  wizard.pathname,
  'evidence/sign-wizard.png',
);
const placeholderOk =
  wizard.present &&
  wizard.bodyText.includes('签署向导占位画板') &&
  wizard.bodyText.includes('S3-SALES-052') &&
  wizard.bodyText.includes('api.startSigning');
row(
  'WIZARD',
  '占位画板写明后续工单与对接点',
  '含“签署向导占位画板”“S3-SALES-052”“api.startSigning”',
  placeholderOk ? '全部命中' : '缺失',
  'evidence/sign-wizard.png',
  placeholderOk,
);
row(
  'WIZARD',
  '占位页「发送签署邀请」按钮状态',
  'disabled',
  wizard.actionDisabled ? 'disabled' : 'enabled',
  'evidence/sign-wizard.png;tests/sign-wizard.test.tsx',
);
row(
  'WIZARD',
  '返回详情后合同状态（未被直接推进）',
  '草稿',
  afterWizard.statusTag,
  'evidence/sign-wizard.png;tests/sign-wizard.test.tsx',
);
row('DETAIL', '截图张数', '10', probe.screenshots.length, 'evidence/');

const header = 'AC | 状态项 | 期望值 | 实测值 | 证据文件';
const body = rows.map((cells) => cells.join(' | ')).join('\n');
await writeFile(logPath, `${header}\n${body}\n`, 'utf8');
console.log(header);
for (const cells of rows) console.log(cells.join(' | '));
console.log(`rows=${rows.length}`);
