# DeadlineBuddy

An academic deadline tracker for MBA students. It puts every assignment, quiz, presentation, project and exam in one dashboard, with live countdowns and colour-coded urgency.

**Stack:** React + Tailwind CSS (frontend) · Supabase (login, API, Postgres database) · Vercel (hosting)

---

## Go live in about 30 minutes

### Step 1: Set up Supabase (10 min)

1. Go to [supabase.com](https://supabase.com), sign in and create a **New project**. Pick the Mumbai region if offered. Save the database password somewhere.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. You should see "Success. No rows returned."
   This creates the `profiles`, `courses` and `tasks` tables and the security rules that let each student see only their own data.
   Then open another **New query**, paste the whole of `supabase/terms_update.sql`, and click **Run**. This adds Terms 1–6, programmes (PGP sections A–H, PGP-Finance, PGP-LSM) and the master list of each programme's Term 2 subjects.
3. Open **Authentication → Sign In / Providers → Email** and switch **Confirm email** off. Students can then log in straight after signing up, which makes testing and the demo much faster.
4. Get your keys: click **Connect** at the top of the project (or go to **Project Settings → API Keys**) and copy:
   - the **Project URL** (looks like `https://abcd1234.supabase.co`)
   - the **anon** or **publishable** key (it's safe to use in the browser; never use the `service_role` / secret key)

### Step 2: Run it on your laptop (optional, 5 min)

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
cp .env.example .env.local     # then paste your two Supabase values into .env.local
npm run dev                    # open the link it prints, usually http://localhost:5173
```

### Step 3: Push to GitHub (5 min)

Create an **empty** repository on GitHub (no README), then from this folder:

```bash
git init
git add .
git commit -m "DeadlineBuddy first version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/deadlinebuddy.git
git push -u origin main
```

`.env.local` and `node_modules` are in `.gitignore`, so your keys stay off GitHub.

### Step 4: Deploy on Vercel (5 min)

1. Go to [vercel.com](https://vercel.com), sign in with GitHub, then **Add New → Project** and import the `deadlinebuddy` repo.
2. Vercel detects **Vite** automatically. Leave the build settings as they are.
3. Open **Environment Variables** and add both:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon / publishable key
4. Click **Deploy**. You'll get a link like `https://deadlinebuddy-xyz.vercel.app`.

If you add or change environment variables later, redeploy (Deployments → ⋯ → Redeploy) so the app picks them up.

### Step 5: Tell Supabase about your Vercel link (2 min)

In Supabase, open **Authentication → URL Configuration**:
- set **Site URL** to your Vercel link
- add the same link with `/**` on the end under **Redirect URLs** (for example `https://deadline-buddy-seven.vercel.app/**`), so password-reset links can open `/reset-password`

### Step 6: Let password-reset emails reach students (10 min)

Supabase's built-in email service only sends to members of your Supabase team, so "Forgot password?" emails won't reach classmates until you connect your own email sender. In Supabase, open **Authentication → Emails → SMTP Settings**, turn on **Enable custom SMTP** and fill in a sender. A Gmail account works:

- Host `smtp.gmail.com`, port `587`
- Username: the Gmail address
- Password: an **App password** (Google Account → Security → 2-Step Verification must be on → App passwords), not your normal Gmail password
- Sender email: the same Gmail address; sender name: `DeadlineBuddy`

From now on, every `git push` to `main` redeploys the app automatically.

### Step 7: Section timetables from Google Calendar (15 min)

This lets each section's classes show up next to the deadlines. Students do nothing: one person per section connects their Google Calendar once, and everyone in that programme and section sees the classes.

1. **Database:** in **SQL Editor → New query**, paste the whole of `supabase/timetable_update.sql` and click **Run**.
2. **Sync function:** open **Edge Functions → Deploy a new function → Via Editor**. Name it exactly `sync-timetables`, replace the sample code with the whole of `supabase/functions/sync-timetables/index.ts`, and click **Deploy**. Then open the function's settings and **turn off JWT verification** ("Enforce JWT Verification"). The function checks logins itself, and the scheduled job below doesn't send a login.
   With the Supabase CLI instead: `npx supabase functions deploy sync-timetables --no-verify-jwt --project-ref YOUR-PROJECT-REF`
3. **Refresh every 3 hours (recommended):**
   - **Edge Functions → Secrets:** add `CRON_SECRET` with any long random value.
   - **Database → Extensions:** turn on `pg_cron` and `pg_net`.
   - **SQL Editor:** run this, with your project ref and the same secret:
     ```sql
     select cron.schedule('sync-timetables', '15 */3 * * *', $$
       select net.http_post(
         url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/sync-timetables',
         headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR-CRON-SECRET'),
         body := '{}'::jsonb
       );
     $$);
     ```
   Without the schedule it still works: the app refreshes a section's timetable when someone opens the dashboard and it's more than 6 hours old.
4. **Connect a section:** log in, find **See your classes here** on the dashboard, click **Connect timetable** and paste the Google Calendar **Secret address in iCal format** (calendar.google.com → gear → Settings → your calendar → Integrate calendar). The form shows the same steps.

---

## Using the app

1. Create an account, then click **Load sample data** to fill the dashboard with 5 courses and 16 tasks for the demo. The dates are always relative to today, so there's always something overdue, due today and coming up.
2. Or pick a term at the top of the dashboard. Term 2's subjects are added for you automatically; tap **+** on a subject to add a task under it. Add other subjects with **+ Add subject**.

**Features**
- Email and password signup and login, with each student's data kept private by row-level security
- Dashboard with **Due today**, **Next 7 days**, **Overdue** and **Completed** counts
- **This week's progress** bar (tasks due Monday to Sunday)
- Tasks grouped under Overdue, Today, Tomorrow, Next 7 days, Later and Completed
- Live countdown on every task, which updates without refreshing ("Due in 3h 20m", "Overdue by 1d 2h")
- Urgency colours: **red** if overdue or under 24 hours, **amber** under 3 days, **green** otherwise
- Add, edit and delete tasks: title, course, type, due date and time, priority, weightage, submission mode, group details, notes
- One tap to mark a task done or not done
- Search, and filters by course, type and priority
- **Programmes**: students pick PGP (with section A–H), PGP-Finance or PGP-LSM at signup, and their programme's subjects are added for them. The header shows e.g. "PGP · Section C"; click it to change. After a change, only the new programme's subjects are offered; existing tasks stay
- **Term 1–6 tabs**: each term has its own subjects and tasks. Subjects come from a master list (`course_catalog`) the first time a student opens a term
- Subject cards with open and overdue counts; tap a card to see only that subject's tasks, or **+** to add a task to it
- **Forgot password?** on the login page emails a reset link; `/reset-password` lets the student set a new one
- Subjects page with each subject's upcoming, overdue and done counts
- **Section timetables**: one student per section connects their Google Calendar once, and everyone in that programme and section sees **Classes today** on the dashboard: time, room, faculty and session number, with a **Now** marker on the class in progress and a warning when a task for that subject is due before the class starts. Only events titled like `Session No: 20 - IS(D)-RPR-(CR B1)` for that section are kept; personal events are never saved, and nobody can see the calendar link
- **"Due before next class"**: pick a subject while adding a task and one tap sets the deadline to the start of that subject's next class (or the one after)
- Loading, empty and error states on every screen; works on phones and laptops

---

## How it works (for the report and viva)

```
React app (Vercel)  ──►  Supabase JS client  ──►  Supabase Auth + auto-generated API  ──►  Postgres
   UI + logic             sends the login token      checks row-level security             stores data
```

- **Frontend:** React with Tailwind CSS, built with Vite and hosted on Vercel.
- **Backend:** Supabase Auth handles login. Supabase turns the Postgres tables into a ready-made API, so there's no separate server to write.
- **Security:** Row-level security policies (`auth.uid() = user_id`) mean Postgres itself returns only the logged-in student's rows, even though everyone's tasks sit in one table.
- **Display logic in the browser:** The database stores raw due dates. The app works out overdue, due today, countdowns, urgency colours and weekly progress in `src/lib/deadline.js`.

**Section timetables:** a student pastes their Google Calendar secret iCal link once. It's stored in `timetable_sources`, which the app can't read back. The `sync-timetables` Edge Function fetches the calendar every few hours, keeps only class sessions whose titles carry that section's letter (e.g. `IS(D)`), and saves them to `class_sessions`. Row-level security shows each student only their own programme and section's classes, and the app matches each class's course code (IS, LEPM...) to the student's subjects for its name and colour.

**Viva line:** "The frontend is React on Vercel. Supabase handles authentication and gives us an auto-generated API over Postgres. Row-level security keeps each student's data private, and all the deadline logic, like countdowns and urgency colours, runs in the browser."

### Database

| Table | What it holds |
|---|---|
| `profiles` | One row per student: name, roll number, email. Created automatically on signup by a database trigger. |
| `courses` | The student's subjects: programme, term, name, short code, faculty, credits, colour |
| `course_catalog` | Master list of subjects for each programme and term. Every student can read it; only you can edit it, in Supabase's Table Editor |
| `tasks` | Each deadline: title, course, type, due date and time, priority, status, group details, weightage, submission mode, notes, completion time |
| `timetable_sources` | One Google Calendar link per programme and section, who connected it, and when it last synced. Locked: students only see a summary through `my_timetable()` |
| `class_sessions` | Each section's classes: course code, session number, faculty, room, start and end. Students can read only their own section's |

### Where things are in the code

```
supabase/schema.sql        Database tables, security rules, signup trigger
supabase/timetable_update.sql   Section timetable tables and functions
supabase/functions/sync-timetables/index.ts   Reads Google Calendar, keeps only the section's classes
src/lib/classes.js         Class timetable logic (today's classes, next class of a subject)
src/context/TimetableContext.jsx   Loads the section's classes; connect, refresh, remove
src/lib/api.js             Every call to Supabase, in one file
src/lib/deadline.js        Overdue / due today / countdown / urgency / weekly progress logic
src/lib/sampleData.js      Demo data
src/context/               Login state, data loading and saving, pop-up messages
src/pages/                 AuthPage (login/signup), Dashboard, Courses
src/components/            TaskCard, TaskForm, CourseForm, Modal, Layout…
vercel.json                Makes page refreshes on /courses work on Vercel
```

### Future scope

- Email or WhatsApp reminders 24 hours before a deadline (Supabase Edge Function on a schedule)
- Paste a WhatsApp message and have AI pull out the title, course and due date
- Shared group tasks that update for every group member
- "Add to Google Calendar" button on each task
- Electives: let students tick the elective classes they attend
- Importing deadlines straight from the LMS

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Connect Supabase to finish setup" screen | The two environment variables are missing. Add them in Vercel and redeploy, or fill in `.env.local` locally. |
| "relation … does not exist" or "Could not find the table" | `supabase/schema.sql` hasn't been run. Run it in the SQL Editor. |
| Signup says "Check your inbox" | Email confirmation is on. Turn off **Confirm email** (Step 1.3) or click the link in the email. |
| 404 when refreshing a page on Vercel | Make sure `vercel.json` was pushed to GitHub. |
| Confirmation email links point to localhost | Set the Site URL and Redirect URLs (Step 5). |
| "The database needs an update" or "needs the Terms update" | Run `supabase/terms_update.sql` in the SQL Editor. |
| Forgot-password email never arrives / "not authorized" | Set up custom SMTP (Step 6). Check spam too. |
| Reset link opens the dashboard instead of the new-password page | Add `https://your-link.vercel.app/**` under Redirect URLs (Step 5). |
| "See your classes here" never appears | Run `supabase/timetable_update.sql` (Step 7.1). The card stays hidden until the database has it. |
| "The sync-timetables function isn't set up" | Deploy the function with the exact name `sync-timetables` (Step 7.2). |
| Timetable connects but refresh fails with "Please log in again" for the schedule | Turn off JWT verification on the function, and check `CRON_SECRET` matches in the secret and the schedule (Step 7.3). |
| Connected, but no classes found | Only events titled like `Session No: 20 - IS(D)-...` with your section's letter are kept. Check the calendar's class titles. Repeating (recurring) events are skipped. |
| App stops working after a week of no use | Free Supabase projects pause when inactive. Open the Supabase dashboard and click **Restore**, and open the app a day before the demo to check. |


