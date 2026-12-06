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

1. Create a free project at **supabase.com**.
2. Open **SQL Editor → New Query** in Supabase, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates:
   - `site_state` (website copy, events, initiatives, gallery, voting ON/OFF, show results ON/OFF)
   - `voting_polls` & `voting_options` (candidates with face photos, names, subtitles, vote counts)
   - `registered_voters` (allowed Gmail/email database fed from `/admin`)
   - `poll_email_votes` + atomic `cast_poll_vote(...)` RPC enforcing strictly 1 vote per registered email per restricted poll
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Paste your **Project URL** and **anon public key** from **Supabase → Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_ADMIN_PASSCODE=YOUR_SECRET_ADMIN_PASSCODE
   ```
5. Rebuild or restart (`npm run dev` or `npm run build`). Open `/admin` in your browser URL bar—the top bar will confirm **Database: Supabase Connected**.

---

## Admin Dashboard Access

- Navigate directly to **`/admin`** in the browser address bar (no public link is shown in the website interface).
- Default local passcode is `YFVB@2026` unless overridden by `VITE_ADMIN_PASSCODE` in `.env`.
- From `/admin`, you can:
  - Turn **Voting Portal ON / OFF** (shows `"Voting Coming Soon"` when OFF).
  - Turn **Show Results on Website ON / OFF** (vote counts stay private inside Admin until switched ON).
  - Feed **Registered Voter Emails** (paste or upload `.csv`/`.txt`) and restrict specific polls to **Registered Email Only (1 vote per email)** while leaving other polls open to everyone without login.
  - Edit the official event (**Bhartiya Rashtriya Yuva Sansad – Winter Session**), Home/About copy, Initiatives, Galleries, and Export/Import JSON backups.

---

## Deploying to Vercel or Netlify

- **Vercel**: `vercel.json` rewrites all routes to `/index.html`. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ADMIN_PASSCODE` in Vercel Environment Variables.
- **Netlify**: `public/_redirects` routes `/*` to `/index.html` with status `200`. Add the same environment variables in Netlify Site Settings.
