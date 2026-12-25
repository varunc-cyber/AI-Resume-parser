import cases from '../../examples/benchmark.json' with { type: 'json' };
import { audit } from '../service/audit.js';

const totals = {};
let correct = 0, total = 0;
for (const { id, input, expected } of cases) {
  const rows = audit(input);
  if (rows.length !== expected.length) throw new Error(id + ' has unexpected result count');
  expected.forEach((label, i) => {
    const row = rows[i];
    const tally = totals[label] ??= { correct: 0, total: 0 };
    total++;
    tally.total++;
    if (row.status === label && row.requirement === input.required[i]) {
      correct++;
      tally.correct++;
    } else {
      console.error(id, row.requirement, 'expected', label, 'received', row.status);
      process.exitCode = 1;
    }
  });
}
console.table(totals);
console.log(correct + '/' + total + ' synthetic labels reproduced across ' + cases.length + ' cases.');
