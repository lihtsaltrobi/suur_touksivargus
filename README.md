# Suur Tõuksivargus

[Play on the shared server](https://touks.tammeristi.ee/) or host your own game. Pushes to main deploy automatically. Run tests locally as described below. See [production operations](deploy/README.md).

From this directory on a host with Node.js 22.13 or newer (built-in SQLite), run

```sh
node server.mjs
```

Open [localhost:8080](http://localhost:8080) in a WebGL 2 browser. Friends on the same trusted network open the **host's LAN address** on port 8080. Two tabs also work. There is no npm install, build step, account, API key or browser extension. The host can set PORT, HOST (default 0.0.0.0) or OFFLINE=1 in its environment. This is a cooperative prototype with client-reported movement and hits. The public game is an open lobby. There is no matchmaking, authentication or anti-cheat. Use a private network for a friends-only session.

## First minute

Enter a player name (up to 16 characters), choose your character, jacket, skin tone, hairstyle, hair colour, outfit (hoodie, dress, skirt and top, long coat or jumpsuit), hat or glasses, bag and jewellery in the live preview, drag to turn the model, and press Enter or **Liitu mänguga**. This browser remembers your selection. Other players see your name above your head, on the map and in game messages. You start on the pavement outside Industry62 at Toompuiestee 35. Ride the green Bolt with E, or walk to the red marker a few metres ahead. Both players press E on that marker to join Depot 62. X takes each player back to their own entry position. Walk through the gap under the Industry62 sign for the office. Inside, follow the Juuksur 62 sign to the striped pole. Press E beside the red chair to preview a new cut and colour for free. Save to share it or press Esc to cancel. Look for KHB around the back.

Coffee speeds up your sprint. The office coffee machine is free and lasts 30 seconds. The KOHV kiosk under the sign outside sells an energy drink for €4 that lasts 45 seconds. Drinks stack up to 90 seconds, the ⚡ under your health counts down, and walking speed does not change.

The city clock next to the player count starts at noon when the first player connects. A full day takes eight real minutes. Dawn runs from 04:00 to 08:00 and dusk from 16:00 to 20:00, each lasting 80 real seconds. The clock keeps running during minigames, which retain their own lighting and timers.

| Input | Action |
| --- | --- |
| WASD, Shift | Walk, run or steer a vehicle |
| Mouse | Click the game once to capture the cursor. Move to turn and look without holding a button. Press Esc to release. |
| Drag, arrow keys | Turn and look without capturing the cursor. Drag also works on touchscreens. |
| Click while captured, R | Fire a game shot, buy 30 rounds for €10. If capture is unavailable, click to fire after the first attempt. |
| Hold the right mouse button | Aim on foot: the camera moves in, you walk slower and the shot goes exactly where the crosshair points. Shots from the hip stray within the ring, more on the move and in a quick burst, but are levelled towards a nearby target. Every shot kicks the view up a little. |
| 1–4, mouse wheel | Choose the pistol, automatic, shotgun or sniper rifle in the city. Minigames use the pistol. Buy the others in the gun shop between Ringrada and the hospital. R buys rounds for the weapon in hand. |
| Q | Throw a grenade in the city, sold in the same shop, up to five. It bursts after 2.2 seconds and walls give cover. |
| Space | Jump. Face a wall and hold Space to climb and step onto the roof. Release and tap again for a wall jump. |
| E at a blue school marker | Take a five-question quiz. All five correct unlock a 10% sprint bonus for this player name in this browser. |
| P | Toggle peaceful city play. A five-second countdown is cancelled by exchanging shots. Minigames keep their own rules. |
| J / X | Accept a courier job, collect or deliver at the yellow diamond with J. X cancels in town. Train travel is allowed. |
| U | Stop in the green Turbo 62 bay by the office and buy 35% more acceleration for €75. The upgrade stays with the car in this session. |
| E | Interact, mount, dismount, take the train or join a marker |
| F | Carry a nearby crate or place it in front of you. Aim at another crate to stack. |
| T | Face a nearby wall on foot, edit the graffiti text and colour, then press Enter or Spray. Esc cancels. |
| G | Tumble and get up on foot in the city. Hard landings and two-wheeler crashes can also knock you down. |
| C, M, H | Jacket picker, map, controls. Drag or swipe the map, or use the arrow keys, to pan. Scroll, pinch, press + or − or use the map buttons to zoom. |
| hesoyam | Typed during play: full health, €250,000 and a repaired vehicle if you are in one. |
| V | Sound on or off, also the speaker button next to Controls. This browser remembers the choice. |
| N | Next music style: chill house, hard rock, classical (Klassika) or off, also the music button next to the speaker. This browser remembers the choice. |
| F, E in Klotsisõda | Grab or release a block, shove the held block |
| F, E, T, Q in Pokker | Check or call, raise, change the raise size, fold |
| X | Leave a minigame |

The office has a blue car, orange van and red motorcycle, and a red sports car is parked there too. The sports car reaches twice the speed of the blue car. SUVs, which lose less speed off the road, old estates and the occasional sports car also drive in the traffic and can be stolen. Use W to accelerate, S to slow down and reverse, A/D to steer and Space to brake. The mouse looks around the vehicle. Steering responds to speed, and coasting depends on the slope. A slow contact nudges a walker, while a faster impact can knock them over. This is a simplified game simulation. Street traffic and pedestrians are simulated locally, with impact events relayed to nearby players. A fast collision damages a car or van. Three damage points disable it. Dismount and use E beside the wreck to pay €15 for repairs. Damage stays with a parked vehicle in the shared room.

Everyday actions are acted out and other players see them too: opening the car door and getting in or out, pulling the driver out of a stolen car, hopping on and off a scooter or motorbike, lifting and placing crates, spraying, climbing and stepping into a marker. A vehicle starts moving once you are in, after about a second, or just under two when you steal it.

Footsteps, engines that rise in pitch with speed, collisions and shots are synthesised in the browser with Web Audio, without sound files. Sound starts after your first click or key press. Background music is generated the same way from original patterns: a 120 BPM house loop with pads, a 140 BPM distorted power-chord riff and a gentle 84 BPM piano piece with strings. Each loops with small variations, plays quieter than the effects and stops while sound is off.

Opening the map, jacket picker or controls releases the mouse. Click the game again to resume mouse look. Shooting in the city draws police. Keep moving until the stars fade. You can fire in midair. Health, money and ammunition belong to the same player across rooms. Reloading starts a new player. Jacket colour is saved in this browser. Room changes reset when the last connection closes.

Graffiti is public. Each inscription stays up for seven game days (56 minutes, even when nobody is online). Up to 256 marks can coexist. Each is limited to 32 characters and the spray recharges in ten seconds. Locally, the server stores marks in memory by default. To keep them across restarts, set GRAFFITI_DB to a writable SQLite file outside the public directory.

## Seven plugins

- **Depot 62** has red and blue teams, 60-second rounds, cover and a solo bot. A knockout ends the round.
- **Korter** is a shared apartment. Enter the Industry62 office, find the purple door marked KORTER on the back wall and press E. Buying a key costs €75 once per player name in this browser. Q cycles through a bed, table, sofa, partition, bookshelf and plant. T rotates and F places on the half-metre grid. Green means the position is free. Face a nearby object and press B to select it, then F to move it for free, B to cancel or Delete to remove it. E uses a bed, table or sofa. U spends €40 to expand the apartment, up to three times. The layout lasts until the server restarts or the last player disconnects.
- **Viis miinust** starts at the orange marker. E picks up the ball. Face the hoop and release F when the power reaches the displayed distance. The next player must repeat a successful shot from the gold spot. Five misses under challenge reset the game. Solo practice counts every miss.
- **Rulahoov** starts at the turquoise marker. W pushes, S brakes or reverses and A/D steer. Jump with Space or ride fast over the striped ramp. In the air, Q kickflips and F spins the board. Chain both early for double points. Land before a trick finishes or hit a wall midair and you lose the combo. The first skater to 2,000 points wins the round.
- **Klotsisõda** is a 1v1 arena with ten yellow blocks. F grabs a block and drags it in front of you, and F again lets go. E shoves it across the floor. A shove with a run-up that stops against an enemy costs them 25 health. Blocks stop shots and movement, and you can climb onto them. A knockout scores a point and resets the arena. The first team to five wins €40. Solo play adds a patrolling bot.
- **Pokker** is a no-limit Texas hold'em table for two to six players at the green marker. Entering buys in with €100 of your money, or all of it if you have less. Blinds are €5 and €10 and the dealer button moves each hand. A table panel shows the street, the board and the pot with side pots, every seat with its stack, bet, dealer and blind markers and a countdown for the player on turn, your cards with the hand you hold, a short log of the last actions and the result of each hand with the cards shown down. On your turn buttons appear: F checks or calls, E raises, T switches the raise between minimum, pot and all-in, and Q folds. They can be clicked once Esc frees the mouse. After 20 seconds an idle player checks or folds. Side pots and split pots are paid at showdown. X, or the leave button, cashes out the chips in front of you. Chips you have already bet stay in the pot, and a player who disconnects folds after three seconds. A lone player gets two bots after a few seconds, and they leave when a second player sits down. Cards live in shared room state, so the table works on trust like the rest of the game.
- **Lipuvargus** starts at the indigo marker. It is capture the flag inside a house, played in first person. Blue and red bases sit at opposite ends, linked by a hall with a raised stage and two side corridors. Touch the enemy flag at their stand to take it. The carrier wears it on their back for everyone to see. A knocked-out or departing carrier drops it. Touch your own dropped flag to return it, or it returns after 20 seconds. Bring the enemy flag to your stand while your own flag is home to capture it. Each capture pays the team €10, and the first team to three captures wins €40 and starts a new round. Knocked-out players respawn at their base after three seconds. Solo play adds a bot guarding the enemy flag.

## World data and limits

The server projects geographic coordinates to EPSG:3301. The client keeps a 3 × 3 window of 300 m tiles, drops old geometry and aborts stale requests. The larger map requests coarser imagery as you pan. The map footer reports the current tile's sources.

* The bundled [OpenStreetMap](https://www.openstreetmap.org/copyright) extract contains Tallinn main roads, simplified for a small download, including the centre and Pelgulinn. © OpenStreetMap contributors, ODbL 1.0, retrieved 2026-12-08. The database, query, date and attribution are in server/osm-tallinn.json. [Overpass](https://overpass-api.de/) supplies detailed streets, names, paths and secondary building footprints on demand. Traffic follows street segments and reverses at endpoints.
* [Maa- ja Ruumiamet](https://geoportaal.maaruum.ee/) supplies EESTIFOTO imagery, WCS terrain and [LoD2 building models](https://geoportaal.maaruum.ee/eng/spatial-data/geo3d/download-3d-data-p837.html). Attribution uses the retrieval year, 2026 for this build. The server downloads the Tallinn CityGML zip on first use (about 32 MB), indexes ground polygons in memory and sends nearby footprints and heights. A local unzipped buildings.gml at the project root overrides that download and can cover another municipality. Other areas use OSM buildings by default. The terrain decoder supports single-band uncompressed or deflate TIFF strips.
* The address and landmark positions anchor stylised procedural structures. The office layout, parking, skyline accents and game spaces are interpretations. The terrain is relative to the 14.8 m office datum and eases flat around the plaza. Roads are clipped to terrain triangles. Window bays and storefronts follow each footprint in a shared procedural texture atlas. The character joints, car bodywork and streetscape are generated in Three.js. Traffic and police are lightweight simulations. Police are local to the pursuing player's session.
* `server/cities.bin` and its index `server/cities.json` contain street names, paths, roads and building footprints for Tallinn and all 17 train destinations. © OpenStreetMap contributors, ODbL 1.0, [Geofabrik Estonia](https://download.geofabrik.de/europe/estonia.html), 2026-12-16. Coverage extends roughly 5 km from Balti jaam, 6.6 km from Tartu and Narva stations and 3.4–4.6 km elsewhere. Each 300 m tile is compressed separately. The server reads only requested tiles. Live map data takes precedence.
  To rebuild the city archive, use Python with osmium 4.4 and a Geofabrik Estonia extract. Run `python tools/extract-cities.py estonia.osm.pbf areas.json YYYY-MM-DD` with the extract date, then `node tools/pack-cities.mjs areas.json`. These tools are optional. The game ships with the archive.
* **Train travel** follows a selection of [Elron destinations](https://elron.ee/soiduinfo/soiduplaanid). From the office, follow the orange train symbol northeast to Balti jaam, about 250 m away. On foot, press E by the orange train to choose another station. All 18 stations offer free instant travel, including the return trip. Transfers are implicit. A two-car train shuttles along the approach to Balti jaam on a shared clock. Travel works even while the train is away. Station anchors use coordinates from Estonian Wikipedia ([Balti jaam](https://et.wikipedia.org/wiki/Balti_jaam) and the corresponding raudteejaam articles for each destination). Boarding points are aligned to the nearest suitable track. The same EPSG:3301 projection places the train and loads the surrounding map.
* Turquoise dots lead to [Maa- ja Ruumiamet points of interest](https://metadata.geoportaal.ee/geonetwork/srv/api/records/54c3b573-9b9a-4105-8704-10adf16ce3e6) (2026-12-16, [open data licence](https://geoportaal.maaamet.ee/avaandmete-litsents)). Nine WFS layers supply 4,166 records after filtering and deduplication. Rebuild with `node tools/pack-places.mjs`. Press E for a dated record with source and website where available. Some listings are historical. The game places doors on a nearby mapped facade and uses an information post where no match exists. Choose **Sisene** to visit together and X to return. Interiors are fictional and generated by category. Rapla’s Madhouse listing is from 2019.
* Fictional mayors meet players at mapped council buildings, town halls or municipal offices in 15 rail cities. Look for the purple dot and press E to ask about town or get directions to the station. Locations use the same December 2026 OSM extract, including [Paldiski’s meeting address](https://www.laaneharju.ee/vald-uudised-ja-kontakt/vallavolikogu/istungid). The meeting point moves to the nearest available open space as the street loads.
* Tallinn Bay uses the same Geofabrik Estonia OSM coastline (© OpenStreetMap contributors, ODbL 1.0, 2026-12-16). Its 2 m strips cover the waterfront from 7.6 km west to 9.4 km east of the office and up to 9.5 km north. Run `python tools/coast.py estonia.osm.pbf coast.json` with pyosmium, then `node tools/pack-coast.mjs coast.json` to rebuild. Water reflects the sky with animated ripples. Walk in to swim. A vehicle driven in sinks for this shared session. Bridges stay dry.
* Trees and shrubs use [Tallinn HHHIS open data](https://hhhis.tallinn.ee/opendata/) from Tallinna linn (Puu, 2026-10-27 and Põõsastik (polügoon), 2026-12-09) and © OpenStreetMap contributors via [Geofabrik Estonia](https://download.geofabrik.de/europe/estonia.html), ODbL 1.0, 2026-12-16. The same OSM extract supplies school sites and trolley wire segments. Only coordinates and types are packed. The game samples mapped woodland, scrub and tree rows, skips stumps and limits density. School doors use a nearby accessible facade. Street furniture is generated along roads.
  To refresh the archive, run `python tools/extract-verges.py estonia.osm.pbf verges.json` with osmium, then `node tools/pack-verges.mjs verges.json trees.json shrubs.json` with the two HHHIS exports.
* **Balti jaam** is modelled by hand in `public/balta.js` after the real place. It includes the two-storey limestone station of 1870 with its flat 1960s roof, risalits, arched windows and clock, and the former waiting pavilion with arched skylights. Covered platforms for tracks 3–9 follow OpenStreetMap, with buffer stops under a glass roof at the track ends. Balti Jaama Turg (KOKO architects, 2017) stands as limestone storehouses under a saw-tooth row of dark grey gables, with stalls in the courtyard. There are also the Kopli tram stop shelters and a Telliskivi Loomelinnak sign on Reisijate. Footprints, sizes and heights come from OpenStreetMap and the LoD2 models. Generic blocks inside these footprints are left out. Signs are original lettering and use no logos.
* Street labels, house numbers and building types near the 18 stations come from © OpenStreetMap contributors, ODbL 1.0, [Geofabrik Estonia](https://download.geofabrik.de/europe/estonia.html), 2026-12-16. Run `python tools/extract-addresses.py estonia.osm.pbf` with osmium, then `node tools/pack-addresses.mjs` to rebuild `server/addresses.bin` and its index. The intermediate `server/addresses.json.gz` can be removed. House numbers require an address point inside a streamed footprint. Facade designs are illustrative.
* The world and maps draw surface railway tracks from the [Geofabrik Estonia](https://download.geofabrik.de/europe/estonia.html) extract, © OpenStreetMap contributors, ODbL 1.0, 2026-12-16. Run `python tools/extract-rails.py estonia.osm.pbf` with osmium to refresh `server/rails.json.gz`.
* National coordinates are supported. Terrain, imagery and streets outside the extracts require working upstream services. The Tallinn server has returned orthophotos, elevation grids and LoD2 footprints. Overpass supplies current OSM detail where available. Nationwide coverage is unverified. When services are unavailable, expect flat ground, a schematic map and procedurally generated buildings along the bundled roads. Outside the bundled area the offline world can be empty. Station markers and platforms remain available offline.

## Extend

Add public/plugins/<folder>/index.js and restart the host. The server discovers directories at startup. The browser imports each module once. The folder name is the network room ID. Place the marker in metres along the office frontage, clear of other markers.

```js
export const manifest = { name: 'Example', at: [10, 19], color: 0x42db90, peaceful: true }
let world
export function enter(w) {
  world = w
  w.warp(0, 3)
  w.wall(0, -4, 8, 1, 3, 0x4288bf)
}
export function tick(dt) {
  world.prompt('E', 'Ring bell', () => world.change({ bells: (world.state.bells || 0) + 1 }))
  return 'Bells ' + (world.state.bells || 0) + ' · X leave'
}
export function exit() { world = null }
```

The engine owns the return position and disposes the room root. Use art.js helpers for the shared look. The manifest flag firstPerson: true moves the camera to eye height and hides the player's own model. Optional exports include key(code), release(code), receive(event, sender), enemy(id), defeat(id), bot() and hitBot(). The world exposes p, stats, keys, root, outside, members, others, now(), events, emit(), name(id) and room-scoped state. Use name(id) wherever a plugin shows a player. It returns the chosen name or P and the ID. change(patch, onAccepted, onConflict) uses a revision check. Keep durable room changes small. The enter and exit events, appearance index, vehicle factory, scene lights and tile update are extension points for later modes and systems.

## Verification

Run `node tests/benchmark.mjs` with the same Playwright setup as the browser check. It uses a local offline server, an 800 × 500 viewport and seven fixed positions from the office via Balti jaam to Pelgulinn. The JSON report in `.test/benchmark.json` includes frame intervals, main loop logic and render call times in milliseconds, draw calls, triangles, tile rebuilds and the elapsed time from request through rebuild. Render calls include any waiting on the graphics driver. They do not measure GPU execution time. Compare runs on the same renderer. No frames are captured.

For optional local timing, run `node tools/timing.mjs B123 requested 2026-12-16T13:32:20+02:00` with the request time. At each change run `node tools/timing.mjs B123 code` with the current phase in place of `code`. Use `taken`, `code`, `test`, `sync`, `push`, `deploy`, `verified`, then `done`. Repeat phases for fixes. Use the Actions start and finish timestamps for deploy and verified once the public version matches. Run `node tools/timing.mjs B123` to see totals up to the last recorded event. Each interval belongs to its starting phase. Elapsed times can overlap across tasks. Receipts stay in the ignored `.test` folder.

Run `node --test tests/*.test.mjs` for coordinates, extracts, map proxies, terrain seams and multiplayer. The two-browser check is `node tests/check.mjs` with Playwright and its Chromium available to the test environment. PLAYWRIGHT can point to an existing package. It starts and stops an isolated loopback server and uses offline data unless LIVE=1. It checks friends, scooter and car use, all seven rooms, shared resources, office access, crate placement, the map and tile eviction. It uses test-only positioning to move between checkpoints.

Three.js r182 and ws 8.22.2 are vendored under their MIT licences. DM Sans is bundled under the SIL Open Font License. Notices are in public/vendor and server/ws.