# Kärdla

The best known places of Hiiumaa's town (B2378), each on its own outline and in its own size, in place of the mapped block.

| File | What is in it |
| --- | --- |
| `public/kardla-place.js` | where everything stands, what of it is solid, which mapped houses go, the ground kept clear, the big trees, the doors of the map's places, the piers and yachts. Pure |
| `public/town-kit.js` | the parts of a small wooden town: boarded walls, windows, doors, roofs of tiles, shingles, tin or sheet with gables, hips or half hips, dormers, awnings, pickets, benches, lanterns. `house()` takes a description |
| `public/kardla-houses.js` | Pikk maja, the mill's houses, the power station and its chimney, the church, the fire station, the orange and the green house |
| `public/kardla-town.js` | the bus station, the pharmacy, the other houses and things of Keskväljak, the market's pavilions, the song stage |
| `public/kardla-shore.js` | Rannapaargu, the beach, the harbour, the wrecked lightship |
| `public/kardla-art.js` | lays them into the tiles: one mesh a tile, lit windows, signs, solids |
| `public/kardla-market-rules.js`, `public/kardla-work.js` | the market's three stalls, open 7 to 20 by the city's clock, and the hands of the fire station's clock |

* A house is drawn in its own frame: `u` along its front, `v` out of the front, `y` up from its floor. `parts` in `kardla-place.js` are its solids in the same frame; a test compares the two, so change both.
* A new place is a line in `houses` and a function of the same name.
* The church is an entry of the archive of churches (`server/churches.mjs`); `landmark.js` leaves that one to `kardla-houses.js`. There is no far figure of it: `public/skyline.bin` holds Tallinn and Tartu only.
* The floating piers and the yachts are the game's own (`ships-rules.js`), so one can walk on them and lie beside them.
* Shop names on signs are made up. `tests/kardla.test.mjs` checks it all.

## Sources

Outlines and heights: the Land Board's building model. Chimney, memorials, piers, moles, lamps, benches, the wreck: © OpenStreetMap contributors, ODbL.

What they look like, by eye, from photographs on Wikimedia Commons (none of them is in the repository):

* Pikk maja and the mill's houses: "Pikk-Maja-1-OlariPilnik" to 3 (Olari Pilnik), "23585 Kalevivabriku Pikk maja …" two views, "23579", "23580", "23581" and "23583 Kalevivabriku elamu …" (maigi), "Kalevivabriku elamu Vabrikuväljak 4.IMG 3528" and "… 6.IMG 3530" (Ave Maria Mõistlik), "Kardla pikk maja" and "Kardla kalevivabriku malestusmark" (Mmh), "Käsitöölaat 2013 Vabriku väljakul Kärdlas" (Hiiumaamudeliklubi)
* The chimney: "Kärdla reservelektrijaama korsten" (maigi)
* The church: "Kärdla Church 2010", "Kärdla kirik 2010" (Ivo Kruusamägi), "Kärdla kirik 1" and 2 (Anvelt), "Hiiumaa Kärdla Püha Ristija Johannese kirik 01 1863 2021.04.13MF" (Esthonos), "Kardla kirik" (Mmh)
* The fire station: "23565 Kärdla tuletõrjemaja", "23567 … abihoone" (maigi), "Kärdla tuletõrjemaja" (Anvelt), "Kärdla pritsumaja" (Kalev Kuljus), "Pritsumaja öises valguses." (Hiiumaamudeliklubi)
* Keskväljak: "Kardla valjak" (Mmh), "Ärihoone Kärdlas" (Ilme Parik), "Kärdla Hiiumaa Turismiinfokeskus"
* The market: "Kärdla Turg 1" and 2 (Hiiumaamudeliklubi), both from the air; the pavilions' walls are a guess
* The bus station: "Kardla bussijaam" (Mmh). The pharmacy: "Kärdla apteegihoone" (Ilme Parik). The song stage: "Kärdla laululava" (Ivo Kruusamägi)
* Rannapaargu and the beach: "Rannapaargu-037" (MasDom), "Rannapaargu 2013" (Hiiumaamudeliklubi), "Rannapaargu kohvik Kärdla", "Kärdla Rannapaargu", "Kärdla avalik rand" (Kärt Urman), "Kärdla-rand-1-OlariPilnik" to 4 (Olari Pilnik)
* The harbour: "Kärdla sadam 2013", "Kärdla sadama ehitus - juuni 2013", "Muhu Väina Regatt 2014 Kärdla sadamas" (Hiiumaamudeliklubi), "Kärdla sadam", "Kärdla sadam 2010" (Ivo Kruusamägi)

* Kuur: seen from the air in the regatta's photograph; its walls to the quay are a guess

Not from a photograph: the wreck, the white house, the fountain and the harbour's small things.
