# Yingyi — Music Works Site · Build Spec

A one-person showcase of Yingyi's music. Visitors browse and listen; there is no visitor interaction beyond listening and a contact link. Yingyi manages everything from a private `/studio`.

Motion, type, colour and interaction reference: `reference/motion-prototype.html` (open it in a browser). When this spec and the prototype disagree on look or motion, the prototype wins.

---

## 1. Stack

- Next.js (App Router) + TypeScript + Tailwind CSS. Deploy on Vercel.
- Storage: **Vercel Blob** for audio files and one `works.json` manifest. No database — it's one writer (Yingyi) and a few dozen works.
- Audio analysis in the browser: **Essentia.js** (BPM, key, mood models), run in a Web Worker.
- Transcode + loudness in the browser: **ffmpeg.wasm**.
- **Motion** (`motion`, formerly Framer Motion) for the layout animations in §4b; CSS transitions for everything else.

Licence note: Essentia.js is AGPL-3.0, so keep the repo public.

## 2. Pages

| Route | What it is |
|---|---|
| `/` | Home. Header, the shelf, selected-work panel, bottom player. Fits one screen on desktop. |
| `/w/[slug]` | Single work. Opens with that work selected; this is the link Yingyi sends in DMs. |
| `/about` | About & contact: photo left; right column (paragraph, fact rows, Instagram + email on one line) is vertically centred on the page whatever its length. |
| `/studio` | Private. List of works + upload. |
| `/studio/[id]` | Private. Edit one work. |

`/` and `/w/[slug]` share the same shelf component; `/w/[slug]` just sets the initial selection. The global player lives in the root layout so playback survives navigation.

## 3. Data model (`works.json`)

```ts
type Kind = 'song' | 'sketch' | 'motif';
type Visibility = 'shelf' | 'link' | 'hidden';

interface Work {
  id: string;            // nanoid
  slug: string;          // from title, unique
  title: string;
  kind: Kind;            // song = full track, sketch = fragment, motif = short idea
  genre: string;         // single word/phrase, lowercase
  bpm: number;
  key: string;           // e.g. "F♯ min"
  durationSec: number;
  note?: string;         // one or two lines, optional
  year?: number;
  hook?: { start: number; end: number };   // seconds; songs only
  audioUrl: string;      // Blob URL of the processed mp3
  peaks: number[];       // ~200 normalised values 0–1 for the waveform
  cover: CoverParams;    // generated cover, see §6
  coverImageUrl?: string;// if Yingyi uploads his own image instead
  mood: Record<string, number>; // raw model scores, studio-only
  visibility: Visibility;
  order: number;
  createdAt: string;
}
```

Public pages read `works.json` and filter to `visibility === 'shelf'` for the shelf; `/w/[slug]` also resolves `'link'` works. `'hidden'` never renders publicly. Strip `mood` from anything sent to the public client.

## 4. Visitor experience

**Header (one row):** `Yingyi` + `songwriter & producer` (links to `/about`) · filter: all / songs / sketches / motifs · `play hooks` button · `about & contact`.

**The shelf:** works stand as CD spines on a single ledge line. Spine height by kind: song 300px, sketch 220px, motif 150px (mobile: 84 / 62 / 42). Spine = cover background colour, a small dot in the cover's main colour, title in vertical mono text. The selected work is shown face-out: flat square cover at its kind size, with the disc sliding out to the right and slowly spinning while playing. Everything is 2D — no perspective, no gloss.

**Selected-work panel:** kind label (SONG/SKETCH/MOTIF) · `01 / 08` · title · one meta line `genre · bpm · key · length` · optional note · play button · for songs only: `hook | full` toggle · waveform from `peaks`, played part lit.

**Bottom player (global):** small cover, title, play/pause, progress (seekable), time, volume. Instagram and email live only on `/about`.

**Play hooks:** builds a queue of all visible songs (current filter respected) and plays each one's `hook` range back to back. Moving to the next item also selects it on the shelf. Any manual play/selection exits hook mode.

**Rules:** one audio at a time · no autoplay on load · audio loads only on first play (`preload="none"`) · keyboard: ←/→ changes selection, space toggles play · respect `prefers-reduced-motion` (no spin, no pop animation).

## 4b. Motion

Motion only explains a change of state. Nothing moves on its own except the disc while music is playing.

**Tokens**
```
ease      cubic-bezier(0.2, 0.8, 0.2, 1)   — the only curve
fast      160ms   hover, focus, toggles, icon swaps
base      320ms   selection, filtering
slow      560ms   first load
```

| Moment | What happens |
|---|---|
| Start screen | Full-screen. Left: `Yingyi` very large, `songwriter & producer` under it. Right: one cover with its disc behind it. Its colours drift slowly through a low-saturation Morandi red / yellow / blue cycle (8 s loop; cover ground, three shapes and the disc tint all shift together; animate registered `@property` colours). The disc spins slowly and drifts in and out of the case (3.6 s, alternating), inviting a click. Bottom: a thin ledge line draws left → right, ending in a round play button with a soft pulsing ring and `click anywhere to enter` (`tap` on touch). Click / tap / Enter / Space enters: name lifts away, cover and disc slide off, screen fades (≈480 ms), then the shelf rises. Shown on every load of `/`; skipped on `/w/[slug]` and `/about` so shared links go straight to the music. Entering also unlocks audio. The start screen is the only place with looping motion. |
| First load | Spines rise from the ledge: `y 16px → 0`, opacity `0 → 1`, `base`, staggered 30 ms left → right. Then the selected cover settles and the disc slides out. Once per session only. |
| Hover / focus a spine | `y 0 → -8px`, `fast`. |
| Select a work | Old cover collapses back into its spine while the new spine widens into its cover (shared layout animation, `base`). After 120 ms the disc slides out from behind the cover to the right (`x 0 → 42%` of cover size, 400 ms). Neighbouring spines shift to make room in the same motion. |
| Panel text | Old text fades out (`fast`); new title fades in with `y 8px → 0`, meta line follows 40 ms later. |
| Disc | While playing: one turn every 8 s. On pause it decelerates to a stop over ~600 ms and keeps its angle — never snaps back. Drive it with `requestAnimationFrame`, not a CSS loop. |
| Waveform | On a new work the bars grow from 0 height, left → right, over 300 ms. While playing, bars light up with `currentTime`. Switching `hook / full` fades the unlit bars (`fast`). |
| Play ↔ pause icon | Crossfade with scale `0.9 → 1`, `fast`. |
| Filter | Non-matching spines collapse width to 0 and fade; the rest close the gap (layout animation, `base`). |
| Play hooks | 300 ms audio crossfade between hooks (gain ramp), running the normal select animation each time. The bottom player shows `hooks 3 / 5`. |
| Page change | `/` ↔ `/about`: main content fades (240 ms). Header and bottom player stay put. |
| Mobile | Swipe left/right on the cover to change work — the cover follows the finger, snaps on release. Tap a spine to select. |

**Reduced motion** (`prefers-reduced-motion: reduce`): no spin, no stagger, no slides or layout animation. Every state change becomes an opacity swap of ≤120 ms.

**Never:** scroll-triggered animation, parallax, cursor followers, glows, bouncy springs, looping decoration (outside the start screen).

## 5. Studio (`/studio`)

**Auth:** single password from env `STUDIO_PASSWORD`. Login sets a signed, httpOnly cookie; middleware guards `/studio/*` and the write API routes.

**Upload flow — all heavy work in the browser, only the mp3 leaves the machine:**
1. Pick a WAV/MP3/AIFF file.
2. Web Worker decodes it, runs Essentia.js: BPM, key, mood models (relaxed, sad, happy, danceable, aggressive), genre suggestion.
3. Compute `peaks` (200 buckets of RMS).
4. Suggest a hook: the highest-energy 15–20 s window after the first 20 s (good enough; Yingyi adjusts it).
5. ffmpeg.wasm: `loudnorm=I=-14:TP=-1:LRA=11`, encode MP3 192 kbps. The original WAV is never uploaded.
6. Upload the mp3 to Blob (client upload with a server-issued token).
7. Show the form prefilled: title, kind, genre, bpm, key, note, hook start/end (draggable markers on the waveform), visibility, cover (regenerate / own image). Save writes `works.json`.

**List view:** drag to reorder (writes `order`), shows kind and visibility.

## 6. Cover generator

Deterministic: same `seed` → same cover. Rendered as inline SVG (100×100 viewBox) everywhere — no image files.

```ts
interface CoverParams {
  seed: number;
  bg: string; c1: string; c2: string; c3: string;   // from the palette
  circle: { cx: number; cy: number; r: number };
  square: { x: number; y: number; s: number; rot: number };
  triangle: [number, number][];                     // 3 points
}
```

Mapping from analysis: the strongest mood picks the dominant (largest) shape — calm/relaxed/sad → circle; tense/aggressive/dark → square; energetic/happy/danceable → triangle. Higher energy → bigger shapes and more rotation. Lower valence → darker `bg`. Colours only from the palette below. `regenerate` = new seed, same rules.

## 7. Design tokens

```
bg        #0B0B0A
text      #E6E1D6
muted     #8A857C   (min. for small text — passes contrast)
soft      #B3AEA4
line      #232220
line-2    #3A3833
off       #2A2926   (unplayed waveform)

cover palette (muted Bauhaus):
ochre #C2A15A · brick #A9554A · slate #55658F · rust #B07A4F
steel #7A879E · bone #D8D2C4 · oxblood #5A2E28 · paper #DAD4C7
dark grounds: #1C2233 #2A1A1A #1A222A #24211A #261F18 #141417 #1C1312
```

Type: **Jost** only. 500/600 for the name and titles; 400 for every label, meta line, button and control (no bold, no monospace). Labels 13–15px. Titles shown lowercase. No rounded cards; only circles are round (play button, disc, dots). No gradients except the disc. No emoji, no decorative captions.

## 8. Not in v1

Comments, likes, public play counts, version history, multiple languages, per-work OG images (add later), analytics beyond Vercel's built-in.

## 9. Done when

- [ ] Deployed on Vercel; `/studio` blocked without the password.
- [ ] Uploading a WAV produces a normalised mp3, filled-in fields, a cover, and a hook suggestion.
- [ ] Shelf shows three spine heights; filters work; selection animates.
- [ ] Hook / full toggle and seekable progress work; only one audio at a time.
- [ ] Play hooks runs through all songs and advances the shelf.
- [ ] Playback continues when moving between `/`, `/w/[slug]` and `/about`.
- [ ] `link`-only works open by URL but are not on the shelf; `hidden` 404s.
- [ ] Works at 390px wide; keyboard and reduced-motion behave as in §4.
