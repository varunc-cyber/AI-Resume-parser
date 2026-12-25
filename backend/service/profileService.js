import { createHash } from 'node:crypto';
import { Comparison } from '../models/Comparison.js';
import { isDbConnected } from '../config/db.js';
import { GeminiService } from './geminiService.js';
import { resumeSchema, jdSchema, normalizeSkill } from './profileSchema.js';

const definitions = {
  resume: [
    resumeSchema,
    'Parse a resume. Extract technical and soft skills individually. Prefer evidence from a project or job over a skills list. Mark a skill listed when it only occurs in a list. Quote the exact sentence showing use for project or experience skills. Do not infer skills from job titles or from aspirations. For experience use the exact job title or employer as name. Include achievements with metrics.',
  ],
  jd: [
    jdSchema,
    'Parse a job description. Separate explicitly required skills from preferred skills. Use otherSkills for unspecified priority. Keep experience minimums, degrees, certifications, domain and responsibilities verbatim, including qualifiers. Include the priority wording in evidence.',
  ],
};

export async function parseDraft(text) {
  return GeminiService.parseProfile(resumeSchema, text, definitions.resume[1]);
}

async function extract(owner, kind, source) {
  const [schema, prompt] = definitions[kind];
  const key = createHash('sha256')
    .update('profile-v4:' + (process.env.OLLAMA_MODEL?.trim() ? 'ollama:' + process.env.OLLAMA_MODEL.trim() + ':' : '') + source)
    .digest('hex');
  const field = kind + 'Profile';
  const hash = kind + 'Hash';
  if (owner && isDbConnected()) {
    try {
      const cached = await Comparison.findOne({ owner, [hash]: key })
        .select(field)
        .lean();
      if (cached?.[field]) return { [field]: cached[field], [hash]: key };
    } catch (error) {
      console.warn('[Profiles] Cache read failed', error.name);
    }
  }
  const parsed = await GeminiService.parseProfile(schema, source, prompt);
  return { [field]: parsed, [hash]: key };
}

export function presetProfile({ name: title, skills, description, duties, experience, years }) {
  const fact = (name) => ({ name, evidence: name });
  const profile = {
    title,
    description,
    seniority: years ? null : 'Entry level',
    mandatorySkills: [],
    preferredSkills: [],
    otherSkills: [],
    experience: years ? [fact(experience)] : [],
    education: [],
    responsibilities: duties.map(fact),
    certifications: [],
    domain: [],
    preset: true,
    discarded: 0,
  };
  for (const { name, importance } of skills) {
    const group = importance === 'Critical' ? 'mandatorySkills' : 'preferredSkills';
    profile[group].push({ name: normalizeSkill(name), evidence: name + ' (' + importance + ')' });
  }
  return profile;
}

export async function parseProfiles(owner, resume, jd, preset) {
  const [candidate, job] = await Promise.all([
    extract(owner, 'resume', resume),
    jd.trim()
      ? extract(owner, 'jd', jd)
      : {
          jdProfile: presetProfile(preset),
          jdHash: createHash('sha256')
            .update('preset:' + preset.description)
            .digest('hex'),
        },
  ]);
  return { ...candidate, ...job };
}
