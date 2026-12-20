import { useEffect, useState } from "react";
import { Head } from "./Employee";
import { api, isLocal } from "../api";

export default function ProfilePage({ profile, assign, isManager, onSave }) {
  const [f, setF] = useState(profile);
  const [msg, setMsg] = useState("");
  const field = (label, key, type = "text") => (
    <label className="fl">{label}<input type={type} name={key} value={f[key] || ""} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></label>
  );
  const save = async () => { try { await onSave({ ...f, updated: Date.now() }); setMsg("Saved ✓"); } catch { setMsg("Couldn’t save"); } };
  return (
    <>
      <Head t="My Profile" />
      <div className="card">
        {field("Full name", "name")}{field("Email", "email", "email")}{field("Phone", "phone", "tel")}
        <div className="row" style={{ marginBottom: 0 }}><button onClick={save}>Save profile</button><span className="muted">{msg}</span></div>
      </div>
      <div className="card">
        <h3>Set by your manager</h3>
        <p><b>Position: </b>{assign.position || (isManager ? "—" : "Not assigned yet")}</p>
        <p style={{ margin: 0 }}><b>Hire date: </b>{assign.hireDate || "—"}</p>
      </div>
      {!isLocal && <><TwoFactorCard /><PasswordCard /></>}
    </>
  );
}


function PasswordCard() {
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const save = async () => {
    if (pw.length < 10) { setMsg("Use at least 10 characters."); return; }
    try { await api.changePassword(pw); setPw(""); setMsg("Password updated ✓"); } catch (e) { setMsg(e.message || "Couldn’t update password"); }
  };
  return (
    <div className="card">
      <h3>Change password</h3>
      <label className="fl">New password<input type="password" name="new-password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <div className="row" style={{ marginBottom: 0 }}><button onClick={save}>Update password</button><span className="muted">{msg}</span></div>
    </div>
  );
}

function TwoFactorCard() {
  const [st, setSt] = useState(null);      // { current, next, factorId }
  const [setup, setSetup] = useState(null); // { id, qr, secret } while enrolling
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const refresh = () => api.mfaLevel().then(setSt).catch((e) => setMsg(e.message));
  useEffect(() => { refresh(); }, []);
  const start = async () => { setMsg(""); try { setSetup(await api.mfaEnroll()); } catch (e) { setMsg(e.message || "Couldn’t start setup"); } };
  const confirm = async () => {
    try { await api.mfaVerify(setup.id, code); setSetup(null); setCode(""); setMsg("Two-factor is now on ✓"); refresh(); }
    catch (e) { setMsg(e.message || "That code didn’t work."); }
  };
  const turnOff = async () => {
    if (!window.confirm("Turn off two-factor login for your account?")) return;
    try { await api.mfaDisable(st.factorId); setMsg("Two-factor is off."); refresh(); } catch (e) { setMsg(e.message || "Couldn’t turn it off"); }
  };
  const on = st && st.factorId;
  return (
    <div className="card">
      <h3>Two-factor login</h3>
      {!st ? <p className="muted">Loading…</p> : on ? (
        <div className="row" style={{ margin: 0 }}><span>✓ On: you’ll enter a code from your authenticator app when you sign in.</span><span className="sp" /><button className="alt" onClick={turnOff}>Turn off</button></div>
      ) : setup ? (
        <>
          <p className="muted">Scan this with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy), then enter the 6-digit code it shows.</p>
          <img src={setup.qr} alt="Two-factor QR code" style={{ width: 180, height: 180, background: "#fff" }} />
          <p className="muted">Can’t scan? Enter this key by hand: <b style={{ wordBreak: "break-all" }}>{setup.secret}</b></p>
          <label className="fl">6-digit code<input type="text" name="two-factor-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
          <div className="row" style={{ marginBottom: 0 }}><button disabled={code.length !== 6} onClick={confirm}>Turn on</button><button className="alt" onClick={() => setSetup(null)}>Cancel</button></div>
        </>
      ) : (
        <div className="row" style={{ margin: 0 }}><span className="muted">Adds a second step at sign-in. Recommended for managers.</span><span className="sp" /><button onClick={start}>Set up</button></div>
      )}
      {msg && <p className="muted" style={{ marginTop: 12 }}>{msg}</p>}
    </div>
  );
}
