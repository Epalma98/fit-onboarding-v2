import test from "node:test";
import assert from "node:assert/strict";
import { contentBlocks, withTables } from "../src/tables.js";
import { cleanDays, example, promptFor } from "../src/importPlan.js";

test("page markers require original images before saving", () => {
  assert.match(promptFor("Front Desk"), /\[\[table:3\]\]/);
  const draft = JSON.parse(example);
  Object.assign(draft.days[0].sections[0], {body: "[[table:3]]", tables: [{id:"3",image:"untrusted"}]});
  const section = cleanDays(draft.days)[0].sections[0];
  assert.equal(section.tables, undefined);
  assert.throws(() => withTables(section), /Select the original/);
});

test("only referenced original images are retained", () => {
  const image = {id:"tabc", image:"data:image/png;base64,test"};
  const section = {body:"Before\n\n[[table:tabc]]\n\nAfter"};
  assert.deepEqual(withTables(section, [{id:"unused"}, image]), {...section, tables:[image]});
  assert.deepEqual(withTables({body:"After"}, [image]).tables, []);
});

test("headings, lists and normal paragraphs retain their boundaries", () => {
  assert.deepEqual(contentBlocks("# Setup\n- First\n- Second\nNote\n\nDetails"), [
    {kind:"heading",lines:["Setup"]}, {kind:"list",lines:["First","Second"]},
    {kind:"text",lines:["Note"]}, {kind:"text",lines:["Details"]},
  ]);
});
