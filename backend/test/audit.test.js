import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function run(input) {
  return spawnSync(process.execPath, [fileURLToPath(new URL('../audit.js', import.meta.url))],
    { input: JSON.stringify(input), encoding: 'utf8' });
}

for (const [title, input, expected] of [
  ['aliases collapse across priorities', { required: ['JS'], preferred: ['JavaScript'], skills: ['JavaScript'] }, ['matched']],
  ['product supports language', { required: ['SQL'], skills: ['PostgreSQL'] }, ['matched']],
  ['language does not imply product', { required: ['MySQL'], skills: ['SQL'] }, ['missing']],
  ['related service', { required: ['AWS'], skills: ['EC2'] }, ['partial']],
  ['negation', { required: ['Docker'], work: ['Built tools without using Docker'] }, ['missing']],
  ['word boundaries', { required: ['Java', 'JavaScript'], work: ['Built JavaScript tools'] }, ['missing', 'strong']],
]) {
  test(title, () => {
    const result = run(input);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).map(row => row.status), expected);
  });
}

test('reject malformed data without echoing it', () => {
  for (const input of [{ required: [] }, { required: ['SQL'], skills: 'PRIVATE' }, { required: ['SQL'], typo: [] }]) {
    const result = run(input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /PRIVATE/);
  }
});
