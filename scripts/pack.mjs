import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const stage = mkdtempSync(join(tmpdir(), 'resumelens-'));
const pkg = join(stage, 'package');
mkdirSync(join(pkg, 'service'), { recursive: true });
for (const name of ['utils.js', 'service/audit.js', 'service/skillTerms.js', 'service/matching.js']) {
  copyFileSync(join('backend', name), join(pkg, name));
}
copyFileSync('LICENSE', join(pkg, 'LICENSE'));
copyFileSync('docs/matcher.md', join(pkg, 'README.md'));
writeFileSync(join(pkg, 'audit.js'), '#!/usr/bin/env node\n' + readFileSync('backend/audit.js', 'utf8'), { mode: 0o755 });
writeFileSync(join(pkg, 'package.json'), JSON.stringify({
  name: 'resumelens-matcher', version: '1.1.0', license: 'MIT', type: 'module',
  description: 'Explainable skill matching for structured resumes and job requirements',
  repository: 'github:varunc-cyber/AI-Resume-parser',
  exports: './service/audit.js', bin: { 'resumelens-audit': './audit.js' },
  engines: { node: '>=24' }
}, null, 2));
const npm = (cwd, ...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' });
const tar = JSON.parse(npm(pkg, 'pack', '--json'))[0].filename;
writeFileSync(join(stage, 'package.json'), '{"private":true}');
npm(stage, 'install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './package/' + tar);
writeFileSync(join(stage, 'verify.mjs'), "export { audit } from 'resumelens-matcher';");
const { audit } = await import(pathToFileURL(join(stage, 'verify.mjs')));
assert.equal(audit({ required: ['SQL'], skills: ['SQLite'] })[0].status, 'matched');
copyFileSync(join(pkg, tar), resolve(tar));
console.log('Verified offline installation of ' + tar);
