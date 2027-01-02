# Order of War gameplay audit

Audited version 0.18.0, based on `e14d414`. The changes in this branch affect source code. Existing APK and EXE downloads are unchanged.

## Findings and fixes

| Area | Observed problem | Change and check |
| --- | --- | --- |
| Multiplayer repairs | When two damaged engineers healed each other, the server tried to serialize a cycle. A failed snapshot could close the entire room. | Send the patient ID, reconnect it to the local unit and drop absent patients. Verified through a JSON round trip and a casualty. |
| Lobby startup | The client computed terrain for all 16 battlefields before players could rejoin. | Compute and cache terrain and road distances the first time each map is used. |
| Reconnection | An expired automatic resume could leave a stale match on screen. | Clear the rejected ticket and return to the lobby. Tested a disconnect followed by a rejected resume. |
| Match results | An open dashboard hid the result until the player closed it. | Check for completion while menus are open. Disable gameplay shortcuts after the match. |
| Air and ground fire | The nearest-target search stopped at 4.5 m beyond weapon range. A biodome extends 5.4 m. | Compute the largest target radius from the catalog. Test just inside and just outside range for all three target priorities. |
| Orbital strikes | A commander eliminated by a strike could still deliver another strike during that same simulation step. | Skip pending strikes from defeated teams. Reject invalid coordinates and attempts after the result. |
| Orders | Clicks beyond the visible map border could work locally but be rejected online. Stop also sent an invalid empty selection. | Clamp movement and patrol destinations to the battlefield, preserve placement checks and suppress empty Stop packets. |
| Production | A factory destroyed while its menu was open could cause a missing settings error. A progress update could change an unrelated dialog bar. | Return to the base list if the factory is unavailable. Limit progress updates to the orders panel. |
| Map and objectives | A fixed red square still marked the old enemy location. The third and fourth teams appeared neutral in the objective list. | Draw bases from occupied slots only and use each team’s color for claimed relays. |
| Flight control | The instructions described the wrong entry point and a single repair rate for every faction. | Show the nearest route endpoint rule and the shared 12 HP/s or Aether 15 HP/s repair budget. |
| HUD asset generation | Regenerating the sheet would place biodomes in Nexus slots and clip the last four entries. | Preserve all 224 standard sprites across 21 rows. Biodomes retain their own sheet. Verified slot mapping without replacing shipped art. |

## Test scope

- Run `npm test` for the regression suite. It includes construction of all 84 buildable structures, production of 140 unit designs, four Nexus designs, combat, economy, oxygen recovery, checkpoint identity, gameplay rules, map geometry and local WebSocket tests.
- The new command test uses a non-host client, captures the packet for each of 41 commands, passes it through JSON, applies it on the server and reconciles the next frame. It checks one packet per action, acceptance, selected state changes and resource agreement.
- Run `node gameplay-audit.mjs` for 96 seeded simulations. To repeat a single map, pass its zero-based ID. Each four-army sample runs for 120 simulated seconds with AI controlling every seat. Difficulty rotates across maps and modes. Every three seconds the script checks resources, unit health and bounds and serializes a frame for every surviving team. It reloads a checkpoint at 60 seconds.
- Each duel pits Veteran Vesper against an idle Bastion player. The time limit is eight simulated minutes. These scenarios test whether AI can finish the objective. They do not estimate competitive balance.
- Chromium checks used a local server, a desktop viewport and a touch-emulated landscape viewport. Some checks stepped the animation loop manually and used a seeded army to reach late-game controls. Coverage included deployment, touch orders, orbital fire, production, tactics, flight, gates, reconnaissance, local save and restore, matchmaking, room creation, AI fill and online orders.

- In two local browser sessions, an invited player joined, refreshed, resumed the same seat and later rejoined by room code. A slower attempt exceeded the 15-second lobby window and expired. Active matches have a separate 60-second grace period. The socket tests exercised reconnection during play without waiting the full minute.
- An isolated Node map import took 1.72 seconds before the change and 0.22 seconds afterward in a single comparison. This measures module initialization only. Height, road distance and available moisture data matched at 3,197,088 sampled locations across current and legacy maps.

## Duel results

All times are simulated seconds to victory. Control needs 90 scoring seconds and Crown needs 60. Time spent moving and capturing is included.

| Battlefield | Nexus | Control | Crown |
| --- | ---: | ---: | ---: |
| Bracken Hollow | 300.9 | 125.4 | 81.8 |
| Cinder Crown | 304.1 | 131.4 | 81.6 |
| Dust Meridian | 342.7 | 135.5 | 82.0 |
| Ember Fault | 284.8 | 134.0 | 81.7 |
| Frostline Divide | 293.2 | 131.9 | 82.2 |
| Helios Cross | 327.5 | 132.1 | 81.4 |
| Icebreaker Sound | 288.5 | 125.7 | 82.1 |
| Khepri Basin | 258.3 | 125.3 | 81.9 |
| Mirror Flats | 323.7 | 133.5 | 81.8 |
| Mossback Vale | 377.0 | 135.5 | 81.5 |
| Ochre Narrows | 365.9 | 136.0 | 81.9 |
| Polaris Shelf | 332.9 | 133.7 | 81.4 |
| Red Needles | 294.3 | 125.5 | 82.2 |
| Scorched Anvil | 296.6 | 132.8 | 81.3 |
| Verdant Steps | 352.3 | 133.9 | 81.8 |
| White Spiral | 370.5 | 131.7 | 81.8 |

## Function coverage

The original suite passed 193 tests. The expanded suite passed 203 with no skips. The Pages bundle and portable HTML both built successfully.

A static parse with Acorn identified 1,174 function definitions across 42 game and room server modules. Each was matched to a V8 execution record from Node or Chromium. It counts distinct functions by source file and source offsets, including callbacks. A hit means execution reached the function at least once. It does not establish correctness on every input or branch. The scope excludes vendored libraries, test code, build tools, unreferenced modules (`fixtures.js` and `surfaces.js`) and native launchers.

| Module | Reached | Defined |
| --- | ---: | ---: |
| [airframes.js](airframes.js) | 1 | 1 |
| [app.js](app.js) | 471 | 471 |
| [architecture.js](architecture.js) | 5 | 5 |
| [arrays.js](arrays.js) | 2 | 2 |
| [assemblies.js](assemblies.js) | 7 | 7 |
| [battle.js](battle.js) | 214 | 214 |
| [biodome.js](biodome.js) | 9 | 9 |
| [catalog.js](catalog.js) | 6 | 6 |
| [checkpoint.js](checkpoint.js) | 10 | 10 |
| [crown.js](crown.js) | 9 | 9 |
| [depots.js](depots.js) | 6 | 6 |
| [facility.js](facility.js) | 33 | 33 |
| [field.js](field.js) | 6 | 6 |
| [flight.js](flight.js) | 8 | 8 |
| [foliage.js](foliage.js) | 7 | 7 |
| [foundry.js](foundry.js) | 8 | 8 |
| [frames.js](frames.js) | 31 | 31 |
| [frontier.js](frontier.js) | 25 | 25 |
| [gates.js](gates.js) | 4 | 4 |
| [geology.js](geology.js) | 6 | 6 |
| [groundframes.js](groundframes.js) | 1 | 1 |
| [hardware.js](hardware.js) | 3 | 3 |
| [insignia.js](insignia.js) | 2 | 2 |
| [landscape.js](landscape.js) | 9 | 9 |
| [maps.js](maps.js) | 28 | 28 |
| [models.js](models.js) | 12 | 12 |
| [optics.js](optics.js) | 1 | 1 |
| [orders.js](orders.js) | 24 | 24 |
| [outcrops.js](outcrops.js) | 29 | 29 |
| [outfit.js](outfit.js) | 1 | 1 |
| [recon.js](recon.js) | 24 | 24 |
| [regolith.js](regolith.js) | 5 | 5 |
| [rigs.js](rigs.js) | 2 | 2 |
| [rooms.js](rooms.js) | 37 | 37 |
| [routes.js](routes.js) | 8 | 8 |
| [sediment.js](sediment.js) | 6 | 6 |
| [server.mjs](server.mjs) | 49 | 49 |
| [signals.js](signals.js) | 5 | 5 |
| [studio.js](studio.js) | 13 | 13 |
| [tactics.js](tactics.js) | 8 | 8 |
| [view.js](view.js) | 20 | 20 |
| [workshop.js](workshop.js) | 19 | 19 |
| **Total** | **1,174** | **1,174** |

### Limits

- The total combines the regression suite with one-off browser checks and targeted tests. Running `npm test` alone does not reproduce that coverage. These checks used simulated socket failures, controlled timeouts, malformed snapshots and a seeded end state to exercise uncommon paths. The legacy architecture helper was invoked separately with drawing callbacks that checked for finite arguments. The regular renderer uses the newer models.
- Scenarios included keyboard access to four HUD counters, shift selection, touch box selection, map previews without an intersection observer, zoom detail changes and recovery after malformed room data. Function coverage cannot guarantee every branch, input or event ordering.
- The two-minute samples check early play with four commanders. Only the duels ran through to victory on all 16 battlefields. Neither run simulates sustained load on the hosted service.
- Validation used Chromium with software WebGL and the local Node room server. Physical-device inputs, native installations and production latency remain unverified.
