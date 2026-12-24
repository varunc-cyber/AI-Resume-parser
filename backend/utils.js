/**
 * Standard industry skills dictionary for ATS matching
 */
export const COMMON_SKILLS_DICTIONARY = [
  'React', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'Next.js', 'Vue.js', 'Angular',
  'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'Go', 'Golang', 'Rust', 'C++',
  'C#', '.NET', 'PHP', 'Laravel', 'Ruby', 'Rails', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
  'Redis', 'GraphQL', 'REST APIs', 'gRPC', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
  'Terraform', 'CI/CD Pipelines', 'GitHub Actions', 'Git', 'Linux', 'Jest', 'Cypress',
  'Playwright', 'HTML5 & Semantic Web', 'CSS3 / Modern CSS', 'Tailwind CSS', 'Redux', 'Zustand',
  'PyTorch', 'TensorFlow', 'Scikit-Learn', 'Pandas', 'NumPy', 'Machine Learning Fundamentals',
  'Large Language Models (LLMs)', 'RAG & Vector Databases', 'LangChain', 'OpenAI API', 'Microservices',
  'System Design & Scalability', 'Prometheus & Grafana', 'Kafka', 'RabbitMQ', 'Web Performance Optimization',
  'Responsive Design', 'Web Accessibility (WCAG)', 'Figma to Code', 'Webpack / Vite', 'Prisma', 'Supabase'
];

/**
 * Known aliases for accurate skill matching across formatting variations
 */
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

/**
 * Standard pre-configured target roles
 */
export const DEFAULT_ROLES = {
  fullstack: {
    name: 'Full Stack Engineer',
    skills: [
      { name: 'React', category: 'Frontend', importance: 'Critical' },
      { name: 'TypeScript', category: 'Frontend', importance: 'Critical' },
      { name: 'Node.js', category: 'Backend', importance: 'Critical' },
      { name: 'PostgreSQL', category: 'Database', importance: 'Critical' },
      { name: 'Docker', category: 'DevOps', importance: 'Critical' },
      { name: 'REST APIs', category: 'Backend', importance: 'Critical' },
      { name: 'Git', category: 'Tools', importance: 'Critical' },
      { name: 'Next.js', category: 'Frontend', importance: 'Recommended' },
      { name: 'GraphQL', category: 'Backend', importance: 'Recommended' },
      { name: 'Redis', category: 'Database', importance: 'Recommended' },
      { name: 'AWS', category: 'Cloud', importance: 'Recommended' },
      { name: 'CI/CD Pipelines', category: 'DevOps', importance: 'Recommended' },
      { name: 'Jest / Unit Testing', category: 'Testing', importance: 'Nice-to-Have' },
      { name: 'Tailwind CSS', category: 'Frontend', importance: 'Nice-to-Have' }
    ]
  },
  frontend: {
    name: 'Frontend React Specialist',
    skills: [
      { name: 'React', category: 'Frontend', importance: 'Critical' },
      { name: 'JavaScript (ES6+)', category: 'Frontend', importance: 'Critical' },
      { name: 'TypeScript', category: 'Frontend', importance: 'Critical' },
      { name: 'HTML5 & Semantic Web', category: 'Frontend', importance: 'Critical' },
      { name: 'CSS3 / Modern CSS', category: 'Frontend', importance: 'Critical' },
      { name: 'State Management (Redux/Zustand)', category: 'Frontend', importance: 'Critical' },
      { name: 'Responsive Design', category: 'UI/UX', importance: 'Critical' },
      { name: 'Next.js', category: 'Frontend', importance: 'Recommended' },
      { name: 'Tailwind CSS', category: 'Styling', importance: 'Recommended' },
      { name: 'Testing (Jest/Cypress/Playwright)', category: 'Testing', importance: 'Recommended' },
      { name: 'REST & GraphQL APIs', category: 'Integration', importance: 'Recommended' },
      { name: 'Git & GitHub Workflow', category: 'Tools', importance: 'Recommended' }
    ]
  },
  backend: {
    name: 'Backend & Cloud Engineer',
    skills: [
      { name: 'Python', category: 'Language', importance: 'Critical' },
      { name: 'Node.js', category: 'Language', importance: 'Critical' },
      { name: 'PostgreSQL', category: 'Database', importance: 'Critical' },
      { name: 'Docker', category: 'DevOps', importance: 'Critical' },
      { name: 'Kubernetes', category: 'DevOps', importance: 'Critical' },
      { name: 'AWS / Cloud', category: 'Cloud', importance: 'Critical' },
      { name: 'REST APIs', category: 'Architecture', importance: 'Critical' },
      { name: 'Redis', category: 'Caching', importance: 'Recommended' },
      { name: 'Kafka', category: 'Messaging', importance: 'Recommended' },
      { name: 'CI/CD Pipelines', category: 'DevOps', importance: 'Recommended' }
    ]
  },
  aiml: {
    name: 'AI & Machine Learning Engineer',
    skills: [
      { name: 'Python', category: 'Language', importance: 'Critical' },
      { name: 'PyTorch', category: 'Framework', importance: 'Critical' },
      { name: 'Machine Learning Fundamentals', category: 'Core', importance: 'Critical' },
      { name: 'Pandas & NumPy', category: 'Data', importance: 'Critical' },
      { name: 'Large Language Models (LLMs)', category: 'GenAI', importance: 'Critical' },
      { name: 'FastAPI', category: 'Backend', importance: 'Recommended' },
      { name: 'Docker', category: 'DevOps', importance: 'Recommended' }
    ]
  },
  devops: {
    name: 'DevOps & SRE Specialist',
    skills: [
      { name: 'Kubernetes', category: 'Orchestration', importance: 'Critical' },
      { name: 'Docker', category: 'Containers', importance: 'Critical' },
      { name: 'Terraform', category: 'IaC', importance: 'Critical' },
      { name: 'AWS', category: 'Cloud', importance: 'Critical' },
      { name: 'CI/CD Pipelines', category: 'Automation', importance: 'Critical' },
      { name: 'Linux', category: 'OS', importance: 'Critical' },
      { name: 'Prometheus & Grafana', category: 'Monitoring', importance: 'Recommended' }
    ]
  }
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds normalized search terms for a skill name while preserving
 * meaningful symbols like #, +, and . (e.g. C#, C++, .NET, Node.js).
 */
export function buildSkillSearchTerms(skillName) {
  const lower = skillName.toLowerCase().trim();
  const terms = new Set();

  if (SKILL_ALIASES[lower]) {
    SKILL_ALIASES[lower].forEach((alias) => terms.add(alias));
  }

  // Extract parenthetical content as separate candidate terms
  const parenMatches = lower.match(/\(([^)]+)\)/g) || [];
  parenMatches.forEach((m) => {
    const inner = m.slice(1, -1).trim();
    inner.split(/[\/,]/).forEach((part) => {
      const cleaned = part.trim();
      if (cleaned) terms.add(cleaned);
    });
  });

  // Base parts without parentheticals
  const withoutParens = lower.replace(/\([^)]*\)/g, ' ').trim();
  withoutParens.split(/[\/,&]/).forEach((part) => {
    const cleaned = part.trim().replace(/\s+/g, ' ');
    if (cleaned) terms.add(cleaned);
  });

  return Array.from(terms).filter(Boolean);
}

/**
 * Checks whether a term appears in text with proper token boundaries
 * that respect symbols like #, +, and .
 */
export function matchesTermInText(term, text) {
  if (!term || !text) return false;
  const escaped = escapeRegExp(term);
  const regex = new RegExp(
    `(?:^|[\\s,;|/()\\[\\]{}:"'])${escaped}(?=$|[\\s,;|/()\\[\\]{}.:"'!?-])`,
    'i'
  );
  return regex.test(text);
}

export function matchesSkillInText(skillName, text) {
  const terms = buildSkillSearchTerms(skillName);
  return terms.some((term) => matchesTermInText(term, text));
}

/**
 * Determines per-skill importance based on local line and section context
 * rather than scanning the entire JD globally.
 */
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

/**
 * Extracts required skills from a job description text with per-line/section importance.
 */
export function extractSkillsFromJobDescription(jdText) {
  if (!jdText || typeof jdText !== 'string' || jdText.trim().length === 0) {
    return [];
  }

  const lines = jdText.split(/\r?\n/);
  const extractedMap = new Map();
  let currentSectionImportance = 'Recommended';

  const importanceRank = { Critical: 3, Recommended: 2, 'Nice-to-Have': 1 };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Detect section headers
    if (/^(bonus|nice[- ]to[- ]have|preferred qualifications|plus)\b[:\-]?/i.test(line)) {
      currentSectionImportance = /\b(bonus|nice[- ]to[- ]have|plus)\b/i.test(line)
        ? 'Nice-to-Have'
        : 'Recommended';
    } else if (/^(requirements|required|qualifications|must have|core skills|what you bring)\b[:\-]?/i.test(line)) {
      currentSectionImportance = 'Critical';
    }

    const lineImportance = inferLineImportance(line, currentSectionImportance);

    for (const skill of COMMON_SKILLS_DICTIONARY) {
      if (matchesSkillInText(skill, line)) {
        const key = skill.toLowerCase();
        const existing = extractedMap.get(key);
        if (!existing || importanceRank[lineImportance] > importanceRank[existing.importance]) {
          extractedMap.set(key, {
            name: skill,
            category: categorizeSkill(skill),
            importance: lineImportance
          });
        }
      }
    }
  }

  return Array.from(extractedMap.values());
}

/**
 * Categorize a skill name
 */
export function categorizeSkill(name) {
  const n = name.toLowerCase();
  if (['react', 'vue', 'angular', 'next.js', 'html', 'css', 'tailwind', 'javascript', 'typescript'].some((k) => n.includes(k))) return 'Frontend';
  if (['node', 'express', 'python', 'django', 'fastapi', 'java', 'spring', 'go', 'rest', 'graphql'].some((k) => n.includes(k))) return 'Backend';
  if (['sql', 'postgres', 'mongo', 'redis', 'mysql'].some((k) => n.includes(k))) return 'Database';
  if (['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'ci/cd', 'terraform', 'linux'].some((k) => n.includes(k))) return 'DevOps & Cloud';
  if (['jest', 'cypress', 'playwright', 'testing'].some((k) => n.includes(k))) return 'Testing';
  if (['pytorch', 'tensor', 'ml', 'ai', 'pandas', 'numpy', 'llm'].some((k) => n.includes(k))) return 'AI/ML';
  return 'General Engineering';
}

/**
 * Deterministic keyword-based comparison helper (no random values, no fabricated skills).
 */
export function compareResumeWithSkills(resumeText, targetSkills, roleTitle = 'Custom Role') {
  if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length === 0) {
    throw new Error('Cannot compare empty resume text.');
  }
  if (!Array.isArray(targetSkills) || targetSkills.length === 0) {
    throw new Error('Target skills list is empty.');
  }

  const presentSkills = [];
  const missingSkills = [];

  let totalWeight = 0;
  let earnedWeight = 0;

  targetSkills.forEach((skill) => {
    const weight = skill.importance === 'Critical' ? 1.0 : skill.importance === 'Recommended' ? 0.6 : 0.3;
    totalWeight += weight;

    if (matchesSkillInText(skill.name, resumeText)) {
      earnedWeight += weight;
      presentSkills.push({
        name: skill.name,
        category: skill.category || categorizeSkill(skill.name),
        confidence: 100,
        importance: skill.importance || 'Recommended'
      });
    } else {
      missingSkills.push({
        name: skill.name,
        category: skill.category || categorizeSkill(skill.name),
        importance: skill.importance || 'Recommended',
        tip: `Add ${skill.name} to technical skills and demonstrate usage in project bullet points.`
      });
    }
  });

  const score = totalWeight > 0 ? Math.max(0, Math.min(100, Math.round((earnedWeight / totalWeight) * 100))) : 0;

  let verdict = 'Needs Optimization';
  if (score >= 85) verdict = 'Interview Ready';
  else if (score >= 70) verdict = 'Competitive Candidate';
  else if (score >= 55) verdict = 'Moderate Match (Needs Key Skills)';
  else verdict = 'At Risk (High ATS Dropoff)';

  const hasQuantifiedMetrics = /\b\d+%|\$\d+|\b\d+\s*(users|rps|ms|x|clients|requests)\b/i.test(resumeText);
  const hasStandardHeaders = /\b(experience|education|skills|projects)\b/i.test(resumeText);

  const breakdown = {
    keywordMatch: score,
    technicalDepth: Math.round((presentSkills.length / targetSkills.length) * 100),
    readabilityScore: hasStandardHeaders ? 85 : 55,
    impactMetrics: hasQuantifiedMetrics ? 80 : 40
  };

  const recommendations = generateRecommendations(missingSkills, score);

  return {
    score,
    verdict,
    roleTitle,
    presentSkills,
    missingSkills,
    breakdown,
    recommendations,
    extractedResumeLength: resumeText.length
  };
}

export function generateRecommendations(missingSkills, score) {
  const recs = [];
  const critical = missingSkills.filter((s) => s.importance === 'Critical');

  if (critical.length > 0) {
    const names = critical.slice(0, 3).map((s) => s.name).join(', ');
    recs.push(`Priority Missing Keywords: Target ATS screeners look for: ${names}. Embed these directly into your technical skills summary.`);
  }

  if (score < 75) {
    recs.push('Quantify Achievements: Use metrics like "% performance boost", "$ cost saved", or "X active users" to trigger recruiter scoring heuristics.');
  }

  recs.push('Standardize Headings: Ensure standard section headers ("Work Experience", "Technical Skills", "Education") to prevent parsing misalignments.');

  if (missingSkills.length > 3) {
    recs.push(`Address Missing Keywords: You have ${missingSkills.length} unrepresented keywords for this target JD. Incorporate contextual project bullets.`);
  }

  return recs;
}
