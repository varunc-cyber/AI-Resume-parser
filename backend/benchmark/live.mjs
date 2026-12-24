import { ResumeService } from '../service/resumeService.js';
import { normalizeSkill } from '../service/profileSchema.js';
import { scoreProfiles } from '../service/scoring.js';
import assert from 'node:assert/strict';

// Synthetic fixtures only. This opt-in check uses a real Gemini key, without connecting to MongoDB.
const cases = [
  [
    'Frontend',
    'Web developer. Skills: JS, React.js and CSS. Built a dashboard using React.js and CSS.',
    'Frontend developer. Required skills: JavaScript, React and TypeScript. Preferred skill: Docker.',
    ['JavaScript', 'React', 'CSS'],
    ['JavaScript', 'React', 'TypeScript'],
    ['Docker'],
    ['TypeScript', 'Docker'],
  ],
  [
    'Backend',
    'Software developer. Skills: Java, MySQL and Spring Boot. Built a Java inventory API using Spring Boot and MySQL.',
    'Backend engineer. Required skills: Java, SQL and Spring Boot. Preferred skill: Kubernetes.',
    ['Java', 'MySQL', 'Spring Boot'],
    ['Java', 'SQL', 'Spring Boot'],
    ['Kubernetes'],
    ['Kubernetes'],
  ],
  [
    'Cloud',
    'Operations engineer. Skills: Docker, Linux and EC2. Deployed web services on EC2 using Docker.',
    'Cloud engineer. Required skills: Kubernetes, AWS and Linux. Preferred skill: Terraform.',
    ['Docker', 'Linux', 'EC2'],
    ['Kubernetes', 'AWS', 'Linux'],
    ['Terraform'],
    ['Kubernetes', 'Terraform'],
  ],
  [
    'Analytics',
    'Reporting analyst. Skills: Python, pandas and Postgres. Automated monthly reports using Python and pandas.',
    'Data analyst. Required skills: Python, PostgreSQL and Tableau. Preferred skill: R.',
    ['Python', 'Pandas', 'PostgreSQL'],
    ['Python', 'PostgreSQL', 'Tableau'],
    ['R'],
    ['Tableau', 'R'],
  ],
  [
    'Nontechnical',
    'Customer support associate. Skills: Zendesk and Excel. Managed support tickets using Zendesk.',
    'Customer support specialist. Required skills: Zendesk and Excel. Preferred skill: Salesforce.',
    ['Zendesk', 'Excel'],
    ['Zendesk', 'Excel'],
    ['Salesforce'],
    ['Salesforce'],
  ],
  [
    'Repeated words',
    'Entry level software developer. Skills: JavaScript, JavaScript, JavaScript, JavaScript.',
    'Software developer. Required skills: Java and JavaScript. Preferred skill: React.',
    ['JavaScript'],
    ['Java', 'JavaScript'],
    ['React'],
    ['Java', 'React'],
  ],
];
let passed = 0,
  total = 0;
for (const [name, resumeText, jobDescriptionText, skills, required, preferred, missing] of cases) {
  const start = Date.now();
  try {
    const r = await ResumeService.reanalyzeResumeText({
      resumeText,
      jobDescriptionText,
      roleId: 'custom',
    });
    const { resumeProfile: p, jdProfile: j } = r;
    const checks = [
      [skills, p.skills],
      [required, j.mandatorySkills],
      [preferred, j.preferredSkills],
      [missing, r.missingSkills],
    ];
    const failures = [];
    checks.forEach(([expected, actual], i) => {
      const values = (a) => [...new Set(a.map((s) => normalizeSkill(s).toLowerCase()))].sort();
      const found = values(actual.map((x) => x.name));
      total++;
      if (JSON.stringify(values(expected)) === JSON.stringify(found)) passed++;
      else failures.push({ field: i, found, expected });
    });
    assert.equal(
      r.scorecard.categories.reduce((n, c) => n + c.deduction, 0),
      100 - r.score,
    );
    assert.equal(scoreProfiles(p, j).score, r.score);
    console.log(name, r.score, Date.now() - start + 'ms', JSON.stringify(failures));
  } catch (error) {
    console.log(name, error.message);
    process.exitCode = 1;
  }
}
console.log('Exact field sets', passed, '/', total);
if (passed !== total) process.exitCode = 1;
