# Free onboarding import

Fit makes no AI requests. There is no AI key, paid subscription, Edge Function or
credit card required. Existing hosting and database usage terms still apply.

## Manager workflow

1. Open Edit Onboarding, choose a specific position and click Import onboarding.
2. Click Copy AI prompt. If clipboard access fails, expand View prompt to copy it.
3. In ChatGPT Free, paste the prompt with an approved PDF or paste the source text.
   Never share confidential or personal information. Free limits vary. If you reach
   one, wait for the reset or use Fit’s editable template without a ChatGPT account.
4. Paste the complete JSON response into Fit and click Review draft. Code fences
   are supported. For long plans, work in batches of up to 10 days and 250,000
   characters. Include a recap, sections and quiz for each day.
5. Check the draft against your source, edit the text and mark the right answers.
   Confirm Append to save. Leaving the page discards unsaved edits. A position
   inheriting the default gets an independent copy. Existing days and IDs stay intact.
   If the plan changed while reviewing, copy your edits and reload before retrying.

## Setup

- Demo mode works immediately and stores plans in the current browser only.
- For shared plans, follow [Backend setup](BACKEND_SETUP.md) if needed. In your
  existing Supabase project, open SQL Editor, run [import_pdf.sql](../supabase/import_pdf.sql)
  once and deploy the frontend through the usual review process. Skip the SQL if
  append_pdf_days from the previous branch version is already installed.
  Never rerun the base schema on an existing project.
- If you previously deployed the paid prototype, delete the import-pdf Edge Function
  in the Supabase dashboard and remove its provider secret if unused elsewhere.
  Updating the frontend alone does not deactivate previously deployed functions.

## Checks

Run `node --test` and `npm run build`. Try the editable template, cancel an append,
confirm a second attempt and reload to verify persistence. Test the signed-in flow
in staging with a manager and verify employees cannot import. For SQL checks use
a disposable test database with an existing employee. As administrator, run
`psql -v ON_ERROR_STOP=1 -v employee_id=EMPLOYEE_UUID -f tests/import_database.sql`
with test connection settings. The transaction rolls back its changes.

## Keep original PDF tables

Use the current Copy AI prompt with the source PDF. It asks ChatGPT to put a
marker like `[[table:3]]` in the section body for each table on physical page 3.
Check against the PDF because ChatGPT can miss tables or count pages differently.

1. In Review imported days, click **Select table from PDF page …**. For older
   plans, use **Edit** on the section and **+ Add original PDF table** instead.
2. Choose the source PDF (up to 40 MiB). Confirm the page, drag a box around
   the full table and its notes, or adjust the percentage boundaries. Check
   for private content. Write a useful table description for screen readers.
3. Click **Use selected table**. Check the image and move its entire marker
   in Content to change its position. Remove any duplicated prose. Repeat for
   each page of a multi-page table. Review the section and save as usual.

Fit renders PDF pages locally with PDF.js. It saves only selected PNG images in the
plan, visible to users with plan access. The PDF is never uploaded by Fit. A crop
preserves visual layout, not searchable text, interactive links or vector data.
Check fonts and legibility before saving. Large scans may need multiple crops
(limit 1.5 million encoded characters per crop). Images count against browser
storage in the demo and database storage and transfer on shared plans.
