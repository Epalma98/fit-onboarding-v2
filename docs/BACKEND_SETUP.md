# Backend setup (Supabase)

Supabase gives you logins, a Postgres database, and per-row security rules, with a free tier to start.
The security lives in the database rules in `supabase/schema.sql`, so it holds even if someone tampers with the website.

## 1. Create the project
1. Sign up at supabase.com and click **New project**. Pick a strong database password (store it in a password manager) and a region near you.
2. Wait for it to finish setting up.

## 2. Create the tables and security rules
1. Open **SQL Editor → New query**.
2. Paste the whole of `supabase/schema.sql`, then click **Run**. It should say "Success".
3. Optional but recommended: uncomment the "company email addresses" block, change the domain, and run it.

## 3. Lock down sign-ups
1. **Authentication → Sign In / Providers** (or "Settings"): turn **OFF** "Allow new users to sign up". Only people you add can have accounts.
2. **Authentication → URL Configuration:** set **Site URL** to `https://epalma98.github.io/fit-onboarding/` and add the same address under Redirect URLs. Add `http://localhost:5173/` too if you test locally.
3. Set a minimum password length of 10+ characters under the password settings.
4. Email links (the "Email me a link" button) use Supabase's built-in email, which only sends a handful per hour. For real use, add your own sender under **Project Settings → Authentication → SMTP** (Resend, SendGrid, Postmark, etc.).

## 4. Add yourself and your people
1. **Authentication → Users → Add user → Create new user.** Enter an email and password and tick **Auto Confirm User**.
2. Repeat for each employee and manager. Give people a temporary password and ask them to change it under **My Profile → Change password**.
3. Make yourself a manager: run this in the SQL Editor (use your email):
   ```sql
   update public.members set role = 'manager'
     where id = (select id from auth.users where email = 'you@yourcompany.com');
   ```
   Do the same for any other manager. Everyone else stays an employee.
4. After a manager signs in, they set each employee's position and hire date on the **Employee Progress** page.

## 5. Connect the app
1. In Supabase: **Project Settings → API**. Copy the **Project URL** and the **anon public** key.
2. Locally: copy `.env.example` to `.env.local`, paste both values, then run `npm install` and `npm run dev`. With the values present the app shows a login page instead of the demo.
3. On GitHub: **Settings → Secrets and variables → Actions → New repository secret.** Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Push the code and the deploy picks them up.

The anon key is designed to be public. **Never** put the `service_role` key in this project or in GitHub.

## 6. Test the security before real use
Sign in as an employee (not a manager) and confirm:
- the **Manager** pages don't appear, and Edit Onboarding is unreachable
- another employee's notes and progress can't be seen
- changing your own position isn't possible

Then sign in as a manager and confirm Employee Progress lists the employees, and edits to onboarding content show up for employees after a refresh.

## What's protected and what isn't
- **Protected by the database:** only signed-in people can read content; only managers can edit content or set positions; employees can only write their own progress, notes and profile; notes are visible only to their author.
- **Managers can see** every employee's name, email, phone, position, hire date, progress and quiz scores.
- **Not included:** audit logs, two-factor login (Supabase supports it for managers, turn it on under Authentication), automatic data backups on the free plan (paid plans include daily backups), and a legal/privacy review. Treat it as a solid starting point and have someone responsible for IT or compliance review it before you store sensitive HR data.
- If the GitHub repository is public, your default onboarding text in `src/data.js` is public. Put real company content in through Edit Onboarding (it is stored in the database behind login), or keep the repository private.
