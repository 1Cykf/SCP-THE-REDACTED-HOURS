# SCP: The Redacted Hours

First-person 3D survival horror and WebRTC co-op game set across seven sectors at Site 08, built with Three.js and Rapier.

## Credits

Created by **Sohan Roat** and **Cykf (Saksham Panwar)**.

## Getting Started

Use either [Bun](https://bun.com) or npm, then open the local URL printed by Vite.

| | Bun | npm |
|---|---|---|
| Install | `bun install --frozen-lockfile` | `npm ci` |
| Run the game | `bun run dev` | `npm run dev` |
| Production build in `dist/` | `bun run build` | `npm run build` |

Both lockfiles are committed. When you change dependencies, update both `bun.lock` and `package-lock.json`.

## Co-op

Co-op is the only mode, for one to four players. Choose **Start co-op** to begin alone or together. Use **Invite players** from the menu, or from pause during a shift, and make a new invite for each guest. Everyone connects through the host, so the session ends if the host leaves.

## Project Structure

- `src/main.js` — Application entry, game loop, input, and Rapier initialization
- `src/engine/` — Three.js renderer, lighting, volumetric beam, PBR materials, audio, and interaction
- `src/world/` — Site 08 facility corridor builder, props, and Sector H annex
- `src/game/` — Survival state, shifts/timepiece, avatar IK, haunting, and death residue
- `src/ui/` — Live observation window backdrop and facility blueprint map
- `src/net/` — WebRTC co-op data link and spatial proximity voice chat
- `src/styles/` & `src/assets/` — Landing styles and media assets
- `public/` — Static manifest, favicon, robots, and credits metadata
- `docs/` — Asset generation and design notes
- `tests/` — Playwright end-to-end verification suites and diagnostic checks

## Controls

Move with WASD, look with the mouse, and click or press R to interact. A few weighty actions, such as reviving a teammate, need a short hold. Press M for the map, I for inventory, F for the flashlight, H to check your watch, V for radio dispatch, Z to brace doors, Y for push-to-talk in Co-op, and Esc to pause.

## Third-party assets

"[Retro computer](https://sketchfab.com/3d-models/retro-computer-f844c0357d284fd8baa1435e9ff31bb2)" by [Urpo](https://sketchfab.com/Urpo), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Geometry and textures were simplified for this game.

"[Office Desk_7_MB](https://sketchfab.com/3d-models/office-desk-7-mb-18abda12d33b4231aa13f92a291c717e)" by [Mehdi Shahsavan](https://sketchfab.com/ahmagh2e), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only the desk and drawers are used, resized and with recompressed textures.

"[Locker](https://sketchfab.com/3d-models/locker-3ebc5746b7784253bb0ebd151022757b)" by [Zambur](https://sketchfab.com/Zambur), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, with a separate door and smaller textures.

"[Office Chair](https://sketchfab.com/3d-models/office-chair-e0b8d8dfcf3c49119da650186df8779b)" by [Hafizh_Mohamad](https://sketchfab.com/Alif.Hafizh), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Heavily simplified, with plain materials in place of its textures.

"[Sci-fi Corridor](https://sketchfab.com/3d-models/sci-fi-corridor-f3d033a8f3ad4888acc8c0a16878cf85)" by [Eliu_Villanueva](https://sketchfab.com/Eliu_Villanueva), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Split into reusable pieces, simplified, with smaller textures.

"[SciFi floor](https://sketchfab.com/3d-models/scifi-floor-95bb675d4cce44f3b5f8418b70cf6c96)" by [sciencevr](https://sketchfab.com/sciencevr), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rescaled and lightened, with smaller textures.

"[Scifi_ Wall_](https://sketchfab.com/3d-models/scifi--wall-7d3bad8b50ed4f0c8b0cbf5e9293daa9)" by [princewright](https://sketchfab.com/princewright), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coloured, simplified and merged into fewer parts.

"[Prisoner Hostage Low Poly Character](https://sketchfab.com/3d-models/prisoner-hostage-low-poly-character-dae7e2ff73cd4ece8d7655d1f4fcbb1b)" by [00amza](https://sketchfab.com/00amza), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lit by the game and animated in code.

"[SCP-106](https://sketchfab.com/3d-models/scp-106-21296abb0a224acea2bce6cdd6005289)" by [ThatJamGuy](https://sketchfab.com/EComputer), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Smaller textures, less gloss.

"[Sci Fi Laboratory Modular Kit](https://sketchfab.com/3d-models/sci-fi-laboratory-modular-kit-33c27a8fc596424c905fa7e23ec56252)" by [ChickenHatMan](https://sketchfab.com/ChickenHatMan), licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): **non-commercial use only**. Three pieces used, merged, with smaller textures.

## License

Based on the [SCP Foundation](https://scp-wiki.wikidot.com/) collaborative universe. SCP-derived content is licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
