import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import express from 'express';

const { zipSync, strToU8 } = createRequire(new URL('../../frontend/package.json', import.meta.url))('fflate');
const site = express().use(express.static(fileURLToPath(new URL('../../frontend/dist/', import.meta.url))));
const server = site.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(6000);
  const requests = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/**', route => {
    const req = route.request();
    if (req.method() === 'POST') requests.push(req.postDataJSON());
    return route.fulfill({ json: { data: [{ id: 'fullstack', name: 'Test' }], error: 'Test complete' },
      status: req.method() === 'POST' ? 400 : 200 });
  });
  await page.goto(process.env.TEST_SITE || 'http://127.0.0.1:' + server.address().port, { waitUntil: 'networkidle' });
  const button = name => page.getByRole('button', { name, exact: true });
  const traffic = [];
  const track = request => traffic.push(request.url());
  page.on('request', track);
  const trigger = button('Check skills without uploading');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await button('Load example').click();
  await button('Check skills').click();
  await page.getByText('4 skills reviewed').waitFor();
  assert.deepEqual(await page.locator('.local-check article span').allTextContents(),
    ['Required · strong', 'Required · matched', 'Required · partial', 'Preferred · missing']);
  assert.ok(await page.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'detached' });
  assert.ok(await trigger.evaluate(el => el === document.activeElement), 'Escape restores trigger focus');
  await trigger.click();
  assert.equal(await page.getByLabel('Required skills', { exact: true }).inputValue(), '');
  await button('Close').click();
  await page.locator('dialog').waitFor({ state: 'detached' });
  assert.ok(await trigger.evaluate(el => el === document.activeElement), 'Close restores trigger focus');
  assert.deepEqual(traffic, []);
  page.off('request', track);
  const text = 'Built JavaScript tools and tested services using Docker and PostgreSQL.';
  const docx = zipSync({ 'word/document.xml': strToU8(
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>' +
    text + '</w:t></w:r></w:p></w:body></w:document>') });
  await page.locator('.column textarea').fill('Looking for a developer with Docker skills.');
  for (const [name, buffer] of [['bad.docx', Buffer.from('bad')], ['test.docx', Buffer.from(docx)], ['test.txt', Buffer.from(text)]]) {
    await page.locator('input[type=file]').setInputFiles({ name, buffer, mimeType: 'application/octet-stream' });
    await button('Analyze resume').click();
    await page.getByText(name === 'bad.docx' ? /Cannot read this file/ : /Test complete/).waitFor();
  }
  assert.deepEqual(requests.map(r => [r.fileName, r.resumeText]), [['test.docx', text], ['test.txt', text]]);
  assert.deepEqual(errors, []);
  console.log('Private mode, mobile layout, DOCX, TXT and invalid document checks passed.');
} finally {
  await browser?.close();
  server.close();
}
