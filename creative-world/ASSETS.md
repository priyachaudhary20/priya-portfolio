# Creative World: assets needed

This prototype runs on **temporary art**. This file lists the final images and animations to commission or create, with the exact filename and size each one should have. The code already has a hook for each item.

Everything goes in `creative-world/assets/`. **Do not overwrite** `world-reference.png` or `woman-reference.jpg`. They are the untouched originals.

## Temporary files in use now

| File | What it is | Replaced by |
|---|---|---|
| `assets/world-hub-temp.png` (1332 × 394) | Crop of the middle landscape from the storyboard. It has labels and marker orbs painted in, so the interactive pills sit exactly on top of them. | §1 World hub |
| `assets/guide-portrait-temp.jpg` (256 × 256) | Face crop of the reference portrait, used for the guide medallion | §3d Guide portrait |
| Inline SVG/CSS room in `index.html` | The Lab, drawn in code | §2 The Lab |

---

## 1. World hub (top priority)

The world scene is a panorama that scrolls sideways. Keep the **same 3.38 : 1 shape** as the temporary crop. Then the hotspot coordinates only need scaling, not redesigning.

| Filename | Size (px) | Format | Notes |
|---|---|---|---|
| `assets/world/hub-background.webp` | **5760 × 1704** | WebP, quality about 82 | Painted panorama with **no text labels and no UI orbs**. The pills and glows are added by the code. Same composition: central tower and rings, bridges over the lotus pool, five destination islands, each with its banner and symbol. |
| `assets/world/hub-background-2880.webp` | 2880 × 852 | WebP | Smaller copy for phones and slow connections |

**Optional depth layers** (for parallax later). Each is 5760 × 1704 with a transparent background:
`hub-layer-sky.webp` (sky, clouds, far islands) · `hub-layer-mid.webp` (tower, bridges, islands) · `hub-layer-front.webp` (lotus pool, stairs, foreground blossoms).

**Painting brief**
- Five destinations, left to right: **The Lab** (atom banner), **The Works** (open book), **The Style** (dress form), **The Story** (sprout), **The Next** (planet).
- Leave a clear patch of sky or wall above each destination for its label pill (about 13% of the image width × 14% of its height).
- Paint a visible path or bridge from the central plaza (where the guide stands) to each destination. The glowing path overlays should follow the painted routes.
- Palette: sunset peach, pink, lavender and warm gold, with flowers, glowing portals and gold rim light.

**After swapping it in:** update `CONFIG.ART` (`src`, `w`, `h`) and the `pill`, `orb`, `banner` and `path` values in `DESTS` in `main.js`. They are all in the image's own pixel coordinates.

---

## 2. The Lab (interior)

| Filename | Size (px) | Format | Notes |
|---|---|---|---|
| `assets/lab/lab-room.webp` | **3840 × 2160** | WebP | Empty room: arched windows looking out onto the world, banners, halo ring, floor. Keep the central **1215 px-wide strip** readable, because portrait phones crop to it. |
| `assets/lab/lab-orrery.png` | 800 × 1080 | PNG with transparency | Research object 1: brass orrery on a pedestal with a glowing core |
| `assets/lab/lab-orrery-glow.png` | 800 × 1080 | PNG with transparency | Glow-only pass, faded in on hover and focus |
| `assets/lab/lab-desk.png` | 1000 × 730 | PNG with transparency | Desk with books, open notebook and quill, small lotus pot |
| `assets/lab/lab-hologram.png` | 700 × 760 | PNG with transparency | Hologram table with floating panels |

Objects stay as **separate transparent images**, so each one can keep its own button, glow, label and keyboard focus.

---

## 3. The guide (Priya), animated character

Shown small in the world (**10–15% of screen height**, about 90–135 px tall on a 900 px screen). Every pose must keep her appearance from `woman-reference.jpg`:
- long straight black hair
- warm brown skin
- dark winged eyeliner, deep red lips
- black sleeveless V-neck dress
- fine silver chain with a teardrop pendant

Same painterly or anime style as the world.

| Filename | Frame size | Length | Notes |
|---|---|---|---|
| a. `assets/guide/guide-idle.webm` + `guide-idle.mov` | 360 × 640 | 3 s loop, 24 fps | Standing, gentle breathing and hair movement, three-quarter view |
| b. `assets/guide/guide-walk.webm` + `guide-walk.mov` | 360 × 640 | 1 s loop (one walk cycle), 24 fps | Walking **to the right**. The code mirrors it for leftward paths. |
| c. `assets/guide/guide-arrive.webm` + `guide-arrive.mov` | 360 × 640 | about 1.5 s, plays once | Turns toward a portal and raises a hand. Played just before the portal flash. |
| d. `assets/guide/guide-portrait.webp` | 512 × 512 | — | Clean head-and-shoulders painting for the medallion, the dock and the intro |

- **Video format:** `.webm` = VP9 with transparency (Chrome, Firefox). `.mov` = HEVC with transparency (Safari).
- **Alternative to video:** sprite sheets of 360 × 640 frames, e.g. `guide-walk-sheet.png` with 12 frames in a row = 4320 × 640.
- **Feet:** stand her at the bottom-centre of every frame. The code places that point on the path.
- **Hooking it up:** set `CONFIG.guide.mode = 'sprite'` and fill `CONFIG.guide.sprite`. Then complete the `TODO` in `Guide.travel()` in `main.js`. The path geometry and the travel timing it waits on stay the same.

---

## 4. Opening video (storyboard steps 01–04)

| Filename | Size (px) | Length | Notes |
|---|---|---|---|
| `assets/video/intro-1920x1080.mp4` | 1920 × 1080 | 6–8 s | H.264, **no audio track**. Close-up → she turns → walks to the arch → the world opens. End on a frame that matches the hub's opening view. |
| `assets/video/intro-1080x1920.mp4` | 1080 × 1920 | 6–8 s | Portrait version for phones (needs a small addition to pick the right file) |
| `assets/video/intro-poster.webp` | 1920 × 1080 | — | First frame, shown while loading |

**Hooking it up:** set `CONFIG.introVideo` in `main.js`. The video only plays after the visitor clicks **Enter the world**. It is always muted, can be skipped, and is skipped entirely when the visitor has asked for reduced motion.

---

## 5. Smaller items

| Filename | Size | Notes |
|---|---|---|
| `assets/symbols/{lab,works,style,story,next}.svg` | 48 × 48 viewBox | Single-colour line art matching the painted banners. The prototype has hand-drawn inline versions. |
| `assets/fx/portal-glow.png` | 512 × 512, transparent | Soft radial glow for portals and markers. Optional: CSS gradients do this now. |
| `favicon.svg` and `favicon-32.png` | 32 × 32 | For example, the atom or a gold star |
| `assets/social-card.jpg` | 1200 × 630 | Link preview image |

## 6. Later builds (rooms for the other destinations)

Each needs a room background at 3840 × 2160 plus 2–3 transparent object images, as for The Lab:
`assets/works/works-room.webp` · `assets/style/style-room.webp` · `assets/story/story-room.webp` · `assets/next/next-room.webp`.
