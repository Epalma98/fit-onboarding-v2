import { handle } from "../supabase/functions/import-pdf/index.ts";

const day = {
  name: "Welcome",
  recap: "Review",
  sections: [{ title: "Desk", body: "Check in", video: "untrusted" }],
  quiz: [{ q: "Where?", o: ["Desk", "Lobby"], a: 0 }],
};
const pdf = "%PDF-1.7\n%%EOF";

for (
  const [name, status] of Object.entries({
    anonymous: 401,
    invalidSession: 401,
    employee: 403,
    malformed: 400,
    oversized: 413,
    wrongType: 415,
    exhausted: 429,
    upstream: 502,
    truncated: 422,
    invalidAnswer: 422,
    success: 200,
  })
) {
  Deno.test(name, async () => {
    const original = globalThis.fetch;
    const env = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "ANTHROPIC_API_KEY"];
    const previous = env.map((key) => Deno.env.get(key));
    env.forEach((key) => Deno.env.set(key, "fixture"));
    let reserved = false, sent = false;
    globalThis.fetch = async (url, init) => {
      const path = String(url);
      if (path.endsWith("/user")) return Response.json(name === "invalidSession" ? {} : { id: "user" });
      if (path.endsWith("/is_manager")) return Response.json(name !== "employee");
      if (path.endsWith("/reserve_pdf_import")) {
        reserved = true;
        return Response.json(name !== "exhausted");
      }
      sent = true;
      const payload = JSON.parse(String(init?.body));
      if (!reserved || atob(payload.messages[0].content[0].source.data) !== pdf) {
        throw Error("Bad request");
      }
      if (name === "upstream") return new Response(null, { status: 500 });
      const draft = structuredClone(day);
      if (name === "invalidAnswer") draft.quiz[0].a = 2;
      return Response.json({
        stop_reason: name === "truncated" ? "max_tokens" : "end_turn",
        content: [{ text: JSON.stringify({ days: [draft] }) }],
      });
    };
    try {
      const headers = new Headers({
        "content-type": name === "wrongType" ? "text/plain" : "application/pdf",
      });
      if (name !== "anonymous") headers.set("authorization", "Bearer test");
      const body = name === "malformed" ? "bad" : name === "oversized" ? "x".repeat(5242881) : pdf;
      const response = await handle(
        new Request("https://example.test", { method: "POST", headers, body }),
      );
      if (
        response.status !== status || sent !== [200, 422, 502].includes(status) ||
        reserved !== [200, 422, 429, 502].includes(status)
      ) throw Error(await response.text());
      if (status === 200) {
        const result = (await response.json()).days[0];
        if (result.name !== day.name || "video" in result.sections[0]) throw Error("Unexpected draft");
      }
    } finally {
      globalThis.fetch = original;
      env.forEach((key, i) =>
        previous[i] === undefined ? Deno.env.delete(key) : Deno.env.set(key, previous[i]!)
      );
    }
  });
}
