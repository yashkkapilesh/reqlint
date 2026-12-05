// Renders scripts/icon.svg to icon.png (128x128) with a headless browser.
// Needs Playwright with Chromium installed (dev only; not a runtime dependency):
//   node scripts/render-icon.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ext = path.join(__dirname, '..');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('render-icon: Playwright is not installed. Run "npm i -g playwright && npx playwright install chromium".');
  process.exit(1);
}

(async () => {
  const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 128, height: 128 } });
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  await page.screenshot({ path: path.join(ext, 'icon.png'), omitBackground: true, clip: { x: 0, y: 0, width: 128, height: 128 } });
  await browser.close();
  console.log('Wrote icon.png');
})();
