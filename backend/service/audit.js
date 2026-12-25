import { skillMatches } from './matching.js';

function entries(input, key, required = false) {
  const values = Object.hasOwn(input, key) ? input[key] : [];
  if (!Array.isArray(values) || (required && !values.length) || values.length > 100 ||
      values.some(value => typeof value !== 'string' || !value.trim() || value.length > 500)) {
    throw new Error('Invalid ' + key + ' array');
  }
  return values.map(value => ({ name: value.trim(), evidence: value.trim() }));
}

export function audit(input) {
  const keys = ['required', 'preferred', 'skills', 'work'];
  if (Object.keys(input).some(key => !keys.includes(key))) throw new Error('Unknown field');
  const resume = { skills: entries(input, 'skills'), projects: entries(input, 'work'), experience: [] };
  const job = {
    mandatorySkills: entries(input, 'required', true),
    preferredSkills: entries(input, 'preferred'),
    otherSkills: [],
  };
  return skillMatches(resume, job);
}
