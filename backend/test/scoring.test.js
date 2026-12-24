import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreProfiles } from '../service/scoring.js';
import { experienceMonths } from '../service/matching.js';

const date = new Date('2026-01-01T00:00:00Z');
const fact = (name) => ({ name, evidence: name });
const resume = {
  skills: [],
  projects: [],
  experience: [],
  education: [],
  certifications: [],
  achievements: [],
};
const jd = {
  mandatorySkills: [],
  preferredSkills: [],
  otherSkills: [],
  experience: [],
  education: [],
  certifications: [],
  responsibilities: [],
  domain: [],
};
const score = (r, j, links = []) => scoreProfiles({ ...resume, ...r }, { ...jd, ...j }, links, date);
const required = (...names) => ({ mandatorySkills: names.map(fact) });
const listed = (...names) => ({
  skills: names.map((name) => ({ ...fact(name), evidenceType: 'listed' })),
});

test('exact, partial, missing and applied evidence are directional', () => {
  const r = {
    ...listed('JS', 'MySQL', 'EC2', 'Docker'),
    projects: [fact('Built a REST API with Java.')],
  };
  const out = score(r, required('JavaScript', 'SQL', 'AWS', 'Kubernetes', 'Java'));
  assert.deepEqual(
    out.scorecard.requirements.map((x) => x.status),
    ['matched', 'matched', 'partial', 'missing', 'strong'],
  );
  assert.equal(score(listed('SQL'), required('MySQL')).score, 0);
  assert.equal(score(listed('JavaScript'), required('Java')).score, 0);
});

test('a framework suffix is not proof of JavaScript usage', () => {
  const r = { ...listed('JS'), projects: [fact('Built a dashboard in React.js')] };
  assert.equal(score(r, required('JavaScript')).scorecard.requirements[0].status, 'matched');
  assert.equal(score({ projects: r.projects }, required('JS')).score, 0);
});

test('listed skills receive less credit, repeated terms cannot add points', () => {
  const j = required('JavaScript');
  const once = score(listed('JS'), j);
  const repeated = score(listed(...Array(50).fill('JS')), {
    ...required('JS', 'JavaScript'),
    preferredSkills: [fact('JS')],
  });
  assert.equal(once.score, repeated.score);
  assert.deepEqual(once.scorecard.categories, repeated.scorecard.categories);
  assert.equal(repeated.scorecard.requirements.length, 1);
  assert.equal(score({ projects: [fact('Built a website using JS')] }, j).score, 100);
  assert.ok(once.score > 0 && once.score < 100);
  assert.equal(
    score({ skills: [{ name: 'JavaScript', evidence: 'Never used JavaScript' }] }, j).score,
    0,
  );
});

test('required gaps cost more than preferred gaps and empty categories redistribute', () => {
  const job = { ...required('Java'), preferredSkills: [fact('AWS')] };
  const a = score(listed('Java'), job);
  const b = score(listed('AWS'), job);
  assert.ok(a.score > b.score);
  for (const out of [a, b, score({}, job)]) {
    const rows = out.scorecard.categories;
    assert.equal(
      rows.reduce((s, r) => s + r.max, 0),
      100,
    );
    assert.equal(
      rows.reduce((s, r) => s + r.deduction, 0),
      100 - out.score,
    );
    assert.equal(
      rows.reduce((s, r) => s + r.points, 0),
      out.score,
    );
  }
  assert.throws(() => score({}, {}), { status: 422 });
});

test('overlapping employment is counted once and tenure is gated by verified dates', () => {
  const jobs = ['Jan 2020 - Jan 2023', '2022 - 2024'].map((dates) => ({
    dates,
    evidence: 'Software engineer ' + dates,
  }));
  assert.equal(experienceMonths(jobs, date), 48);
  assert.equal(experienceMonths([{ dates: '01/2025 - Present' }], date), 12);
  const tenure = (years) => ({ experience: [fact(years + ' years of experience')] });
  assert.equal(score({ experience: jobs }, tenure(3)).score, 100);
  assert.equal(score({ experience: jobs }, tenure(5)).score, 40);
  assert.equal(score({ experience: jobs }, { experience: [fact('3 years in accounting')] }).score, 0);
});

test('semantic links cannot invent IDs, cross credential types or infer a domain', () => {
  const links = [0, 1, 2, 3].map((requirement) => ({ requirement, evidence: 0, relation: 'supports' }));
  links.push({ requirement: 1, evidence: 999, relation: 'supports' });
  const out = score(
    { experience: [fact('Developed a REST service')] },
    {
      responsibilities: [fact('Build APIs')],
      domain: [fact('retail')],
      education: [fact('MBA')],
      certifications: [fact('PMP')],
    },
    links,
  );
  assert.deepEqual(
    out.scorecard.requirements.map((x) => x.status),
    ['missing', 'missing', 'strong', 'missing'],
  );
});

test('all six categories retain original weights and reproduce the same result', () => {
  const j = {
    ...required('Java'),
    preferredSkills: [fact('AWS')],
    experience: [fact('3 years of experience')],
    responsibilities: [fact('Design APIs')],
    education: [fact('BSc')],
  };
  const r = { education: [fact('BSc')], projects: [fact('Built Java applications')] };
  const result = score(r, j);
  assert.deepEqual(
    result.scorecard.categories.map((c) => c.max),
    [35, 20, 15, 10, 10, 10],
  );
  assert.equal(result.score, 60);
  assert.deepEqual(result, score(r, j));
});

test('practical credit cannot leak across sentences or list boundaries', () => {
  const evidence = 'Skills: SQL, Java. Built REST APIs with Java.';
  const r = { ...listed('SQL', 'Java'), experience: [{ evidence }] };
  const result = score(r, required('SQL', 'Java'));
  assert.deepEqual(
    result.scorecard.requirements.map((x) => x.status),
    ['matched', 'strong'],
  );
  assert.deepEqual(result.scorecard.requirements[1].evidence, ['Built REST APIs with Java.']);
});

test('a single preference cannot outweigh a mandatory skill in a long JD', () => {
  const names = [
    'Python',
    'Java',
    'SQL',
    'React',
    'TypeScript',
    'Docker',
    'Node.js',
    'Git',
    'Linux',
    'REST APIs',
  ];
  const job = { ...required(...names), preferredSkills: [fact('AWS')] };
  const applied = (skills) => ({ projects: [fact('Used ' + skills.join(', '))] });
  const a = score(applied(names), job);
  const b = score(applied([...names.slice(1), 'AWS']), job);
  assert.ok(a.score > b.score);
  assert.equal(
    a.scorecard.categories.reduce((n, c) => n + c.max, 0),
    100,
  );
});

test('compound benchmarks credit alternatives but require both technologies for full credit', () => {
  const job = required(
    'State Management (Redux/Zustand)',
    'Testing (Jest/Cypress/Playwright)',
    'REST & GraphQL APIs',
    'Pandas & NumPy',
    'JavaScript (ES6+)',
  );
  const r = {
    ...listed('REST APIs', 'Pandas', 'NumPy', 'JavaScript'),
    projects: [fact('Built dashboards using Redux Toolkit. Tested components using Jest.')],
  };
  assert.deepEqual(
    score(r, job).scorecard.requirements.map((x) => x.status),
    ['strong', 'strong', 'partial', 'matched', 'matched'],
  );
});
