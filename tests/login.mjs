import { checkAccess } from './accessibility.mjs';
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const before = process.argv.includes('--before');
const server = await preview({ preview: { host: '127.0.0.1', port: 4193 } });
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('victor-theme', 'light'));
  await page.goto(server.resolvedUrls.local[0] + 'login');
  const login = page.getByRole('button', { name: /Google/ });
  await login.waitFor({ timeout: 12000 });
  for (const width of [320, 360, 390, 430, 768, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready);
    if (!before) {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const box = await login.boundingBox();
      assert(box.height >= 48 && box.y + box.height <= 800);
    }
    if ([390, 1280].includes(width))
      await page.screenshot({
        path: 'docs/screens/giris-' + (before ? 'once' : 'sonra') + '-' + width + '.png',
        fullPage: true,
      });
  }
  if (!before) {
    await checkAccess(page, 'giriş');
    await page.getByRole('button', { name: 'CO₂' }).click();
    await page.getByText('Karbondioksit').waitFor();
    await page.getByRole('button', { name: /Koyu/ }).click();
    await page.waitForSelector('html.dark');
    await page.getByRole('button', { name: '3', exact: true }).click();
    await page.getByText(/Doğru, 3 atom/).waitFor();
    await checkAccess(page, 'gece giriş');
    await page.screenshot({ path: 'docs/screens/giris-koyu.png' });
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
