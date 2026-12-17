import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { installDemoSpeechShim } from './qa-browser.mjs';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(frontendRoot, '..');
const output = path.resolve(process.env.WINTERSAFE_SCREENSHOT_DIR || path.join(projectRoot, 'demo', 'screenshots'));
const baseUrl = process.env.WINTERSAFE_BASE_URL || 'http://127.0.0.1:5173/';
await fs.mkdir(output, { recursive: true });

const browser = await chromium.launch({ headless: true });
const checks = [];
const save = (page, name) => page.screenshot({ path: path.join(output, name), fullPage: false });

try {
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await installDemoSpeechShim(desktopContext);
  const page = await desktopContext.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.locator('[data-testid="nivara-dock"]').waitFor();
  await page.waitForTimeout(900);
  await save(page, '01-home-docked.png');
  checks.push('overview loaded; docked Nivara visible');

  await page.locator('[data-testid="nivara-dock-button"]').click();
  const dialog = page.locator('[data-testid="nivara-overlay"]');
  await dialog.waitFor();
  await page.getByTestId('nivara-conversation').waitFor();
  await save(page, '02-assistant-expanded.png');
  checks.push('assistant expanded into an accessible dialog');

  await page.locator('[data-testid="nivara-mic"]').click();
  await page.locator('[data-testid="nivara-consent"]').waitFor();
  await save(page, '03-microphone-consent.png');
  checks.push('microphone consent shown before listening');

  await page.locator('[data-testid="consent-allow"]').click();
  await page.locator('[data-testid="nivara-overlay"][data-state="listening"]').waitFor();
  await save(page, '04-assistant-listening.png');
  checks.push('listening state reached using a QA-only SpeechRecognition shim');
  await page.locator('[data-testid="nivara-mic"]').click();

  await page.locator('[data-testid="nivara-input"]').fill('Will it rain tomorrow in London?');
  await page.locator('[data-testid="nivara-send"]').click();
  const answer = page.locator('[data-testid="nivara-message-assistant"][data-message-kind="answer"] [data-testid="nivara-answer"]');
  await answer.waitFor({ timeout: 45000 });
  await page.locator('[data-testid="nivara-overlay"][data-state="speaking"]').waitFor({ timeout: 6000 });
  await save(page, '05-assistant-speaking.png');
  checks.push('typed question answered from live forecast/risk flow; speaking UI state captured with a QA-only synthesis shim');

  await page.locator('[data-testid="nivara-cancel"]').click();
  await page.locator('[data-testid="language-trigger"]').click();
  await page.locator('[data-testid="language-menu"]').waitFor();
  assert.equal(await page.getByRole('option').count(), 14, 'expected Auto + 13 authored languages');
  await save(page, '06-language-selection.png');
  await page.getByRole('option', { name: /العربية.*Arabic/i }).click();
  await assert.equal(await dialog.getAttribute('dir'), 'rtl');
  await save(page, '07-arabic-rtl.png');
  checks.push('14 language options visible; Arabic selection sets RTL direction');
  assert.deepEqual(pageErrors, [], 'desktop page should not emit uncaught errors');
  await desktopContext.close();

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await installDemoSpeechShim(mobileContext);
  const mobile = await mobileContext.newPage();
  await mobile.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await mobile.locator('[data-testid="nivara-dock-button"]').click();
  await mobile.locator('[data-testid="nivara-overlay"]').waitFor();
  const dimensions = await mobile.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    animationDuration: getComputedStyle(document.querySelector('.nivara-mascot') || document.body).animationDuration,
  }));
  assert.ok(dimensions.content <= dimensions.viewport, `horizontal overflow on mobile: ${JSON.stringify(dimensions)}`);
  assert.equal(dimensions.reducedMotion, true);
  assert.equal(dimensions.animationDuration, '1e-06s');
  await save(mobile, '08-mobile-expanded.png');
  checks.push('390px mobile layout has no horizontal overflow; reduced-motion preference is honored');
  await mobileContext.close();

  const retryContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const retryPage = await retryContext.newPage();
  let analysisAttempts = 0;
  await retryPage.route('**/api/analyze-risk', async (route) => {
    analysisAttempts += 1;
    if (analysisAttempts === 1) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, error: { message: 'One-time QA failure' } }) });
    } else {
      await route.continue();
    }
  });
  await retryPage.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await retryPage.locator('[data-testid="risk-error"]').waitFor({ timeout: 30000 });
  await save(retryPage, '09-risk-error.png');
  await retryPage.getByRole('button', { name: /retry risk analysis/i }).click();
  await retryPage.locator('[data-testid="risk-summary"]').waitFor({ timeout: 30000 });
  assert.ok(analysisAttempts >= 2);
  checks.push(`risk error shown and retry recovered (analysis requests: ${analysisAttempts})`);
  await retryContext.close();

  const report = {
    capturedAt: new Date().toISOString(),
    browser: 'Playwright Chromium',
    baseUrl,
    note: 'SpeechRecognition, microphone permission and SpeechSynthesis are mocked only in this capture harness to make UI states reproducible. Weather and successful risk retry use the configured local services and public Open-Meteo endpoints.',
    checks,
  };
  await fs.writeFile(path.join(projectRoot, 'demo', 'qa-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Captured screenshots in ${output}`);
  for (const check of checks) console.log(`PASS ${check}`);
} finally {
  await browser.close();
}
