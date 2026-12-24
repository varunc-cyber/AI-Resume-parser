import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSkill, verifyProfile, resumeSchema, jdSchema } from '../service/profileSchema.js';
import { GeminiService } from '../service/geminiService.js';
import { parseProfiles } from '../service/profileService.js';

const blank = {
  contact: { name: null, phone: null, email: null, linkedin: null, github: null },
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
  achievements: [],
};

test('normalizes spelling variants while keeping distinct languages separate', () => {
  assert.deepEqual(
    ['JS', 'React.js', 'K8s', 'Amazon Web Services', 'Postgres', 'NodeJS', 'Java'].map(normalizeSkill),
    ['JavaScript', 'React', 'Kubernetes', 'AWS', 'PostgreSQL', 'Node.js', 'Java'],
  );
});

test('source checks reject unsupported details and partial word matches', () => {
  const result = verifyProfile(
    resumeSchema,
    {
      ...blank,
      contact: { ...blank.contact, email: 'fake@example.invalid' },
      skills: ['Java', 'JavaScript', 'Docker'].map((name) => ({
        name,
        evidence: name,
        evidenceType: 'listed',
      })),
      projects: [
        {
          name: 'Shop',
          evidence: 'Shop built with React.js',
          technologies: ['React.js', 'AWS'],
          contributions: ['Won award'],
        },
      ],
    },
    'Skills: JavaScript\nShop built with\nReact.js',
  );
  assert.equal(result.contact.email, null);
  assert.deepEqual(
    result.skills.map((x) => x.name),
    ['JavaScript'],
  );
  assert.deepEqual(result.projects[0].technologies, ['React']);
  assert.deepEqual(result.projects[0].contributions, []);
  assert.equal(result.discarded, 5);
});

test('rejects incomplete, empty and unsupported profiles', () => {
  assert.throws(() => verifyProfile(resumeSchema, {}, 'source'));
  assert.throws(() => verifyProfile(resumeSchema, blank, 'source'));
  assert.throws(() =>
    verifyProfile(
      resumeSchema,
      { ...blank, achievements: [{ name: 'award', evidence: 'award' }] },
      'source',
    ),
  );
});

test('job priorities, minimum experience and source wording survive normalization', () => {
  const result = verifyProfile(
    jdSchema,
    {
      title: null,
      seniority: null,
      mandatorySkills: [{ name: 'C++', evidence: 'C++ required' }],
      preferredSkills: [{ name: 'K8s', evidence: 'K8s preferred' }],
      otherSkills: [],
      experience: [{ name: '3 years', evidence: 'Minimum 3 years' }],
      responsibilities: [],
      education: [],
      certifications: [],
      domain: [],
    },
    'C++ required. K8s preferred. Minimum 3 years.',
  );
  assert.equal(result.mandatorySkills[0].name, 'C++');
  assert.deepEqual(result.preferredSkills, [{ name: 'Kubernetes', evidence: 'K8s preferred' }]);
  assert.equal(result.experience[0].name, '3 years');
});

test('preset benchmarks skip JD extraction and keep role priorities', async (t) => {
  const mock = t.mock.method(GeminiService, 'parseProfile', async () => blank);
  const { jdProfile } = await parseProfiles('owner', 'resume', '', {
    name: 'Developer',
    description: 'Test',
    duties: [],
    skills: [
      { name: 'JS', importance: 'Critical' },
      { name: 'K8s', importance: 'Recommended' },
    ],
  });
  assert.equal(mock.mock.callCount(), 1);
  assert.equal(jdProfile.preset, true);
  assert.equal(jdProfile.mandatorySkills[0].name, 'JavaScript');
  assert.equal(jdProfile.preferredSkills[0].name, 'Kubernetes');
});

import { catalog } from '../catalog.js';
import { presetProfile } from '../service/profileService.js';
import { scoreProfiles } from '../service/scoring.js';

test('every preset scores its advertised skills, duties and experience', () => {
  assert.equal(Object.keys(catalog).length, 25);
  for (const role of Object.values(catalog)) {
    const jd = presetProfile(role);
    const result = scoreProfiles(blank, jd);
    const rows = result.scorecard.requirements;
    assert.ok(jd.mandatorySkills.length && jd.preferredSkills.length, role.name);
    assert.equal(rows.filter((r) => r.priority).length, role.skills.length, role.name);
    assert.equal(rows.filter((r) => r.group === 'experience').length, Number(role.years > 0));
    assert.deepEqual(
      rows.filter((r) => r.group === 'responsibilities').map((r) => r.name),
      role.duties,
    );
    for (const item of [...role.duties, ...role.skills.map((s) => s.name), role.experience]) {
      assert.ok(jd.description.includes(item), role.name);
    }
  }
});
