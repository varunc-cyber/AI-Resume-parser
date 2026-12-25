import React, { useState } from 'react';
import { audit } from '../../../backend/service/audit.js';
import example from '../../../examples/skills.json';
import './PrivateCheck.css';

const fields = [
  ['required', 'Required skills', 'JavaScript, SQL, AWS'],
  ['preferred', 'Preferred skills', 'Docker'],
  ['skills', 'Your skills', 'PostgreSQL, EC2'],
  ['work', 'Work examples', 'Built a JavaScript dashboard for order tracking.'],
];

export default function PrivateCheck() {
  const [values, setValues] = useState({});
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  function update(next) {
    setValues(next);
    setRows([]);
    setError('');
  }
  function check(event) {
    event.preventDefault();
    const input = {};
    for (const [key, label] of fields) {
      const parts = (values[key] || '').split(key === 'work' ? /\n/ : /[,\n]/);
      input[key] = parts.map(s => s.trim()).filter(Boolean);
      if (input[key].length > 100 || input[key].some(s => s.length > 500)) {
        return setError(label + ' accepts up to 100 entries of 500 characters each.');
      }
    }
    if (!input.required.length) return setError('Enter at least one required skill.');
    setRows(audit(input));
  }
  return <form className="local-check" onSubmit={check} autoComplete="off">
    <p>These entries stay in this tab. Closing this window clears them. Separate skills with commas and put each work example on its own line.</p>
    <div className="local-actions">
      <button type="button" onClick={() => update(Object.fromEntries(fields.map(([key]) =>
        [key, example[key].join(key === 'work' ? '\n' : ', ')])))}>Load example</button>
      <button type="button" onClick={() => update({})}>Clear all</button>
    </div>
    {fields.map(([key, label, hint]) => <label key={key}>{label}
      <textarea rows={key === 'work' ? 3 : 1} spellCheck={false} placeholder={hint}
        value={values[key] || ''} required={key === 'required'}
        onChange={e => update({ ...values, [key]: e.target.value })} />
    </label>)}
    <button className="primary">Check skills</button>
    {error && <p role="alert">{error}</p>}
    {!!rows.length && <section aria-live="polite">
      <h3>{rows.length} skills reviewed</h3>
      {rows.map(row => <article key={row.name}>
        <strong>{row.name}</strong><span>{row.priority} · {row.status}</span>
        <p>{row.reason}</p>
        {row.evidence.map(line => <q key={line}>{line}</q>)}
      </article>)}
    </section>}
  </form>;
}
