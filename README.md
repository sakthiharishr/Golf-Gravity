# Golf Gravity

Five holes in orbit. One broken gravity generator. Flip the world to sink the ball.

## Story

Moonbase Fairway, the only golf course in orbit, hosts the Galactic Open tomorrow—but its gravity generator is glitching. Captain **Juno** and her AI caddie **ORBIT** must sink all five holes to re-sync all five gravity rings before tee time.

## Controls

- **Drag & release** on the course (mouse or touch) to aim and shoot like a slingshot.
- **`Space`**, **right-click**, or **Flip gravity** reverses gravity at any time—even mid-air.
- **`Enter`** starts or advances dialogue and results.
- **`S`** skips the active cutscene.
- **`R`** restarts the current hole.
- **`L`** opens the hole selection menu.
- **`M`** toggles audio mute (saved across sessions).

## Holes

1. **First Swing** (Par 2) — Slingshot basics and trajectory preview.
2. **Looking Up** (Par 2) — Ceiling cup and mid-air gravity flipping.
3. **The Wall** (Par 3) — Roll along the ceiling to clear the maintenance wall.
4. **The Vault** (Par 4) — Hit the ceiling switch to unlock the vault gate.
5. **Gravity Storm** (Par 3) — Automatic gravity flips every 3 seconds.

## Project Structure

- `index.html` — Game shell, canvas container, toolbar controls, and help cards.
- `style.css` — Responsive 16:9 canvas housing, light/dark theme tokens, and reduced-motion rules.
- `script.js` — Fixed-timestep physics engine, level definitions, story dialogue, Web Audio synthesizer, and 2D canvas renderer.

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server.
