import { readFileSync } from 'node:fs';
import { skillMatches } from './service/matching.js';

function entries(input, key, required = false) {
  const values = Object.hasOwn(input, key) ? input[key] : [];
  if (!Array.isArray(values) || (required && !values.length) || values.length > 100 ||
      values.some(value => typeof value !== 'string' || !value.trim() || value.length > 500)) {
    throw new Error('Invalid ' + key + ' array');
  }
  return values.map(value => ({ name: value.trim(), evidence: value.trim() }));
}

try {
  const input = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8').replace(/^\uFEFF/, ''));
  const keys = ['required', 'preferred', 'skills', 'work'];
  if (Object.keys(input).some(key => !keys.includes(key))) throw new Error('Unknown field');
  const resume = { skills: entries(input, 'skills'), projects: entries(input, 'work'), experience: [] };
  const job = {
    mandatorySkills: entries(input, 'required', true),
    preferredSkills: entries(input, 'preferred'),
    otherSkills: [],
  };
  console.log(JSON.stringify(skillMatches(resume, job), null, 2));
} catch {
  console.error('Expected JSON with a nonempty required array and optional skills, work and preferred arrays. Use up to 100 nonblank strings per array, each at most 500 characters.');
  process.exitCode = 1;
}
