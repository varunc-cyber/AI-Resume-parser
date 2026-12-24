# ResumeLens | AI Resume Parser

Compare a PDF or sample resume with a job description or one of 25 role presets.
Inspect requirement evidence, category deductions and a prioritized list of gaps.
Open the report assistant for questions, proposed edits and preview scores.
The React workspace requires the Express API and a Gemini key. MongoDB enables
saved history, reuse of parsed profiles and chat. The standalone HTML demo
is separate and does not provide these backend features.

## Getting started

Use Node 24. Copy backend/.env.example to backend/.env for a fresh setup.
Configure GEMINI_API_KEY and either LOCAL_MONGO=true for development or a valid
MONGODB_URI. Keep secrets out of version control.

### Run the Full Stack Application

#### Option A: Run Both Frontend & Backend Together (Recommended)
From the root directory:
```bash
# 1. Install all dependencies (root, frontend, and backend)
npm run install:all

# 2. Start both servers concurrently
npm run dev
```
- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000`

---

#### Option B: Run Individually

**Start the Backend (Port 5000)**:
```bash
cd backend
npm install
npm run dev     # or 'npm start'
```

**Start the Frontend (Port 3000)**:
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:3000` in your browser. All `/api/*` calls are automatically proxied from Vite to the Express backend at `http://localhost:5000`.

---

### Standalone Vanilla HTML / CSS / JS Version

A pure HTML, CSS, and JavaScript version is also available in [`vanilla-html-version/`](file:///e:/AI-Resume%20parser/vanilla-html-version/).
You can open [`vanilla-html-version/index.html`](file:///e:/AI-Resume%20parser/vanilla-html-version/index.html) directly in any web browser without needing Node or any build tools!

---


## Production setup

The root vercel.json routes /api to the backend and other paths to the frontend.
Configure GEMINI_API_KEY, MONGODB_URI, NODE_ENV=production and CLIENT_URL
(the exact HTTPS frontend origin) on the server. Never expose these secrets
through frontend variables. Verify /api/health, database connectivity, uploads,
history and chat on a preview before promoting it. Check host-specific request
size and duration limits separately from the local 15 MB upload limit.

## Local reliability checks

Use Node 22.13+ or Node 24. Install dependencies with `npm run install:all`.
Copy `backend/.env.example` to `backend/.env` for a new setup and configure the Gemini key.
Run `npm run dev` and check `http://localhost:3000/api/health`.

- Set `LOCAL_MONGO=true` in development to run MongoDB on loopback with data under
  `backend/.mongo-data/`. The first launch downloads MongoDB. Run one backend per data directory.
- For Atlas, set `LOCAL_MONGO=false` and use the connection URI from the active cluster.
  Local records stay local. Production and Vercel ignore local mode.
- History uses an HTTP-only browser cookie. Clearing it removes access to that history.
  Use the same hostname for subsequent visits. Legacy unowned records remain private.
- Scans with fewer than 50 selectable letters or digits are sent as full PDFs to Gemini
  for transcription. Text resumes send extracted text for analysis.
- Run `npm --prefix backend test` for offline regression tests and `npm run build` for the UI.

## ATS 1.2 scoring

The compare and reanalysis endpoints return a versioned `scorecard`. Gemini extracts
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
produce the same score. Fresh Gemini extraction and interpretation can vary.
These weights are provisional. This compatibility estimate does not predict employer decisions.

## Phase 4 resume agent API

Use the cookie from the browser that saved a scored comparison. Both endpoints
require MongoDB. Older records without structured reports need reanalysis.

- GET /api/resume/:id/chat returns up to 50 saved turns, oldest first.
- POST /api/resume/:id/chat accepts JSON `{"message":"Why did I lose points?"}`
  with 1 to 2000 characters. Send one request at a time per report. On HTTP 409,
  refresh conversation history or reanalyze a legacy report as directed.
- The response data contains question, answer, tools and createdAt. A verified
  preview also returns original, draft and previewScore. An empty original
  denotes a new summary. Show the draft for review. No edits are applied.

Gemini receives the last six turns and selected report context. Rewrite previews
may send the revised text for parsing and recalculate the score. Model verification
can miss factual errors. Review drafts before use. Chat uses the analysis rate limit.

## Phase 6 verification

Run from the project root after installing all dependencies.

| Command | Scope |
|---|---|
| `npm --prefix backend test` | Offline regression suite with mocked model responses |
| `npm run build` | Optimized React build |
| `npm --prefix backend run test:live` | Six synthetic comparisons and 24 exact field-set checks |
| `node backend/benchmark/samples.mjs` | Three longer sample profiles with role presets |
| `npm --prefix backend run test:browser` | Built frontend, isolated MongoDB and live Gemini in headless Chrome |

The last three commands call Gemini and may consume quota. The browser check needs
Chrome or a Playwright-compatible BROWSER_CHANNEL and a local MongoDB binary or
network access for its first download. Build the frontend before running it.
The isolated browser test covers file upload, custom jobs, requirement filtering,
chat, reuse under a different preset, mobile history and access from another browser.

The six fixtures check extracted skills, required skills, preferred skills and
missing skills. They do not measure hiring outcomes or agreement with employer
ATS products. Validate against independently annotated, consented resumes before
claiming real-world accuracy. Record false positives and negatives separately.
Treat any model timeout as an availability failure, not a low resume score.
