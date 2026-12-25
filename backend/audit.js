import { readFileSync } from 'node:fs';
import { audit } from './service/audit.js';

try {
  const input = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8').replace(/^\uFEFF/, ''));
  console.log(JSON.stringify(audit(input), null, 2));
} catch {
  console.error('Expected JSON with a nonempty required array and optional skills, work and preferred arrays. Use up to 100 nonblank strings per array, each at most 500 characters.');
  process.exitCode = 1;
}
