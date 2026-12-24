import { skillMatches, contextInputs, contextMatches } from './matching.js';
import { GeminiService } from './geminiService.js';
import { Comparison } from '../models/Comparison.js';
import { isDbConnected } from '../config/db.js';

export const VERSION = 'ATS 1.2';
const credit = { strong: 1, matched: 0.75, partial: 0.4, missing: 0 };
const importance = { Required: 1, Unspecified: 0.6, Preferred: 1, Optional: 0.5 };

// Largest remainders keep the visible category budgets at exactly 100.
function allocate(categories) {
  const total = categories.reduce((sum, c) => sum + c.weight, 0);
  const shares = categories.map((c) => (100 * c.weight) / total);
  const budgets = shares.map(Math.floor);
  const order = shares
    .map((share, i) => ({ i, remainder: share - budgets[i] }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of order.slice(0, 100 - budgets.reduce((a, b) => a + b, 0))) budgets[i]++;
  return budgets;
}

function tip(row) {
  if (row.status === 'matched')
    return 'Show where you applied ' + row.name + ' and what changed as a result.';
  if (row.group === 'experience')
    return 'Include dates and relevant duties for roles that demonstrate “' + row.name + '”.';
  if (['education', 'certifications'].includes(row.group))
    return 'Include “' + row.name + '” only if earned. State the issuer and completion date.';
  if (row.priority)
    return (
      'If you have used ' +
      row.name +
      ', describe a concrete task and its outcome. Otherwise, build experience before listing it.'
    );
  return 'If applicable, describe your contribution to work involving “' + row.name + '”.';
}

export function scoreProfiles(resume, jd, links = [], now = new Date()) {
  const skills = skillMatches(resume, jd);
  const context = contextMatches(contextInputs(resume, jd), links, now);
  const core = skills.filter((r) => ['Required', 'Unspecified'].includes(r.priority));
  const preferred = skills.filter((r) => !core.includes(r));
  const applied = (core.length ? core : preferred).filter((r) => r.status === 'strong');
  const practical = core.length ? core : preferred;
  // Cap preferred points when a long list of required skills would make a single
  // preferred item worth more than one required item. Preserve the combined budget.
  const units = (rows) => rows.reduce((sum, row) => sum + (importance[row.priority] ?? 1), 0);
  const preferredWeight =
    core.length && preferred.length
      ? Math.max(1, Math.min(10, (45 * units(preferred)) / (1.5 * units(core) + units(preferred))))
      : 10;
  const categories = [
    ['core', 'Core skills', 45 - preferredWeight, core],
    ['experience', 'Relevant experience', 20, context.filter((r) => r.group === 'experience')],
    ['practice', 'Projects and applied work', 15, practical],
    ['preferred', 'Preferred skills', preferredWeight, preferred],
    [
      'duties',
      'Duties and domain',
      10,
      context.filter((r) => ['responsibilities', 'domain'].includes(r.group)),
    ],
    [
      'education',
      'Education and credentials',
      10,
      context.filter((r) => ['education', 'certifications'].includes(r.group)),
    ],
  ]
    .filter(([, , , rows]) => rows.length)
    .map(([id, label, weight, rows]) => ({ id, label, weight, rows }));
  if (!categories.length)
    throw Object.assign(
      new Error('No scorable requirements found. Add specific skills or qualifications.'),
      { status: 422 },
    );
  const budgets = allocate(categories);
  const losses = new Map();
  const breakdown = categories.map(({ id, label, weight, rows }, i) => {
    const max = budgets[i];
    const factor = (row) => importance[row.priority] ?? 1;
    const available = units(rows);
    let earned = 0;
    for (const row of rows) {
      const fraction = id === 'practice' ? Number(row.status === 'strong') : credit[row.status];
      earned += factor(row) * fraction;
      const loss = (max * factor(row) * (1 - fraction)) / available;
      losses.set(row, (losses.get(row) || 0) + loss);
    }
    const points = Math.round((max * earned) / available);
    return {
      id,
      label,
      weight,
      max,
      points,
      deduction: max - points,
      reason:
        id === 'practice'
          ? applied.length + ' of ' + rows.length + ' target skills shown in practical work.'
          : points === max
            ? 'Full credit.'
            : rows
                .filter((r) => r.status !== 'strong')
                .map((r) => r.name + ' (' + r.status + ')')
                .join(', '),
    };
  });
  const score = breakdown.reduce((sum, c) => sum + c.points, 0);
  const allRows = [...skills, ...context];
  const requirements = allRows.map((row) => ({ ...row, credit: credit[row.status] * 100 }));
  const gaps = allRows
    .filter((row) => row.status !== 'strong')
    .sort((a, b) => losses.get(b) - losses.get(a));
  const recommendations = [...new Set(gaps.map(tip))].slice(0, 5);
  if (!gaps.length)
    recommendations.push(
      'Keep the supporting examples and verify that dates and outcomes are accurate.',
    );
  const missing = requirements.filter((r) => r.status === 'missing').length;
  const verdict =
    score >= 85
      ? 'Strong match'
      : score >= 70
        ? 'Good match'
        : score >= 50
          ? 'Moderate match'
          : 'Limited match';
  const skill = (row) => ({
    name: row.name,
    category: row.group,
    importance: row.priority === 'Required' ? 'Critical' : 'Recommended',
    confidence: credit[row.status] * 100,
    tip: row.status === 'strong' ? undefined : tip(row),
  });
  return {
    score,
    verdict,
    engine: VERSION,
    recommendations,
    summary:
      requirements.length +
      (requirements.length === 1 ? ' requirement reviewed. ' : ' requirements reviewed. ') +
      (requirements.length - gaps.length) +
      ' strongly supported, ' +
      (gaps.length - missing) +
      ' listed or partially supported, ' +
      missing +
      ' missing.' +
      (gaps.length ? ' Review “' + gaps[0].name + '” first.' : ''),
    presentSkills: skills.filter((r) => ['strong', 'matched'].includes(r.status)).map(skill),
    missingSkills: skills.filter((r) => r.status === 'missing').map(skill),
    scorecard: {
      version: VERSION,
      asOf: now.toISOString().slice(0, 7),
      categories: breakdown,
      requirements,
    },
  };
}

export async function analyzeProfiles(owner, profiles) {
  const { resumeProfile, jdProfile, resumeHash, jdHash } = profiles;
  const inputs = contextInputs(resumeProfile, jdProfile);
  let links = [];
  if (inputs.requirements.length && inputs.evidence.length) {
    let cached;
    if (owner && jdHash && isDbConnected()) {
      try {
        cached = await Comparison.findOne({ owner, resumeHash, jdHash, engine: VERSION })
          .select('+contextLinks')
          .lean();
      } catch (error) {
        console.warn('[ATS] Evidence cache unavailable', error.name);
      }
    }
    links =
      cached?.contextLinks ?? (await GeminiService.linkEvidence(inputs.requirements, inputs.evidence));
  }
  return { result: scoreProfiles(resumeProfile, jdProfile, links), links };
}
