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

## License

Based on the [SCP Foundation](https://scp-wiki.wikidot.com/) collaborative universe. SCP-derived content is licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
