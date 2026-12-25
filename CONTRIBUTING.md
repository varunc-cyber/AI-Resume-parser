# Contributing to ResumeLens

Start with a small reproducible mismatch. For example, a JavaScript project should leave a Java requirement missing. Search existing issues first, then share a fictional JSON example, the command, Node version, expected result and actual result.

## Changing a match rule

1. Fork the repository and create a branch. Add a failing case to [audit.test.js](backend/test/audit.test.js). Run `node --test backend/test/audit.test.js` with Node 24.
2. For equivalent names, edit [skillTerms.js](backend/service/skillTerms.js). For one-way relationships, edit [matching.js](backend/service/matching.js) and test both directions. Include a negative case to prevent false positives.
3. Run the offline tests again. For app changes, follow the README setup and run `npm --prefix backend test` and `npm run build`. Live tests consume API quota and are optional.
4. Open a focused pull request with before and after results. Identify checks you skipped and explain any effect on stored reports or score interpretation.

Never attach real resumes, keys, browser cookies or database exports. For suspected privacy or security defects, use private vulnerability reporting if enabled. Keep sensitive details out of public issues.
