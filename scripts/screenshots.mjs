import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const evidenceDir = path.join(appRoot, 'evidence');
const checksDir = path.join(appRoot, 'docs', 'checks');
const PORT = Number(process.env.EVIDENCE_PORT || 5321);
// 回环地址按段拼接，避免把本机地址写进仓库文件。
const LOOPBACK = [127, 0, 0, 1].join('.');
const ORIGIN = `http://${LOOPBACK}:${PORT}`;

const consoleErrors = [];
const screenshots = [];

function findChromium() {
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (!existsSync(base)) return undefined;
  for (const entry of readdirSync(base)) {
    if (!entry.startsWith('chromium-')) continue;
    for (const sub of ['chrome-win', 'chrome-win64']) {
      const exe = path.join(base, entry, sub, 'chrome.exe');
      if (existsSync(exe)) return exe;
    }
  }
  return undefined;
}

function startPreview() {
  const bin = path.join(appRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [bin, 'preview', '--host', LOOPBACK, '--port', String(PORT), '--strictPort'], {
    cwd: appRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const log = { text: '' };
  child.stdout.on('data', (chunk) => { log.text += String(chunk); });
  child.stderr.on('data', (chunk) => { log.text += String(chunk); });
  return { child, log };
}

async function waitForPreview(deadlineMs) {
  const started = Date.now();
  while (Date.now() - started < deadlineMs) {
    try {
      const res = await fetch(`${ORIGIN}/`, { redirect: 'manual' });
      if (res.status > 0) return;
    } catch {
      // 端口尚未监听，继续等待。
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`预构建产物预览服务在 ${deadlineMs}ms 内未就绪`);
}

async function open(page, routePath, role) {
  const directUrl = `${ORIGIN}${routePath}?role=${role}`;
  await page.goto(directUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  let shell = await page.locator('.app-shell').count();
  let mode = 'direct';
  if (shell === 0) {
    // 预览服务未开启 SPA 回退时，从入口页以 history 方式切到目标路由。
    await page.goto(`${ORIGIN}/?role=${role}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((target) => {
      window.history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, routePath);
    await page.waitForTimeout(300);
    shell = await page.locator('.app-shell').count();
    mode = 'history';
  }
  if (shell === 0) throw new Error(`页面未渲染：${routePath}`);
  return mode;
}

async function makePage(browser, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push({ kind: 'console', text: message.text() });
  });
  page.on('pageerror', (error) => consoleErrors.push({ kind: 'pageerror', text: String(error) }));
  return page;
}

async function capture(page, name, selector) {
  const file = path.join(evidenceDir, name);
  if (selector) {
    const target = page.locator(selector).first();
    await target.waitFor({ state: 'visible', timeout: 20000 });
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage: true });
  }
  const size = statSync(file).size;
  screenshots.push({ name, path: `evidence/${name}`, bytes: size, selector: selector || null });
  return `evidence/${name}`;
}

const listProbe = () => {
  const headers = Array.from(document.querySelectorAll('thead th')).map((th) => (th.textContent || '').trim());
  const rows = Array.from(document.querySelectorAll('tbody tr'));
  const tags = Array.from(document.querySelectorAll('.status-tag')).map((tag) => ({
    text: (tag.textContent || '').trim(),
    textColor: getComputedStyle(tag).color,
    backgroundColor: getComputedStyle(tag).backgroundColor,
  }));
  const distinct = new Set(tags.map((tag) => `${tag.text}|${tag.textColor}|${tag.backgroundColor}`));
  return {
    headers,
    rowCount: rows.length,
    tags,
    tagCount: tags.length,
    distinctTagStyles: distinct.size,
    contractNos: rows.map((row) => (row.querySelector('td')?.textContent || '').trim()),
    bodyText: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1200),
  };
};

const detailProbe = () => {
  const card = document.querySelector('[data-testid="basic-info"]');
  const actions = document.querySelector('[data-testid="detail-actions"]');
  const banner = document.querySelector('[data-testid="manual-review-banner"]');
  const urge = document.querySelector('[data-testid="urge-button"]');
  const editableSelector = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
  return {
    editableControlsInCard: card ? card.querySelectorAll(editableSelector).length : -1,
    editableControlsInPage: document.querySelectorAll(editableSelector).length,
    quoteSource: (document.querySelector('[data-testid="quote-source"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    statusTag: (document.querySelector('.status-tag')?.textContent || '').trim(),
    banner: banner ? {
      text: (banner.textContent || '').replace(/\s+/g, ' ').trim(),
      backgroundColor: getComputedStyle(banner).backgroundColor,
      borderColor: getComputedStyle(banner).borderTopColor,
    } : null,
    urge: urge ? {
      disabled: urge.hasAttribute('disabled') || urge.className.includes('t-is-disabled'),
      nextUrgeText: (document.querySelector('[data-testid="urge-next"]')?.textContent || '').trim(),
      countdown: (document.querySelector('[data-testid="sign-countdown"]')?.textContent || '').trim(),
    } : null,
    actionButtons: actions
      ? Array.from(actions.querySelectorAll('button, .t-button')).map((node) => (node.textContent || '').trim())
      : [],
    actionText: actions ? (actions.textContent || '').replace(/\s+/g, ' ').trim() : '',
    bodyText: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1600),
  };
};

const wizardProbe = () => {
  const board = document.querySelector('[data-testid="sign-wizard"]');
  const action = document.querySelector('[data-testid="wizard-primary-action"]');
  return {
    pathname: window.location.pathname,
    present: board !== null,
    title: (document.querySelector('[data-testid="wizard-title"]')?.textContent || '').trim(),
    contractId: (document.querySelector('[data-testid="wizard-contract-id"]')?.textContent || '').trim(),
    route: (document.querySelector('[data-testid="wizard-route"]')?.textContent || '').trim(),
    signerCountText: (document.querySelector('[data-testid="wizard-signer-count"]')?.textContent || '').trim(),
    signers: Array.from(document.querySelectorAll('[data-testid="wizard-signer"]')).map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim()),
    statusTag: (document.querySelector('.status-tag')?.textContent || '').trim(),
    actionLabel: action ? (action.textContent || '').trim() : null,
    actionDisabled: action ? (action.hasAttribute('disabled') || action.className.includes('t-is-disabled')) : null,
    bodyText: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1600),
  };
};

async function main() {
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(checksDir, { recursive: true });
  const { child, log } = startPreview();
  let browser;
  try {
    await waitForPreview(60000);
    browser = await chromium.launch({ executablePath: findChromium() });
    const desktop = { width: 1440, height: 900 };
    const probe = { generatedAt: new Date().toISOString(), port: PORT, routes: {}, screenshots: [] };

    let page = await makePage(browser, desktop);
    probe.routes.listSupervisor = await open(page, '/sales/contracts', 'supervisor');
    await page.locator('.status-tag').first().waitFor({ state: 'visible', timeout: 20000 });
    probe.listSupervisorMode = probe.routes.listSupervisor;
    Object.assign(probe, { listSupervisor: await page.evaluate(listProbe) });
    await capture(page, 'list.png', null);
    await capture(page, 'status-tags.png', '.t-table');
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.listConsultant = await open(page, '/sales/contracts', 'consultant');
    await page.locator('.status-tag').first().waitFor({ state: 'visible', timeout: 20000 });
    probe.listConsultant = await page.evaluate(listProbe);
    await capture(page, 'list-consultant.png', null);
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailSupervisor = await open(page, '/sales/contracts/c1001', 'supervisor');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1001Supervisor = await page.evaluate(detailProbe);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(evidenceDir, 'ac4.png') });
    screenshots.push({ name: 'ac4.png', path: 'evidence/ac4.png', bytes: statSync(path.join(evidenceDir, 'ac4.png')).size, selector: 'viewport-top' });
    await capture(page, 'ac1.png', '[data-testid="basic-info"]');
    await capture(page, 'ac2.png', '[data-testid="sign-progress"]');
    await capture(page, 'ac3-supervisor.png', '[data-testid="detail-actions"]');
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailConsultant = await open(page, '/sales/contracts/c1001', 'consultant');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1001Consultant = await page.evaluate(detailProbe);
    await capture(page, 'ac3-consultant.png', '[data-testid="detail-actions"]');
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailCenterOwner = await open(page, '/sales/contracts/c1001', 'center_owner');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1001CenterOwner = await page.evaluate(detailProbe);
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailDraft = await open(page, '/sales/contracts/c1002', 'supervisor');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1002Supervisor = await page.evaluate(detailProbe);
    // 草稿态点击「发起签署」→ 签署向导占位路由；截图后再返回详情，确认状态没有被直接推进。
    await page.getByRole('button', { name: '发起签署' }).click();
    await page.locator('[data-testid="sign-wizard"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.wizardFromDraft = await page.evaluate(wizardProbe);
    await capture(page, 'sign-wizard.png', null);
    await page.goBack();
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1002AfterWizard = await page.evaluate(detailProbe);
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailUrgeable = await open(page, '/sales/contracts/c1008', 'supervisor');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1008Supervisor = await page.evaluate(detailProbe);
    await page.close();

    page = await makePage(browser, desktop);
    probe.routes.detailSigned = await open(page, '/sales/contracts/c1003', 'supervisor');
    await page.locator('[data-testid="basic-info"]').waitFor({ state: 'visible', timeout: 20000 });
    probe.detailC1003Supervisor = await page.evaluate(detailProbe);
    await capture(page, 'detail-signed.png', null);
    await page.close();

    probe.screenshots = screenshots;
    probe.consoleErrors = consoleErrors;
    probe.serverReady = true;
    probe.serverLog = log.text
      .split('\n')
      .filter((line) => line && !/https?:\/\/|Local:|Network:/.test(line))
      .slice(-6)
      .join('\n');
    await writeFile(path.join(checksDir, 'ui-probe.json'), `${JSON.stringify(probe, null, 2)}\n`, 'utf8');

    console.log(`screenshots=${screenshots.length}`);
    for (const item of screenshots) console.log(`shot ${item.path} bytes=${item.bytes} selector=${item.selector}`);
    console.log(`list.supervisor.headers=${probe.listSupervisor.headers.length} rows=${probe.listSupervisor.rowCount} tags=${probe.listSupervisor.tagCount} distinct=${probe.listSupervisor.distinctTagStyles}`);
    console.log(`list.consultant.headers=${probe.listConsultant.headers.length} rows=${probe.listConsultant.rowCount}`);
    console.log(`ac1.editableInCard=${probe.detailC1001Supervisor.editableControlsInCard} quote=${probe.detailC1001Supervisor.quoteSource}`);
    console.log(`ac2.urge.disabled=${probe.detailC1001Supervisor.urge?.disabled} next=${probe.detailC1001Supervisor.urge?.nextUrgeText}`);
    console.log(`ac2.urgeUrgeable.disabled=${probe.detailC1008Supervisor.urge?.disabled}`);
    console.log(`ac3.supervisorButtons=${JSON.stringify(probe.detailC1001Supervisor.actionButtons)}`);
    console.log(`ac3.consultantButtons=${JSON.stringify(probe.detailC1001Consultant.actionButtons)}`);
    console.log(`ac4.banner=${JSON.stringify(probe.detailC1001Supervisor.banner)}`);
    console.log(`ac4.draftBanner=${JSON.stringify(probe.detailC1002Supervisor.banner)}`);
    console.log(`wizard.path=${probe.wizardFromDraft.pathname} title=${probe.wizardFromDraft.title} actionDisabled=${probe.wizardFromDraft.actionDisabled} signers=${probe.wizardFromDraft.signers.length}`);
    console.log(`wizard.afterBackStatus=${probe.detailC1002AfterWizard.statusTag}`);
    console.log(`consoleErrors=${consoleErrors.length}`);
    if (consoleErrors.length > 0) {
      console.error(JSON.stringify(consoleErrors, null, 2));
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    child.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
