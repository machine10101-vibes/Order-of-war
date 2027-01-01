# Order of War · 3030

A browser real-time strategy game about four autonomous machine factions fighting for the Khepri Basin. Play a single-player skirmish against a computer-controlled rival on one of 16 battlefields. [Play on GitHub Pages](https://machine10101-vibes.github.io/Order-of-war/)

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

Version 0.4.0 has 16 battlefields, three difficulty settings and local skirmishes. It has no multiplayer, campaign or mid-match saves. Units share modular chassis. Ground movement uses local obstacle avoidance, so waypoints can help in crowded bases. Performance mode turns off dynamic shadows.

## Field stations · 0.4.0

All 15 custom maps and Khepri Basin now have two mirrored field stations. Search by station name or type and check the briefing before deployment. A purple hexagon marks each station. Keep mobile ground units within 11 m, clear of hostile ground units, to use the local bonus. It ends on leaving the ring. These zones are separate from the three scoring relays.

| Station | Bonus for ground units inside |
| --- | --- |
| Repair | 10 HP per second |
| Arsenal | 20% higher firing rate |
| Bastion | 20% less incoming damage |

- Tap **metal** or **energy** for income, demand and projections at current rates. Tap the **unit count** to find an idle factory and jump to its queue. These panels pause battle time. The pause and results screens compare both teams.
- **Damaged** narrows the selection to units below half health. **Retreat** orders a withdrawal to a repair facility or your Nexus and suppresses shots during withdrawal. **Hold fire** suppresses weapons until **Fire at will**. Ranked mobile units gain 10% weapon damage at two kills and 20% total at five kills.
- **Boost** spends 400 energy for 50% faster training for 15 seconds. A factory must be running with a queued unit. Recharge takes 60 seconds from activation. The bonus timer keeps running if production stops. **Chain rally** or Shift-click sets multiple waypoints. **Stop** clears them.
- Up to two engineers within 12 m of a construction site each add 25% build speed. Salvage above storage capacity remains in the wreck until collected or the wreck expires. Interceptors prioritize missiles closest to impact. Formations shift inward at map edges to preserve spacing.
- Model additions include armored walker cockpits, defensive turret housings, framed solar panels, rotating relay crowns and temporary construction gantries. The HUD atlas has been regenerated.

Run `node --test outposts.test.js` to check station layouts and bonuses, rank thresholds, squad orders, overdrive, construction, salvage, interception, rally routing and edge spacing.

## Supply lines · 0.3.0

**New skirmish** defaults to Nexus destruction. Choose **Control** for an additional victory condition. Owning at least two relays earns one point each second. The first side to 90 wins. Destroying a Nexus ends either mode immediately.

- Search by route or map name in **Change map**, or narrow the list by biome. Each battlefield has its own road with gentler grades. Ground units travel 28% faster on it. Move within 4 m of an uncontested green pod for 180 metal and 320 energy, up to storage capacity. Each pod can be claimed once.
- Press **Plan** (P) to freeze the clock and issue orders, then **Run** to resume. For a continuous two-way patrol, select mobile units, press **Patrol** and tap a destination. A new order or **Stop** replaces it.
- Press **Map** (M) for the expanded tactical map. Right-click to order movement, or select **Attack move**, **Patrol** or **Strike** before tapping. Tap a combat alert to center the camera.
- **Strike** requires vision or a scan. It costs 800 energy and recharges in 65 seconds. After three seconds it damages hostile ground targets within 10 m, with reduced damage near the edge.
- Use **Hold** to pause an individual factory. Use the up arrow beside a queued unit to move it to the front. Both preserve work already paid for.
- **Faction intel** sorts each category by health, direct damage per second, range or metal cost. Statistics exclude splash damage and combat modifiers.

The updated simulation rotates formations to face travel, scales spacing by hull size, prioritizes repairs by missing health fraction, and allows focus orders to advance while engaging other enemies. AI waves respond to captured relays and may send a scout through a supply pod. Control also assigns idle squads to objectives. Run `node --test frontline.test.js` to check these systems and Control victories across all maps.

## Field operations · 0.2.0

In **New skirmish**, use **Change map**. The preview and minimap draw from the same elevation grid that determines line of fire and uphill speed. The 15 new battlefields and Khepri Basin span six biomes. Each has mirrored ore deposits and three strategic relays. Both sides start with the same income.

- Hold a diamond within 8 m using ground units. Six uncontested seconds claim a neutral relay. Taking an enemy relay takes twelve. Each owned relay adds 5 metal and 8 energy per second.
- **Scan** reveals a 32 m radius around the camera center for 12 seconds. The cost is 300 energy and cooldown is 40 seconds.
- **Attack move** or F engages enemies en route. Choose a destination after activating it. Regular move still permits withdrawal.
- **Set** followed by a group number saves a mobile selection. Tap the number to recall and center. Keyboard shortcuts are Ctrl + 1–3 to assign, 1–3 to recall.
- Select a factory and switch between ×1 and ×5. **Repeat** recycles completed orders and leaves canceled orders out. Factories can queue up to 12 units.
- Drills snap to deposits within 5 m. Shells, bombs, flak and mortar fire now lead moving units. The AI attempts to replace lost production buildings and sends scouts to capture relays.

The tests in `operations.test.js` check resource placement, skirmish outcomes on every map, scan timing, capture and recapture, repeated orders, target leading, AI rebuilding and attack move. The idle-player simulations test reachability. They are not a competitive balance benchmark.
