# AI PDF import setup

Use a staging Supabase project first. The website deploy workflow does not deploy SQL or Edge Functions.

1. For a new project, follow [Backend setup](BACKEND_SETUP.md) to install
   supabase/schema.sql, create users and promote a test manager. For an existing
   project, verify public.members, public.plans and public.is_manager() exist.
   Skip the base schema installation.
2. In Supabase SQL Editor run the entire [import script](../supabase/import_pdf.sql).
   It adds a private usage counter and two RPCs. Existing plans are untouched.
   Keep RLS enabled. The authenticated role needs the existing plan read/write grants.
3. In the Anthropic Console create a funded API key and set a workspace spend limit.
   In Supabase under Edge Functions → Secrets add ANTHROPIC_API_KEY. Optionally
   set ANTHROPIC_MODEL to a PDF-capable Claude model available to your account.
   The default is claude-sonnet-4-6. Hosted Supabase provides SUPABASE_URL and
   SUPABASE_ANON_KEY. No service-role key is needed. Never put the Anthropic key
   in GitHub Pages, the browser, a VITE_ variable or a command line.
4. From this branch at the repository root, with Node 22+ and Docker running
   or the CLI's API bundler available, run the following. Replace PROJECT_REF
   with the project reference from the dashboard.

   ```sh
   npx supabase login
   npx supabase functions deploy import-pdf --project-ref PROJECT_REF --use-api --no-verify-jwt
   ```

   The gateway flag supports modern signing keys. The handler itself verifies
   the bearer token with Supabase Auth and checks is_manager with that same user
   before processing a PDF. The quota and append RPCs independently check the role.
   Never remove those checks.
5. Configure the frontend with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
   for the same project in ignored .env.local. Restart npm run dev. For Pages
   verify both GitHub Actions secrets and the Auth redirect URL as described
   in Backend setup. Only merge and deploy the frontend after staging verification.
   Without both variables the local demo runs without import.

## Verify in staging

- Run npm ci, npm run build and npm run dev. With Deno 2 installed run
  `deno test --allow-env tests/import_test.ts` for mocked function checks.
- Sign in as a manager. In Edit Onboarding choose a specific test position,
  select Import PDF with AI and generate a draft from a short, non-sensitive PDF.
  Confirm the PDF may be shared with Anthropic. The app does not store the PDF.
  Provider processing and retention terms apply.
- Check the content against the PDF. Edit a day, section, recap and quiz answer.
  Cancel the confirmation and verify nothing was saved. Confirm the append,
  reload and check employee preview, including next-day recaps. Existing days
  and IDs should remain. Inherited plans become independent copies.
- In a second tab change the target plan while a draft is open. The stale
  append must fail. Copy edits before reloading. Drafts are held in memory only.
  Ordinary manual editor saves still use their existing last-write-wins behavior.
- Verify an employee cannot access import or invoke the function successfully.
  A malformed upload should fail before AI use. The sixth valid attempt by the
  same manager on a UTC day should return 429. Each accepted request consumes
  one attempt even on provider failure. No automatic retries.
- Limits are 5 MiB per PDF, 90 seconds for Claude, 8192 output tokens, 10 days,
  10 sections and 10 questions per day, and 2–6 choices. Split long documents
  into smaller unlocked PDFs. A 503 can indicate missing secrets or SQL.
  For 502 check provider access, model and billing. Avoid logging PDFs or tokens.

For repeatable database checks, connect psql as an administrator to a disposable
test database with the schema installed and an existing employee. Run
`psql -v ON_ERROR_STOP=1 -v employee_id=EMPLOYEE_UUID -f tests/import_database.sql`
using your test connection settings. The transaction rolls back its test changes.
