import test from 'node:test';
import assert from 'node:assert/strict';
import PDFDocument from 'pdfkit';
import express from 'express';
import { once } from 'node:events';
import { buffer } from 'node:stream/consumers';
import routes from '../routes/index.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { extractResumeTextFromPdf } from '../service/pdfExtractorService.js';

const sample = 'Software developer who designed Java and SQL inventory services and built automated tests.';
async function pdf(text = '') {
  const doc = new PDFDocument({ compress: false });
  const bytes = buffer(doc);
  if (text) doc.text(text);
  doc.end();
  return bytes;
}

function mockGemini(t, replies) {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-only-placeholder';
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  return t.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(replies.shift()) }] } }]
  }));
}

test('selectable text needs no OCR', async () => {
  const result = await extractResumeTextFromPdf(await pdf(sample));
  assert.equal(result.ocrRequired, false);
  assert.match(result.text, /inventory/);
});

test('OCR sends PDF and rejects empty transcription', async t => {
  const calls = mockGemini(t, [{ text: sample }, { text: '' }]);
  const bytes = await pdf();
  const result = await extractResumeTextFromPdf(bytes);
  assert.equal(result.text, sample);
  assert.equal(result.ocrRequired, true);
  const body = JSON.parse(calls.mock.calls[0].arguments[1].body);
  assert.equal(body.contents[0].parts[1].inlineData.data, bytes.toString('base64'));
  assert.equal((await extractResumeTextFromPdf(bytes)).status, 'SCANNED_PDF');
});

test('empty and corrupt documents fail safely', async () => {
  assert.equal((await extractResumeTextFromPdf(Buffer.alloc(0))).status, 'EMPTY_PDF');
  assert.equal((await extractResumeTextFromPdf(Buffer.from('%PDF-corrupt'))).status, 'CORRUPTED_PDF');
});

const candidate = {
  contact: { name: null, email: null, phone: null, github: null, linkedin: null },
  skills: [{ name: 'Java', evidenceType: 'experience', evidence: 'Java and SQL' }],
  experience: [], projects: [], education: [], certifications: [], achievements: []
};

const request = globalThis.fetch;
async function api(t) {
  const app = express();
  app.use(express.json(), routes, errorHandler);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  return async (route, body) => {
    const json = !(body instanceof FormData);
    return request('http://127.0.0.1:' + server.address().port + '/resume/' + route, {
      method: 'POST', headers: json ? {'Content-Type':'application/json'} : {},
      body: json ? JSON.stringify(body) : body
    });
  };
}

function upload(bytes) {
  const form = new FormData();
  form.append('resume', new Blob([bytes], {type:'application/pdf'}), 'resume.pdf');
  return form;
}

test('invalid file signature and short reanalysis are rejected', async t => {
  const post = await api(t);
  assert.equal((await post('compare', upload('invalid'))).status, 400);
  assert.equal((await post('reanalyze', {resumeText:'short'})).status, 400);
  assert.equal((await post('reanalyze', {resumeText:sample,roleId:'custom'})).status, 400);
});

test('upload, model fallback and reanalysis work when storage is offline', async t => {
  const post = await api(t);
  mockGemini(t, [{score:100}, candidate, candidate]);
  const response = await post('compare', upload(await pdf(sample)));
  const {data} = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.score, 0);
  assert.ok(data.scorecard.categories.length);
  assert.equal(data.savedToDb, false);
  const next = await post('reanalyze', {resumeText:data.extractedResumeText, roleId:'backend'});
  assert.ok((await next.json()).data.scorecard);
});

test('model scores cannot substitute for validated profiles', async t => {
  const post = await api(t);
  mockGemini(t, [{score:100}]);
  assert.equal((await post('reanalyze', {resumeText:sample})).status, 502);
});

test('one transient retry recovers after unavailable models', async t=>{
  const calls=mockGemini(t,[{text:sample}]);
  calls.mock.mockImplementationOnce(async()=>Response.json({}, {status:503}),0);
  calls.mock.mockImplementationOnce(async()=>{throw new DOMException('Timed out','TimeoutError');},1);
  const result=await extractResumeTextFromPdf(await pdf());
  assert.equal(result.text,sample);
  assert.equal(calls.mock.callCount(),3);
});
