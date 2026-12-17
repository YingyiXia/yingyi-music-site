# Handoff — where things stand

2026-12-16 — The Mac LogicBounces agent checks same-named Logic project folders and their Bounces subfolders roughly every minute. New MP3/WAV exports are staged privately. Opening the signed-in local Studio index triggers browser analysis and hidden draft creation. Linked projects offer versions without changing the current mix. Compare inode, size and modification time only, since reading audio can change its access time.

2026-12-16 — Logic Bounces stages matched WAV copies in ~/Music/site-inbox/.logic with per-version JSON. Local /studio polls /api/studio/versions every 10 seconds. Group by full project folder name and remember the last applied work ID. Sort batches by source modification time because directory iteration can reverse v1 and v2. Adoption encodes MP3 locally. Pages still requires explicit publishing. Keep previous local uploads for recovery.

Project folder: `/Users/yingyixia/Documents/yingyi-site-personal-music-web`
Owner's GitHub: `YingyiXia` · target repo: `yingyi-music-site` (public, must be public: Essentia.js is AGPL-3.0)

## Stage

| Part | State |
|---|---|
| Public site (`/`, `/w/[slug]`, `/about`) | Done, tested locally |
| Studio (`/studio`, login, upload, edit, reorder, delete) | Done, tested locally |
| Production build (`npx next build`) | Passes, guards verified |
| Git | `main` pushed to `origin/main`; Pages implementation `717c208`, initial deployed head `e7ecd34` |
| GitHub repo | Created public at `github.com/YingyiXia/yingyi-music-site`; no GitHub-generated files |
| Static Pages export | Passes; shelf/link routes generated, hidden route absent |
| Normal production build | Passes with Studio/API/proxy retained |
| Local Studio | Existing dev service on port 3000; authenticated list, new-work page and storage endpoint return 200 |
| GitHub Pages publish | Live at https://yingyixia.github.io/yingyi-music-site/; Actions source; first deployment succeeded |
| Vercel / Blob | Optional later alternative; not used for Pages |

## Deployment result (2026-12-02)

- Repository: https://github.com/YingyiXia/yingyi-music-site (public).
- Live site: https://yingyixia.github.io/yingyi-music-site/
- First successful workflow: https://github.com/YingyiXia/yingyi-music-site/actions/runs/46968534977 (head `e7ecd34`, build 36 s, deploy 12 s).
- Owner personally completed GitHub CLI device authorization. Ordinary HTTPS `git push` now works; `main` tracks `origin/main`. No password/token was printed or committed.
- Live browser verified start/enter, shelf, manual selection, actual audio playback with advancing time, hook/full switching, and hooks queue advancing from Neon Lull to Static Bloom.
- Live direct links `/w/neon-lull`, `/w/static-bloom` and `/w/unlisted-demo` work. About works through navigation and direct HTTP access. Missing/hidden routes return HTTP 404.
- Live `/studio` and `/api/studio/storage` return 404. Studio remains available only in the local project.
- All 12 homepage script/style/font/icon URLs returned 200; eight distinct demo audio files returned 206 for byte-range requests. Browser console contained no errors/warnings on successful pages.
- `.nojekyll` returns 200; ffmpeg/Essentia WASM paths return 404, confirming studio engines were not published.
- Final documentation update is followed by another normal push and deployment verification; see the latest Git log / Actions run for its commit.

## Next steps

Deployment is implemented. Owner content work is listed below. To publish future edits, use the local Studio,
commit `data/works.json` and `public/uploads/`, push `main`, then wait for the Pages workflow.

### Resume context

- Scratch export: `/Users/yingyixia/Documents/Codex/2026-12-02/users-yingyixia-documents-yingyi-site-personal-2/work/pages-scratch/out`.
- Scratch static server used `http://127.0.0.1:4173/yingyi-music-site/`; helper is in the sibling `work/serve-pages.mjs` and can be restarted when needed.
- Current normal and static builds pass. Browser console had no app errors; after adding the icon, successful-route requests returned 200/206. Missing/hidden/studio routes intentionally return 404 on the static site.
- No `.env.local` tracked; staged secret-pattern scan passed. All 10 works remain. UI/motion files and reference are unchanged.
- Official GitHub CLI v2.106.0 was downloaded and SHA256-checked under the sibling `work/github-cli/`; the owner's authorization configured Git authentication. Keep that CLI location available while its Git credential helper is configured.

## Current deployment / owner workflow

The public site is a static Next.js export on GitHub Pages; `/studio` stays local-only. No production server,
Vercel or Blob store is needed. This decision supersedes the original deployment sections in `CLAUDE.md`.
Design/motion remain governed by `reference/motion-prototype.html` and were not changed.

Run `npm run dev`, open http://localhost:3000/studio, edit/upload/reorder, then commit `data/works.json`
and `public/uploads/` and push `main`. The Action installs Node 22 dependencies, removes server-only
`app/studio`, `app/api`, `proxy.ts` from its disposable checkout, then builds with
`STATIC_EXPORT=1 NEXT_PUBLIC_BASE_PATH=/${repository-name}`. Only `out/` is published.

Static config is conditional: `output: 'export'`, unoptimized images, env basePath and `trailingSlash: false`.
`generateStaticParams` exports shelf/link slugs only; literal `dynamicParams = false` is accepted by Next 16.5.
`lib/asset.ts` prefixes audio/cover paths and normalizes player paths, including trailing slashes.
`.nojekyll` is exported; WASM analysis engines are skipped (also during CI `npm ci`).
Hidden pages 404, but committed files are still public in the public repository.

Browser checks in scratch export: start/enter, shelf, selection, actual audio playback, hook/full, hooks queue
advancing, direct `/w/neon-lull`, About, missing and hidden 404. Final/live results are recorded below.

### Pitfalls found during takeover

- A scratch copy with symlinked `node_modules` needs a scratch-only `turbopack.root` covering the copy and real dependencies. Otherwise Turbopack rejects dependencies outside its root. CI installs dependencies normally; no extra root is needed there.
- Exclude `.env*`, `.git`, `.next`, `out`, `public/ffmpeg`, `public/essentia` from scratch copies. Remove server-only paths only in the copy, never in the real working project.
- Local command policy rejected `rm -rf`; scratch server files were moved to a sibling backup instead. CI retains the requested removal command.
- Browsers requested a missing `/favicon.ico`; `app/icon.svg` now provides a basePath-aware icon without changing the page layout or motion.
- Port 3000 was already running this project's dev service. Reuse it; do not kill the user's existing service.
- During takeover the working manifest changed only the order of Low Orbit / Soft Machine (all 10 works retained). Preserve the current owner's data when committing; do not regenerate samples or restore an older manifest.

## Environment variables

Listed in `.env.example`. Local values live in `.env.local` (gitignored, never commit): `STUDIO_PASSWORD`, `STUDIO_SECRET`.
For Pages, keep `BLOB_READ_WRITE_TOKEN` unset: the local Studio writes files. Also leave `STATIC_EXPORT` and
`NEXT_PUBLIC_BASE_PATH` unset during normal local dev. GitHub Actions sets its export variables and needs no
Studio password or storage credentials. `.env.example` contains blank placeholders and can be committed.
Optional about links remain `NEXT_PUBLIC_INSTAGRAM_URL` / `NEXT_PUBLIC_CONTACT_EMAIL` (defaults in `lib/site.ts`).

## Owner's to-do (not code)

- Real about-page paragraph and photo: `app/(site)/about/page.tsx` (placeholder text, grey `.photo` box).
- Upload real works in the studio, then delete the 8 demo works + 2 test works (`unlisted-demo`, `hidden-demo`).
  Then remove `public/audio/` and `scripts/make-samples.mjs` from the repo. `npm run samples` overwrites `data/works.json`.

## Where things are

- Spec (source of truth): `CLAUDE.md`. Motion/look reference, wins over the spec: `reference/motion-prototype.html`.
- How it fits together + deploy checklist: `README.md`.
- Player/hook queue/crossfade: `components/PlayerProvider.tsx`. Shelf: `components/Shelf.tsx`. Panel: `components/Panel.tsx`.
- Storage (Blob or local files): `lib/store.ts`. Auth: `lib/auth.ts` + `proxy.ts` (Next 16 uses `proxy.ts`, not middleware).
- Studio API: `app/api/studio/*`. Upload pipeline: `lib/studio/pipeline.ts`, `workers/analysis.worker.js`.
- `scripts/copy-assets.mjs` copies ffmpeg.wasm and Essentia into `public/` on install/dev/build (those folders are gitignored).

## Known limits / possible follow-ups

- Mood scores are heuristic (tempo, mode, loudness, brightness), not Essentia's TF mood models.
- Audio decoded on the main thread (Web Audio isn't in workers); analysis runs in a worker.
- `/w/<slug>` for a link-only work briefly shows the first shelf work before switching (SSR can't see it).
- An upload abandoned before saving leaves an orphan mp3 in Blob.
- Not tested in this takeover: mobile swipe on the cover, `prefers-reduced-motion`, optional Blob storage.
- Page change `/` ↔ `/about` only fades in (240 ms); there is no fade-out of the old page.
