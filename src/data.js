export const ROLES = ["Front Desk","Account Manager","Personal Trainer","Service Director","Membership Director","Fitness Director","General Manager","Group Ex Instructor","Group Ex Manager"];
export const rk = (r) => (r || "").toLowerCase().replace(/[^a-z]+/g, "-");
export const uid = (p) => p + Math.random().toString(36).slice(2, 8);

const mq = (q, a, b) => ({ q, o: [a, b], a: 0 });
const sq = [mq("Sample question — edit it under Edit Onboarding.", "Correct answer", "Wrong answer")];
const DD = [
  ["Welcome & Basics",
    [["Welcome to Fit","Our purpose: help people feel stronger, together."],["Meet your team","Know who to turn to, from your shift lead to the studio team."],["Your role","Keep arrivals, questions and the flow of the desk running smoothly."],["Member experience","A warm welcome. A smooth check-in. A great start to every visit."]],
    "Small moments. Lasting impressions.\nAcknowledge people before returning to a task.\nUse a member’s name when you know it.\nAsk for help rather than guessing.",
    [mq("What is Fit’s purpose?","Help people feel stronger, together.","Focus only on the workout."),mq("Who should you ask when you’re unsure?","Your team lead.","The next member in line."),mq("What is a priority on every shift?","Help arrivals feel welcome and informed.","Finish every task before saying hello."),mq("A member arrives. What comes first?","Acknowledge and welcome them.","Wait for them to ask for help."),mq("A member asks something you don’t know.","Ask your team lead and follow up.","Guess so they don’t have to wait.")]],
  ["Systems & Service",[["Systems & check-in","Find a member and confirm a booking."],["Bookings & payments","Handle bookings and payments with confidence."]],"Clear steps. Calm service.\nConfirm every booking before you finish.\nDouble-check payments.\nAsk when something looks off.",sq],
  ["Safety & Space",[["Safety & support","Know the safety basics and who to call."],["Studio walkthrough","Learn the layout of the studio."]],"Safe space. Confident team.\nKnow where safety equipment is.\nKeep walkways clear.\nReport issues right away.",sq],
  ["Put It Into Practice",[["Practice shift","Welcome a member from start to finish."]],"You’re ready.\nPractice what you learned.\nAsk for feedback.\nKeep your notes handy.",sq],
];
export const DEF = { days: DD.map((d, i) => ({
  id: "d" + (i + 1), name: d[0], recap: d[2], quiz: d[3],
  sections: d[1].map((s, j) => ({ id: `d${i + 1}s${j + 1}`, title: s[0], sub: s[1], video: "",
    body: `# Make every moment count.\n\nAdd your written guide for “${s[0]}” here. Managers can edit this under Edit Onboarding.` })),
})) };

// Each position can have its own plan; "default" is the fallback.
export const getPlan = (plans, role) => plans[rk(role)] || plans.default || DEF;

export const items = (pl) => {
  const a = [];
  pl.days.forEach((d, i) => {
    if (i > 0) a.push({ id: d.id + "-recap", t: "recap", i, d });
    d.sections.forEach((s) => a.push({ id: s.id, t: "sec", i, d, s }));
    a.push({ id: d.id + "-quiz", t: "quiz", i, d });
  });
  return a;
};
export const ttl = (x) => x.t === "sec" ? x.s.title : x.t === "recap" ? "A fresh day. A quick reset." : `Day ${x.i + 1} Quiz`;
export const nl = (x) => x.t === "recap" ? `Day ${x.i + 1} Recap` : ttl(x);
export const sm = (s) => s.sub || (s.body || "").replace(/\[\[table:[^\]]+\]\]/gi, "Table").replace(/^#.*\n+/, "").split("\n")[0].slice(0, 120);
