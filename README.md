# ResumeLens

[Try the live app](https://ai-resume-parser-brown.vercel.app/) · [Quick start](#quick-start) · [Scoring](#ats-12-scoring) · [API](#api) · [Deployment](#deployment)

[![ResumeLens CI](https://github.com/varunc-cyber/AI-Resume-parser/actions/workflows/offline-skills.yml/badge.svg?branch=main)](https://github.com/varunc-cyber/AI-Resume-parser/actions/workflows/offline-skills.yml) · [MIT license](LICENSE) · [Contribute](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release notes](CHANGELOG.md)

ResumeLens shows which job requirements a resume supports and quotes the evidence behind each match. You can use the matcher independently or run the full resume analysis app.

| Goal | Start here | Where your data goes |
| --- | --- | --- |
| Quickly check a skills list | Select **Check skills without uploading** in the live app, then **Load example** and **Check skills** | Entries stay in the current tab and clear when you close the dialog |
| Integrate matching into a project | Follow the [JavaScript package guide](docs/matcher.md) or run the CLI below | Local processing without runtime dependencies |
| Review a complete resume | Upload a PDF, DOCX or TXT and select a role | The server analyzes your resume with the configured AI provider and saves results if MongoDB is connected |

## Report a mismatch

If a skill was missed or credited incorrectly, [share a fictional example](https://github.com/varunc-cyber/AI-Resume-parser/issues/new?template=matching.yml). Include the expected and actual result. GitHub issues are public. Leave out real resumes, personal details and credentials.

## Try the skill matcher offline

With Node.js 24, run these commands from the cloned repository. No installation, API key or database is needed.

```sh
node backend/audit.js examples/skills.json
node --test backend/test/audit.test.js
```

The [synthetic example](examples/skills.json) illustrates how the web app's matcher weighs different kinds of evidence.

| Requirement | Result | Evidence |
| --- | --- | --- |
| JavaScript | strong | A project describes building a dashboard with it |
| SQL | matched | PostgreSQL appears in the skills list |
| AWS | partial | EC2 covers part of the requirement |
| Docker | missing | No supporting example |

Pass your own JSON file or pipe JSON through standard input. Use a nonempty `required` list and optional `preferred`, `skills` and `work` lists. Supply one skill per entry or one work excerpt per line in the work array. Each array accepts up to 100 strings of up to 500 characters each.

This command compares structured inputs locally. PDF extraction and full scoring are separate web features. Output may repeat personal information from your input. Keep it private and use only fictional data in [contributions](CONTRIBUTING.md).

## Benchmark

Run **node backend/benchmark/offline.mjs** with Node 24. The [ten synthetic fixtures](examples/benchmark.json) reproduce 40/40 expected labels across nine strong, eleven matched, seven partial and thirteen missing requirements. The checks include reversed relationships, aliases, negation and similar names such as Java and JavaScript.

These examples are authored regression tests. Measuring general accuracy would require independent annotations on a separate set of consented resumes. See [contribution guidance](CONTRIBUTING.md) for adding edge cases.

## Try a comparison

1. Choose a sample resume or upload a PDF, DOCX or UTF-8 TXT file. The app accepts files up to 15 MB. Hosting limits may be lower.
2. Pick one of [25 role presets](backend/catalog.js) and customize its job description, or paste your own description of 16 to 16,000 characters.
3. Select **Analyze resume**. Review the category scores, then inspect the evidence for partial and missing requirements.
4. On a saved report, select **Ask AI about this report**. Try “Which requirement cost me the most points?” or request a summary rewrite. Review the draft and any preview score before editing your resume. The original PDF stays unchanged.

> **Live demo** — Comparisons work without MongoDB. The demo currently has no database connection, so history, saved profile reuse, and report chat are unavailable there. Use the local setup below to try all features.

## Quick start

Install **Node.js 24** with npm and obtain a Gemini API key for analysis. From a terminal, run the following commands.

```sh
git clone https://github.com/varunc-cyber/AI-Resume-parser.git
cd AI-Resume-parser
npm run install:all
```

For a fresh installation, copy [backend/.env.example](backend/.env.example) to `backend/.env`. Use `Copy-Item backend/.env.example backend/.env` in PowerShell or `cp backend/.env.example backend/.env` in Bash. Keep an existing configuration if you already have one.

Set these values in `backend/.env` for local development.

```dotenv
GEMINI_API_KEY=replace_with_your_key
LOCAL_MONGO=true
```

Start both services from the repository root.

```sh
npm run dev
```

Open [ResumeLens](http://localhost:3000) and check [API health](http://localhost:3000/api/health). Vite proxies `/api` to Express on port 5000. For a full setup, look for `mongoConnected: true` and `geminiConfigured: true`. The key flag only checks configuration. Run a sample comparison to verify the key works.

| If you see this | What to check |
| --- | --- |
| History or chat is unavailable | Local mode downloads MongoDB on first launch and stores data in `backend/.mongo-data/`. Run only one backend per data directory. |
| You want to use an existing database | Set `LOCAL_MONGO=false` and supply `MONGODB_URI`. Restart the backend. Local records stay in the original database. |
| Earlier reports are missing | Use the same browser profile and hostname. Clearing the history cookie removes access without deleting stored reports. |
| You need to debug one service | Run `npm run dev:backend` and `npm run dev:frontend` in separate terminals. `npm start` starts only the API. |

The [standalone HTML demo](vanilla-html-version/index.html) can also be opened locally without Node.js. It runs separately from the React workspace and does not provide the server features.

### Experimental local model

For self-hosted text analysis, run Ollama on the same machine as the backend with a locally installed model that supports structured JSON output. Set OLLAMA_MODEL to that model name in backend/.env and restart the backend. Check that /api/health returns localAnalysis set to true. This setting takes precedence over the cloud key. The adapter uses loopback port 11434 and does not retry with a cloud provider. Scanned PDFs and chat are disabled in this mode. MongoDB storage is independent of the model choice.

The adapter has automated tests using simulated responses. Test your selected model with fictional documents before relying on its results.

## Data and privacy

- **DOCX and TXT** are decoded in the browser before full analysis. Only extracted text and metadata are sent for these formats. The DOCX reader processes body paragraphs, skips images and headers, and limits uncompressed document XML to 4 MB. Resume text is limited to 80,000 characters.

- **Analysis** sends extracted resume text and the job description to the AI provider. If the PDF contains fewer than 50 selectable letters or digits, the full PDF is sent for transcription. Use a sample if you prefer to avoid sharing personal information.
- **Saved reports** can include resume text, parsed profiles, scores, and conversations in MongoDB. The API scopes access with an HTTP-only browser cookie.
- **Chat** sends selected report context and the six most recent turns to the provider. A rewrite preview may send revised text for another analysis. Check suggested edits for accuracy.

## ATS 1.2 scoring

The [scoring engine](backend/service/scoring.js) calculates points on the server. The compare and reanalysis endpoints return a versioned `scorecard`. The AI model extracts
profiles and selects relevant job, project and qualification excerpts by index. The server
checks source types, deduplicates skills and calculates all points. Saved comparisons
retain their original score. Reanalyze older records to get a scorecard.

| Category | Base points |
|---|---:|
| Core skills | 35 |
| Relevant experience | 20 |
| Projects and applied work | 15 |
| Preferred skills | 10 |
| Duties and domain | 10 |
| Education and credentials | 10 |

For roles with many required skills and few preferences, the preferred budget
is capped at 45P/(1.5C + P), with a floor of one base point. P and C are the
weighted counts of preferred and core skills. Remaining points move to core.
Only applicable categories receive points. Largest-remainder allocation distributes
100 whole points. Each category rounds its weighted earned points to the nearest integer.
Strong, matched, partial and missing evidence earn 100%, 75%, 40% and 0%.
Unspecified skills have 0.6 weight in core skills. Optional skills have 0.5 weight
in preferred skills. Applied work measures the share of core skills demonstrated in
projects or employment, using preferred skills when there are no core skills.
A repeated keyword earns no extra credit. Date ranges use elapsed months and overlapping
roles count once. The same verified profiles, evidence links and evaluation month
produce the same score. Fresh AI extraction and interpretation can vary.
These weights are provisional. This compatibility estimate does not predict employer decisions.

## API

The [Express routes](backend/routes/resumeRoutes.js) use the `/api` prefix. Preserve the `resumeHistory` cookie across requests to access saved reports.

| Method | Path | Input or result |
| --- | --- | --- |
| GET | `/api/health` | Service status, database connection, and AI configuration |
| GET | `/api/roles` | Role IDs and preset descriptions |
| POST | `/api/resume/compare` | Multipart PDF field `resume` and either `roleId` or `jobDescription` |
| POST | `/api/resume/reanalyze` | JSON with `resumeText` or a saved `comparisonId` and a new `roleId` or `jobDescription` |
| GET | `/api/resume/history?limit=20` | Saved comparison summaries |
| GET | `/api/resume/:id` | One saved report |
| GET | `/api/resume/:id/chat` | Up to 50 saved turns, oldest first |
| POST | `/api/resume/:id/chat` | JSON such as `{"message":"Why did I lose points?"}`, with 1 to 2,000 characters |

Chat requires a saved, scored report. Send one message at a time per report. On HTTP 409, refresh the conversation or reanalyze an older report as directed. A verified rewrite includes `original`, `draft`, and `previewScore`. An empty `original` indicates a new summary.

## Deployment

[vercel.json](vercel.json) routes `/api` requests to the Express backend and other requests to the Vite frontend. Deploy from the repository root using Node.js 24.

1. Configure `GEMINI_API_KEY`, `NODE_ENV=production`, and `CLIENT_URL` with the exact HTTPS frontend origin. Add `MONGODB_URI` for saved reports and chat. Production ignores `LOCAL_MONGO`.
2. Keep credentials in server environment variables. Never commit `.env` files or expose secrets through `VITE_` variables.
3. Deploy a preview, check `/api/health`, and run a sample comparison. With MongoDB connected, reopen the report from history and send a chat message. Check the host's upload and execution limits before promoting the deployment.

## Testing

Run from the project root after installing all dependencies.

| Command | Scope |
|---|---|
| `npm --prefix backend test` | Offline regression suite with mocked model responses |
| `npm run build` | Optimized React build |
| `node backend/benchmark/private.mjs` | Built frontend with mocked API in Chrome, including privacy and file checks |
| `npm run pack:matcher` | Build an npm archive and test a clean offline install |
| `npm --prefix backend run test:live` | Six synthetic comparisons and 24 exact field-set checks |
| `node backend/benchmark/samples.mjs` | Three longer sample profiles with role presets |
| `npm --prefix backend run test:browser` | Built frontend, isolated MongoDB and live AI requests in headless Chrome |

The last three commands call the AI provider and may consume quota. The browser check needs
Chrome or a Playwright-compatible BROWSER_CHANNEL and a local MongoDB binary or
network access for its first download. Build the frontend before running it.
The isolated browser test covers file upload, custom jobs, requirement filtering,
chat, reuse under a different preset, mobile history and access from another browser.

The six fixtures check extracted skills, required skills, preferred skills and
missing skills. They do not measure hiring outcomes or agreement with employer
ATS products. Validate against independently annotated, consented resumes before
claiming real-world accuracy. Record false positives and negatives separately.
Treat any model timeout as an availability failure, not a low resume score.
