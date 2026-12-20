import { useState, useEffect } from "react";
import logo from "../assets/logo.png";
import { sm } from "../data";

const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const SEARCH = <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>;
const NOTES = <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>;
const USER = <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>;

export default function Sidebar({ isMgr, role, plan, its, done, cur, onToggle, onPreview, notes }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => setOpen(false), [cur]);

  const nDone = its.filter((x) => done[x.id]).length;
  const pct = its.length ? Math.round((100 * nDone) / its.length) : 0;
  const query = q.trim().toLowerCase();
  const hits = query.length < 2 ? [] : its.filter((x) => x.t === "sec" &&
    `${x.s.title} ${x.s.body} ${x.s.sub || ""} ${notes[x.id] || ""}`.toLowerCase().includes(query)).slice(0, 6);

  const Link = ({ h, children, icon }) => (
    <a href={"#" + h} className={cur === h ? "on" : icon ? "" : "pad"}>{icon}{children}</a>
  );

  return (
    <aside className={open ? "mo" : ""}>
      <div className="brand">
        <img src={logo} alt="Fit logo" /><div className="ttl">Team<br />Onboarding</div>
        <button className="mm" onClick={() => setOpen(!open)}>☰  Menu</button>
      </div>
      {!isMgr && (
        <>
          <div className="sw">
            <span className="si"><Icon d={SEARCH} /></span>
            <input name="search" value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search onboarding" autoComplete="off" />
            {query.length >= 2 && (
              <div className="res">
                <div className="rh">{hits.length} result{hits.length === 1 ? "" : "s"} for “{q.trim()}”</div>
                {hits.map((x) => (
                  <a key={x.id} href={"#" + x.id} onClick={() => setQ("")}>
                    <b>{x.s.title}</b><small>Day {x.i + 1}: {x.d.name}</small><i>{sm(x.s)}</i>
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="pk">{role ? `${role} progress` : "Your progress"}</div>
          <div className="pl">{role ? `${nDone} of ${its.length} complete` : "Awaiting assignment"}</div>
          <div className="pb"><i style={{ width: pct + "%" }} /></div>
        </>
      )}
      <nav>
        {isMgr ? (
          <>
            <div className="day">Manager</div>
            <Link h="progress">Employee Progress</Link>
            <Link h="plans">Edit Onboarding</Link>
            <a href="#" className="pad" onClick={(e) => { e.preventDefault(); onPreview(); }}>Preview Employee View</a>
            <div className="sep" />
            <Link h="profile" icon={<Icon d={USER} />}>My Profile</Link>
          </>
        ) : (
          <>
            {role && plan.days.map((d, i) => (
              <div key={d.id}>
                <div className="day">Day {i + 1}: {d.name}</div>
                {its.filter((x) => x.i === i).map((x) => {
                  const ok = !!done[x.id];
                  return (
                    <a key={x.id} href={"#" + x.id} className={cur === x.id ? "on" : ""}>
                      <span className={"ck" + (ok ? " d" : "") + (cur === x.id && !ok ? " cur" : "")} title="Click to mark complete"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(x.id); }}>{ok ? "✓" : ""}</span>
                      {x.t === "recap" ? "Recap" : x.t === "quiz" ? "Quiz" : x.s.title}
                    </a>
                  );
                })}
              </div>
            ))}
            {role && <><div className="sep" /><Link h="notes" icon={<Icon d={NOTES} />}>My Notes</Link></>}
            <Link h="profile" icon={<Icon d={USER} />}>My Profile</Link>
          </>
        )}
      </nav>
    </aside>
  );
}
