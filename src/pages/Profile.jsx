import { useState } from "react";
import { Head } from "./Employee";
import { api, isLocal } from "../api";

export default function ProfilePage({ profile, assign, isManager, onSave }) {
  const [f, setF] = useState(profile);
  const [msg, setMsg] = useState("");
  const field = (label, key, type = "text") => (
    <label className="fl">{label}<input type={type} value={f[key] || ""} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></label>
  );
  const save = async () => { try { await onSave({ ...f, updated: Date.now() }); setMsg("Saved ✓"); } catch { setMsg("Couldn’t save"); } };
  return (
    <>
      <Head ey="Account" t="My Profile" />
      <div className="card">
        {field("Full name", "name")}{field("Email", "email", "email")}{field("Phone", "phone", "tel")}
        <div className="row" style={{ marginBottom: 0 }}><button onClick={save}>Save profile</button><span className="muted">{msg}</span></div>
      </div>
      <div className="card">
        <h3>Set by your manager</h3>
        <p><b>Position: </b>{assign.position || (isManager ? "—" : "Not assigned yet")}</p>
        <p style={{ margin: 0 }}><b>Hire date: </b>{assign.hireDate || "—"}</p>
      </div>
      {!isLocal && <PasswordCard />}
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
      <label className="fl">New password<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <div className="row" style={{ marginBottom: 0 }}><button onClick={save}>Update password</button><span className="muted">{msg}</span></div>
    </div>
  );
}
