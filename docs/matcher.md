# ResumeLens matcher

Compare structured skills in Node.js 24 or a browser bundler. No runtime dependencies, network requests, API keys or database.

Download `resumelens-matcher-1.1.0.tgz` from the [GitHub release](https://github.com/varunc-cyber/AI-Resume-parser/releases/tag/v1.1.0) and run `npm install ./resumelens-matcher-1.1.0.tgz`. You can also build the archive with `npm run pack:matcher` from a source checkout.

```js
import { audit } from 'resumelens-matcher';

const rows = audit({
  required: ['SQL', 'AWS', 'JavaScript'],
  preferred: ['Docker'],
  skills: ['PostgreSQL', 'EC2'],
  work: ['Built a JavaScript dashboard.']
});
console.table(rows.map(({ name, status, reason }) => ({ name, status, reason })));
```

Or run `npx --no-install resumelens-audit skills.json` with the [sample input](https://github.com/varunc-cyber/AI-Resume-parser/blob/main/examples/skills.json).

Each array accepts up to 100 nonblank strings of up to 500 characters. Only `required` must be present and nonempty. Invalid input throws. Results include the requirement, priority, status, reason and supporting excerpts. Synonyms collapse in favor of required skills. Explicit work examples can receive strong credit, listed skills matched credit and related skills partial credit. Missing means the rules found no evidence.

Use fictional data for bug reports. Excerpts may contain personal information. The rules can miss context, particularly negation, ambiguous names and non-English prose. Review evidence before acting on a match. MIT licensed.
