import { useState } from "react";
import { Head } from "./Employee";
import { ROLES, rk, uid, getPlan, items } from "../data";

export function ProgressPage({ emps, plans, onAssign }) {
  return (
    <>
      <Head ey="Managers" t="Employee Progress" />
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
                  <td>{e.profile.name || "Unknown"}<div className="muted" style={{ fontSize: 12 }}>{[e.profile.email, e.profile.phone].filter(Boolean).join(" · ")}</div></td>
                  <td>
                    <select value={pos} onChange={(ev) => onAssign(e.id, { ...e.assign, position: ev.target.value })}>
                      <option value="">Unassigned</option>{ROLES.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </td>
                  <td><input type="date" value={e.assign.hireDate || ""} onChange={(ev) => onAssign(e.id, { ...e.assign, hireDate: ev.target.value })} /></td>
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
  const [f, setF] = useState({ title: s.title, sub: s.sub || "", body: s.body, video: s.video || "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="card" style={{ margin: "8px 0" }}>
      <label className="fl">Section title<input type="text" value={f.title} onChange={set("title")} /></label>
      <label className="fl">Subtitle (one line under the title)<input type="text" value={f.sub} onChange={set("sub")} /></label>
      <label className="fl">Content (blank line = new paragraph; start a line with # for a heading)<textarea style={{ minHeight: 160 }} value={f.body} onChange={set("body")} /></label>
      <label className="fl">Video link (.mp4/.webm URL, or a YouTube, Vimeo or Loom link)<input type="text" value={f.video} onChange={set("video")} /></label>
      <div className="row"><button onClick={() => onSave(f)}>Save</button><button className="alt" onClick={onCancel}>Cancel</button></div>
    </div>
  );
}

function DayForm({ d, onSave, onCancel }) {
  const [name, setName] = useState(d.name);
  const [recap, setRecap] = useState(d.recap || "");
  const [qs, setQs] = useState(JSON.parse(JSON.stringify(d.quiz || [])));
  const upd = (n, patch) => setQs(qs.map((q, i) => (i === n ? { ...q, ...patch } : q)));
  return (
    <div className="card" style={{ margin: "8px 0" }}>
      <label className="fl">Day name<input type="text" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="fl">Key takeaways for the next day’s recap (first line = headline, each line after = a checkmark point)
        <textarea style={{ minHeight: 110 }} value={recap} onChange={(e) => setRecap(e.target.value)} /></label>
      <h3>End-of-day quiz</h3>
      {qs.map((q, n) => (
        <div className="card" key={n} style={{ margin: "0 0 12px" }}>
          <label className="fl">Question<input type="text" value={q.q} onChange={(e) => upd(n, { q: e.target.value })} /></label>
          <label className="fl">Answer options (one per line)
            <textarea value={q.o.join("\n")} onChange={(e) => { const o = e.target.value.split("\n"); upd(n, { o, a: Math.min(q.a, Math.max(0, o.length - 1)) }); }} /></label>
          <label className="fl">Correct answer
            <select value={q.a} onChange={(e) => upd(n, { a: +e.target.value })}>{q.o.map((_, j) => <option key={j} value={j}>Option {j + 1}</option>)}</select></label>
          <button className="alt" onClick={() => setQs(qs.filter((_, i) => i !== n))}>Remove question</button>
        </div>
      ))}
      <div className="row">
        <button className="alt" onClick={() => setQs([...qs, { q: "", o: ["Option 1", "Option 2"], a: 0 }])}>+ Add question</button>
        <span className="sp" />
        <button onClick={() => onSave({ name, recap, quiz: qs.map((q) => ({ ...q, o: q.o.filter((z) => z.trim()) })).filter((q) => q.q.trim() && q.o.length > 1) })}>Save day</button>
        <button className="alt" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

export function PlansEditor({ plans, edRole, setEdRole, savePlan }) {
  const [eo, setEo] = useState("");
  const plan = getPlan(plans, edRole);
  const mut = async (fn) => { const p = JSON.parse(JSON.stringify(plan)); fn(p); await savePlan(edRole, p); };
  const swap = (a, i, j) => { if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; };
  return (
    <>
      <Head ey="Managers" t="Edit Onboarding" />
      <label className="fl">Editing onboarding for
        <select value={edRole} onChange={(e) => { setEdRole(e.target.value); setEo(""); }}>
          <option value="default">Default (used by positions without their own plan)</option>
          {ROLES.map((r) => <option key={r} value={rk(r)}>{r}</option>)}
        </select>
      </label>
      {edRole !== "default" && !plans[edRole] && <p className="muted">This position is using the default plan. Your first edit creates its own copy.</p>}
      {plan.days.map((d, i) => (
        <div className="card" key={d.id}>
          {eo === d.id ? (
            <DayForm d={d} onCancel={() => setEo("")} onSave={(v) => { setEo(""); mut((p) => Object.assign(p.days[i], v)); }} />
          ) : (
            <>
              <div className="row" style={{ margin: "0 0 8px" }}>
                <h3 style={{ margin: 0 }}>Day {i + 1} · {d.name}</h3><span className="sp" />
                <button className="alt" onClick={() => setEo(d.id)}>Edit day, recap & quiz</button>
                <button className="alt" onClick={() => confirm("Delete this whole day?") && mut((p) => p.days.splice(i, 1))}>Delete</button>
              </div>
              <div className="muted">{(d.quiz || []).length} quiz question(s)</div>
            </>
          )}
          {d.sections.map((s, j) => eo === s.id ? (
            <SecForm key={s.id} s={s} onCancel={() => setEo("")} onSave={(v) => { setEo(""); mut((p) => Object.assign(p.days[i].sections[j], v)); }} />
          ) : (
            <div className="row" style={{ margin: "4px 0" }} key={s.id}>
              <span>{s.title}{s.video ? " 🎬" : ""}</span><span className="sp" />
              <button className="alt" onClick={() => setEo(s.id)}>Edit</button>
              <button className="alt" onClick={() => mut((p) => swap(p.days[i].sections, j, j - 1))}>▲</button>
              <button className="alt" onClick={() => mut((p) => swap(p.days[i].sections, j, j + 1))}>▼</button>
              <button className="alt" onClick={() => confirm("Delete this section?") && mut((p) => p.days[i].sections.splice(j, 1))}>✕</button>
            </div>
          ))}
          <button onClick={() => { const id = uid("s"); setEo(id); mut((p) => p.days[i].sections.push({ id, title: "New section", sub: "", body: "", video: "" })); }}>+ Add section</button>
        </div>
      ))}
      <button onClick={() => { const id = uid("d"); setEo(id); mut((p) => p.days.push({ id, name: "New day", recap: "", sections: [], quiz: [] })); }}>+ Add day</button>
    </>
  );
}
