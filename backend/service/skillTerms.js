import { COMMON_SKILLS_DICTIONARY } from '../utils.js';
const aliases = new Map(COMMON_SKILLS_DICTIONARY.map(name => [name.toLowerCase(), name]));
for (const [canonical, variants] of Object.entries({
  React: ['react.js', 'reactjs'], JavaScript: ['js', 'javascript (es6+)'], TypeScript: ['ts'],
  'Node.js': ['nodejs', 'node js'], 'Next.js': ['nextjs'], 'Vue.js': ['vuejs'],
  PostgreSQL: ['postgres'], Kubernetes: ['k8s'], AWS: ['amazon web services'],
  'REST APIs': ['rest api', 'restful api', 'restful apis'],
  'CI/CD Pipelines': ['ci/cd', 'cicd', 'ci/cd pipeline'], 'Express': ['express.js', 'expressjs'],
  'Tailwind CSS': ['tailwindcss', 'tailwind'], GCP: ['google cloud platform', 'google cloud'],
  'C#': ['csharp'], 'C++': ['cpp'], Go: ['golang']
})) {
  for (const variant of variants) aliases.set(variant, canonical);
}

export const normalizeSkill = name => aliases.get(name.trim().toLowerCase()) ?? name.trim();
export function mentionsSkill(source, skill) {
  const canonical = normalizeSkill(skill).toLowerCase();
  if (['javascript', 'typescript'].includes(canonical)) {
    source = source.replace(/\.(?:js|ts)\b/gi, '');
  }
  if (contains(source, skill)) return true;
  for (const [word, name] of aliases) {
    if (name.toLowerCase() === canonical && contains(source, word)) return true;
  }
  return false;
}

export const compact = value => value.replace(/\s+/gu, ' ').trim();
const literal = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function contains(source, value) {
  if (!value) return false;
  const pattern = '(?<![\\p{L}\\p{N}_])' + literal(compact(value)) + '(?![\\p{L}\\p{N}_+#])';
  return new RegExp(pattern, 'iu').test(source);
}
