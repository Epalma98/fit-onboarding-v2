// Real backend: Supabase Auth (logins) + Postgres with Row Level Security.
// Security is enforced by the database policies in supabase/schema.sql, NOT by this
// code. The anon key below is meant to be public; never put a service_role key in the app.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const hasSupabase = !!(url && key);
// PKCE keeps login codes in the query string, so they don't clash with the #hash page links.
export const supabase = hasSupabase ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;

const ok = ({ data, error }) => { if (error) throw error; return data; };
const now = () => new Date().toISOString();

export const supabaseApi = {
  // ── sign-in ──
  async getUser() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const uid = session.user.id;
    const m = ok(await supabase.from("members").select("role").eq("id", uid).maybeSingle());
    const p = ok(await supabase.from("profiles").select("name").eq("id", uid).maybeSingle());
    return { id: uid, name: p?.name || "", email: session.user.email, isManager: m?.role === "manager" };
  },
  onAuthChange(cb) {
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === "SIGNED_IN" || e === "SIGNED_OUT") cb(); });
    return () => data.subscription.unsubscribe();
  },
  async signIn(email, password) { ok(await supabase.auth.signInWithPassword({ email, password })); },
  async sendLink(email) {
    ok(await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } }));
  },
  async signOut() { await supabase.auth.signOut(); },
  async changePassword(password) { ok(await supabase.auth.updateUser({ password })); },

  // ── two-factor login (authenticator app codes) ──
  async mfaLevel() {
    const lv = ok(await supabase.auth.mfa.getAuthenticatorAssuranceLevel());
    const f = ok(await supabase.auth.mfa.listFactors());
    const totp = (f.totp || [])[0] || null; // verified factors only
    return { current: lv.currentLevel, next: lv.nextLevel, factorId: totp ? totp.id : null };
  },
  async mfaEnroll() {
    const d = ok(await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator " + Date.now() }));
    return { id: d.id, qr: d.totp.qr_code, secret: d.totp.secret };
  },
  async mfaVerify(factorId, code) {
    const ch = ok(await supabase.auth.mfa.challenge({ factorId }));
    ok(await supabase.auth.mfa.verify({ factorId, challengeId: ch.id, code: code.trim() }));
  },
  async mfaDisable(factorId) { ok(await supabase.auth.mfa.unenroll({ factorId })); },

  // ── onboarding plans (everyone signed in can read; only managers can write) ──
  async importPdf(file) {
    const { data, error } = await supabase.functions.invoke("import-pdf", { body: file });
    if (error) {
      const detail = await error.context?.json?.().catch(() => null);
      throw Error(detail?.error || "Import failed. Check your connection and sign-in.");
    }
    return data.days;
  },
  async appendDays(args) {
    const { data, error } = await supabase.rpc("append_pdf_days", args);
    if (error) throw Error("Could not confirm save. Check the plan before retrying.");
    if (!data) throw Error("The plan changed. Copy your edits and reload to review the latest plan.");
    return data;
  },
  async getPlans() { return Object.fromEntries((ok(await supabase.from("plans").select("key,plan")) || []).map((r) => [r.key, r.plan])); },
  async savePlan(k, plan) { ok(await supabase.from("plans").upsert({ key: k, plan, updated_at: now() })); },

  // ── own profile (name, email, phone) ──
  async getProfile(uid) { return ok(await supabase.from("profiles").select("name,email,phone").eq("id", uid).maybeSingle()) || {}; },
  async saveProfile(uid, v) { ok(await supabase.from("profiles").upsert({ id: uid, name: v.name || null, email: v.email || null, phone: v.phone || null })); },

  // ── position + hire date (managers only can change) ──
  async getAssign(uid) {
    const r = ok(await supabase.from("members").select("position,hire_date").eq("id", uid).maybeSingle());
    return { position: r?.position || "", hireDate: r?.hire_date || "" };
  },
  async saveAssign(uid, v) { ok(await supabase.from("members").update({ position: v.position || null, hire_date: v.hireDate || null }).eq("id", uid)); },

  // ── progress (own; managers can read everyone's) ──
  async getProgress(uid) {
    const r = ok(await supabase.from("progress").select("done,quiz").eq("user_id", uid).maybeSingle());
    return r ? { done: r.done || {}, quiz: r.quiz || {} } : { done: {} };
  },
  async saveProgress(uid, v) { ok(await supabase.from("progress").upsert({ user_id: uid, done: v.done || {}, quiz: v.quiz || {}, updated_at: now() })); },

  // ── notes (private: only the author can read or write them) ──
  async getNotes(uid) { return ok(await supabase.from("notes").select("notes").eq("user_id", uid).maybeSingle())?.notes || {}; },
  async saveNotes(uid, v) { ok(await supabase.from("notes").upsert({ user_id: uid, notes: v, updated_at: now() })); },

  // ── manager dashboard ──
  async listEmployees() {
    const [mem, prof, prog] = await Promise.all([
      supabase.from("members").select("id,position,hire_date").eq("role", "employee"),
      supabase.from("profiles").select("id,name,email,phone"),
      supabase.from("progress").select("user_id,done,quiz"),
    ]);
    const P = Object.fromEntries(ok(prof).map((x) => [x.id, x]));
    const G = Object.fromEntries(ok(prog).map((x) => [x.user_id, x]));
    return ok(mem).map((m) => ({
      id: m.id, profile: P[m.id] || {},
      assign: { position: m.position || "", hireDate: m.hire_date || "" },
      progress: G[m.id] ? { done: G[m.id].done || {}, quiz: G[m.id].quiz || {} } : { done: {} },
    }));
  },
};
