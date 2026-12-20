import { Rich } from "./Employee";
import PdfTable from "../components/PdfTable";
import { withTables } from "../tables";
import { useLayoutEffect, useRef, useState } from "react";
import { api } from "../api";
import { DEF, ROLES, getPlan, rk } from "../data";
import { cleanDays, example, parseDraft, promptFor } from "../importPlan";

export default function PlanImport({ position, plans, close, onImported }) {
  const pdfSource = useState(null);
  const [source] = useState(plans);
  const [raw, setRaw] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [days, setDays] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const heading = useRef(null);
  const alert = useRef(null);
  const reviewing = !!days;

  useLayoutEffect(() => {
    const target = heading.current;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }, [reviewing]);

  useLayoutEffect(() => {
    if (!error) return;
    alert.current.focus({ preventScroll: true });
    alert.current.scrollIntoView({ block: "center" });
  }, [error]);

  const role = ROLES.find(r => rk(r) === position);
  const count = getPlan(source, position).days.length;

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(promptFor(role));
      setCopyStatus("Prompt copied.");
    } catch {
      setCopyStatus("Open the prompt below and copy the text manually.");
    }
  }

  function review() {
    setError("");
    try {
      setDays(parseDraft(raw));
    } catch (e) {
      setError({ message: e.message });
    }
  }

  function change(i, edit) {
    const next = days.slice();
    next[i] = { ...days[i], sections: days[i].sections.map(s => ({ ...s })), quiz: structuredClone(days[i].quiz) };
    edit(next[i]);
    setDays(next);
    setError("");
  }

  async function save() {
    try {
      const additions = cleanDays(days).map((d,i) => ({
        ...d, id: "d" + crypto.randomUUID(),
        sections: d.sections.map((s,j) => ({ ...withTables(s, days[i].sections[j].tables), id: "s" + crypto.randomUUID(), sub: "", video: "" })),
      }));
      if (!confirm(`Append ${days.length} day(s) after ${count} existing day(s) for ${role}? Employees will see the changes.`)) return;
      setBusy("Saving…");
      const plan = await api.appendDays({
        position_key: position, expected: source[position] ?? null,
        inherited: source.default ?? null, builtin: DEF, additions,
      });
      onImported(position, plan);
      close();
    } catch (e) {
      setError({ message: e.message, validation: e.message.startsWith("Select the original") });
    } finally {
      setBusy("");
    }
  }

  return <>
    <header ref={heading} tabIndex={-1} aria-labelledby="import-title">
      <div className="eyebrow">{role}</div>
      <h1 id="import-title">{days ? "Review imported days" : "Import onboarding"}</h1>
      {days && <strong>{days.length} {days.length === 1 ? "day" : "days"} ready for review. Nothing has been saved yet.</strong>}
    </header>
    {!days ? <div className="card">
      <h3>1. Prepare your plan</h3>
      <p>Copy the prompt into ChatGPT Free and attach an approved PDF or paste its text.
        Leave out personal and confidential information. Fit never contacts an AI service.</p>
      <div className="row">
        <button className="alt" onClick={copyPrompt}>Copy AI prompt</button>
        <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>
      </div>
      <div role="status">{copyStatus}</div>
      <details><summary>View prompt</summary>
        <textarea aria-label="AI prompt" readOnly rows={10} value={promptFor(role)} onFocus={e => e.target.select()} />
      </details>
      <h3>2. Paste your plan</h3>
      <p>Free usage limits may apply. You can also edit the template yourself without using ChatGPT.</p>
      {!raw && <button className="link" onClick={() => { setRaw(example); setError(""); }}>Use editable template</button>}
      <label className="fl">Onboarding JSON
        <textarea rows={10} spellCheck={false} value={raw}
          onChange={e => { setRaw(e.target.value); setError(""); }} />
      </label>
    </div> : <>
      <p>For each table marker, select the original area from your PDF. Check the draft against your source, including correct answers. Leaving this page discards unsaved edits.
        Your {count} existing days will stay in place.
        {!source[position] && " This creates a position-specific copy of the default plan."}</p>
      <fieldset disabled={!!busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {days.map((d, i) => <div className="dayc" key={i}>
          <h3>Day {count + i + 1}</h3>
          <label className="fl">Day name<input type="text" maxLength={150} value={d.name}
            onChange={e => change(i, day => day.name = e.target.value)} /></label>
          {d.sections.map((s, j) => <div key={j}>
            <label className="fl">Section title<input type="text" maxLength={200} value={s.title}
              onChange={e => change(i, day => day.sections[j].title = e.target.value)} /></label>
            <label className="fl">Content<textarea rows={6} maxLength={8000} value={s.body}
              onChange={e => change(i, day => day.sections[j].body = e.target.value)} /></label>
            <details className="section-preview">
              <summary>Preview section</summary>
              <div className="body"><Rich text={s.body} tables={s.tables} /></div>
            </details>
            <PdfTable section={s} source={pdfSource}
              update={patch => change(i, day => Object.assign(day.sections[j], patch))} />
          </div>)}
          <label className="fl">Next day’s recap (headline, then one point per line)
            <textarea rows={4} maxLength={2500} value={d.recap}
              onChange={e => change(i, day => day.recap = e.target.value)} /></label>
          <h3>End-of-day quiz</h3>
          {d.quiz.map((q, j) => <div key={j} className="qedit">
            <label className="fl">Question<input type="text" maxLength={500} value={q.q}
              onChange={e => change(i, day => day.quiz[j].q = e.target.value)} /></label>
            <div className="muted">Tap the circle to mark the correct answer.</div>
            {q.o.map((o, k) => <div key={k} className={"aopt" + (q.a === k ? " right" : "")}>
              <button className={"mark" + (q.a === k ? " on" : "")} aria-pressed={q.a === k}
                aria-label={`Mark answer ${k + 1} as correct`}
                onClick={() => change(i, day => day.quiz[j].a = k)}>{q.a === k ? "✓" : ""}</button>
              <input type="text" aria-label={`Answer ${k + 1}`} maxLength={300} value={o}
                onChange={e => change(i, day => day.quiz[j].o[k] = e.target.value)} />
              {q.a === k && <span className="ctag">Correct</span>}
            </div>)}
          </div>)}
          {days.length > 1 && <button className="alt" onClick={() => setDays(days.filter((_, n) => n !== i))}>Remove day</button>}
        </div>)}
      </fieldset>
    </>}
    {error && <div ref={alert} tabIndex={-1} role="alert" className="card import-error">
      <strong>{days ? (error.validation ? "Table needed before saving" : "Could not confirm save") : "Could not open the draft"}</strong>
      <div>{error.message}</div>
    </div>}
    <div className="row">
      <button disabled={!!busy} onClick={days ? save : review}>
        {busy || (days ? "Append to " + role : "Review draft")}
      </button>
      <button className="alt" disabled={!!busy} onClick={() => {
        if (!raw || confirm("Discard this draft?")) close();
      }}>Cancel</button>
    </div>
  </>;
}
