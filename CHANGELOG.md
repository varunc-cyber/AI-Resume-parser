# ResumeLens 1.1.0

## What changed

- Check skills in the browser without sending entries to a server. Try the built-in example or provide skills and work excerpts.
- Run the same matcher from Node.js or the command line. The release includes an npm-compatible archive with no runtime dependencies. See the [integration guide](https://github.com/varunc-cyber/AI-Resume-parser/blob/v1.1.0/docs/matcher.md).
- Analyze DOCX and UTF-8 text alongside PDF files. The browser extracts the DOCX body and sends text to the analysis server.
- Try experimental Ollama text analysis on a self-hosted server. Local model mode disables scanned PDF transcription and chat.
- Run the synthetic benchmark, backend tests, frontend build, mobile browser checks and package installation in GitHub Actions.
- Original project code is available under the MIT license.

## Verification and limits

The offline rules reproduced 40 of 40 expected labels in ten synthetic examples. These are regression fixtures designed around known behaviors. They do not measure hiring outcomes or real-world extraction accuracy.

The cloud workflow was tested with a temporary MongoDB database. The public demo currently supports comparisons and private skill checks. Saved history and chat require a database. The Ollama adapter was tested with simulated responses only.

Install the attached archive with `npm install ./resumelens-matcher-1.1.0.tgz`. The full app remains available in the source archives.
