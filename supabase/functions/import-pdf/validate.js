export const MAX_BYTES = 5 * 1024 * 1024;
const list = (v, max) => Array.isArray(v) && v.length > 0 && v.length <= max;
const text = (v, max) =>
  typeof v === "string" && v.trim().length > 0 &&
  v.length <= max && !v.includes("\0");

// Reconstruct allowed fields only. Never accept model-generated IDs, URLs or markup props.
export function cleanDays(days) {
  if (!list(days, 10)) throw Error("Include 1–10 days.");
  return days.map((d, i) => {
    const prefix = "Day " + (i + 1);
    if (
      !text(d?.name, 150) || !text(d.recap, 2500) ||
      !list(d.sections, 10) || !list(d.quiz, 10)
    ) {
      throw Error(prefix + " needs a name, recap, 1–10 sections and 1–10 questions.");
    }
    const sections = d.sections.map((s) => {
      if (!text(s?.title, 200) || !text(s.body, 8000)) {
        throw Error(prefix + " needs a title and content for every section.");
      }
      return { title: s.title, body: s.body };
    });
    const quiz = d.quiz.map((q) => {
      if (
        !text(q?.q, 500) || !list(q.o, 6) || q.o.length < 2 ||
        !q.o.every((o) => text(o, 300) && !/[\r\n]/.test(o)) ||
        new Set(q.o.map((o) => o.trim().toLowerCase())).size !== q.o.length ||
        !Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length
      ) {
        throw Error(prefix + " needs valid questions, 2–6 distinct options and a correct answer.");
      }
      return { q: q.q, o: q.o, a: q.a };
    });
    return { name: d.name, recap: d.recap, sections, quiz };
  });
}
