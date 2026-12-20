import { useState } from "react";
import logo from "../assets/logo.png";
import { api } from "../api";

// Shown after the password step when the person has two-factor turned on.
export default function MfaChallenge({ factorId, onDone }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const verify = async () => {
    setBusy(true); setMsg("");
    try { await api.mfaVerify(factorId, code); onDone(); } catch (e) { setMsg(e.message || "That code didn’t work. Try the newest one."); }
    setBusy(false);
  };
  return (
    <div className="login">
      <img src={logo} alt="Fit logo" />
      <div className="card">
        <h2>Two-factor check</h2>
        <p className="muted">Open your authenticator app and enter the 6-digit code for this account.</p>
        <label className="fl">Code<input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && code.length === 6 && verify()} /></label>
        <div className="row" style={{ marginBottom: 0 }}>
          <button disabled={busy || code.length !== 6} onClick={verify}>Verify</button>
          <button className="alt" onClick={async () => { await api.signOut(); }}>Sign out</button>
        </div>
        {msg && <p className="muted" style={{ marginTop: 14 }}>{msg}</p>}
      </div>
    </div>
  );
}
