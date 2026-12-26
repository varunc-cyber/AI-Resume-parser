import PrivateCheck from './components/PrivateCheck';
import { readDocument } from './utils/document';
﻿import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  History,
  CircleHelp,
  X,
  FileText,
  Check,
  Copy,
  ShieldCheck,
  Upload,
  BriefcaseBusiness,
  ChevronRight,
  ArrowUpRight,
  LoaderCircle,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { SAMPLE_RESUMES } from './data/rolesData';
import { SAMPLE_CUSTOM_JD } from './utils/pdfParser';
import {
  checkBackendHealth,
  compareResumeWithBackend,
  reanalyzeResumeWithBackend,
  fetchComparisonHistory,
  fetchComparisonById,
  fetchRoles,
} from './services/resumeApi';
import { PointBreakdown, RequirementReport } from './components/Scorecard';
import ProfileEvidence from './components/ProfileEvidence';
import ReportChat from './components/ReportChat';
import ReviewArt from './components/ReviewArt';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/source-serif-4/latin-500.css';

function Sheet({ title, close, children }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <header>
          <h2>{title}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Report({ localAnalysis, data, edit, reset }) {
  const [copy, setCopy] = useState('Copy report');
  const card = data.scorecard;
  async function copyReport() {
    const lines = [
      data.fileName,
      data.jobDescriptionTitle,
      data.score + '/100',
      data.summary,
      ...(card?.categories || []).map((c) => c.label + ' ' + c.points + '/' + c.max + ' — ' + c.reason),
      ...(card?.requirements || []).map((r) => r.name + ' — ' + r.status + '. ' + r.reason),
      ...data.recommendations,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopy('Copied');
    } catch {
      setCopy('Clipboard unavailable');
    }
  }
  return (
    <main className="wrap">
      <div className="tools">
        <button onClick={edit}>
          <ArrowLeft />
          Edit comparison
        </button>
        <button onClick={copyReport}>
          <Copy />
          {copy}
        </button>
        <button onClick={reset}>
          <Plus />
          New analysis
        </button>
      </div>
      <h1>{data.jobDescriptionTitle}</h1>
      <p className="subtitle">
        {data.fileName} · {data._id ? 'Saved in history' : 'Unsaved report'}
      </p>
      <div className="report">
        <aside className="paper">
          <h2>Estimated ATS match</h2>
          <div className="number">
            {data.score}
            <span>/100</span>
          </div>
          <h3>{data.verdict}</h3>
          {card && <PointBreakdown card={card} score={data.score} />}
        </aside>
        <section className="paper review">
          <h2>Match summary</h2>
          <p>{data.summary}</p>
          {localAnalysis ? <p>Local analysis supports text only. Report chat is unavailable.</p> : <ReportChat report={data} />}
          <h3>What to improve</h3>
          <ol>
            {data.recommendations.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ol>
          {card ? (
            <RequirementReport card={card} />
          ) : (
            <p>Run this comparison again for a detailed breakdown.</p>
          )}
          <ProfileEvidence analysis={data} />
          <details className="source-profile">
            <summary>Extracted resume text</summary>
            <pre>{data.extractedResumeText}</pre>
          </details>
          {data.jdProfile?.preset && data.jdProfile.description && (
            <details className="source-profile">
              <summary>Preset job description</summary>
              <pre>{data.jdProfile.description}</pre>
            </details>
          )}
          {data.jobDescriptionText && (
            <details className="source-profile">
              <summary>Original job description</summary>
              <pre>{data.jobDescriptionText}</pre>
            </details>
          )}
        </section>
      </div>
    </main>
  );
}

export default function App() {
  const [resume, setResume] = useState(null);
  const [role, setRole] = useState('fullstack');
  const [custom, setCustom] = useState(true);
  const [jd, setJd] = useState('');
  const [report, setReport] = useState(null);
  const [modal, setModal] = useState('');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [health, setHealth] = useState(null);
  const file = useRef(null);
  const [roles, setRoles] = useState([]);
  const [roleError, setRoleError] = useState(false);
  const title = roles.find((r) => r.id === role);
  function loadRoles() {
    setRoleError(false);
    fetchRoles()
      .then(setRoles)
      .catch(() => setRoleError(true));
  }
  useEffect(() => {
    checkBackendHealth().then(setHealth);
    loadRoles();
  }, []);
  function reset() {
    setResume(null);
    setJd('');
    setCustom(true);
    setRole('fullstack');
    setReport(null);
    setError('');
    window.scrollTo(0, 0);
  }
  function selectFile(f) {
    setDrag(false);
    if (!f) return;
    if (!/\.(pdf|docx|txt)$/i.test(f.name) || !f.size || f.size > 15 * 1024 * 1024) {
      setError('Choose a non-empty PDF, DOCX or TXT file up to 15 MB.');
      return;
    }
    setResume({ file: f, name: f.name, size: (f.size / 1024).toFixed(1) + ' KB' });
    setError('');
  }
  function show(data) {
    setReport(data);
    setCustom(!!data.jobDescriptionText && !data.jdProfile?.preset);
    setJd(data.jobDescriptionText || '');
    setRole(data.roleId === 'custom' ? 'fullstack' : data.roleId);
    setResume({
      name: data.fileName,
      size: data.fileSize,
      text: data.extractedResumeText,
      id: data._id,
    });
    setModal('');
    setError('');
    window.scrollTo(0, 0);
  }
  async function analyze(e) {
    e.preventDefault();
    if (busy) return;
    if (!custom && !title) return setError('Select an available preset role.');
    if (!resume) return setError('Choose a resume or try a sample first.');
    if (custom && jd.trim().length < 16)
      return setError('Paste a longer job description or choose a preset role.');
    setError('');
    setBusy(true);
    const target = {
      roleId: custom ? 'custom' : role,
      jobDescription: custom ? jd.trim() : '',
      jobDescriptionTitle: custom ? '' : title.name,
    };
    try {
      const localFile = resume.file && !/\.pdf$/i.test(resume.file.name);
      const result = resume.file && !localFile
        ? await compareResumeWithBackend({ ...target, file: resume.file })
        : await reanalyzeResumeWithBackend({
            ...target,
            resumeText: localFile ? await readDocument(resume.file) : resume.id ? '' : resume.text,
            comparisonId: resume.id || '',
            fileName: resume.name,
            fileSize: resume.size,
          });
      show(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function history(id) {
    setModal('History');
    setHistoryError('');
    setItems(null);
    try {
      if (id) show(await fetchComparisonById(id));
      else setItems(await fetchComparisonHistory());
    } catch (err) {
      setHistoryError(err.message);
    }
  }
  return (
    <>
      <header className="mast">
        <div className="wrap">
          <button className="brand" onClick={reset} disabled={busy}>
            <span>
              <FileText />
              <Check />
            </span>
            ResumeLens
          </button>
          <nav>
            <button disabled={busy} onClick={() => history()}>
              <History />
              History
            </button>
            <button aria-label="How it works" onClick={() => setModal('How it works')}>
              <CircleHelp />
              How it works
            </button>
          </nav>
        </div>
      </header>
      {report ? (
        <Report localAnalysis={health?.localAnalysis} key={report._id} data={report} reset={reset} edit={() => setReport(null)} />
      ) : (
        <main className="wrap">
          <div className="intro">
            <div>
              <h1>Check your resume</h1>
              <p className="subtitle">
                Compare your resume with a job, see what’s missing and get specific feedback.
              </p>
              <button className="private-link" onClick={() => setModal('Private skill check')}>
                <ShieldCheck /> Check skills without uploading
              </button>
            </div>
            <ReviewArt />
          </div>
          <form className="paper desk" onSubmit={analyze}>
            <fieldset disabled={busy}>
              <div className="column">
                <h2>
                  <FileText />
                  Your resume
                </h2>
                <input
                  ref={file}
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf"
                  hidden
                  onChange={(e) => {
                    selectFile(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className={'drop' + (drag ? ' over' : '')}
                  onClick={() => file.current.click()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!busy) selectFile(e.dataTransfer.files[0]);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                >
                  <span className="upload-icon">{resume ? <Check /> : <Upload />}</span>
                  <strong>{resume?.name || 'Drop your resume here'}</strong>
                  <span>{resume?.size || 'PDF, DOCX or TXT, up to 15 MB'}</span>
                  <span className="browse">{resume ? 'Replace file' : 'Browse files'}</span>
                </button>
                <button type="button" className="link" onClick={() => setModal('Sample resumes')}>
                  Try a sample resume <ArrowUpRight />
                </button>
              </div>
              <div className="column">
                <h2>
                  <BriefcaseBusiness />
                  Target job
                </h2>
                <div className="modes">
                  {['Job description', 'Preset role'].map((label, i) => (
                    <button
                      type="button"
                      key={label}
                      aria-pressed={custom === (i === 0)}
                      onClick={() => {
                        setCustom(i === 0);
                        setError('');
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {custom ? (
                  <>
                    <textarea
                      aria-label="Job description"
                      placeholder="Paste the job description here, including responsibilities and required skills…"
                      value={jd}
                      maxLength={16000}
                      onChange={(e) => setJd(e.target.value)}
                    />
                    <div className="under">
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setJd(jd ? '' : SAMPLE_CUSTOM_JD);
                          setError('');
                        }}
                      >
                        {jd ? 'Clear text' : 'Use sample description'}
                        {!jd && <ArrowUpRight />}
                      </button>
                      <span>{jd.length.toLocaleString()} / 16,000</span>
                    </div>
                  </>
                ) : (
                  <div className="preset">
                    {roleError ? (
                      <button type="button" className="link" onClick={loadRoles}>
                        Retry loading presets
                      </button>
                    ) : !roles.length ? (
                      <p role="status">Loading roles?</p>
                    ) : (
                      <>
                        <select
                          aria-label="Preset role"
                          value={role}
                          onChange={(e) => {
                            setRole(e.target.value);
                            setError('');
                          }}
                        >
                          {[...new Set(roles.map((r) => r.group))].map((group) => (
                            <optgroup key={group} label={group}>
                              {roles
                                .filter((r) => r.group === group)
                                .map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.name}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        {title && (
                          <>
                            <p>{title.summary}</p>
                            <small>{title.years ? title.experience : 'Entry level'}</small>
                            <p>
                              <strong>Required skills</strong>
                              <br />
                              {title.skills
                                .filter((s) => s.importance === 'Critical')
                                .map((s) => s.name)
                                .join(', ')}
                            </p>
                            <button
                              className="link"
                              type="button"
                              onClick={() => setModal('Job description')}
                            >
                              View full job description <ArrowUpRight />
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <footer>
              <p>
                <ShieldCheck />{' '}
                <span>
                  AI processes your resume and job details. Saved reports are stored on the server and
                  linked to this browser.
                </span>
              </p>
              <button className="primary" disabled={busy}>
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    Analyze resume <ArrowRight />
                  </>
                )}
              </button>
            </footer>
          </form>
          {busy && (
            <p role="status" className="notice">
              Checking source evidence and calculating your score. Scanned PDFs may take longer.
            </p>
          )}
          {health && (health.status !== 'UP' || (!health.localAnalysis && !health.geminiConfigured) || !health.mongoConnected) && (
            <p className="notice">
              {health.status !== 'UP'
                ? 'Server unavailable.'
                : (!health.localAnalysis && !health.geminiConfigured)
                  ? 'The AI service needs a server API key.'
                  : 'History and chat are offline. You can still analyze a resume.'}
              <button className="link" onClick={() => checkBackendHealth().then(setHealth)}>
                <RotateCcw />
                Check again
              </button>
            </p>
          )}
        </main>
      )}
      <footer className="wrap foot">
        <a href="https://github.com/varunc-cyber/AI-Resume-parser" target="_blank" rel="noopener noreferrer">ResumeLens on GitHub</a>
        <button onClick={() => setModal('Data and privacy')}>Data and privacy</button>
      </footer>
      {modal && (
        <Sheet title={modal} close={() => setModal('')}>
          {modal === 'Job description' && title && (
            <div className="role-detail">
              <h3>{title.name}</h3>
              <p>{title.summary}</p>
              <h3>Responsibilities</h3>
              <ul>
                {title.duties.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <h3>Experience</h3>
              <p>{title.experience}</p>
              {['Critical', 'Recommended', 'Nice-to-Have'].map((priority, i) => {
                const names = title.skills.filter((s) => s.importance === priority).map((s) => s.name);
                return (
                  names.length > 0 && (
                    <div key={priority}>
                      <h3>{['Required skills', 'Preferred skills', 'Nice to have'][i]}</h3>
                      <p>{names.join(', ')}</p>
                    </div>
                  )
                );
              })}
              <button
                className="primary"
                onClick={() => {
                  if (
                    jd.trim() &&
                    jd !== title.description &&
                    !window.confirm('Replace the text in the job description field with this preset?')
                  )
                    return;
                  setJd(title.description);
                  setCustom(true);
                  setModal('');
                  setError('');
                }}
              >
                Customize description <ArrowRight />
              </button>
            </div>
          )}
          {modal === 'Sample resumes' &&
            SAMPLE_RESUMES.map((s) => (
              <button
                className="record"
                key={s.id}
                onClick={() => {
                  setResume({ name: s.fileLabel, size: 'Sample resume', text: s.mockExtractedText });
                  if (custom && !jd.trim()) {
                    setRole(s.roleId);
                    setCustom(false);
                  }
                  setError('');
                  setModal('');
                }}
              >
                <span>{s.name}</span>
                <ChevronRight />
              </button>
            ))}
          {modal === 'Private skill check' && <PrivateCheck />}
          {modal === 'History' &&
            (historyError ? (
              <p role="alert">{historyError}</p>
            ) : !items ? (
              <p>Loading reports…</p>
            ) : items.length ? (
              items.map((r) => (
                <button className="record" key={r._id} onClick={() => history(r._id)}>
                  <span>
                    {r.fileName}
                    <small>
                      {r.jobDescriptionTitle} · {new Date(r.createdAt).toLocaleDateString()}
                    </small>
                  </span>
                  <b>{r.score}/100</b>
                  <ChevronRight />
                </button>
              ))
            ) : (
              <p>No saved reports yet. Analyze a resume to start your history.</p>
            ))}
          {modal === 'How it works' && (
            <>
              <h3>Choose a target</h3>
              <p>
                Upload a PDF, DOCX or TXT file or use a sample. Paste a job description or select a preset role and preview
                its requirements.
              </p>
              <h3>Review the evidence</h3>
              <p>
                AI extracts facts. The server checks source excerpts and scores skills, applied work,
                experience, duties and qualifications. Expand each category to see deductions.
              </p>
              <h3>Improve your draft</h3>
              <p>
                Ask the assistant about gaps or request a rewrite. Check the facts before copying it.
                Scores estimate alignment and cannot predict hiring decisions.
              </p>
            </>
          )}
          {modal === 'Data and privacy' && (
            <p>
              The server sends resume text and job criteria to an AI service. Scanned PDFs may be sent in
              full. MongoDB stores extracted text, results and up to 50 conversation turns per report.
              The assistant uses recent messages and relevant report details. A browser cookie controls
              access. Clearing it removes your access but does not delete the stored records.
            </p>
          )}
        </Sheet>
      )}
    </>
  );
}
