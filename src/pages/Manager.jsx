import PdfTable from "../components/PdfTable";
import { withTables } from "../tables";
import PlanImport from "./PlanImport";
import { useState } from "react";

const Ico = ({ d }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const UP = <path d="M6 15l6-6 6 6" />, DOWN = <path d="M6 9l6 6 6-6" />;
const TRASH = <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />;
import { Head } from "./Employee";
import { ROLES, rk, uid, getPlan, items } from "../data";

export function ProgressPage({ emps, plans, onAssign }) {
  return (
    <>
      <Head t="Employee Progress" />
      <p className="muted">New employees appear here after they open the app. Assign a position and hire date to give them their onboarding.</p>
      <div className="wrap">
        <table>
          <thead><tr>{["Employee", "Position", "Hire date", "Progress", "Status", "Quiz avg"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {emps.map((e) => {
              const pos = e.assign.position || "";
              const its = items(getPlan(plans, pos));
              const dn = its.filter((x) => e.progress.done && e.progress.done[x.id]).length;
              const ok = pos && dn >= its.length;
              const qz = Object.values(e.progress.quiz || {});
              const qa = qz.length ? Math.round(qz.reduce((a, b) => a + b, 0) / qz.length) + "%" : "—";
              return (
                <tr key={e.id}>
                  <td>{e.profile.name || "Unknown"}<div className="muted" style={{ fontSize: 12 }}>{[e.profile.email, e.profile.phone].filter(Boolean).join(", ")}</div></td>
                  <td>
                    <select name={`position-${e.id}`} value={pos} onChange={(ev) => onAssign(e.id, { ...e.assign, position: ev.target.value })}>
                      <option value="">Unassigned</option>{ROLES.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </td>
                  <td><input type="date" name={`hire-date-${e.id}`} value={e.assign.hireDate || ""} onChange={(ev) => onAssign(e.id, { ...e.assign, hireDate: ev.target.value })} /></td>
                  <td>{pos ? <><div className="bar"><i style={{ width: (100 * dn) / its.length + "%" }} /></div><small className="muted">{dn} / {its.length}</small></> : "—"}</td>
                  <td><span className={"tag" + (ok ? " ok" : "")}>{!pos ? "Unassigned" : ok ? "Completed" : dn ? "In progress" : "Not started"}</span></td>
                  <td>{qa}</td>
                </tr>
              );
            })}
            {!emps.length && <tr><td colSpan="6" className="muted">No employees yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SecForm({ s, onSave, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setSaving(true);
    try {
      await onSave(withTables(f, f.tables));
    } catch (e) {
      setError(e.name === "QuotaExceededError" ? "Browser storage is full. Try a smaller table image." : e.message);
      setSaving(false);
    }
  }
  const [f, setF] = useState({ tables: s.tables, title: s.title, sub: s.sub || "", body: s.body, video: s.video || "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="card" style={{ margin: "8px 0" }}>
      <label className="fl">Section title<input type="text" name="title" value={f.title} onChange={set("title")} /></label>
      <label className="fl">Subtitle (one line under the title)<input type="text" name="subtitle" value={f.sub} onChange={set("sub")} /></label>
      <label className="fl">Content (blank line = new paragraph; start a line with # for a heading)<textarea name="body" style={{ minHeight: 160 }} value={f.body} onChange={set("body")} /></label>
      <PdfTable section={f} update={patch => setF({ ...f, ...patch })} />
      <label className="fl">Video link (.mp4/.webm URL, or a YouTube, Vimeo or Loom link)<input type="text" name="video" value={f.video} onChange={set("video")} /></label>
      {error && <p role="alert">{error}</p>}
      <div className="row"><button disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
        <button disabled={saving} className="alt" onClick={onCancel}>Cancel</button></div>
    </div>
  );
}

function DayForm({ d, onSave, onCancel }) {
  const [name, setName] = useState(d.name);
  const [recap, setRecap] = useState(d.recap || "");
  const [qs, setQs] = useState(JSON.parse(JSON.stringify(d.quiz || [])));
  const upd = (n, patch) => setQs(qs.map((q, i) => (i === n ? { ...q, ...patch } : q)));
  const setOpt = (n, j, text) => upd(n, { o: qs[n].o.map((o, k) => (k === j ? text : o)) });
  const addOpt = (n) => upd(n, { o: [...qs[n].o, ""] });
  const delOpt = (n, j) => {
    const q = qs[n];
    upd(n, { o: q.o.filter((_, k) => k !== j), a: q.a === j ? 0 : q.a > j ? q.a - 1 : q.a });
  };
  const save = () => {
    const quiz = qs.map((q) => {
      const o = []; let a = 0;
      q.o.forEach((t, j) => { if (t.trim()) { if (j === q.a) a = o.length; o.push(t.trim()); } });
      return { q: q.q.trim(), o, a };
    }).filter((q) => q.q && q.o.length > 1);
    onSave({ name, recap, quiz });
  };
  return (
    <div className="dayform">
      <label className="fl">Day name<input type="text" name="day-name" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="fl">Key takeaways for the next day’s recap (first line = headline, each line after = a checkmark point)
        <textarea name="recap" style={{ minHeight: 110 }} value={recap} onChange={(e) => setRecap(e.target.value)} /></label>
      <h3 style={{ marginTop: 22 }}>End-of-day quiz</h3>
      {!qs.length && <p className="muted">No questions yet. Add one below.</p>}
      {qs.map((q, n) => (
        <div className="qedit" key={n}>
          <label className="fl">Question {n + 1}<input type="text" name={`question-${n}`} value={q.q} placeholder="Type the question" onChange={(e) => upd(n, { q: e.target.value })} /></label>
          <div className="muted" style={{ marginBottom: 8 }}>Answers. Tap the circle to mark the correct one.</div>
          {q.o.map((o, j) => (
            <div className={"aopt" + (q.a === j ? " right" : "")} key={j}>
              <button type="button" className={"mark" + (q.a === j ? " on" : "")} title="Mark as the correct answer" aria-label={`Mark answer ${j + 1} as correct`} onClick={() => upd(n, { a: j })}>{q.a === j ? "✓" : ""}</button>
              <input type="text" name={`answer-${n}-${j}`} value={o} placeholder={`Answer ${j + 1}`} onChange={(e) => setOpt(n, j, e.target.value)} />
              {q.a === j && <span className="ctag">Correct</span>}
              <button type="button" className="ico" title="Remove answer" aria-label={`Remove answer ${j + 1}`} disabled={q.o.length <= 2} onClick={() => delOpt(n, j)}><Ico d={TRASH} /></button>
            </div>
          ))}
          <div className="row" style={{ margin: "10px 0 0" }}>
            <button type="button" className="link" onClick={() => addOpt(n)}>+ Add answer</button><span className="sp" />
            <button type="button" className="link" onClick={() => setQs(qs.filter((_, i) => i !== n))}>Remove question</button>
          </div>
        </div>
      ))}
      <div className="row"><button className="alt" onClick={() => setQs([...qs, { q: "", o: ["", ""], a: 0 }])}>+ Add question</button></div>
      <div className="row savebar"><button onClick={save}>Save day</button><button className="alt" onClick={onCancel}>Cancel</button></div>
    </div>
  );
}

export function PlansEditor({ plans, edRole, setEdRole, savePlan, onImported }) {
  const [importing, setImporting] = useState(false);
  const [eo, setEo] = useState("");
  const plan = getPlan(plans, edRole);
  if (importing) return <PlanImport position={edRole} plans={plans}
    close={() => setImporting(false)} onImported={onImported} />;
  const mut = async (fn) => { const p = JSON.parse(JSON.stringify(plan)); fn(p); await savePlan(edRole, p); };
  const swap = (a, i, j) => { if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; };
  return (
    <>
      <Head t="Edit Onboarding" />
      <label className="fl" style={{ maxWidth: 520 }}>Editing onboarding for
        <select name="edit-position" value={edRole} onChange={(e) => { setEdRole(e.target.value); setEo(""); }}>
          <option value="default">Default (used by positions without their own plan)</option>
          {ROLES.map((r) => <option key={r} value={rk(r)}>{r}</option>)}
        </select>
      </label>
      {edRole !== "default" && !plans[edRole] && <p className="muted">This position is using the default plan. Your first edit creates its own copy.</p>}
      {!eo && (edRole === "default"
        ? <p className="muted">Select a position to import onboarding content.</p>
        : <button className="alt" onClick={() => setImporting(true)}>Import onboarding</button>)}
      {plan.days.map((d, i) => {
        const nq = (d.quiz || []).length;
        return (
          <section className="dayc" key={d.id}>
            {eo === d.id ? (
              <DayForm d={d} onCancel={() => setEo("")} onSave={(v) => { setEo(""); mut((p) => Object.assign(p.days[i], v)); }} />
            ) : (
              <div className="dayhead">
                <div><h3>Day {i + 1}: {d.name}</h3><div className="muted">{nq} quiz question{nq === 1 ? "" : "s"}</div></div>
                <span className="sp" />
                <button className="link" onClick={() => setEo(d.id)}>Edit day and quiz</button>
                <button className="link" onClick={() => confirm("Delete this whole day?") && mut((p) => p.days.splice(i, 1))}>Delete day</button>
              </div>
            )}
            {d.sections.map((s, j) => eo === s.id ? (
              <SecForm key={s.id} s={s} onCancel={() => setEo("")} onSave={async v => {
                const next = structuredClone(plan);
                Object.assign(next.days[i].sections[j], v);
                await savePlan(edRole, next, true);
                setEo("");
              }} />
            ) : (
              <div className="srow" key={s.id}>
                <span className="t">{s.title}</span>{s.video && <span className="vtag">Video</span>}
                <button className="link" onClick={() => setEo(s.id)}>Edit</button>
                <button className="ico" title="Move up" aria-label="Move up" disabled={j === 0} onClick={() => mut((p) => swap(p.days[i].sections, j, j - 1))}><Ico d={UP} /></button>
                <button className="ico" title="Move down" aria-label="Move down" disabled={j === d.sections.length - 1} onClick={() => mut((p) => swap(p.days[i].sections, j, j + 1))}><Ico d={DOWN} /></button>
                <button className="ico" title="Delete section" aria-label="Delete section" onClick={() => confirm("Delete this section?") && mut((p) => p.days[i].sections.splice(j, 1))}><Ico d={TRASH} /></button>
              </div>
            ))}
            <div className="addrow"><button className="link" onClick={() => { const id = uid("s"); setEo(id); mut((p) => p.days[i].sections.push({ id, title: "New section", sub: "", body: "", video: "" })); }}>+ Add section</button></div>
          </section>
        );
      })}
      <div className="row"><button onClick={() => { const id = uid("d"); setEo(id); mut((p) => p.days.push({ id, name: "New day", recap: "", sections: [], quiz: [] })); }}>+ Add day</button></div>
    </>
  );
}
