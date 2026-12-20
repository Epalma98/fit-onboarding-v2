import { useCallback, useEffect, useRef, useState } from "react";
import { api, DEMO_USERS, isLocal } from "./api";
import { ROLES, getPlan, items, nl } from "./data";
import { useHash } from "./useHash";
import Sidebar from "./components/Sidebar";
import { Head, Rich, SectionPage, RecapPage, QuizPage, NotesPage } from "./pages/Employee";
import ProfilePage from "./pages/Profile";
import Login from "./pages/Login";
import MfaChallenge from "./pages/MfaChallenge";
import { ProgressPage, PlansEditor } from "./pages/Manager";

export default function App() {
  const [user, setUser] = useState(null);
  const [plans, setPlans] = useState({});
  const [me, setMe] = useState(null);          // the signed-in person's own data
  const [emps, setEmps] = useState([]);        // manager only
  const [preview, setPreview] = useState(null); // manager previewing an employee position
  const [edRole, setEdRole] = useState("default");
  const hash = useHash();
  const timer = useRef();

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [mfa, setMfa] = useState(null); // factor id when a two-factor code is needed
  const load = useCallback(async () => {
    try {
      const u = await api.getUser();
      if (!u) { setUser(null); setMe(null); setMfa(null); setLoadError(""); setReady(true); return; }
      if (api.mfaLevel) {
        const lv = await api.mfaLevel();
        if (lv.next === "aal2" && lv.current !== "aal2") { setUser(u); setMe(null); setMfa(lv.factorId); setLoadError(""); setReady(true); return; }
      }
      setMfa(null);
      const [pl, profile, assign, progress, notes] = await Promise.all([
        api.getPlans(), api.getProfile(u.id), api.getAssign(u.id), api.getProgress(u.id), api.getNotes(u.id)]);
      setUser(u); setPlans(pl);
      setMe({ profile: { name: u.name, email: u.email, ...profile }, assign, progress: { done: {}, ...progress }, notes });
      if (u.isManager) setEmps(await api.listEmployees());
      setLoadError("");
    } catch (e) { setLoadError(e.message || String(e)); }
    setReady(true);
  }, []);
  useEffect(() => { load(); return api.onAuthChange ? api.onAuthChange(load) : undefined; }, [load]);
  if (!ready) return <div style={{ padding: 40 }}>Loading…</div>;
  if (loadError) return (
    <div style={{ padding: 40, maxWidth: 560 }}>
      <h2>Couldn’t load your data</h2>
      <p className="muted">{loadError}</p>
      <button onClick={async () => { await api.signOut(); location.reload(); }}>Sign out</button>
    </div>
  );
  if (mfa) return <MfaChallenge factorId={mfa} onDone={load} />;
  if (!user || !me) return <Login />;

  const isMgr = user.isManager && !preview;
  const role = preview || me.assign.position || null;
  const plan = isMgr ? getPlan(plans, edRole) : getPlan(plans, role);
  const its = !isMgr && role ? items(plan) : [];
  const cur = hash || (isMgr ? "progress" : role ? its[0].id : "profile");
  const patch = (p) => setMe((m) => ({ ...m, ...p }));
  const persist = !preview; // nothing is saved while a manager previews

  const toggle = async (id) => {
    const progress = { ...me.progress, done: { ...me.progress.done, [id]: !me.progress.done[id] }, updated: Date.now(), name: me.profile.name };
    patch({ progress }); if (persist) await api.saveProgress(user.id, progress);
  };
  const submitQuiz = async (id, pct) => {
    const progress = { ...me.progress, done: { ...me.progress.done, [id]: true }, quiz: { ...(me.progress.quiz || {}), [id]: pct }, updated: Date.now(), name: me.profile.name };
    patch({ progress }); if (persist) await api.saveProgress(user.id, progress);
  };
  const setNote = (id, text) => {
    const notes = { ...me.notes, [id]: text }; if (!text) delete notes[id];
    patch({ notes }); clearTimeout(timer.current);
    if (persist) timer.current = setTimeout(() => api.saveNotes(user.id, notes), 500);
  };
  const saveProfile = async (p) => { patch({ profile: p }); await api.saveProfile(user.id, p); };
  const savePlan = async (key, p, waitForSave = false) => {
    const apply = () => setPlans(x => ({ ...x, [key]: p }));
    if (!waitForSave) apply();
    await api.savePlan(key, p);
    if (waitForSave) apply();
  };
  const assign = async (id, a) => { await api.saveAssign(id, a); setEmps(await api.listEmployees()); };
  const switchUser = (id) => { api.setUser(id); setPreview(null); location.hash = ""; load(); };

  const signOut = async () => { await api.signOut(); };

  let page;
  const k = its.findIndex((x) => x.id === cur);
  if (cur === "profile") page = <ProfilePage key={user.id} profile={me.profile} assign={me.assign} isManager={user.isManager} onSave={saveProfile} />;
  else if (isMgr) page = cur === "plans"
    ? <PlansEditor plans={plans} edRole={edRole} setEdRole={setEdRole} savePlan={savePlan} onImported={(key, plan) => setPlans(x => ({ ...x, [key]: plan }))} />
    : <ProgressPage emps={emps} plans={plans} onAssign={assign} />;
  else if (!role) page = (<><Head t="Welcome" s="Your manager hasn’t assigned your onboarding yet. Fill in your profile and check back soon." /><a className="btn" href="#profile">Go to my profile</a></>);
  else if (cur === "notes") page = <NotesPage plan={plan} notes={me.notes} />;
  else if (k < 0) page = <p>Section not found.</p>;
  else {
    const x = its[k];
    page = x.t === "sec" ? <SectionPage x={x} its={its} k={k} notes={me.notes} setNote={setNote} />
      : x.t === "recap" ? <RecapPage x={x} plan={plan} its={its} k={k} notes={me.notes} setNote={setNote} />
      : <QuizPage key={x.id} x={x} its={its} k={k} progress={me.progress} onSubmit={submitQuiz} />;
  }

  return (
    <div id="app">
      <Sidebar isMgr={isMgr} role={role} plan={plan} its={its} done={me.progress.done} cur={cur} notes={me.notes}
        onToggle={toggle} onPreview={() => { setPreview(ROLES[0]); location.hash = ""; }} />
      <main>
        {preview && (
          <div className="banner">
            <b>👁 Previewing the employee view — nothing here is saved.</b><span className="sp" />
            <select name="preview-position" value={preview} onChange={(e) => { setPreview(e.target.value); location.hash = ""; }}>
              <option value="Default">Default plan</option>{ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
            <button className="white" onClick={() => { setPreview(null); location.hash = "progress"; }}>Exit preview</button>
          </div>
        )}
        <div className="ph"><span>Fit Team Onboarding</span><span>{isMgr ? "Manager view" : role || "New hire"}{!isLocal && <a href="#" className="pdf" onClick={(e) => { e.preventDefault(); signOut(); }}>Sign out</a>}</span></div>
        <hr className="hr" />
        {page}
      </main>
      {/* Printed when someone uses "Save as PDF" (the browser's Print → Save as PDF). */}
      <div id="print">
        <h1>Fit — Team Onboarding{role ? ` (${role})` : ""}</h1>
        {its.filter((x) => x.t !== "quiz").map((x) => (
          <div key={x.id}>
            <div className="eyebrow">Day {x.i + 1}: {x.d.name}</div>
            <h1>{x.t === "sec" ? x.s.title : "Recap"}</h1>
            {x.t === "sec" ? <Rich text={x.s.body} tables={x.s.tables} /> : <p>{(plan.days[x.i - 1].recap || "").split("\n").join(" · ")}</p>}
            {me.notes[x.id] && <p><b>My notes: </b>{me.notes[x.id]}</p>}
          </div>
        ))}
      </div>
      {/* DEMO ONLY: switch users to try each view. Remove once you add real sign-in in src/api.js. */}
      {isLocal && <div className="demo">Demo user:{" "}
        <select name="demo-user" value={user.id} onChange={(e) => switchUser(e.target.value)}>
          {DEMO_USERS.map((u) => <option key={u.id} value={u.id}>{u.name}{u.isManager ? " (manager)" : ""}</option>)}
        </select>
      </div>}
    </div>
  );
}
