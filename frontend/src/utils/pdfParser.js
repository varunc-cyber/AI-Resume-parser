import { COMMON_SKILLS_DICTIONARY } from '../data/rolesData';

export const SAMPLE_CUSTOM_JD = `Senior Software Engineer - Full Stack & Cloud
Location: Remote / Hybrid

About the Role:
We are seeking an experienced Full Stack Engineer to lead the architecture of our cloud-native applications and scalable backend APIs.

Requirements & Core Qualifications:
- 5+ years of experience with React, TypeScript, and modern state management.
- Strong proficiency in Node.js, Express, and REST APIs / GraphQL.
- Hands-on experience with PostgreSQL, Redis, and relational database schema design.
- Containerization and orchestration using Docker and Kubernetes.
- Cloud architecture expertise on AWS (ECS, S3, RDS, Lambda).
- Experience with automated testing using Jest, CI/CD pipelines (GitHub Actions), and Git.
- Bonus: Next.js, Microservices, and Tailwind CSS.`;

const SKILL_ALIASES = {
  'node.js': ['node.js', 'nodejs'],
  'next.js': ['next.js', 'nextjs'],
  'vue.js': ['vue.js', 'vuejs'],
  'c#': ['c#', 'csharp', 'c-sharp'],
  'c++': ['c++', 'cpp'],
  '.net': ['.net', 'dotnet', 'asp.net'],
  'rest apis': ['rest apis', 'rest api', 'restful apis', 'restful api', 'rest'],
  'ci/cd pipelines': ['ci/cd pipelines', 'ci/cd', 'cicd', 'continuous integration'],
  'html5 & semantic web': ['html5', 'html'],
  'css3 / modern css': ['css3', 'css'],
  'scikit-learn': ['scikit-learn', 'sklearn'],
  'large language models (llms)': ['large language models', 'llms', 'llm'],
  'rag & vector databases': ['rag', 'retrieval augmented generation', 'vector databases', 'vector db'],
  'prometheus & grafana': ['prometheus', 'grafana'],
  'system design & scalability': ['system design', 'scalability'],
  'web performance optimization': ['web performance', 'core web vitals', 'performance optimization'],
  'web accessibility (wcag)': ['wcag', 'accessibility', 'a11y'],
  'webpack / vite': ['webpack', 'vite'],
  'machine learning fundamentals': ['machine learning', 'ml']
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSkillSearchTerms(skillName) {
  const lower = skillName.toLowerCase().trim();
  const terms = new Set();

  if (SKILL_ALIASES[lower]) {
    SKILL_ALIASES[lower].forEach((alias) => terms.add(alias));
  }

  const parenMatches = lower.match(/\(([^)]+)\)/g) || [];
  parenMatches.forEach((m) => {
    const inner = m.slice(1, -1).trim();
    inner.split(/[\/,]/).forEach((part) => {
      const cleaned = part.trim();
      if (cleaned) terms.add(cleaned);
    });
  });

  const withoutParens = lower.replace(/\([^)]*\)/g, ' ').trim();
  withoutParens.split(/[\/,&]/).forEach((part) => {
    const cleaned = part.trim().replace(/\s+/g, ' ');
    if (cleaned) terms.add(cleaned);
  });

  return Array.from(terms).filter(Boolean);
}

function matchesTermInText(term, text) {
  if (!term || !text) return false;
  const escaped = escapeRegExp(term);
  const regex = new RegExp(
    `(?:^|[\\s,;|/()\\[\\]{}:"'])${escaped}(?=$|[\\s,;|/()\\[\\]{}.:"'!?-])`,
    'i'
  );
  return regex.test(text);
}

function inferLineImportance(line, currentSectionImportance) {
  if (/\b(bonus|nice[- ]to[- ]have|optional|plus|desirable)\b/i.test(line)) {
    return 'Nice-to-Have';
  }
  if (/\b(preferred|recommended|ideal|good to have)\b/i.test(line)) {
    return 'Recommended';
  }
  if (/\b(required|must[- ]have|essential|mandatory|minimum|core)\b/i.test(line)) {
    return 'Critical';
  }
  return currentSectionImportance;
}

export function extractSkillsFromJobDescription(jdText) {
  if (!jdText || typeof jdText !== 'string' || jdText.trim().length === 0) return [];

  const lines = jdText.split(/\r?\n/);
  const extractedMap = new Map();
  let currentSectionImportance = 'Recommended';
  const importanceRank = { Critical: 3, Recommended: 2, 'Nice-to-Have': 1 };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^(bonus|nice[- ]to[- ]have|preferred qualifications|plus)\b[:\-]?/i.test(line)) {
      currentSectionImportance = /\b(bonus|nice[- ]to[- ]have|plus)\b/i.test(line)
        ? 'Nice-to-Have'
        : 'Recommended';
    } else if (/^(requirements|required|qualifications|must have|core skills|what you bring)\b[:\-]?/i.test(line)) {
      currentSectionImportance = 'Critical';
    }

    const lineImportance = inferLineImportance(line, currentSectionImportance);

    for (const skill of COMMON_SKILLS_DICTIONARY) {
      const terms = buildSkillSearchTerms(skill);
      if (terms.some((term) => matchesTermInText(term, line))) {
        const key = skill.toLowerCase();
        const existing = extractedMap.get(key);
        if (!existing || importanceRank[lineImportance] > importanceRank[existing.importance]) {
          extractedMap.set(key, {
            name: skill,
            category: determineSkillCategory(skill),
            importance: lineImportance
          });
        }
      }
    }
  }

  return Array.from(extractedMap.values());
}

function determineSkillCategory(skill) {
  const s = skill.toLowerCase();
  if (['react', 'vue', 'angular', 'next.js', 'html', 'css', 'tailwind', 'redux', 'zustand', 'figma'].some(k => s.includes(k))) return 'Frontend';
  if (['node', 'express', 'python', 'django', 'fastapi', 'java', 'spring', 'go', 'rust', 'c#', 'php', 'rest', 'graphql', 'grpc'].some(k => s.includes(k))) return 'Backend';
  if (['sql', 'postgres', 'mysql', 'mongo', 'redis', 'database'].some(k => s.includes(k))) return 'Database';
  if (['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'terraform', 'ci/cd', 'linux'].some(k => s.includes(k))) return 'DevOps & Cloud';
  if (['pytorch', 'tensor', 'pandas', 'numpy', 'machine learning', 'llm', 'rag', 'langchain'].some(k => s.includes(k))) return 'AI/ML';
  if (['jest', 'cypress', 'playwright', 'testing'].some(k => s.includes(k))) return 'Testing';
  return 'Technical Skill';
}

export function createCustomRoleFromJD(jdText, roleTitle = 'Custom Job Description') {
  const extractedSkills = extractSkillsFromJobDescription(jdText);
  return {
    id: 'custom',
    name: roleTitle,
    category: 'Custom Benchmark',
    level: 'Custom Requirements',
    description: jdText.slice(0, 150) + (jdText.length > 150 ? '...' : ''),
    requiredSkills: extractedSkills
  };
}
