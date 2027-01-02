# Order of War · 3030

A browser RTS with four machine factions, 16 battlefields and up to four commanders. [Play multiplayer on Render](https://order-of-war-3030.onrender.com/). [Android APK](https://machine10101-vibes.github.io/Order-of-war/downloads/Order-of-War-0.20.0.apk) and [Windows x64 EXE](https://machine10101-vibes.github.io/Order-of-war/downloads/Order-of-War-0.20.0.exe) include the same multiplayer lobby. The [Pages client](https://machine10101-vibes.github.io/Order-of-war/) connects to the same server.

## Terrain, construction and updates · 0.20.0

- All 16 maps use weathered ground at spawn, worn tracks, finer aggregate, textured cliff faces and regional vegetation. In Nexus mode, natural landmarks stand in for neutral infrastructure. **Intel** (C) reveals the tactical objects, resource markers and ranges. Control and Crown retain their physical objectives.
- Select the Nexus or an engineer and choose a building. A local 2 m grid follows the terrain while you place it. On touch, drag to preview and release to build, or use two fingers to zoom. Each new center must be within 32 m of any completed friendly building. Green previews have a line to the nearest eligible building. A red preview explains why the site is unavailable. Drills and fusion stacks can snap off the grid onto matching deposits within 7 m.
- Each full battlefield has 32 breakable outcrops. Bring an engineer within 5 m of the edge for five seconds to break one and recover up to 60 metal. Ground blasts also damage them. The same obstacles and placement rules apply in multiplayer. Existing saves keep their previous terrain layout.
- Android and the Windows launcher check for new versions. Choose **Update**, watch the percentage, then choose **Install** after verification. **Later** defers installation. The new interface is part of the 0.20.0 native apps. Install this version once to replace an older updater. Android may require permission to install from this source and system confirmation. If the OS prevents automatic relaunch, reopen the app.

## Battlefield and gameplay update · 0.19.0

- All 16 maps have new terrain materials, regional foliage and rock formations, lighting, roads and starting platforms. The tactical map shares the battlefield’s light direction and elevation data.
- Multiplayer repairs use unit IDs to keep snapshots valid when engineers repair each other. Expired reconnects return to the lobby. Results appear even when a dashboard is open.
- Targeting accounts for large structures. Orders at map edges and controls after a factory is destroyed or a commander eliminated have been corrected.

See [the gameplay audit](GAMEPLAY-AUDIT.md) for test scenarios, map timings and coverage limits.

## Biodomes and oxygen · 0.18.0

The 64 permanent domes are gone. Their locations are open ground on all 16 maps. Select a Nexus or engineer and choose **Resources → Biodome**, or tap **O₂ → Build Biodome**. Each faction has a distinct design with climate-specific glass and planting beds.

Each faction starts with 120 of 240 oxygen. Every completed dome adds 8 O₂/s and 160 storage. Unit training draws oxygen as work advances, with urgent orders funded first. Cancel to recover the paid portion up to capacity. At zero oxygen, buildings can still be built and unit queues resume automatically when supply returns. Destroying or recycling a dome removes its production and capacity immediately.

 Ground materials blend fractured ice, sand ripples, gravel, tidal shallows, moss and cooling lava according to slope and drainage. Instanced evergreen sprays, alpine groves and shoreline reeds thin out at strategic zoom. The simulation height grid, start positions and network protocol are unchanged.

## Online editions · 0.19.0

Select **Online multiplayer** for matchmaking and custom games. Both packages connect over WSS to the Order of War service. **New skirmish** still works offline.

On Android, install the signed APK over the previous version. Complete the Android package update prompt, because 0.15.0 blocks network loads in its embedded browser. On Windows, launch the EXE to run the update check and open the game in your default browser. Online play requires a connection. The launcher can continue with the bundled game if the update service is unavailable.

## Online multiplayer

Select **Online multiplayer** to connect. The green status shows the current connection and number of commanders online. Set a callsign or keep the automatically assigned one. Callsigns identify sessions and do not require registration.

- **Quick match** queues four humans in arrival order. See the number waiting and elapsed time, or choose **Leave queue** to withdraw. At four, the server starts a Nexus battle on a random map with distinct starting positions and random factions. AI never enters the public queue.
- **Create room** lets you choose the battlefield, faction, corner and victory condition. Invite a player from the list of available callsigns, copy an invitation link, or share the eight-character code. The recipient can accept or decline an invitation. Players who are queued, setting up a match or already in a room are excluded from direct invitations.
- **Fill empty seats with AI** is off by default. Leave it off for two to four humans, or enable it to add AI opponents in every unused slot when the host launches.
- Time continues during online menus. Refresh the same tab and choose **Reconnect to your room** within 60 seconds of a match disconnect or 15 seconds in a custom room. Leaving a running battle surrenders your army. AI never takes over a dropped player.

## Multiplayer development

With Node 22.4 or later, run `npm install` and `npm start`. Open [localhost:8133](http://localhost:8133) in a WebGL 2 browser. Localhost uses its own server for testing, while the Pages build and portable HTML connect to the hosted server.

The Node service serves the browser client, `/healthz` and the `/rooms` WebSocket on one port. It owns the simulation at 20 steps per second, checks player orders and sends visibility-filtered snapshots at 10 Hz. Use one process per service. Rooms are in memory and end on a server restart. Idle lobbies expire after 30 minutes and a match has a three-hour limit. The Render Blueprint selects the free plan and manual deployments to avoid interrupting battles on each push. Open the deployed service URL to play.

Run `npm test` for the full suite or `node --test frontier.test.js rooms.test.js` to exercise the expanded maps and multiplayer sockets.

## Design references

- [Cavedog’s original FAQ](https://taguide.tauniverse.com/pages/FAQ.html) describes the use of articulated 3D models and terrain elevation in Total Annihilation.
- [Chris Taylor’s interview with PC Gamer](https://www.pcgamer.com/the-making-of-total-annihilation/) covers early experiments with 3D and the development of the game.
- [Gameplay reference](https://nanolathe.gg/gameplay/) describes continuous resource spending, factory queues and salvage.

Order of War uses original factions, models, interface, artwork and gameplay code. The reference points are mechanical ideas.

## Run

Serve this folder with `python3 -m http.server 8080` and open [localhost:8080](http://localhost:8080). No install, CDN, accounts or game server required. Use a current WebGL 2 browser. The module-based source needs HTTP. For a single HTML build that also works offline via file URLs, run `npm install` then `npm run portable` and open `Order-of-War-3030.html`. Run `npm test` on Node 22+ for the simulation tests.

## Skirmish

Choose **New skirmish**, select a faction, set the opposing AI and difficulty, then deploy. Choose two to four armies and your starting corner. Protect your Nexus and destroy the others. Try Recruit for your first game.

| Faction | Doctrine | Apex unit |
| --- | --- | --- |
| Bastion | Ground and building resilience | Worldbreaker |
| Vesper | Speed and missile strikes | Starbane |
| Aether | Range and repair | Sunlance |
| Mire | Lower unit costs and faster production | Broodqueen |

All four factions use a common five-line technology tree. Each fields 35 named units plus 21 structures, with faction-specific stats, visual variants, and a distinct apex weapon profile. The starting Nexus is separate from those 20. The army cap is 100 mobile units per side.

- Select the Nexus or an engineer, choose a tab and place a structure within 32 m of a completed friendly building. Blue deposits boost drill output.
- Click the Assembly bay to train units. Add factories to unlock the other production lines. Click a queued order to refund it.
- Select by click or drag. On touch, enable Box before dragging to select. Click terrain to move, a visible enemy to attack or use Shift for waypoints. Q selects the army.
- WASD, middle drag, touch drag and the minimap move the camera. Wheel or pinch zooms. Space centers on the Nexus. Escape cancels or pauses.
- Faction intel lists combat and cost data. The field manual explains the economy, scouting and defenses.

## Implementation

- `catalog.js` defines faction traits, equipment and price curves. `battle.js` runs combat, local steering, scouting, salvage, resource flow and AI on a 50 ms step.
- `models.js`, `surfaces.js` and `view.js` build and render the battlefield. `app.js` handles touch, keyboard, HUD, menu and audio.
- The HUD sprite sheet has 11 columns and 21 rows. Each faction uses 56 consecutive slots in catalog order, including 35 units, 20 buildings and the starting Nexus. The last seven slots are empty. The four biodome designs use a separate habitats sheet.
- Three.js r170, Barlow Condensed and Rajdhani are vendored with their licenses under `assets/`. The hero, terrain and faction portraits are original generated artwork.

Version 0.14.0 has 16 battlefields, three difficulty settings and local skirmishes. It supports one local checkpoint per browser profile. Multiplayer and campaign modes remain unavailable. Units share modular chassis. Ground movement uses local obstacle avoidance, so waypoints can help in crowded bases. Performance mode turns off dynamic shadows.

## Ground operations · 0.7.0

- Select a ground squad and open **Tactics** to choose Grid, Line or Column for subsequent order destinations. This is a formation of destinations, not synchronized pathfinding. Brace stops ground combat units and reduces incoming damage by 20%. Move, patrol or Stop releases the stance. Engineers can start a salvage sweep, automatically recovering visible wrecks within 75 m until ordered to stop or move.
- Each custom map and Khepri Basin has two mirrored cover sites, marked green in the world and map previews. Ground mobile units in the 7 m radius receive 15% less damage, which stacks multiplicatively with brace and existing defenses. The emplacement models mark the zones. They are traversable terrain decorations. **Sites** (O) opens a list of relay, cover, station and geothermal locations.
- Search in Faction intel by unit name, role or weapon within the selected category.
- Open **Production priorities** from the metal/energy budget or the factory network. Urgent projects receive resources first, with remaining income split proportionally among regular jobs. Individual factory and construction queues have a Normal funding / Urgent toggle. Per-job timing estimates use their actual resource allocation.
- Ground movement clamps to nearby destinations and ignores destroyed obstacles. Motion samples clear after stopping, target pursuit updates toward the last visible location, and destroyed production jobs cannot consume resources or spawn units.
- Rebuilt 80 light, armored and siege ground vehicles with distinct faction equipment and role geometry. Existing walkers and flight models are preserved. All 84 buildings retain their authored architecture, faction traits and optional systems, with new perimeter utility modules and encoded role lights.

Run `node --test tactics.test.js` for the new command and battlefield coverage.

## Flight operations · 0.6.0

- In **Faction intel**, select any of the 140 units to orbit its model, compare factions or browse the next design. The 28 aircraft feature new faction and role geometry. The HUD atlas uses the same models.
- Select **Forces** (R) to focus an individual, find idle or damaged units or select an entire group. **Flight control** in this panel commands your full fleet. For a smaller wing, select aircraft in the field and press **Flight**. Time pauses inside these panels.
- The cyan lines in the briefing, flight panel and tactical map show two mirrored corridors per map. Air units within 6 m get +35% speed either way. Select aircraft or activate **Grid** to show the lanes. The lane buttons replace aircraft orders with five points from your own base toward the opposing Nexus. These orders start back at the friendly end even for aircraft already deployed.
- **Afterburn** gives +60% speed for 6 seconds, recharging 30 seconds from activation. It applies to all ready aircraft in the wing at 60 energy each. Speed modifiers multiply. **Escort** follows a friendly mobile leader. New orders, Stop or loss of the leader end the escort.
- **Retreat** splits a group by each unit’s closest compatible service facility. Aircraft can also return to a completed Flight deck, which restores 12 HP/s (15 for Aether) to the most damaged aircraft by percentage within 11 m. Units without a suitable facility retreat to a stationary mechanic or the Nexus. Repair drones prioritize aircraft and use leftover repair power on other allies.
- **Manage** installs an optional, permanent faction system on any completed building, including the Nexus, for 120 metal and 250 energy. Bastion Last stand reduces incoming damage by 20% when hit at half health or below. Vesper Launch field gives nearby allies +18% movement within 12 m, once even when multiple fields overlap. Aether Far lens extends vision and strike authorization by 14 m. Mire Regrowth adds 6 HP/s after 6 seconds without damage. These stack with the faction traits below.
- Interceptors test the entire missile path each tick. Blast damage to secondary targets decreases from 72% to 24% of the base hit across the blast radius. AI flight decks add interceptors on even waves when hostile aircraft are visible. AI bases install faction systems with spare resources.

See `flight.test.js` for simulation coverage. Airframes live in `airframes.js`, corridor layouts and shared stat helpers in `flight.js`.

## Faction architecture · 0.5.0

Open **Faction intel → Buildings** and select a structure for its interactive 3D model. Drag to orbit, use + and − to zoom, or switch factions to compare the same role. The deployment screen opens the Nexus viewer. All four factions use the same twenty functional roles so that orders, build tabs and AI remain compatible. Each role has four separately named designs with different geometry. The Nexus is the twenty-first model for each faction and is provided at deployment.

| Faction | Construction trait | Nexus trait |
| --- | --- | --- |
| Bastion | Reinforced frames with 15% more HP | Dread Keep has 4,140 HP |
| Vesper | 15% shorter build time | Ebon Spear fires 15% more often |
| Aether | 8 m more building vision | Celestial Orrery has 40 m vision |
| Mire | 12% less metal and energy for construction | Mother Hive restores 3 HP/s after 10 seconds without damage |

**Base** (B) opens a directory sorted by health fraction. Filter damaged structures, construction sites or defenses. **Grid** (C) displays weapons in gold, interceptors in violet and support coverage in blue. Construction previews use the battle mesh and change color at blocked sites. Select a finished building and press **Manage** to inspect or modify it.

- **Fortify** costs 100 metal and 150 energy once and cuts incoming damage by 25%. **Recycle** removes a completed structure after confirmation, recovering up to half its original metal scaled by its remaining health. Both exclude the Nexus. Clear factory queues before recycling.
- **Target** cycles between nearest, highest maximum HP and lowest percentage HP on armed structures. Existing range, visibility and weapon restrictions still apply.
- **Expansion** requires a completed friendly building. Capturing a relay grants no independent construction radius.
- **Geothermal sites** appear in mirrored pairs on all 16 maps. Fusion stacks on orange triangles earn 22 to 30 additional energy per second. Search by landmark in the map browser. Extend your building network to reach remote sites.
- Unrelated buildings cannot cover ore deposits. Drills prefer free veins within 7 m. Refineries share available storage and energy above the conversion reserve. Repairers distribute spare healing within each tick. A new unit tries to leave its factory toward its first rally point.

The 84 model definitions are in `architecture.js` and `models.js`. The garage and battlefield share cached geometry. Run `node --test architecture.test.js` for the faction, site, management and production scenarios.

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

**New skirmish** defaults to Nexus destruction. Choose **Control** for an additional victory condition. Owning a majority of relays earns one point each second. The first side to 90 wins. The last surviving Nexus wins in any mode.

- Search by route or map name in **Change map**, or narrow the list by biome. Each battlefield has its own road with gentler grades. Ground units travel 28% faster on it. Move within 4 m of an uncontested green pod for 180 metal and 320 energy, up to storage capacity. Each pod can be claimed once.
- In offline play, press **Plan** (P) to freeze the clock and issue orders, then **Run** to resume. For a continuous two-way patrol, select mobile units, press **Patrol** and tap a destination. A new order or **Stop** replaces it.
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
- Drills now snap to available deposits within 7 m. Shells, bombs, flak and mortar fire now lead moving units. The AI attempts to replace lost production buildings and sends scouts to capture relays.

The tests in `operations.test.js` check resource placement, skirmish outcomes on every map, scan timing, capture and recapture, repeated orders, target leading, AI rebuilding and attack move. The idle-player simulations test reachability. They are not a competitive balance benchmark.

## Signal operations · 0.8.0

- Open a model in **Faction intel** to compare its role across the four factions. Reset, Side and Top set fixed inspection angles. In **Skirmish setup**, open **Mission briefing** for the local approach and faction ability.
- Press **U** or open **Command**. Bastion's Iron curtain reduces damage by 25% for 18 s. Vesper's Redline rush adds 22% mobility and 35% firing rate for 15 s. Aether's Deep spectrum extends vision by 16 m and weapon and interception reach by 4 m for 20 s. Mire's Hive surge adds 40% production speed and restores 1% health per second to completed assets for 18 s.
- Command starts full and recharges at 1 point/s after use. Occupy either pink uplink with a ground unit for four uninterrupted seconds within 8 m. Each linked tower adds 1.5 points/s. A contest or departure breaks the link. These objectives do not count toward Control victory.
- Tactics now includes mobile firing priorities, optional auto-retreat at 30% health (rearms above 65%), and field service for engineers and repair units. Service searches within 55 m. A move or Stop ends the assignment.
- Redesigned equipment on walkers, aircraft, ground vehicles and structures, with shared components and distinct final geometry. Bastion airframes gain 12% HP and Aether units gain 6 m of sight. Four mobile names changed to avoid duplication with structures. Parallax became Astrolabe, Ripper became Shredder, Scythe became Reaver, and Carapace became Shellback.
- Corrected stale construction blockers and builders, repeated cancellation refunds, overlong column spacing, sweep visibility under scans and resource rates in the HUD. The economy forecast remains a projection of requested demand.
- Run `node --test signals.test.js` for the release checks, including distinct names and model positions across 228 assets.

## Forward logistics · 0.9.0

- **Save battle** from Pause creates a single checkpoint in local browser storage. A subsequent save replaces that slot. Use **Continue** on the main menu and choose **Load checkpoint**. The restored skirmish begins in planning mode. Press **Run** to advance. Stay in the same browser profile on the same origin. Private browsing, clearing site data, or moving a standalone HTML file can remove access to the save.
- **Reinforcements** opens from unit capacity in the top bar. Order 1, 3, 5 or 10 units across matching factories. Each job goes to the earliest projected completion at full funding, accounting for boost duration. Disabled, unfinished and full queues are skipped. Select a factory and open **Manage** to set target priority and auto-retreat for future deployments. The individual factory rally point still applies.
- **Energy reserve** opens from either resource counter. Protect 300, 800 or 1,100 energy from automatic production spending. Manual orders can spend the reserve. Production resumes when energy exceeds the threshold.
- Each map has two rearm pads connected to the main route by speed-boosting service roads. See **Sites** for the locations. An armed ground unit that stays inside the 7 m ring for three uninterrupted seconds without enemy ground forces gains a 25% faster firing rate for 20 seconds, even after leaving. A contest resets loading. Both armies can use a pad. The Nexus AI stages eligible escorts before an attack.
- **Faction intel** offers **All 55** to search a whole faction by line, role, trait or name and preserves the search on return from inspection. The geometry pass adds faction-specific walker optics, vehicle noses, engine clusters, transfer gates and structure equipment, baked into existing model buffers. See `outfit.js` for the component definitions.
- Caches retain excess resources, airfields share healing by damage percentage, patrol orders preserve factory waypoints, destroyed boosters stop accelerating production immediately and cancelled foundations release pursuing attackers.
- Run `npm test` for the full suite. The new checks in `logistics.test.js` include deterministic checkpoint continuation, rearm timing, route access, factory settings and order allocation.

## Crown operations · 0.10.0

- Choose **Crown** to win by holding the center for a total of 60 seconds or by destroying the enemy Nexus. Send ground units into the 8 m capture circle. An empty or contested center pauses the clock and shuts down the field.
- In all three modes, open **Sites** to check the central landmark, select a category or send a selected ground squad. Each map has its own tower, graded terrain and field radius. The field gives friendly ground units extra movement speed, armor, repair or range.
- Use **Forces** to find units by name, role or number. Filter by health or veteran status, then select the group. In **Tactics**, pick a ground leader to guard or plot a repeating route with two to six stops.
- Select a completed structure and choose **Manage** to restore up to 22% health for 75 metal and 180 energy. Each structure has its own 60-second cooldown.
- The models now carry faction-specific chest and leg equipment, side armor, aircraft sensors and foundations. Existing doctrine bonuses still apply.

## Transit gates · 0.11.0

- Search maps by gate name or filter by Crown field. Each battlefield has one linked pair, marked A and B.
- Select ground units and open **Sites → Transit gates**. Send up to five units to an entrance. After arrival open the panel again to jump for 80 energy per unit, with a 35-second cooldown per army. Enemies in the entrance or a blocked landing prevent travel. Veteran and Brutal Nexus opponents can use the gates to flank.
- Choose **Forces → Nexus workshop** within 24 m of your core to refit a unit once. Bastion takes 12% less damage, Vesper moves 16% faster, Aether sees 6 m farther and Mire heals 3 HP/s after six damage-free seconds. Recycling requires confirmation and available storage.
- Open **Unit capacity → Transfer production** to reassign a job to another operational factory of the same type. It keeps the progress paid for. The new factory sets its deployment orders.
- Choose a factory and use **Manage → Deployment patrol** to draw a repeating path for future units. Use rally restores the previous rally path. A fresh rally order or Stop clears the automatic patrol.
- The models add role-specific forearm weapons, wingtip equipment, roof fittings and exterior service bays. All 224 models are checked for distinct name, valid coordinates, different geometry and a faction trait.

## Reconnaissance · 0.12.0

- Open **Sites → Reconnaissance** or press **N**. The panel pauses the battle. Tap the map to aim a 32 m orbital scan or select View to move the camera. The original HUD scan still centers on the camera.
- Hold a turquoise watchpost with a ground unit for four continuous seconds to illuminate 34–44 m. The feed stays up for 15 seconds after departure. Enemy ground units cut it immediately. Each map has a mirrored pair. Search the map picker by post name or filter by sensor range.
- Select ground units and press **Deploy** to leave a probe at the lead unit for 160 energy. It sees 26 m (34 m for Aether) for 45 seconds. One active probe per team. A 30-second cooldown starts on deployment.
- **Trigger EMP** consumes the probe. Enemy mobile weapons and mobile missile interceptors within 12 m stop firing for five seconds. Movement, repair beams, buildings and projectiles already in flight remain active.
- Mark a live contact for 200 energy. Incoming damage increases by 20% for 12 seconds, with a 35-second army cooldown. A mark does not provide sight. The radar saves last-known coordinates for up to 30 seconds. Scouting an empty location clears its marker. Veteran and Brutal enemies can mark your units. They can also scout posts during Nexus matches.
- **Faction intel** supports a metal ceiling and **Forces** lets you combine a production line with search and readiness filters. Units and structures have faction-specific sensor hardware. The atlas covers the 220 buildable designs. The four starting cores also use the updated meshes.
- The first patrol point now determines a new unit's exit direction. Aircraft form escort slots immediately. The closest ready interceptor engages first. Wreckage rendering, salvage orders and sensor coverage share a visibility check.
- Run `node --test recon.test.js` for the new regression checks and `npm test` for the full suite.

## Unit refit

All four factions share the original role chassis. Updated geometry uses the existing animation pivots. The new assemblies include separate vehicle running gear, walker pistons, aircraft compressors and faction-specific protection. A shared 2,048 px procedural surface sheet adds unit ID plates, fasteners and paint wear. Detailed parts use a second cached geometry set on close zoom at high quality. Tactical zoom and performance mode use lighter geometry with the same material. The intel viewer always uses the detailed set. Stats and save format are unchanged.


## Building refit

The 84 facilities use the faction and site parameters in `architecture.js` and the model kit in `facility.js`. The 2,048 px surface sheet has a separate strip of 84 ID plates. All structures have cached close and tactical geometry. Keep the base and rotating assemblies in the same order at both levels, since the battlefield swaps their buffers on zoom. The five defensive mounts turn independently. The radar, drill and accelerator use a separate rotor. Use New skirmish to inspect the Nexus and switch factions, or select a building in Faction intel for a closer view. Existing balance values, costs, footprints and saved skirmishes are unchanged.

## Terrain and environments · 0.13.0

- Each of the 16 maps has a distinct relief profile and palette. Slopes, road shoulders and the graded pads use the same height field as movement and line of sight.
- The 308 × 308 terrain mesh combines the ground texture with a procedural, mipmapped surface tile. Wind, slope, altitude and fractures determine the appearance of sand, blue ice, volcanic seams, forest soil, salt and sandstone.
- Rocks, ice fins, conifers and grass are seeded scenery. Shallow brine, glowing seams and ice are visual surface treatments. They do not block movement or inflict damage.
- The map picker, patrol planner and gate displays share 432 × 432 tactical previews.

## Terrain study and offline editions · 0.14.0

All 16 elevation fields now use a 412 × 412 surface mesh, a 2048 × 2048 sediment tile, weathering along each of 37 mirrored ridge profiles, seven additional contour cuts and two graded starting pads per map. Materials show bedding, fractures, weathered pavement and biome-specific sediment. The visual grid interpolates the gameplay height field. Road and site placement still use the simulation coordinates.

The web menu offers two self-contained downloads. The Android version uses the installed Android System WebView and needs Android 9 or later with a current WebView and WebGL 2. The portable Windows x64 launcher extracts the bundled game into the current user's local application data folder and opens it with the default HTML browser. Neither edition needs a game server. Checkpoints are local to each device and browser profile.

## Native applications and update verification

The Android app validates the signed feed, exact file size, SHA-256, package identity, version and signing certificate before offering installation. A verified download is cached if installation is deferred. It keeps using the installed game until installation succeeds.

The Windows launcher checks the signed feed and verifies the downloaded bytes before offering installation. Install updates the active release in the local OrderOfWar3030 directory and launches it. The original shortcut continues to work. Windows uses the default browser and requires WebGL 2. The portable EXE has a signed release record and has no Authenticode certificate.

### Packaging and publishing

1. Bump package.json and the menu download paths and version in index.html. Set the Android manifest version name and version code (major × 10000 + minor × 100 + patch). The Android build script takes its output name from package.json. Keep minor and patch below 100.
2. Run `npm install` and `bash native/icons.sh` with ImageMagick. The transparent source is assets/commander.png. Keep the monochrome launcher vector aligned when replacing the artwork.
3. Run `node portable.mjs native/work/game.html --android` and `node portable.mjs native/work/windows.html`. The portable payloads omit the web download links.
4. Build Android with JDK 21, Android SDK Platform 35 and Build Tools 35. Set ANDROID_HOME, KEYSTORE and STORE_PASS for the original app signing key and run `bash native/android/build.sh`.
5. Run `python3 native/windows/build.py` on Linux x64 with GCC, OpenSSL, LLVM 19 and LLD with COFF support. The build embeds ten PNG icon sizes.
6. Copy the final APK and EXE from native/dist to downloads. Set ORDER_RELEASE_KEY to the path of the matching private RSA key outside the repository, run `node native/release.mjs`, then `node native/release.mjs --verify` and `npm test`. Back up both private keys securely. Never commit private keys or passwords. New keys alone cannot update previous installations.
7. Publish both downloads, SHA256SUMS.txt, assets and updates/*.oow together with the game. Run `node pages.mjs /tmp/oow-pages` and overlay the resulting HTML, hashed module and CSS on the repository root in the Pages deployment. Preserve the host and repository path used by installed clients.
