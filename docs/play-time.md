# How long one has played

B2346. The server counts each player's time; the player sees their own in *Statistika* (☰, *I*): today, this week (from Monday, Tallinn time) and in all, with the date it is counted from. Nothing was kept before the first server with it, and the past cannot be worked out.

**What counts as playing** (`public/playtime-rules.js`): from something the player does until three minutes after it. That is the same three minutes after which others see them as away (`public/away-rules.js`).

* **Doing something** is a key, a click, a touch, the wheel or a moved mouse, in the game or in any of its windows (the phone, the bank, the office computer), a button or stick of a controller, talking, and a walk or a drive that got somewhere.
* **Ten minutes instead of three** for somebody who sits beside a driver or in a bus, tram, train or aeroplane, watches a mission's scene or talks. The short scenes of the city are over before the three minutes are.
* Coming back after a dropped line or a new server is no sign of anybody: the time goes on with the next key.
* Several pages of one player count once.

**Who counts** (`server/msg/playtime.mjs`): every five seconds the server asks once who is there, for this and for what one's things cost (`costsTick`). The costs keep their own rule, without the ten minutes, the controller in windows and the talking, and their own sum, which starts later and is used up by each day's bill. A page says when it was last touched and never how long; so a page that lies can keep the clock running, but no faster than the real one.

**Where** (`server/playtime.mjs`): `play_day`, a row for each player and day, written for everybody at once every minute and when the server stops. A crash loses a minute.

**Others' time**: `others` in `public/playtime-rules.js` is the one place that decides: `nobody`, `everybody` (it stands on the person's page in Kuldkajakas) or `choice` (a switch in the statistics, off until one turns it on). While it is `nobody`, the server sends nobody's time but one's own.

Time gives no money and no advantage; `tests/playtime.test.mjs` lists the files that may read it.
