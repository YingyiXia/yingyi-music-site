# Yingyi — music works site

A one-person showcase: visitors browse and listen, Yingyi manages everything from a private `/studio`.
Spec: [CLAUDE.md](CLAUDE.md). Motion reference: `reference/motion-prototype.html`.

## Run locally

```bash
npm install        # also copies ffmpeg.wasm / Essentia.js into public/
npm run dev        # http://localhost:3000
```

- Site: `/`, `/w/<slug>`, `/about`
- Studio: `/studio` — sign in with `STUDIO_PASSWORD` from `.env.local` (copy `.env.example`).
- Without `BLOB_READ_WRITE_TOKEN`, works live in `data/works.json` and uploads in `public/uploads/`.

### Sample data

`npm run samples` regenerates 8 synthetic demo works (audio + `data/works.json`), plus one link-only
and one hidden work for testing visibility. **It overwrites `data/works.json`.** Delete the demo works
in the studio once real ones are in.

## Deploy checklist (Vercel)

1. Push the repo to GitHub (keep it **public** — Essentia.js is AGPL-3.0).
2. Import the project in Vercel.
3. Storage → create a **Blob** store (public access) and connect it to the project; this sets `BLOB_READ_WRITE_TOKEN`.
4. Environment variables:
   - `STUDIO_PASSWORD` — required; without it nobody can sign in.
   - `STUDIO_SECRET` — optional cookie-signing key (long random string).
   - `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` — about page links.
5. Deploy, open `/studio`, upload the first real work. The first save creates `works.json` in Blob.
6. Delete the demo works. Their audio files live in `public/audio` — remove that folder and
   `scripts/make-samples.mjs` output if you don't want them in the repo.
7. Fill in `app/(site)/about/page.tsx` (paragraph) and add a photo to the `.photo` box.

## How it fits together

| Piece | Where |
|---|---|
| Player state, hooks queue, two-deck crossfade | `components/PlayerProvider.tsx` |
| Shelf / panel / start screen | `components/Shelf.tsx`, `Panel.tsx`, `StartScreen.tsx` |
| Cover generator | `lib/cover.ts` |
| Storage (Blob or local files) | `lib/store.ts` |
| Auth (signed cookie) + route guard | `lib/auth.ts`, `proxy.ts` |
| Works API (upsert / delete / reorder) | `app/api/studio/works/route.ts` |
| Upload pipeline (decode → Essentia worker → ffmpeg → Blob) | `lib/studio/pipeline.ts`, `workers/analysis.worker.js` |

## Known limits

- Mood scores are estimated from tempo, mode, loudness and brightness, not Essentia's TensorFlow mood models.
- Audio is decoded on the page (Web Audio isn't available in workers); analysis itself runs in a worker.
- Opening `/w/<slug>` for a link-only work briefly shows the first shelf work before switching.
- Uploading then leaving the form without saving leaves an orphan mp3 in Blob.
