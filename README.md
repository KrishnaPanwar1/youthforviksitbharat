# Youth for Viksit Bharat

Official institutional multi-page website for **Youth for Viksit Bharat**, built with React, Vite, Tailwind CSS v4, React Router, Framer Motion, Lucide React, and self-hosted Manrope & Inter fonts (`@fontsource`).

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

## Deploying to Vercel or Netlify

Both SPA routing configurations are included:
- **Vercel**: `vercel.json` rewrites all routes to `/index.html`.
- **Netlify**: `public/_redirects` routes `/*` to `/index.html` with status `200`.

> **Domain note**: `src/config/site.js`, `public/robots.txt`, and `public/sitemap.xml` currently reference `https://youthforviksitbharat.com`. Update those files if deploying to another domain.

---

## Managing Content (JSON Files)

All site copy and media references live in `src/data/` and `src/config/`:
- `src/data/home.json` — Hero copy, About summary, Initiatives intro, Flagship Event highlight
- `src/data/about.json` — Who We Are, Vision, Mission, Objectives, Approach to Youth Engagement
- `src/data/initiatives.json` — Four core initiative sections (`Youth Parliament`, `Youth Awareness`, `Leadership Development`, `Youth Engagement`)
- `src/data/events.json` — Official event record (**Bhartiya Rashtriya Yuva Sansad – Winter Session**, `REGISTRATION CLOSED`)
- `src/data/gallery.json` — Event Gallery and Organization Gallery items
- `src/data/contact.json` — Contact page copy and form messaging
- `src/data/navigation.json` — Header and footer links

---

## Adding Official Photographs & Logos

- **Official Logo**: Stored in `public/logos/yfvb-logo.jpg` and mapped in `src/config/logos.js` (rendered unmodified via `src/components/ui/Logo.jsx`).
- **Event Visuals**: Stored in `public/images/events/` and listed under `eventGallery.items` in `src/data/gallery.json`.
- **Organization Photographs**: Place authentic organizational photos inside `public/images/organization/` and add entries to `organizationGallery.items` in `src/data/gallery.json` (and optionally set `image` paths in `src/data/home.json`, `src/data/about.json`, or `src/data/initiatives.json`).

---

## Contact Form Configuration

By default (when `VITE_FORM_ENDPOINT` is unset), submitting the Contact form opens a pre-filled `mailto:info@youthforviksitbharat.com` draft and displays a confirmation notice. To post form submissions to a static endpoint (such as Formspree), copy `.env.example` to `.env` and set `VITE_FORM_ENDPOINT`.
