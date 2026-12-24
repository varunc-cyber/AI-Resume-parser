import { contains, mentionsSkill, normalizeSkill } from './profileSchema.js';

// Direction matters. A database product can demonstrate SQL, but SQL alone cannot prove MySQL.
const relations = new Map([
  ['sql', ['matched', ['MySQL', 'PostgreSQL', 'SQLite', 'SQL Server']]],
  ['aws', ['partial', ['EC2', 'Amazon EC2', 'S3', 'Lambda', 'DynamoDB']]],
  ['kubernetes', ['partial', ['EKS', 'GKE', 'AKS']]],
  ['react', ['partial', ['Next.js', 'React Native']]],
  ['node.js', ['partial', ['Express', 'NestJS']]],
  ['java', ['partial', ['Spring Boot']]],
  ['rest apis', ['partial', ['HTTP APIs', 'Web APIs']]],
  ['ci/cd pipelines', ['partial', ['Jenkins', 'GitHub Actions', 'GitLab CI']]],
]);

const practical =
  /\b(built|developed|created|led|deployed|implemented|integrated|designed|migrated|configured|automated|managed|wrote|maintained|tested|engineered|delivered|optimized|used|using|scaled|improved|reduced|launched|architected|shipped|trained|debugged|refactored|replatformed|spearheaded|converted|handled|enhanced)\b/i;
const negated =
  /\b(no experience (?:with|in)|never used|unfamiliar with|planning to learn|without using|not familiar with)\b/i;
const key = (name) => normalizeSkill(name).toLowerCase();
// Never borrow an action verb from another sentence or a nearby skills list.
function appliedExcerpt(text, skill) {
  return text
    .split(/(?:[.!?;]\s+|[\r\n\u2022]+)/u)
    .map((line) => line.trim())
    .find(
      (line) =>
        !/^(?:technical )?(?:skills|technologies|tools|stack)\s*:/i.test(line) &&
        !negated.test(line) &&
        practical.test(line) &&
        mentionsSkill(line, skill),
    );
}
const isApplied = (s) =>
  ['project', 'experience'].includes(s.evidenceType) && Boolean(appliedExcerpt(s.evidence, s.name));
const missing = () => ({
  status: 'missing',
  evidence: [],
  reason: 'No supporting resume evidence found.',
});

// Alternatives and combined requirements in role templates need different treatment.
const options = new Map([
  ['javascript (es6+)', ['JavaScript', 'JavaScript (ES6+)']],
  ['state management (redux/zustand)', ['Redux', 'Redux Toolkit', 'Zustand']],
  ['testing (jest/cypress/playwright)', ['Jest', 'Cypress', 'Playwright']],
  ['aws / cloud', ['AWS', 'Azure', 'GCP', 'Cloud']],
  ['machine learning fundamentals', ['Machine Learning', 'ML', 'Machine Learning Fundamentals']],
  ['large language models (llms)', ['LLM', 'LLMs', 'Large Language Models']],
  ['css3 / modern css', ['CSS3', 'Modern CSS', 'CSS']],
]);
const combined = new Map([
  ['html5 & semantic web', ['HTML5', 'Semantic HTML']],
  ['rest & graphql apis', ['REST APIs', 'GraphQL']],
  ['git & github workflow', ['Git', 'GitHub']],
  ['pandas & numpy', ['Pandas', 'NumPy']],
  ['prometheus & grafana', ['Prometheus', 'Grafana']],
]);

function matchSkill(name, resume) {
  const parts = combined.get(name.toLowerCase());
  if (!parts) return matchOne(name, resume);
  const matches = parts.map((part) => matchOne(part, resume));
  const evidence = [...new Set(matches.flatMap((m) => m.evidence))];
  if (!evidence.length) return missing();
  const status = matches.every((m) => m.status === 'strong')
    ? 'strong'
    : matches.every((m) => ['matched', 'strong'].includes(m.status))
      ? 'matched'
      : 'partial';
  return {
    status,
    evidence,
    reason: parts.map((part, i) => part + ' (' + matches[i].status + ')').join(', '),
  };
}

function matchOne(name, resume) {
  const alternatives = options.get(name.toLowerCase()) ?? name.split(/\s+(?:or|\/)\s+/i);
  const skills = resume.skills.filter((s) => !negated.test(s.evidence));
  const work = [...resume.projects, ...resume.experience];
  for (const skill of alternatives) {
    for (const item of work) {
      const excerpt = appliedExcerpt(item.evidence, skill);
      if (excerpt) return { status: 'strong', evidence: [excerpt], reason: 'Used in a project or job.' };
    }
  }
  const exact = skills
    .filter((s) => alternatives.some((a) => key(a) === key(s.name)))
    .sort((a, b) => Number(isApplied(b)) - Number(isApplied(a)))[0];
  if (exact) {
    const strong = isApplied(exact);
    return {
      status: strong ? 'strong' : 'matched',
      evidence: [exact.evidence],
      reason: strong ? 'Practical use described.' : 'Skill listed without a clear example of use.',
    };
  }
  for (const skill of alternatives) {
    const relation = relations.get(key(skill));
    if (!relation) continue;
    const [status, variants] = relation;
    const related = skills.find((s) => variants.some((v) => key(v) === key(s.name)));
    if (related)
      return {
        status,
        evidence: [related.evidence],
        reason:
          status === 'matched'
            ? related.name + ' supports this requirement.'
            : related.name + ' is related but only covers part of this requirement.',
      };
  }
  return missing();
}

export function skillMatches(resume, jd) {
  const seen = new Set();
  const rows = [];
  for (const [group, priority] of [
    ['mandatorySkills', 'Required'],
    ['preferredSkills', 'Preferred'],
    ['otherSkills', 'Unspecified'],
  ]) {
    for (const item of jd[group]) {
      const name = normalizeSkill(item.name);
      if (seen.has(key(name))) continue;
      seen.add(key(name));
      rows.push({
        name,
        group,
        requirement: item.evidence,
        priority: jd.preset && item.evidence.endsWith('(Nice-to-Have)') ? 'Optional' : priority,
        ...matchSkill(name, resume),
      });
    }
  }
  return rows;
}

const permitted = {
  experience: ['experience'],
  education: ['education'],
  certifications: ['certifications'],
  responsibilities: ['experience', 'projects', 'achievements'],
  domain: ['experience', 'projects'],
};

export function contextInputs(resume, jd) {
  const requirements = [],
    evidence = [];
  for (const group of Object.keys(permitted)) {
    for (const item of jd[group]) {
      if (!requirements.some((r) => r.group === group && key(r.name) === key(item.name))) {
        requirements.push({ group, name: item.name, requirement: item.evidence });
      }
    }
  }
  for (const group of new Set(Object.values(permitted).flat())) {
    for (const item of resume[group]) evidence.push({ group, text: item.evidence, dates: item.dates });
  }
  return { requirements, evidence };
}

// Month intervals are half-open. Merge overlapping jobs before comparing with a minimum.
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function interval(dates, now) {
  const parts = (dates || '')
    .toLowerCase()
    .match(
      /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z.]*\s+|(?:0?[1-9]|1[0-2])\/)?(?:19|20)\d{2}|present|current|now/g,
    );
  if (parts?.length !== 2) return null;
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const [start, end] = parts.map((part) => {
    if (!/\d/.test(part)) return current;
    const month = part.includes('/')
      ? parseInt(part) - 1
      : Math.max(0, months.indexOf(part.slice(0, 3)));
    return Number(part.slice(-4)) * 12 + month;
  });
  return start < end && start < current ? [start, Math.min(end, current)] : null;
}

export function experienceMonths(jobs, now) {
  const periods = jobs
    .map((job) => interval(job.dates, now))
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0]);
  let total = 0,
    end = 0;
  for (const [from, to] of periods) {
    total += Math.max(0, to - Math.max(end, from));
    end = Math.max(end, to);
  }
  return total;
}

export function contextMatches({ requirements, evidence }, links, now) {
  return requirements.map((row, index) => {
    const allowed = permitted[row.group];
    const eligible = evidence.filter((e) => allowed.includes(e.group) && !negated.test(e.text));
    const linked = (relation) =>
      links
        .filter((l) => l.requirement === index && l.relation === relation)
        .map((l) => evidence[l.evidence])
        .filter((e) => eligible.includes(e));
    const generalTenure =
      row.group === 'experience' &&
      !/\b(?:in|with|using|as)\s/i.test(row.requirement) &&
      /^(?:(?:minimum|at least|minimum of)\s+)?\d+(?:\.\d+)?\s*\+?\s*(?:years?|yrs?|months?)\s*(?:of\s+)?(?:professional\s+|work\s+|relevant\s+)?experience[.]?$/i.test(
        row.name,
      );
    const direct = eligible.filter((e) => generalTenure || contains(e.text, row.name));
    // Broad industry associations are especially prone to false positives.
    if (row.group === 'domain' && !direct.length) return { ...row, ...missing() };
    const supported = [...new Set([...direct, ...linked('supports')])];
    const hits = supported.length ? supported : [...new Set(linked('related'))];
    if (!hits.length) return { ...row, ...missing() };
    let status = supported.length ? 'strong' : 'partial';
    let reason = supported.length
      ? 'Supported by a relevant resume entry.'
      : 'Only part of the requirement is demonstrated.';
    const minimum = (row.name + ' ' + row.requirement).match(
      /(\d+(?:\.\d+)?)\s*\+?\s*(?:[-–]\s*\d+\s*)?(years?|yrs?|months?)\b/i,
    );
    if (row.group === 'experience' && minimum) {
      const needed = Number(minimum[1]) * (/^mo/i.test(minimum[2]) ? 1 : 12);
      const total = experienceMonths(hits, now);
      if (total < needed) status = 'partial';
      reason =
        (total ? total + ' months from dated roles' : 'Duration unverified') +
        ' against ' +
        needed +
        ' months required.' +
        (!supported.length ? ' Role relevance is partial.' : '');
    }
    return { ...row, status, reason, evidence: [...new Set(hits.map((e) => e.text))] };
  });
}
