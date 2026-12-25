# Reporting a security or privacy concern

Use [private vulnerability reporting](https://github.com/varunc-cyber/AI-Resume-parser/security/advisories/new) if available. If the form is disabled, request a private contact channel from the maintainer without posting details of the vulnerability.

Include the affected commit, a minimal fictional input, the impact and the expected behavior. Remove resume content, API keys, connection strings, cookies and personal information from logs and screenshots.

## Data boundaries

The private skill check runs in the browser. The full analysis sends resume content to a server and may send it to an AI provider. When MongoDB is connected, the server stores comparison records and chat history. Clearing a browser cookie does not delete those records. Use fictional examples on shared installations.

Keep credentials on the backend. Never include real resumes, local database files or environment files in a release archive. The matcher package uses an explicit file list in [the build script](scripts/pack.mjs).
