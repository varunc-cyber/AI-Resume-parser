import test from 'node:test';
import assert from 'node:assert/strict';
import { GeminiService } from '../service/geminiService.js';

test('local mode validates evidence and never retries via cloud', async t => {
  const previous = process.env.OLLAMA_MODEL;
  process.env.OLLAMA_MODEL = 'test-local';
  t.after(() => {
    if (previous === undefined) delete process.env.OLLAMA_MODEL;
    else process.env.OLLAMA_MODEL = previous;
  });
  let result = { links: [{ requirement: 0, evidence: 0, relation: 'supports' }] };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(url);
    assert.equal(JSON.parse(options.body).model, 'test-local');
    assert.equal(options.redirect, 'error');
    return Response.json({ done: true, response: JSON.stringify(result) });
  });
  assert.deepEqual(await GeminiService.linkEvidence([], []), result.links);
  result = { links: [{}] };
  await assert.rejects(GeminiService.linkEvidence([], []), { status: 503 });
  await assert.rejects(GeminiService.transcribePdf(Buffer.alloc(0)), { status: 503 });
  assert.deepEqual(requests, Array(2).fill('http://127.0.0.1:11434/api/generate'));
});
