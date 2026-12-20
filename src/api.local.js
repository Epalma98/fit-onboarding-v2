// ─────────────────────────────────────────────────────────────────────────────
// DATA LAYER. This demo stores everything in this browser's localStorage so you
// can run the app locally. To go live for your whole team, re-implement these
// functions against a real backend (Firebase, Supabase, your own API, etc.) and
// replace getUser/setUser with real sign-in. Nothing else in the app needs to change.
// Keep the same function names and return shapes.
// ─────────────────────────────────────────────────────────────────────────────
const K = "fit-onboarding:";
const read = (k, d) => { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(K + k, JSON.stringify(v));

// Demo users. isManager = can see the manager dashboard.
export const DEMO_USERS = [
  { id: "manager", name: "Demo Manager", isManager: true },
  { id: "emp1", name: "Alex Rivera" },
  { id: "emp2", name: "Sam Patel" },
];

export const localApi = {
  async getUser() { const id = read("userId", "manager"); return DEMO_USERS.find((u) => u.id === id) || DEMO_USERS[0]; },
  setUser(id) { write("userId", id); },

  async appendDays({ position_key: key, expected, inherited, builtin, additions }) {
    if (!(await this.getUser()).isManager || !key || key === "default") throw Error("Select a position as a manager.");
    const plans = read("plans", {});
    const current = plans[key] ?? null;
    if (JSON.stringify(current) !== JSON.stringify(expected) ||
        (!current && JSON.stringify(plans.default ?? null) !== JSON.stringify(inherited)))
      throw Error("The plan changed. Copy your edits and reload before trying again.");
    const base = current ?? plans.default ?? builtin;
    const plan = { ...base, days: [...base.days, ...additions] };
    write("plans", { ...plans, [key]: plan });
    return plan;
  },
  async getPlans() { return read("plans", {}); },                       // { [roleKey|"default"]: plan }
  async savePlan(key, plan) { write("plans", { ...read("plans", {}), [key]: plan }); },

  async getProfile(uid) { return read("profile:" + uid, {}); },          // { name, email, phone }
  async saveProfile(uid, v) { write("profile:" + uid, v); },

  async getAssign(uid) { return read("assign:" + uid, {}); },            // { position, hireDate } (manager-set)
  async saveAssign(uid, v) { write("assign:" + uid, v); },

  async getProgress(uid) { return read("progress:" + uid, { done: {} }); }, // { done:{id:true}, quiz:{id:pct}, updated }
  async saveProgress(uid, v) { write("progress:" + uid, v); },

  async getNotes(uid) { return read("notes:" + uid, {}); },              // { [itemId]: text }
  async saveNotes(uid, v) { write("notes:" + uid, v); },

  // Manager only: every employee with their profile, assignment and progress.
  async listEmployees() {
    return DEMO_USERS.filter((u) => !u.isManager).map((u) => ({
      id: u.id, profile: { name: u.name, ...read("profile:" + u.id, {}) },
      assign: read("assign:" + u.id, {}), progress: read("progress:" + u.id, { done: {} }),
    }));
  },
};
