import { useState } from "react";
import { api } from "../api";
import { DEF, ROLES, getPlan, rk } from "../data";
import { Head } from "./Employee";
import { cleanDays, example, parseDraft, promptFor } from "../importPlan";

export default function PlanImport({ position, plans, close, onImported }) {
  const [source] = useState(plans);
  const [raw, setRaw] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [days, setDays] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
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
      setError(e.message);
    }
  }

  function change(i, edit) {
    const next = structuredClone(days);
    edit(next[i]);
    setDays(next);
    setError("");
  }

  async function save() {
    try {
      const additions = cleanDays(days).map(d => ({
        ...d, id: "d" + crypto.randomUUID(),
        sections: d.sections.map(s => ({ ...s, id: "s" + crypto.randomUUID(), sub: "", video: "" })),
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
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  return <>
    <Head ey={role} t={days ? "Review imported days" : "Import onboarding"} />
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
      <p>Check the draft against your source, including correct answers. Leaving this page discards unsaved edits.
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
    {error && <p role="alert">{error}</p>}
    <div className="row">
      <button disabled={!!busy || !raw.trim()} onClick={days ? save : review}>
        {busy || (days ? "Append to " + role : "Review draft")}
      </button>
      <button className="alt" disabled={!!busy} onClick={() => {
        if (!raw || confirm("Discard this draft?")) close();
      }}>Cancel</button>
    </div>
  </>;
}
