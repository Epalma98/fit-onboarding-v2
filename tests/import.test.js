import test from "node:test";
import assert from "node:assert/strict";
import { example, parseDraft, promptFor } from "../src/importPlan.js";
import { localApi } from "../src/api.local.js";

test("prompt contains a working example and the target position", () => {
  const prompt = promptFor("Front Desk");
  assert.ok(prompt.includes(example) && prompt.includes("Front Desk"));
  assert.deepEqual(parseDraft(example), JSON.parse(example).days);
});

test("accepts fenced responses and strips supplied IDs and video links", () => {
  const draft = JSON.parse(example);
  draft.days[0].id = "existing";
  draft.days[0].sections[0].video = "untrusted";
  assert.deepEqual(parseDraft("```json\n" + JSON.stringify(draft) + "\n```"), parseDraft(example));
});

test("rejects invalid, empty, oversized and incomplete replies", () => {
  for (const raw of ["{", "null", '{"days":[]}', "x".repeat(250001), '{"days":[{}]}'])
    assert.throws(() => parseDraft(raw));
});

test("rejects missing answers and duplicate choices", () => {
  const draft = JSON.parse(example);
  const q = draft.days[0].quiz[0];
  q.a = 2;
  assert.throws(() => parseDraft(JSON.stringify(draft)));
  q.a = 0;
  q.o = ["One", " one "];
  assert.throws(() => parseDraft(JSON.stringify(draft)));
});

test("demo preserves existing days and rejects stale and employee writes", async () => {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value),
  }});
  const args = { position_key: "front-desk", expected: null, inherited: null,
    builtin: { days: [{ id: "original" }] }, additions: parseDraft(example) };
  const plan = await localApi.appendDays(args);
  assert.equal(plan.days[0].id, "original");
  assert.equal(plan.days.length, 2);
  await assert.rejects(localApi.appendDays(args), /changed/);
  localApi.setUser("emp1");
  await assert.rejects(localApi.appendDays({...args, expected: plan}), /manager/);
});

test("review explains empty input, wrong structure and the failing question", () => {
  assert.throws(() => parseDraft("  "), /Paste the onboarding JSON/);
  assert.throws(() => parseDraft('{"plan":[]}'), /"days" list/);
  const draft = JSON.parse(example);
  draft.days[0].quiz.push({ q: "Missing choices" });
  assert.throws(() => parseDraft(JSON.stringify(draft)), /Day 1, question 2/);
});

test("accepts common copy formats without changing the plan", () => {
  const compact = JSON.stringify(JSON.parse(example));
  const escaped = JSON.stringify(compact);
  for (const input of [
    compact.replace(/"([^"]*)"/g, "“$1”"),
    compact.replace('"days"', "'days'"),
    compact.replace('"days"', 'days'),
    compact.replace('{', '{\u200b'),
    escaped, escaped.slice(1, -1),
    "Here is the plan\n```json\n" + compact + "\n```\nDone",
  ]) assert.deepEqual(parseDraft(input), parseDraft(example));
});

test("keeps quoted text and rejects broken or ambiguous replies", () => {
  const draft = JSON.parse(example);
  draft.days[0].name = "Say “hello”";
  assert.deepEqual(parseDraft(JSON.stringify(draft)), draft.days);
  assert.throws(() => parseDraft('{"days":['), /Invalid JSON/);
  assert.throws(() => parseDraft("```json {} ```\n```json {} ```"), /just one/);
});

test("rich-text line breaks, encoded indentation and escaped links", () => {
  const plan = JSON.parse(example);
  plan.days[0].sections[0].body = "Email a@example.org\nVisit https://www.example.org or read &#x20;";
  const pasted = JSON.stringify(plan, null, 2)
    .replace(/([@.:])(?=[a-z/])/g, "\\$1")
    .replace(/\n /g, "\\\r\n&#x20;").replace(/\n}/g, "\\\n}");
  assert.deepEqual(parseDraft(pasted), plan.days);
  assert.deepEqual(parseDraft(pasted.replaceAll("\\\r\n", "\\ ")), plan.days);
});
