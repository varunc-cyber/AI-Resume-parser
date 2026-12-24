import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy, LoaderCircle, MessageSquareText, RefreshCw, X } from 'lucide-react';
import { reportChat } from '../services/resumeApi';
import './ReportChat.css';

function Draft({ turn, score }) {
  const [copy, setCopy] = useState('');
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(turn.draft);
      setCopy('Copied');
    } catch {
      setCopy('Select the proposed text and copy it manually.');
    }
  }
  return <section className="rc-draft" aria-label="Review proposed edit">
    <div>
      <h4>Original <span>{score}/100</span></h4>
      <p>{turn.original || 'New summary'}</p>
    </div>
    <div>
      <h4>Proposed <span>{turn.previewScore}/100</span></h4>
      <p>{turn.draft}</p>
    </div>
    <footer>
      <button onClick={copyDraft}>{copy === 'Copied' ? <Check size={15}/> : <Copy size={15}/>}
        {copy === 'Copied' ? copy : 'Copy draft'}</button>
      <small role="status">{copy === 'Copied' ? 'Draft copied to clipboard.' : copy || 'Review the facts before using this edit.'}</small>
    </footer>
  </section>;
}

function Turn({ turn, score }) {
  return <article className="rc-turn">
    <p className="rc-question">{turn.question}</p>
    <div className="rc-answer">
      {turn.answer.split(/(\*\*[^*]+\*\*)/g).map((text,i) =>
        i % 2 ? <strong key={i}>{text.slice(2,-2)}</strong> : text)}
    </div>
    {turn.draft && <Draft turn={turn} score={score}/>}
  </article>;
}

export default function ReportChat({ report }) {
  const id = report._id || report.id;
  const dialog = useRef(null);
  const log = useRef(null);
  const input = useRef(null);
  const active = useRef(null);
  const [turns, setTurns] = useState([]);
  const [text, setText] = useState('');
  const [pending, setPending] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const busy = loading || !!pending;

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    const area = log.current;
    if (!area) return;
    const latest = area.querySelector('.rc-turn:last-child');
    // Keep the beginning of long replies visible without scrolling the page behind the dialog.
    area.scrollTop = area.scrollHeight;
    if (latest) {
      const distance = latest.getBoundingClientRect().top - area.getBoundingClientRect().top;
      if (distance < 0) area.scrollTop += distance - 12;
    }
  }, [turns,pending,error]);

  if (!id || !report.scorecard) return <p className="rc-offline">
    {id ? 'Reanalyze this resume to enable chat.' : 'Chat needs a saved report. Reanalyze when history is connected.'}
  </p>;

  const gap = report.scorecard.requirements.find(r => r.priority && r.status === 'missing');
  const suggestions = [
    'Where did I lose the most points?',
    gap && gap.name.length < 45 ? 'How can I address the gap in ' + gap.name + '?' : 'Which skills should I develop next?',
    'Rewrite my professional summary for this role.'
  ];

  async function request(question) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError('');
    if (question) {
      setPending(question);
      setText('');
    } else {
      setLoading(true);
      setReady(false);
    }
    try {
      const data = await reportChat(id, controller.signal, question);
      if (controller.signal.aborted) return;
      setTurns(previous => question ? [...previous,data].slice(-50) : data);
      setReady(true);
    } catch (e) {
      if (controller.signal.aborted) return;
      if (question) setText(question);
      setError(e instanceof TypeError ? 'Connection lost. Refresh the conversation before resending.' : e.message);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) {
        setPending('');
        setLoading(false);
      }
    }
  }

  function open() {
    dialog.current.showModal();
    if (window.matchMedia('(pointer: fine)').matches) input.current.focus();
    if (!active.current) request();
    log.current.scrollTop = log.current.scrollHeight;
  }

  function submit(e) {
    e.preventDefault();
    if (ready && !busy && text.trim()) {
      request(text.trim());
      input.current.focus();
    }
  }

  return <>
    <button className="rc-open" onClick={open} aria-haspopup="dialog">
      <MessageSquareText size={19}/> Ask AI about this report <ArrowUpRight size={17}/>
    </button>
    <dialog ref={dialog} className="report-chat" aria-labelledby="rc-title"
      onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}>
      <div className="rc-shell">
        <header>
          <div><h2 id="rc-title">Resume assistant</h2>
            <p>{report.fileName} · {report.score}/100</p>
          </div>
          <button disabled={busy} onClick={()=>request()} aria-label="Refresh conversation"><RefreshCw size={18}/></button>
          <button onClick={()=>dialog.current.close()} aria-label="Close assistant"><X size={21}/></button>
        </header>
        <div className="rc-log" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
          {ready && !turns.length && !pending && <div className="rc-start">
            <h3>What would you like to improve?</h3>
            <p>Ask about your match for {report.jdProfile?.title || report.jobDescriptionTitle || 'this role'} or choose a starting point.</p>
            {suggestions.map(q=><button key={q} onClick={()=>request(q)}>{q}<ArrowUpRight size={17}/></button>)}
          </div>}
          {turns.map((turn,i)=><Turn key={turn.createdAt || i} turn={turn} score={report.score}/>)}
          {pending && <p className="rc-question">{pending}</p>}
          {busy && <p className="rc-status" role="status"><LoaderCircle size={17}/>{pending ? 'Reviewing your report…' : 'Loading conversation…'}</p>}
        </div>
        <form onSubmit={submit}>
          {error && <div className="rc-error" role="alert">{error}<button type="button" onClick={()=>request()}>Refresh chat</button></div>}
          <div className="rc-composer">
            <textarea ref={input} rows={2} maxLength={2000} value={text} readOnly={!!pending}
              aria-label="Message the resume assistant" placeholder="Ask about a skill, score or bullet…"
              onChange={e=>setText(e.target.value)} onKeyDown={e=>{
                if (e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
              }}/>
            <button aria-label="Send message" disabled={!ready || busy || !text.trim()}><ArrowUp size={21}/></button>
          </div>
          <small>Saved with this report. AI uses recent messages and report details. {text.length>1800 && text.length+'/2000'}</small>
        </form>
      </div>
    </dialog>
  </>;
}
