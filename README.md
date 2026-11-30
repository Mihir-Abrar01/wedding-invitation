# Wedding Reception Invitation

Vue 3 + Vite + GSAP. Single-page digital invitation with an animated envelope cover,
falling cherry-blossom petals, looping background music, an RSVP form and a shared guestbook.

## Project structure

```
wedding-invitation/
├─ .env.example                 <- copy to .env and fill in (never commit .env)
├─ .github/workflows/deploy.yml <- GitHub Pages deploy (passes the Supabase secrets to the build)
├─ index.html
├─ package.json
├─ vite.config.js               <- base: './' (works on Netlify and GitHub Pages)
├─ public/
│  ├─ audio/wedding-music.mp3   <- background music (looped)
│  └─ images/
│     ├─ ar-monogram.webp
│     └─ textures/{lavender-silk.webp, lavender-bow.png}
├─ supabase/schema.sql          <- run once in the Supabase SQL editor
└─ src/
   ├─ App.vue                   <- cover, website sections, language, music button
   ├─ style.css
   ├─ main.js
   ├─ components/
   │  ├─ PetalField.vue         <- canvas cherry-blossom petals
   │  └─ RsvpGuestbook.vue      <- RSVP form + shared guestbook
   ├─ composables/useBackgroundMusic.js
   └─ lib/guestbook.js          <- Supabase REST client (no extra dependency)
```

## Run locally

```bash
npm install
cp .env.example .env     # then fill in the two Supabase values (see below)
npm run dev              # http://localhost:5173
npm run build            # production build into dist/
npm run preview          # serve dist/ locally
```

## Activate the shared guestbook (Supabase, free tier)

Guest wishes are stored in a Supabase table so every visitor on every device sees them.
Until these steps are done the site works, but the guestbook shows "coming soon" and
refuses to send.

1. Create a free project at https://supabase.com (any region; remember the database password).
2. Open **SQL Editor -> New query**, paste the whole of `supabase/schema.sql`, press **Run**.
3. Open **Project Settings -> API** and copy:
   - **Project URL** -> `VITE_SUPABASE_URL`
   - the **anon / publishable** key -> `VITE_SUPABASE_ANON_KEY`
   Never use the `service_role` key anywhere in this project.
4. Put both values in `.env` for local testing, and add them as environment variables
   where you deploy:
   - **Netlify:** Site configuration -> Environment variables (same two names), then redeploy.
   - **GitHub Pages:** repository Settings -> Secrets and variables -> Actions -> new repository
     secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then re-run the workflow.
5. Test: open the site, send a wish, then open the site on another device or browser;
   the wish appears there (the list also refreshes itself every 45 seconds).

Security model: the public key can only read visible wishes and insert new ones, with length
and value limits enforced in the database (Row Level Security + column grants). Visitors cannot
update or delete anything. Wishes are always rendered as plain text, never as HTML.

Moderation: in Supabase **Table Editor -> guestbook_wishes**, set `is_visible` to `false` on a row
to hide it from the site, or delete the row. RSVP answers ("attending" / "unable to attend") are
in the same table, so you can read them there or export a CSV.

## Music

`public/audio/wedding-music.mp3` loops. Browsers block autoplay with sound, so it starts when
the visitor first taps the ribbon/bow (or presses the floating music button). If a visitor turns
the music off, that choice is remembered on their device.

## Deploy

- **Netlify:** build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** push to `main`; `.github/workflows/deploy.yml` builds and publishes.
