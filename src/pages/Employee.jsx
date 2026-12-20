import { TableImage } from "../components/PdfTable";
import { tablePattern, contentBlocks } from "../tables";
import { useState } from "react";
import Video from "../components/Video";
import { items, nl, sm } from "../data";

export const Head = ({ ey, t, s }) => (<>{ey && <div className="eyebrow">{ey}</div>}<h1>{t}</h1>{s && <p className="sub">{s}</p>}</>);
export function Rich({ text, tables = [] }) {
  return (text || "").split(tablePattern).map((part, index) => {
    if (index % 2) {
      const table = tables.find(t => t.id === part);
      return table ? <TableImage key={index} table={table} /> : null;
    }
    return contentBlocks(part).map(({ kind, lines }, i) => {
      const key = index + "-" + i;
      if (kind === "heading") return <h2 key={key}>{lines[0]}</h2>;
      if (kind === "list")
        return <ul key={key}>{lines.map((line,j) => <li key={j}>{line}</li>)}</ul>;
      return <p key={key} style={{ whiteSpace: "pre-line" }}>{lines.join("\n")}</p>;
    });
  });
}
const PdfLink = () => <a className="pdf" href="#" onClick={(e) => { e.preventDefault(); window.print(); }}>Save as PDF</a>;
const Foot = ({ children }) => (
  <>
    <p className="muted hint">Click the circle in the menu to mark complete.</p>
    <hr className="hr" style={{ margin: "10px 0 18px" }} />
    <div className="row">{children}<span className="sp" /><PdfLink /></div>
  </>
);
const NavBtns = ({ its, k }) => (
  <>
    {k > 0 && <a className="btn alt" href={"#" + its[k - 1].id}>Back</a>}
    {k < its.length - 1 && <a className="btn" href={"#" + its[k + 1].id}>Next: {nl(its[k + 1])}</a>}
  </>
);
const NotesBox = ({ id, value, onChange, placeholder }) => (
  <div className="nb">
    <div className="nh"><h3>My notes</h3><span className="muted">Saved automatically</span></div>
    <textarea name={`notes-${id}`} value={value || ""} placeholder={placeholder} onChange={(e) => onChange(id, e.target.value)} />
  </div>
);

export function SectionPage({ x, its, k, notes, setNote }) {
  const s = x.s;
  return (
    <>
      <Head ey={`Day ${x.i + 1}: ${x.d.name}`} t={s.title} s={s.sub} />
      <Video url={s.video} />
      <div className="body"><Rich text={s.body} tables={s.tables} /></div>
      <NotesBox id={x.id} value={notes[x.id]} onChange={setNote} placeholder="Type your notes for this section…" />
      <Foot><NavBtns its={its} k={k} /></Foot>
    </>
  );
}

export function RecapPage({ x, plan, its, k, notes, setNote }) {
  const p = plan.days[x.i - 1];
  const L = (p.recap || "").split("\n").filter(Boolean);
  const qs = p.quiz || [];
  return (
    <>
      <Head ey={`Day ${x.i + 1}: ${x.d.name}`} t="A fresh day. A quick reset." s={`Before we get into ${x.d.name}, let’s revisit what matters most.`} />
      <div className="rg">
        <div>
          <h2>Yesterday we covered</h2>
          {p.sections.map((s, j) => (
            <div className="ri" key={s.id}><div><b>{s.title}</b><span>{sm(s)}</span></div></div>
          ))}
        </div>
        <div className="card tk" style={{ margin: 0 }}>
          <div className="lab">Take it with you</div>
          <h2>{L[0]}</h2>
          {L.slice(1).map((t, i) => <div className="l" key={i}><span>✓</span><span>{t}</span></div>)}
        </div>
      </div>
      {qs.length > 0 && (
        <div className="card">
          <div className="lab">Quick review</div>
          {qs.slice(0, 3).map((q, i) => <div key={i} style={{ marginBottom: 14 }}><h2>{q.q}</h2><p style={{ margin: 0 }}>{q.o[q.a]}</p></div>)}
        </div>
      )}
      <NotesBox id={x.id} value={notes[x.id]} onChange={setNote} placeholder="Add a reminder you want to carry into today…" />
      <Foot><NavBtns its={its} k={k} /></Foot>
    </>
  );
}

export function QuizPage({ x, its, k, progress, onSubmit }) {
  const qs = x.d.quiz || [];
  const [sel, setSel] = useState([]);
  const [sub, setSub] = useState(false);
  const L = (i) => "ABCDEFGH"[i];
  const sc = qs.filter((q, n) => sel[n] === q.a).length;
  const pc = qs.length ? Math.round((100 * sc) / qs.length) : 0;
  const submit = () => {
    if (qs.some((_, n) => sel[n] == null)) { alert("Please answer every question."); return; }
    onSubmit(x.id, pc); setSub(true); window.scrollTo(0, 0);
  };
  const last = progress.quiz && progress.quiz[x.id];
  return (
    <>
      <Head ey={`Day ${x.i + 1}: ${x.d.name}`} t={`Day ${x.i + 1} Quiz`} s="A quick check-in on this day. Choose one answer for each question." />
      {!qs.length && <p className="muted">No quiz questions for this day yet.</p>}
      {sub ? (
        <div className="card" style={{ margin: "0 0 28px" }}>
          <div className="row" style={{ margin: 0, alignItems: "flex-start" }}>
            <div>
              <div className="score">You scored {sc}/{qs.length} ({pc}%)</div>
              <p style={{ margin: "0 0 12px" }}>{pc === 100 ? "Perfect score. Keep going." : "Nice work. Review the questions below, then keep going."}</p>
              <div className="muted">Your answers are shown below. Correct answers are marked with a check.</div>
            </div>
            <span className="sp" /><b>✓  Quiz submitted</b>
          </div>
        </div>
      ) : last != null && <p className="muted">Last score: {last}% — retaking it is fine.</p>}
      {qs.map((q, n) => (
        <div className="qq" key={n}>
          <h3>{n + 1}. {q.q}</h3>
          <div className="opts">
            {q.o.map((o, j) => {
              const c = sub && j === q.a, s = sel[n] === j;
              return (
                <div key={j} className={"opt" + (c || (!sub && s) ? " sel" : "")} onClick={() => !sub && setSel((a) => { const b = [...a]; b[n] = j; return b; })}>
                  <span className={"rd" + (c ? " c2" : s ? " dot" : "")}>{c ? "✓" : ""}</span>{o}
                </div>
              );
            })}
          </div>
          {sub && <div className="rv">{sel[n] === q.a ? "✓  Correct" : `Review: you chose ${L(sel[n])}. Correct answer: ${L(q.a)}. ${q.o[q.a]}`}</div>}
        </div>
      ))}
      <Foot>
        {sub ? (
          <>
            <button className="alt" onClick={() => { setSub(false); setSel([]); window.scrollTo(0, 0); }}>Retake quiz</button>
            {k < its.length - 1 && <a className="btn" href={"#" + its[k + 1].id}>Next: {nl(its[k + 1])}</a>}
          </>
        ) : (
          <>
            {k > 0 && <a className="btn alt" href={"#" + its[k - 1].id}>Back</a>}
            {qs.length > 0 && <button onClick={submit}>Submit answers</button>}
          </>
        )}
      </Foot>
    </>
  );
}

export function NotesPage({ plan, notes }) {
  const list = items(plan).filter((x) => x.t !== "quiz" && notes[x.id]);
  return (
    <>
      <Head t="My Notes" />
      {list.map((x) => (
        <div className="note" key={x.id}>
          <a href={"#" + x.id}>Day {x.i + 1} → {x.t === "sec" ? x.s.title : "Recap"}</a>
          <p>{notes[x.id]}</p>
        </div>
      ))}
      {!list.length && <p className="muted">No notes yet. Add notes inside any section and they’ll collect here.</p>}
      <button className="alt" onClick={() => window.print()}>Save as PDF</button>
    </>
  );
}
