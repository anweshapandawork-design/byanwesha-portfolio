# byanwesha portfolio: handover

For the next agent or developer picking this up. It covers what the site is, how it is built, where everything lives, the rules the owner set, and what is still open.

## 1. What it is

- Personal portfolio of Anwesha Panda (product designer, handle @byanwesha).
- **Live:** https://anweshapandawork-design.github.io/byanwesha-portfolio/
- **Repo:** GitHub `anweshapandawork-design/byanwesha-portfolio`, public. GitHub Pages deploys from branch `main`, folder `/ (root)`.
- **Deploy:** the owner uploads the files herself through GitHub's web UI (Add file → Upload files → Commit changes). She is new to git, so give her short browser steps, not terminal commands.
- **Stack:**
  - One static `index.html`, with no build step on GitHub.
  - three.js (bundled, two builds) for the hero, Play and About.
  - GSAP for tweens.
  - Matter.js 0.20 (MIT) for the footer pool table.
  - cannon-es (inside the Play bundle) for the Play posters.
- **Design source:** the site is a static port of Claude Design boards: the "Home + Play" canvas artifact, boards `HomeMerged.dc.html` and `PlayLayer.dc.html`. Treat the files in this repo as the source of truth now.

## 2. Files in the repo (all at the root)

| File | What it is |
|---|---|
| `index.html` | The whole site: Home + the Play layer + About + footer, styles and scripts inline (generated, ~520 KB) |
| `6c0c34bf5cd3735e72b046ed214d5c1e.js` | **Play** bundle: pole scene, routine, camera, posters, menu, dances, Break it apart (ES module) |
| `18792beee7c076b41eced71d9e2fd56c.js` | three.js + GLTFLoader + RoomEnvironment + cannon-es (ES module, used by Play and About) |
| `7fdcd77ee5e995a958bc8eb2cfefc832.js` | three.js r149 build for the hero's metallic "oh hello" (+ env map in `481369eb…txt`) |
| `cef6be4a8d9e34cd5b63959239c5ac39.js` | GSAP (loaded in `<head>`, deferred) |
| `matter.min.js` | Matter.js 0.20.0, MIT, for the footer pool table |
| `her.glb` | Her 3D model: ~7.5k triangles, Mixamo skeleton, 1024 texture (original face, saturation lifted), 9 clips |
| `*.otf`, `*.woff2` | Fonts: **FG Culture (TRIAL)** Regular/Medium/Heavy, **MDUI** Medium, plus two others |
| `9e4833f2…png` | Portrait photo pieces (hero) |
| `2439d616…png`, `feb5b1bf…png` | 1280×800 hero layers |
| `b67a0419…png` | 256px grain tile |
| `9fb23f16…jpg` | Still image shown in Play when WebGL is unavailable |
| `b51e1af3…mp4` | Reel video |
| `186f6865…json`, `23fc39e1…json` | **Unused** (old model/clips). Keep them out of the upload |

## 3. How the page works

### Fit stage
- The design is a fixed **1280×800** stage (`#fitstage`), scaled to the window.
- The side bars match the section colour: red hero with grain, grey elsewhere, red when About is red.
- `?lite=1` / `?lite=0` force or skip lite mode. Lite mode (no WebGL) gets flat fallbacks.

### Sections
One frame each. Page Y is in stage pixels.

| # | Section | Where |
|---|---|---|
| 0 | Hero | raw 0 |
| 1 | Reel | page 800 (raw `ZEND` = 1100) |
| 2 | Projects | overlay layer `FLOW` (`[data-flowhost]`) over the reel; also hosts case studies |
| 3 | Experiments | page 4630 (`data-exp`) |
| 4 | About | page 5430 (`data-about`) |
| 5 | Footer | page 6230 (= max scroll; content height 7030) |

### Scroll controller
- One capture-phase wheel listener (search `const goSec`). It reads a swipe as one gesture (a wheel burst with its momentum; a fresh swipe is detected by a 220 ms gap, a change of direction, or acceleration) and moves **exactly one section**.
- Moves:
  - Hero ↔ reel and Experiments ↔ About ↔ footer are **GSAP** tweens.
  - Reel ↔ projects ↔ Experiments slide the projects layer like a page (ease-out, 720 ms, no pixels).
- It ignores the wheel while Play is open or a case study is open (`data-hxview="case"`), because those scroll themselves.

### Nav
- `[data-goto][data-y]` links jump straight to a section: Work = 800 (reel), About = 5430.
- From Play, About and Work go home through `window.__hxPL.hide('about'|'work')`. Links carry `data-hxto`, because the nav text letter-scrambles on hover and can't be matched by text.
- About uses `window.__hxJump(5430)` under the wipe, so it lands with no long scroll.

### Transitions
- The block-wave pixel wipe (full window, moved to `<body>`) is used **only** for Home ↔ Play and Play → About.
- The loader ends with a pixel fill, then a box slam and a punch into the hero.

### Play layer
- Lives inside Home (`[data-playroot][data-layer]`) and is opened in place by `hxPlayLayer()` / `window.__hxPL`. It boots lazily: first pointer or key, or after 14 s.

### About
- The `about3d` module, an inline `<script type="module">` near `</body>`.
- On arrival:
  1. She **cartwheels in** from the left while the page paints red in 32px blocks behind her.
  2. She lands centre and the red sweeps across the rest of the page; the text turns cream as the red reaches it.
  3. A black-and-white sweep with a red pixel edge runs over her.
  4. She dances in a loop: chicken → hip-hop → swing → wave…
- The scene resets whenever Play opens or you scroll away, so the entrance always replays.
- The big ghost "20" / "26" is the current year split in two.

### Footer
- **Dark footer** (ink `#141414`, grey type `#9DA1A6`), built on the owner's reference (aperios-design footer):
  - a grey top bar;
  - columns: Links (Resume only), Connect (LinkedIn, Instagram), Contact (email);
  - a dotted rule;
  - a huge bold **"Shoot me a shot"** marquee (Culture Heavy, 150px, sliding sideways);
  - the **pool table** (880×290, red felt, `footpool` script, Matter.js);
  - a bottom row: India · ©year · Back to top.
- The side bars go ink and the header turns cream while you are on the footer (`hx-foot` class).
- **Cue:** an ink ball with a cream arrow, like the old sling button. When it's still, the arrow always points at the nearest link ball. The pull is sticky like the old sling (free, then a rubber curve, a tremble near full stretch, a soft band behind it). Power grows with the pull.
- **Link balls:** flat cream with ink labels (Email, Resume, LinkedIn, Instagram). Potting one opens it, and clicking one opens it directly.

### Year
Every `[data-hxyear]` (`full` / `hi` / `lo`) is filled from the visitor's clock. There is no backend.

### Global hooks
These are useful for debugging:
- `__hxPageY`: page Y
- `__hxPL`: the Play layer
- `__hxJump(y)`: jump without a scroll
- `__hxLock(ms)`: block wheel moves
- `__hxToExp` / `__hxToReel`
- `__hxAv`: the Play avatar
- `__hxS`: Play state
- `__hxCam`: Play camera
- `__hxBotY`: Play slide bottom
- `__hxAboutRed`, `__hxBars`

## 4. Play (the pole) in detail

In `6c0c34bf….js`:

- **Concept:** she slides down a **Bézier-curve pole** (a vector path, drawn thin like a Figma stroke). Its anchors always show; handles and lines show and can be dragged when you're near. Scrolling moves her down/up; she spins around the pole as she slides. **Keep this concept** (owner's rule).
- **Routine** (`MOVES`): only shapes that keep her body whole and have a real pole grip (both hands, or hands + a hooked knee):
  1. Fireman spin
  2. Chair spin
  3. Back hook (held longest)
  4. Tuck
  5. Back arch
  6. Fireman spin
  7. Landing

  **Do not add shapes that lift a thigh above horizontal or swing it out wide.** The low-poly hips fold there; the owner rejected stag, arabesque, split, layback and one-leg-out for this reason. No one-hand holds.
- **Camera:** frames *her*. Each frame it measures her body box (head, hands, feet), centres it and stands back so she fills ~62% of the height. Height is tracked tightly with a small lead; sideways it aims between her and the pole.
- **Floor:** soft unlit floor disc, pole base plate, and **contact shadows** (an orthographic depth camera under the floor, blurred twice). Directional shadow maps are off on purpose.
- **Floor interaction:** she lands, waves once, then starts dancing by herself; a one-time pill says "Click her for another dance". Click her at the floor to change the dance. On the pole, a click or flick spins her. Scrolling up cancels anything pending (a `danceTok` token) and she climbs back.
- **Posters:** posters drift on a helix around her. They do not fade when in front of her (owner's choice).
- **Menu:** Featured work / Posters / Tees / Websites / Side projects / Hobbies at 30px, grey → solid on hover, a header-style letter scramble, and a drawn arrow centred on the capitals.
- **Break it apart:** the toggle makes her and the posters float, and the **whole screen goes negative** (a difference-blend overlay that arrives and leaves in the block wave).

## 5. The model (`her.glb`)

- Made in Tripo, rigged with Mixamo.
- Clips merged by bone name: `hang, climb, fall, idle, wave, dance, swing, chicken, cartwheel`.
- 7.5k triangles. Owner: keep the low-poly look but keep the face believable. The 3k version warped the face and was rejected.
- Rebuild scripts are in the source kit (`model-scripts/`: gltf-transform `addclip.mjs`, `swaptex.mjs`, etc.).

## 6. Owner's rules (follow these)

- Red and black identity, premotio-like, micro-interactive. **No pure white or pure black** (ink `#141414`, cream `#F6F1E8` / `#F2F2F2`, red `#E0352C`, cobalt `#3E96FE` for the pole).
- **Fonts: Culture and MDUI only.**
- Buttons are never square-cornered.
- **Minimal invented copy.** About text and project content are placeholders she will write.
- Grey placeholder images for the 4 projects, and don't draw stand-in images.
- Arrow animations are hover-only.
- Pixel (block-wave) transitions only where About or Play come in; everything else is smooth and non-pixel.
- One swipe = one section, and nav jumps land exactly on sections.
- Don't modify the original `Home.dc.html` board on the canvas.
- No Tripo textures for new work.

## 7. Open items and known issues

- **Licence:** the Culture font files are **FG Culture TRIAL**. Get a proper web licence before promoting the site publicly.
- **Resume** link is a placeholder (`#`) in the About list, the footer pool ball, and Play's nav. Swap in the real PDF/URL in `index.html` (search `Resume`).
- About copy, project names and images, and case studies are placeholders.
- No Behance link exists yet. Add a ball by appending to `LINKS` in the footpool script (and a `RACK` position).
- In some spins the pole can pass in front of her chest, and a poster can drift across her. Both are accepted for now.
- Mobile layouts haven't been designed: the site is a scaled 1280×800 stage.
- The canvas artifact can't show stage-only features:
  - fit-to-window side bars;
  - full-window pixel wipes;
  - nav links that differ for the canvas: there they point to `Home.dc.html`, here to `./`.

  Judge motion on the live site.
- Headless software rendering (~3 fps) is useless for judging animation timing. Test on a real GPU.

## 8. How to change things

**Quick edits:** edit the files in this repo directly:

| To change | Edit |
|---|---|
| Copy, links, CSS, footer, About | `index.html` |
| Play | `6c0c34bf….js` (search `CONFIG`, `MOVES`, `const ARCH`, `CS =` (shadows), `S.frame` (camera)) |

**Rebuild from source:** `byanwesha-source-kit.zip`, given to the owner separately, holds the generator:

| File | What it does |
|---|---|
| `build.py` | Takes the original design board `HomeMerged.original.dc.html` + `PlayLayer.dc.html`, applies all patches in `fix()`, inlines About/footer/scripts and writes `site/index.html` |
| `about_section.py`, `footer_section.py` | About and footer markup |
| `about3d.js`, `footpool.js` | The About scene and the pool table |
| `play_before_realism.js` + `play_fix2.py` | The Play bundle is produced by applying the numbered patches to the base |
| `apply_canvas2.py` | Produces the canvas copies |

The scripts use absolute paths from the original workspace (`/home/claude/port`, `/home/claude/homecv`) and an `assetmap.json` (blob id → filename). Adjust those paths first. Then the flat upload copy is made by rewriting `./assets/` to `./`.

## 9. Deploy checklist

1. Upload **all files from the site zip** to the repo root on `main`, replacing the old ones.
2. Wait ~1 minute for Pages, then hard-refresh.
3. Check:
   - loader → hero;
   - one swipe per section down to the footer and back;
   - nav (Work → reel, About → About, Play → Play → About cartwheel);
   - Play slide → landing → dance;
   - Break it apart negative;
   - pool table shot.

## 10. NEXT TASKS (footer)

- **Use the real sling button code as the cue.** The owner asked for this explicitly. Mount `hxSlingshot()` (still in `index.html`, unmounted) inside the table and tweak it for this use (its band, give, tremble, sparks), handing its launch velocity to the Matter.js cue body. Today the cue only imitates it.
- **Fun small text near the bottom**, like the reference's "Handled with 100% care…" line. Ask the owner for the words; don't invent them.
- **Behance link:** add it once she gives the URL (append to `LINKS` + `RACK` in footpool, and to the Connect column).
- Check the footer on real screens: the frame spans page Y 6230–7030, and the header sits over the top ~90px.
