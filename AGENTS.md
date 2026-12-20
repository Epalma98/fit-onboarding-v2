# Fit Team Onboarding

## Source of truth
Check the latest main and working tree before editing. Use a separate review branch.
The README predates Supabase and the current visual design. Follow the actual code,
docs/BACKEND_SETUP.md and docs/PDF_IMPORT.md. Keep unrelated user changes.

## Architecture
- React 18 and Vite. src/main.jsx mounts App.jsx. App owns session, MFA, plans,
  employee data, manager preview and hash routing. Keep hash links and the
  GitHub Pages base path in vite.config.js working. Preview must never persist progress.
- src/data.js defines the nine positions and normalized keys, built-in plan and
  item ordering. Resolve position, then stored default, then DEF. Day and section
  IDs anchor navigation, notes and progress. Preserve them on edits.
  A day’s recap appears before the next day. Quiz answer indices are zero-based.
- src/pages/Manager.jsx handles assignments and plan editing. Employee.jsx
  renders sections, recaps, quizzes and printable notes. Reuse components in src/components.
- src/api.js selects api.local.js (localStorage demo) or api.supabase.js
  (Auth and Postgres). Preserve both modes. Keep database operations behind the API.
  Enforce access on the server with RLS and authenticated role checks.
- PlanImport.jsx keeps edits in memory until explicit confirmation. src/importPlan.js
  validates pasted JSON locally. Keep imports free of AI API calls and credentials.
  Use the conditional append RPC for Supabase and preserve the local demo path.

## Design
Preserve the logo, linen #faf7f2, charcoal #252422, stone #bbb4b1, Barlow body,
Barlow Condensed headings, dark sidebar and restrained spacing in src/styles.css.
No athletic redesign. Reuse dayc, qedit, aopt, mark, fl, row and existing button
styles. Preserve the single dropdown arrow, visible focus, accessible labels,
mobile layout and print rules. Render imported text as text, never raw HTML.

## Development
Use npm ci, npm run dev and npm run build from the repo root with Node 22 or newer.
For imports run node --test and the staging checks
in docs/PDF_IMPORT.md. Check demo and signed-in flows as applicable. Keep schema
updates additive for existing installations. Do not rerun schema.sql on live projects.
Review the branch before merging. Main pushes trigger GitHub Pages deployment.

PDF tables use inline body markers resolved against section.tables. Only accept
images from the local PDF picker, never from pasted JSON. Preserve marker order,
print rendering and old plain-text sections. Test with a multi-page PDF.
