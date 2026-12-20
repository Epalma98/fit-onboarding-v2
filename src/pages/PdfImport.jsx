import { useState } from "react";
import { api } from "../api";
import { DEF, ROLES, getPlan, rk } from "../data";
import { Head } from "./Employee";
import { cleanDays, MAX_BYTES } from "../../supabase/functions/import-pdf/validate.js";

export default function PdfImport({ position, plans, close, onImported }) {
  const [source] = useState(plans);
  const [file, setFile] = useState(null);
  const [days, setDays] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const role = ROLES.find(r => rk(r) === position);
  const count = getPlan(source, position).days.length;

  async function generate() {
    if (!file?.size || file.type !== "application/pdf" || file.size > MAX_BYTES)
      return setError("Choose a nonempty PDF up to 5 MiB.");
    setError("");
    setBusy("Generating draft…");
    try {
      setDays(cleanDays(await api.importPdf(file)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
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
    <Head ey={role} t={days ? "Review imported days" : "Import PDF with AI"} />
    {!days ? <div className="card">
      <p>Only upload material approved for sharing with Anthropic. Avoid personal or confidential data.
        Up to 5 MiB and five attempts per manager per UTC day, including AI failures.</p>
      <label className="fl">Onboarding PDF
        <input type="file" accept="application/pdf" disabled={!!busy}
          onChange={e => { setFile(e.target.files[0]); setError(""); }} />
      </label>
    </div> : <>
      <p>Check the draft against {file.name}, including correct answers. Leaving this page discards unsaved edits.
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
      <button disabled={!!busy || !file} onClick={days ? save : generate}>
        {busy || (days ? "Append to " + role : "Generate draft")}
      </button>
      <button className="alt" disabled={!!busy} onClick={() => {
        if (!days || confirm("Discard this draft?")) close();
      }}>Cancel</button>
    </div>
  </>;
}
