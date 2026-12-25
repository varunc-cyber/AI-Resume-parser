import { z } from 'zod';
import { compact, contains, mentionsSkill, normalizeSkill } from './skillTerms.js';
export { contains, mentionsSkill, normalizeSkill };

const text = z.string().trim().min(1);
const fact = z.strictObject({ name: text, evidence: text });
const facts = z.array(fact);
const nullable = text.nullable();

export const resumeSchema = z.strictObject({
  contact: z.strictObject({
    name: nullable, email: nullable, phone: nullable, linkedin: nullable, github: nullable
  }),
  skills: z.array(fact.extend({
    evidenceType: z.enum(['listed', 'project', 'experience', 'education', 'certification', 'other'])
  })),
  experience: z.array(fact.extend({ company: nullable, role: nullable, dates: nullable, responsibilities: z.array(text) })),
  projects: z.array(fact.extend({ technologies: z.array(text), contributions: z.array(text) })),
  education: z.array(fact.extend({ institution: nullable, degree: nullable, year: nullable })),
  certifications: z.array(fact.extend({ issuer: nullable })),
  achievements: facts
});

export const jdSchema = z.strictObject({
  title: nullable, seniority: nullable,
  mandatorySkills: facts, preferredSkills: facts, otherSkills: facts,
  experience: facts, education: facts, responsibilities: facts,
  certifications: facts, domain: facts
});

// Verify the original wording before normalizing labels. Reject invented nested details too.
export function verifyProfile(schema, input, source) {
  const profile = schema.parse(input);
  const document = compact(source);
  let discarded = 0;
  const checked = (scope, value) => {
    if (value === null || contains(scope, value)) return value;
    discarded++;
    return null;
  };
  for (const [key, entries] of Object.entries(profile)) {
    if (key === 'contact') {
      for (const field of Object.keys(entries)) entries[field] = checked(document, entries[field]);
    } else if (!Array.isArray(entries)) {
      profile[key] = checked(document, entries);
    } else {
      const seen = new Set();
      profile[key] = entries.filter(item => {
        const quote = compact(item.evidence);
        const supported = /skills$/i.test(key) ? mentionsSkill(quote, item.name) : contains(quote, item.name);
        if (!contains(document, quote) || !supported) {
          discarded++;
          return false;
        }
        for (const field of Object.keys(item)) {
          if (['name', 'evidence', 'evidenceType'].includes(field)) continue;
          const value = item[field];
          item[field] = Array.isArray(value)
            ? value.filter(v => checked(quote, v))
            : checked(quote, value);
        }
        if (key === 'projects') item.technologies = item.technologies.map(normalizeSkill);
        if (/skills$/i.test(key)) item.name = normalizeSkill(item.name);
        const id = item.name.toLowerCase() + '\n' + quote;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    }
  }
  const hasFacts = Object.entries(profile).some(([key, value]) =>
    key === 'contact' ? Object.values(value).some(Boolean) : Array.isArray(value) ? value.length : value);
  if (!hasFacts) throw new Error('No supported profile facts');
  return { ...profile, discarded };
}
