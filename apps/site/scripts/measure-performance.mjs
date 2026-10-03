import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const baseURL = process.env.QTO_PREVIEW_URL ?? 'http://127.0.0.1:4322';
const settings = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  network: '10 Mbps down / 5 Mbps up / 40 ms latency',
  cpuThrottle: 4,
  runs: 3,
  waitAfterLoadMs: 2500,
};
const browser = await chromium.launch({ channel: 'chrome' });
const runs = [];

for (let index = 0; index < settings.runs; index += 1) {
  const context = await browser.newContext({ viewport: settings.viewport, deviceScaleFactor: settings.deviceScaleFactor });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__qtoMetrics = { lcp: 0, cls: 0, maxLongTask: 0 };
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__qtoMetrics.lcp = entry.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__qtoMetrics.cls += entry.value; }).observe({ type: 'layout-shift', buffered: true });
    try { new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__qtoMetrics.maxLongTask = Math.max(window.__qtoMetrics.maxLongTask, entry.duration); }).observe({ type: 'longtask', buffered: true }); } catch {}
  });
  const session = await context.newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10 * 1024 * 1024 / 8, uploadThroughput: 5 * 1024 * 1024 / 8 });
  await session.send('Emulation.setCPUThrottlingRate', { rate: settings.cpuThrottle });
  await page.goto(`${baseURL}/en/`, { waitUntil: 'load' });
  await page.waitForTimeout(settings.waitAfterLoadMs);
  runs.push(await page.evaluate(() => {
    const resources = performance.getEntriesByType('resource');
    const scripts = resources.filter((entry) => entry.name.includes('.js'));
    return {
      ...window.__qtoMetrics,
      transferBytes: resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
      scriptTransferBytes: scripts.reduce((sum, entry) => sum + (entry.transferSize || 0), 0),
      resourceCount: resources.length,
    };
  }));
  await context.close();
}
await browser.close();

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const summary = {
  medianLcpMs: median(runs.map((run) => run.lcp)),
  medianCls: median(runs.map((run) => run.cls)),
  medianTransferBytes: median(runs.map((run) => run.transferBytes)),
  medianScriptTransferBytes: median(runs.map((run) => run.scriptTransferBytes)),
  medianMaxLongTaskMs: median(runs.map((run) => run.maxLongTask)),
};
const targets = { lcpMs: 2500, cls: 0.1, scriptTransferBytes: 60 * 1024, transferBytes: 1.5 * 1024 * 1024 };
const failures = [];
if (!summary.medianLcpMs || summary.medianLcpMs > targets.lcpMs) failures.push('median LCP exceeds 2.5s');
if (summary.medianCls > targets.cls) failures.push('median CLS exceeds 0.1');
if (summary.medianScriptTransferBytes > targets.scriptTransferBytes) failures.push('initial JS exceeds 60 KiB');
if (summary.medianTransferBytes > targets.transferBytes) failures.push('initial transfer exceeds 1.5 MiB');

const output = fileURLToPath(new URL('../../../test-results/t14-performance.json', import.meta.url));
await writeFile(output, `${JSON.stringify({ date: new Date().toISOString(), browser: 'Google Chrome', baseURL, settings, targets, runs, summary, failures }, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ summary, failures }));
if (failures.length > 0) process.exit(1);
