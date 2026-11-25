# Palace — first playable scene (prototype)

React + Vite + Three.js + React Three Fiber + Drei + postprocessing + zustand.

```
npm install
npm run dev        # http://localhost:5180
```

## Layout
- `src/game/world.js` — walkable areas, collision obstacles, bridge height, start point, entrance trigger.
- `src/game/Player.jsx` — movement, turning, collision sliding, third-person camera, E interaction.
- `src/game/Character.jsx` — TEMPORARY procedural character (code-driven rig).
- `src/game/controls.js` — WASD / arrows / numpad (NumLock on or off).
- `src/scene/*` — palace hall + archway, terrace + lotus pool, curved path, bridge, research island, distant world.
- `src/ui/*` — LinkedIn/Resume links, research panel, in-world prompt, faint controls hint.
- `src/config.js` — links and research content (taken from the existing site's index.html).

## Still to configure
- `RESUME_URL` in `src/config.js` is empty (no CV file exists in the repo). "Resume" is shown dimmed until it's set.

## Controls
- **Click the floor** to walk there (ray hit → A* path on a nav grid → smoothed route around obstacles).
- **Drag** to rotate the camera. **W A S D / arrows / numpad** walk relative to the camera; Shift walks faster.
- **Click the pavilion** or the "Walk here to explore" label to walk there and open AI Research. **E** opens/closes near the door, **Esc** closes.

## Performance notes
Diagnosed (Chrome, 2x DPR, uncapped): ~4,800 draw calls/frame from ~850 separate meshes,
re-rendered for the floor reflection and a per-frame shadow map; 6 point lights; 127 materials.
Fixes:
- `scene/StaticBatch.jsx` merges static meshes (incl. instanced flowers/balusters) into ~33 batches.
- Shadow map rendered once (world is static); character uses a contact shadow.
- Pixel ratio capped at 1.5x, steps down to 1x below ~40 fps (drei PerformanceMonitor).
- Reflection resolution 1024 → 512; point lights 6 → 1; no default-framebuffer MSAA (composer handles AA).
- Result: ~460 draw calls at the busiest view, frame time 6.8 ms → 3.9 ms on the test Mac.
Dev-only diagnostics: `?off=reflect,shadow,post,clouds,petals` and `window.__gl.info`.

## Assets needed for the target art direction
Primitives + procedural textures have reached their ceiling. For a cinematic, fashion-editorial result,
replace these (in priority order):
1. **Hero character** — a rigged GLB (Blender/Mixamo-compatible skeleton) matching Character_Master.jpg: face, hair cards with cloth/hair physics, layered chiffon gown with a cloth-simulated train, idle/walk/turn/run animations, and an E-interaction gesture.
2. **Palace archway & hall** — pointed gothic arches, tracery, carved capitals, ornate rose-gold filigree, banners with embroidered emblems (to match the opening cinematic exactly).
3. **Hero castle** — central cathedral spire, flying buttresses, stained glass, grand stair; current version is primitive shapes.
4. **AI Research pavilion** — custom observatory/library building with interior (bookshelves, telescope/armillary sphere), glowing gothic doorway.
5. **Flowers & foliage** — bougainvillea, blossom trees, lotus and lily-pad meshes (currently low-poly instanced blobs).
6. **Curved path, bridge & balustrades** — ornate balusters, arched viaduct underside, lamp posts.
7. **Floating islands, waterfalls, clouds** — sculpted rock undersides, proper water/foam shaders, volumetric clouds.
8. **Materials** — authored marble/rose-gold PBR textures and a baked HDRI matching the artwork's lighting.

Dev-only helper: `window.__teleport(x, z, heading)` in the browser console.
