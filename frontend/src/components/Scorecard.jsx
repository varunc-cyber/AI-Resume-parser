import React from 'react';
import './Scorecard.css';

const names = {
  experience: 'Experience', responsibilities: 'Responsibility', domain: 'Domain',
  education: 'Education', certifications: 'Certification'
};

export function PointBreakdown({ card, score }) {
  return <div className="breakdown-bars points">
    {card.categories.map(c => <details key={c.id}>
      <summary>
        <span>{c.label}</span><strong>{c.points} / {c.max}</strong>
        <span className="bar-track"><span className="bar-fill" style={{ width: (100*c.points/c.max)+'%' }} /></span>
      </summary>
      <p>{c.deduction ? '−' + c.deduction + ' points. ' : ''}{c.reason}</p>
    </details>)}
    <div className="point-total">Total deductions <strong>{100-score} pts</strong></div>
    <p>Expand a category to review deductions. Points are shared across applicable categories.</p>
  </div>;
}

export function RequirementReport({ card }) {
  const [filter,setFilter] = React.useState('all');
  const rows = card.requirements.filter(row => filter === 'all' || row.status === filter);
  return <section className="requirements">
    <div className="requirements-title">
      <h3>Requirement review</h3>
      <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter by match">
        <option value="all">All matches</option>
        {['missing','partial','matched','strong'].map(status =>
          <option value={status} key={status}>{status[0].toUpperCase()+status.slice(1)} ({card.requirements.filter(r=>r.status===status).length})</option>)}
      </select>
    </div>
    {rows.length === 0 && <p>No requirements in this group.</p>}
    {rows.map(row => <details key={row.group+row.name}>
      <summary>
        <span><small>{row.priority || names[row.group]}</small>{row.name}</span>
        <strong className={'match-'+row.status}>{row.status}</strong>
      </summary>
      <p>{row.reason} This earns {row.credit}% of the requirement’s credit.</p>
      <small>Target</small>
      <blockquote>{row.requirement}</blockquote>
      {row.evidence.length > 0 && <small>Resume evidence</small>}
      {row.evidence.map((text,i)=><blockquote key={i}>{text}</blockquote>)}
    </details>)}
    <details className="score-method">
      <summary>How the score works</summary>
      <p>Strong evidence earns 100%, a listed or equivalent skill earns 75%, partial evidence earns 40%, and missing evidence earns 0%. Each skill counts once per category.</p>
      <p>Unspecified skills carry 60% of a required skill’s weight within core skills. Optional skills carry half the weight of preferred skills. Applied work counts only strong examples from jobs or projects.</p>
      <p>When required skills greatly outnumber preferred ones, points shift toward core skills so a single preference cannot dominate. Category points round to whole numbers. This estimate reflects the resume and target criteria. Employers may use different screening rules.</p>
    </details>
  </section>;
}
