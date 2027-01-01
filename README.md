# Order of War · 3030

A browser real-time strategy game about four autonomous machine factions fighting for the Khepri Basin. The first build focuses on a single-player skirmish against a computer-controlled rival.

## Design references

- [Cavedog’s original FAQ](https://taguide.tauniverse.com/pages/FAQ.html) describes the use of articulated 3D models and terrain elevation in Total Annihilation.
- [Chris Taylor’s interview with PC Gamer](https://www.pcgamer.com/the-making-of-total-annihilation/) covers early experiments with 3D and the development of the game.
- [Gameplay reference](https://nanolathe.gg/gameplay/) describes continuous resource spending, factory queues and salvage.

Order of War uses original factions, models, interface, artwork and gameplay code. The reference points are mechanical ideas.

## Run

Serve this folder with `python3 -m http.server 8080` and open [localhost:8080](http://localhost:8080). No install, CDN, accounts or game server required. Use a current WebGL 2 browser. The module-based source needs HTTP. For a single HTML build that also works offline via file URLs, run `npm install` then `npm run portable` and open `Order-of-War-3030.html`. Run `npm test` on Node 22+ for the simulation tests.

## Skirmish

Choose **New skirmish**, select a faction, set the opposing AI and difficulty, then deploy. Protect the southwest Nexus and destroy the opposing Nexus in the northeast. Try Recruit for your first game.

| Faction | Doctrine | Apex unit |
| --- | --- | --- |
| Bastion | Ground and building resilience | Worldbreaker |
| Vesper | Speed and missile strikes | Starbane |
| Aether | Range and repair | Sunlance |
| Mire | Lower unit costs and faster production | Broodqueen |

All four factions use a common five-line technology tree. Each fields 35 named units plus 20 structures, with faction-specific stats, visual variants, and a distinct apex weapon profile. The starting Nexus is separate from those 20. The army cap is 100 mobile units per side.

- Select the Nexus or an engineer, choose a tab and place a structure inside the build radius. Blue deposits boost drill output.
- Click the Assembly bay to train units. Add factories to unlock the other production lines. Click a queued order to refund it.
- Select by click or drag. On touch, enable Box before dragging to select. Click terrain to move, a visible enemy to attack or use Shift for waypoints. Q selects the army.
- WASD, middle drag, touch drag and the minimap move the camera. Wheel or pinch zooms. Space centers on the Nexus. Escape cancels or pauses.
- Faction intel lists combat and cost data. The field manual explains the economy, scouting and defenses.

## Implementation

- `catalog.js` defines faction traits, equipment and price curves. `battle.js` runs combat, local steering, scouting, salvage, resource flow and AI on a 50 ms step.
- `models.js`, `surfaces.js` and `view.js` build and render the battlefield. `app.js` handles touch, keyboard, HUD, menu and audio.
- `atlas.js` renders the HUD thumbnails. From the local page, run `const a = document.createElement('a'); a.href = (await import('./atlas.js')).atlas(); a.download = 'atlas.webp'; a.click()` in developer tools and replace `assets/atlas.webp` after changing meshes.
- Three.js r170, Barlow Condensed and Rajdhani are vendored with their licenses under `assets/`. The hero, terrain and faction portraits are original generated artwork.

This first build has one battlefield, three difficulty settings and local skirmishes. It has no multiplayer, campaign or mid-match saves. Units share modular chassis. Ground movement uses local obstacle avoidance, so waypoints can help in crowded bases. Performance mode turns off dynamic shadows.
