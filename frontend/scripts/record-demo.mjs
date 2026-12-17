import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { installDemoSpeechShim } from './qa-browser.mjs';

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(frontendRoot, '..');
const output = path.resolve(process.env.WINTERSAFE_DEMO_DIR || path.join(projectRoot, 'demo'));
const baseUrl = process.env.WINTERSAFE_BASE_URL || 'http://127.0.0.1:5173/';
await fs.mkdir(output, { recursive: true });
const tempVideoDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wintersafe-demo-'));
const browser = await chromium.launch({ headless: true });

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    recordVideo: { dir: tempVideoDir, size: { width: 1440, height: 1000 } },
  });
  await installDemoSpeechShim(context);
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.locator('[data-testid="nivara-dock-button"]').waitFor();
  await page.waitForTimeout(1000);
  await page.locator('[data-testid="nivara-dock-button"]').click();
  await page.locator('[data-testid="nivara-overlay"]').waitFor();
  await page.waitForTimeout(900);
  await page.locator('[data-testid="nivara-mic"]').click();
  await page.locator('[data-testid="nivara-consent"]').waitFor();
  await page.waitForTimeout(900);
  await page.locator('[data-testid="consent-allow"]').click();
  await page.locator('[data-testid="nivara-overlay"][data-state="listening"]').waitFor();
  await page.waitForTimeout(1100);
  await page.locator('[data-testid="nivara-mic"]').click();
  await page.locator('[data-testid="nivara-input"]').fill('Will it rain tomorrow in London?');
  await page.locator('[data-testid="nivara-send"]').click();
  await page.locator('[data-testid="nivara-message-assistant"][data-message-kind="answer"] [data-testid="nivara-answer"]').waitFor({ timeout: 45000 });
  await page.locator('[data-testid="nivara-overlay"][data-state="speaking"]').waitFor({ timeout: 6000 });
  await page.waitForTimeout(1600);
  await page.locator('[data-testid="nivara-cancel"]').click();
  await page.locator('[data-testid="language-trigger"]').click();
  await page.locator('[data-testid="language-menu"]').waitFor();
  await page.waitForTimeout(900);
  await page.getByRole('option', { name: /العربية.*Arabic/i }).click();
  await page.waitForTimeout(1400);
  await page.locator('[data-testid="nivara-minimize"]').click();
  await page.waitForTimeout(900);
  const video = page.video();
  await context.close();
  if (pageErrors.length) throw new Error(`Browser page errors: ${pageErrors.join('; ')}`);

  const webmPath = path.join(output, 'wintersafe-ai-demo.webm');
  await fs.copyFile(await video.path(), webmPath);
  console.log(`Recorded silent browser demo: ${webmPath}`);
  console.log('The capture harness mocks speech input/output events; it does not record microphone audio or claim that spoken output was heard.');

  const mp4Path = path.join(output, 'wintersafe-ai-demo.mp4');
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  const conversion = spawnSync(ffmpeg, [
    '-y', '-i', webmPath, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4Path,
  ], { encoding: 'utf8' });
  if (conversion.error || conversion.status !== 0) {
    console.log(`MP4 conversion skipped (${conversion.error?.message || conversion.stderr?.trim() || 'ffmpeg unavailable'}); WebM is available.`);
  } else {
    console.log(`Converted MP4: ${mp4Path}`);
  }
} finally {
  await browser.close();
  await fs.rm(tempVideoDir, { recursive: true, force: true });
}
