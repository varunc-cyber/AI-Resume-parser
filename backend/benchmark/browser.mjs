import assert from 'node:assert/strict';
import { once } from 'node:events';
import { buffer } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import express from 'express';
import PDFDocument from 'pdfkit';
import mongoose from 'mongoose';
import { chromium } from 'playwright-core';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import '../config/env.js';

// A fresh MongoDB instance and disposable browser context keep real history untouched.
const db = await MongoMemoryServer.create({ binary: { version: '7.0.24' } });
let browser, server;
try {
  process.env.MONGODB_URI = db.getUri('test');
  process.env.VERCEL = '1';
  // env is loaded before provisioning the test database.
  const { env } = await import('../config/env.js');
  env.mongoUri = process.env.MONGODB_URI;
  env.nodeEnv = 'production';
  const { default: app } = await import('../server.js');
  const site = express()
    .use(
      express.static(fileURLToPath(new URL('../../frontend/dist/', import.meta.url)), {
        index: 'index.html',
      }),
    )
    .use(app);
  server = site.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  env.allowedOrigins.push(url);
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.setDefaultTimeout(8000);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const screen = async (name) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      name + ' overflow',
    );
    if (process.env.SCREENSHOTS) await page.screenshot({ path: '.temp/' + name + '.png' });
  };
  const analyze = async (path) => {
    const response = page.waitForResponse((r) => r.url().endsWith('/resume/' + path), {
      timeout: 160000,
    });
    await button('Analyze resume').click();
    const r = await response;
    const json = await r.json();
    assert.ok(json.success, json.error);
    assert.equal(json.data.savedToDb, true);
    await page.locator('.report').waitFor();
    assert.equal(await page.locator('.number').innerText(), json.data.score + '/100');
    return json.data;
  };
  await page.goto(url);
  await screen('workspace');
  await button('Analyze resume').click();
  await page.getByRole('alert').waitFor();
  await button('Try a sample resume').click();
  await page.locator('.record').first().click();
  assert.equal(await page.locator('.preset option').count(), 25);
  await page.locator('.preset select').selectOption('java');
  await button('View full job description').click();
  await page.getByText('Java Backend Developer', { exact: true }).last().waitFor();
  await button('Customize description').click();
  assert.match(await page.locator('.column textarea').inputValue(), /Spring Boot/);
  await button('Job description').click();
  const pdf = new PDFDocument();
  const bytes = buffer(pdf);
  pdf.text(
    'Sample Developer\nSoftware Engineer, Sample Labs, 2021-2025\nSkills: Java, Spring Boot, SQL\nBuilt REST APIs with Java and Spring Boot. Reduced latency by 30%.',
  );
  pdf.end();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'developer.pdf', mimeType: 'application/pdf', buffer: await bytes });
  await page
    .locator('.column textarea')
    .fill('Backend developer. Required skills: Java, Spring Boot and SQL. Preferred skill: Kubernetes.');
  const report = await analyze('compare');
  assert.ok(report.missingSkills.some((s) => s.name === 'Kubernetes'));
  assert.equal(report.scorecard.requirements.find((r) => r.name === 'SQL')?.status, 'matched');
  const list = await (await page.request.get(url + '/api/resume/history')).json();
  assert.equal(list.data[0].extractedResumeText, undefined);
  assert.equal(list.data[0].resumeProfile, undefined);
  await screen('report');
  await page.locator('.requirements select').selectOption('missing');
  await page.locator('.requirements summary').first().click();
  await page.locator('.rc-open').click();
  await page.locator('.rc-start button').first().click();
  await page.locator('.rc-answer').waitFor({ timeout: 120000 });
  await screen('assistant');
  await page.keyboard.press('Escape');
  await button('Edit comparison').click();
  await button('Preset role').click();
  await page.locator('.preset select').selectOption('java');
  const second = await analyze('reanalyze');
  assert.deepEqual(second.resumeProfile, report.resumeProfile);
  assert.equal(second.jdProfile.title, 'Java Backend Developer');
  assert.equal(second.jdProfile.responsibilities.length, 3);
  assert.match(second.jdProfile.description, /Spring Boot/);
  await page.getByText('Preset job description', { exact: true }).click();
  await page.reload();
  await page.setViewportSize({ width: 390, height: 844 });
  await button('History').click();
  await page.locator('.record').last().click();
  await page.locator('.report').waitFor();
  await screen('mobile-report');
  await page.locator('.rc-open').click();
  await page.locator('.rc-answer').waitFor();
  await screen('mobile-chat');
  const other = await browser.newContext();
  for (const suffix of ['', '/chat']) {
    assert.equal((await other.request.get(url + '/api/resume/' + report._id + suffix)).status(), 404);
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS: upload, custom analysis, evidence, live chat, role change, history, mobile and owner isolation',
  );
} finally {
  await browser?.close();
  server?.close();
  await mongoose.disconnect();
  await db.stop();
}
