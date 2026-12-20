import { useState } from "react";
import logo from "../assets/logo.png";
import { api } from "../api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn, okMsg) => {
    setBusy(true); setMsg("");
    try { await fn(); if (okMsg) setMsg(okMsg); } catch (e) { setMsg(e.message || "Something went wrong."); }
    setBusy(false);
  };
  return (
    <div className="login">
      <img src={logo} alt="Fit logo" />
      <div className="card">
        <h2>Sign in</h2>
        <p className="muted">Sign in with the email your manager set up for you.</p>
        <label className="fl">Email<input type="email" name="email" value={email} autoComplete="username" onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="fl">Password<input type="password" name="password" value={password} autoComplete="current-password"
          onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run(() => api.signIn(email, password))} /></label>
        <div className="row" style={{ marginBottom: 0 }}>
          <button disabled={busy || !email || !password} onClick={() => run(() => api.signIn(email, password))}>Sign in</button>
          <button className="alt" disabled={busy || !email} onClick={() => run(() => api.sendLink(email), "Check your email for a sign-in link.")}>Email me a link</button>
        </div>
        {msg && <p className="muted" style={{ marginTop: 14 }}>{msg}</p>}
      </div>
    </div>
  );
}
