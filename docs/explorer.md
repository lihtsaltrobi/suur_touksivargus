# The explorer (B2102)

Avastaja, in the phone: how many of Estonia's streets one has been on, in all and in each settlement.

- **What counts** is `server/explorer.json.gz`: every named street by settlement. Made by `tools/pack-explorer.mjs`; then `dev/explorer-reach.mjs --drop` walks along each of them the way the server hears of a player and takes out the ones that cannot be found, so that 100 % is possible everywhere. Run both again (with `OFFLINE=1`) after the street archives change.
- **A visit**: the server follows its own copy of each player (`follower` in `server/explorer.mjs`), once a second: 15 m along a street, on foot, on wheels or in a bus. Flying, boats and teleports do not count. The page only shows.
- **What is kept**: a row per player and street, under a number made of the street's name and its settlement. The same name in two towns is two streets; a new map leaves what was found as it was, and prizes stay.
- **A whole town** (linn, alev, alevik) brings a badge on the back with "Avastaja · Keila" under one's name, and €2 a street once (20 to 1000). Who was the first is kept. Money reason: `explorer`.
- **On the big map** the switch "Käidud" colours where one has been.
