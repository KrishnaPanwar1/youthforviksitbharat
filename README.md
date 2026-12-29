# Youth for Viksit Bharat

Official institutional multi-page website for **Youth for Viksit Bharat**, built with React, Vite, Tailwind CSS v4, React Router, Framer Motion, Lucide React, and optional Supabase Postgres persistence for voting, registered voter lists, and site content.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Lint & Build for Production
```bash
npm run lint
npm run build
```

### 4. Preview Production Build
```bash
npm run preview
```

---

## Connecting Supabase Database (Voting, Results & Data Saving)

The website works out of the box using browser `localStorage`, and automatically upgrades to **Supabase Postgres** when environment keys are configured:

1. Create a project at **supabase.com**.
2. Open **SQL Editor → New Query** in Supabase, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates or secures:
   - `site_state` (website copy, events, initiatives, gallery, voting ON/OFF, show results ON/OFF)
   - `voting_polls` & `voting_options` (candidates with face photos, names, subtitles, vote counts)
   - `registered_voters` and identity-only `poll_email_votes` ballot locks
   - `registered_voting_ids` and identity-only `poll_voting_id_votes` ballot locks
   - `admin_users` (server-enforced admin allow-list)
   - public read-only policies, a results-gated public options view, and an atomic vote RPC
3. In **Authentication → Users**, create the administrator account with a strong password and confirm its email. Then run this in the SQL Editor, replacing the address:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users
   where lower(email) = lower('admin@example.com')
   on conflict do nothing;
   ```
   Only user IDs listed in `admin_users` can change website data. Never put a Supabase `service_role` key in the website.
4. Ensure **Authentication → Providers → Email** is enabled if you use the Registered Email (OTP) poll mode. Voting ID mode does not use email authentication.
5. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
6. Paste your **Project URL** and **anon public key** from **Supabase → Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
7. Rebuild or restart (`npm run dev` or `npm run build`). Open `/admin` and sign in with the administrator account. For an existing Supabase database, rerun the updated schema to remove the previous anonymous write policies; it preserves existing site data.

---

## Admin Dashboard Access

- Choose **Admin Login** in the footer or navigate directly to **`/admin`**.
- Sign in with a Supabase Auth email and password whose user ID is present in `public.admin_users`. The passcode is not stored in the browser bundle, and the dashboard requires a fresh sign-in when opened.
- From `/admin`, you can:
  - Turn **Voting Portal ON / OFF** (shows `"Voting Coming Soon"` when OFF).
  - Turn the homepage **Voting & Latest News ticker ON / OFF** from the Home & About tab. Voting status follows the voting toggle and whether an open poll exists; enter one news headline per line to rotate updates.
  - Turn **Show Results on Website ON / OFF** (published results show percentages only; ballot counts are not displayed).
  - Feed **Registered Voter Emails** (paste or upload `.csv`/`.txt`) and restrict specific polls to **Registered Email Only (1 vote per email)** while leaving other polls open to everyone without login.
  - Manage **Registered Voting IDs** (paste or upload `.csv`/`.txt`) and set a poll to **Voting ID (No OTP)**. Only listed IDs can vote, and each ID can vote once per poll. Use unique, hard-to-guess IDs and distribute them privately.
  - View percentage results only; individual ballot choices and vote counts are not displayed. Email and voting-ID ballot locks prevent duplicate votes but do not store a voter's choice alongside their identity.
  - Edit the official event (**Bhartiya Rashtriya Yuva Sansad – Winter Session**), Home/About copy, Initiatives, Galleries, and Export/Import JSON backups.

For an existing Supabase project, rerun the updated [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor before using Voting ID mode. The schema adds the required ID tables and poll setting, keeps voter ID ballots protected by admin-only row-level security, and does not expose candidate choices through public ID verification. Existing aggregate vote totals are preserved; rerunning the schema removes the previous voter-to-choice associations.

---

## Deploying to Render

The root [`render.yaml`](render.yaml) configures a free Render Static Site with `npm ci && npm run build`, publishes `dist`, and rewrites SPA routes such as `/admin` to `index.html`.

1. In Render, choose **New → Blueprint** and connect this GitHub repository.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` when prompted, or add them under the service's **Environment** settings. Use only the public anon/publishable key—never the `service_role` key.
3. Apply the updated [`supabase/schema.sql`](supabase/schema.sql) in Supabase before using admin or restricted voting. After the first deploy finishes, open `/admin` on the Render URL and sign in with the authorized Supabase Auth account.

## Deploying to Vercel or Netlify

- **Vercel**: `vercel.json` rewrites all routes to `/index.html`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
- **Netlify**: `public/_redirects` routes `/*` to `/index.html` with status `200`. Add the same environment variables in Netlify Site Settings.
