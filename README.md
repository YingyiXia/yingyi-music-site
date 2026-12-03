# Yingyi — music works site

A one-person showcase: visitors browse and listen on GitHub Pages. Yingyi manages works in a local-only `/studio`.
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

## GitHub Pages deployment

Public site: https://yingyixia.github.io/yingyi-music-site/

The public repository is `YingyiXia/yingyi-music-site`. In Settings → Pages, choose **GitHub Actions** as the source.
`.github/workflows/pages.yml` runs on pushes to `main` and can be started manually. It installs Node 22 dependencies,
excludes `app/studio`, `app/api` and `proxy.ts` in the CI checkout, then builds with:

```bash
STATIC_EXPORT=1 NEXT_PUBLIC_BASE_PATH=/yingyi-music-site npx next build
```

Only `out/` is published. There is no production server, Blob store or hosted Studio. Studio analysis engines
(ffmpeg / Essentia WASM) are omitted from the export. `/w/<slug>` is generated for `shelf` and `link` works;
`hidden` and unknown slugs return 404. Files committed in this public repository remain publicly accessible.
Raw audio and cover URLs use `lib/asset.ts` to include the repository sub-path.

### Update works

1. Run `npm run dev`, open http://localhost:3000/studio, and sign in using your local `.env.local` password.
2. Edit, upload or reorder works. Keep `BLOB_READ_WRITE_TOKEN` unset: saves write `data/works.json` and `public/uploads/`.
3. Check the public site locally, then commit and push:

```bash
git add data/works.json public/uploads
git commit -m "Update music works"
git push origin main
```

4. Wait for **Deploy public site to GitHub Pages** in the Actions tab, then refresh the public URL.

Uploaded audio and covers must be committed. `.env.local` is ignored and must never be committed;
GitHub Pages needs no Studio password or storage credentials. Leave `STATIC_EXPORT` and `NEXT_PUBLIC_BASE_PATH`
unset for normal local development. `.env.example` is a blank setup template.

### Inbox: import bounces from Logic

Export (Bounce) from Logic into `~/Music/site-inbox/` (override with `STUDIO_INBOX_DIR`). Open the local studio:
an **inbox** panel lists the files. A file whose name matches an existing title (case and `-`/`_` ignored) replaces that
work's audio and keeps its title, note, cover and visibility; any other name becomes a new **hidden** work. Click
import; processed files move to `site-inbox/done/`. Nothing is public until you set a work to `shelf`, then commit and push.

### Optional later: server hosting

Vercel and the existing Blob integration are optional future alternatives if a hosted Studio is wanted.
They are not used by this Pages deployment. `CLAUDE.md` records the original server-hosting spec;
this README and `HANDOFF.md` describe the current deployment.

## How it fits together

| Piece | Where |
|---|---|
| Player state, hooks queue, two-deck crossfade | `components/PlayerProvider.tsx` |
| Shelf / panel / start screen | `components/Shelf.tsx`, `Panel.tsx`, `StartScreen.tsx` |
| Cover generator | `lib/cover.ts` |
| Storage (Blob or local files) | `lib/store.ts` |
| Auth (signed cookie) + route guard | `lib/auth.ts`, `proxy.ts` |
| Works API (upsert / delete / reorder) | `app/api/studio/works/route.ts` |
| Local upload pipeline (decode → Essentia worker → ffmpeg → public/uploads) | `lib/studio/pipeline.ts`, `workers/analysis.worker.js` |

## Known limits

- Mood scores are estimated from tempo, mode, loudness and brightness, not Essentia's TensorFlow mood models.
- Audio is decoded on the page (Web Audio isn't available in workers); analysis itself runs in a worker.
- Opening `/w/<slug>` for a link-only work briefly shows the first shelf work before switching.
- Uploading then leaving the form without saving leaves an orphan mp3 in Blob.
