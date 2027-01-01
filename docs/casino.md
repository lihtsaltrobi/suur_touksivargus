# The casino: what is built (B2084) and the concept (B2083)

**Chosen (29 December 2026):** the hall in style **A "Kuldne Tamm"**. A floor for VIPs in style **B "Süvameri"** (B2234, below), which opens to a player from a certain sum on: the lift closes on brass and walnut and opens on the bottom of the sea. Ground plan 1 and house 1 are what we recommended and build unless something else is asked for; plan 2 and houses 2 and 3 stay below as what was considered.

The rows that build it, in this order: B2084 (the rooms), B2070 (chips, the cashier, poker moves in), B2080 (roulette), B2081 (blackjack), B2082 (the machines and the wheel of fortune), B2234 (the VIP floor). Its lift goes from the right-hand end of the gallery and says how much is still missing.

## What is built (B2084)

The plugin `kasiino`, "Kasiino Kuldne Tamm", at the corner of Kreutzwaldi and Gonsiori (`public/plugins/kasiino/`): foyer, great hall with galleries, poker room; a front on the house's ground floor. It is always open. The tables of poker (B2070), roulette (B2080) and blackjack (B2081) are open; the machines and the wheel of fortune (B2082) too. The golden lift upstairs goes to the VIP floor (B2234). The private room is a shut door behind a velvet rope, the staff's door is locked.

| File | What |
|---|---|
| `plan.js` | pure: sizes (`L`), where everything stands, floors, ceilings, what is solid on each floor, the lift's `house` |
| `places.js` | pure: the tables and machines for the games, see below |
| `folk-rules.js` | pure: the guests' rounds and ways, the staff's posts, the stage's hours |
| `front-rules.js`, `front.js` | the street side: walls, door, marker; panels, canopy, neon oak, forecourt |
| `room.js` | puts the rooms together in small steps: three zones (`fuajee`, `saal`, `pokker`) of a few meshes, the floor, the mirror, the doors, the wheel |
| `hall.js`, `foyer.js`, `poker.js` | the shapes of each room |
| `tamm.js` | the style: palette, lamps, floor, leaves, panels |
| `mold.js`, `sheet.js`, `pieces.js` | `Mold` (shapes in one mesh with the light in the corners' colours), the 2048 px sheet of pictures, tables, chairs, machines, bar; shared with the sample of style B |
| `people.js` | everybody one sees: dealers, barkeepers, guard, cashiers, guests, singer and pianist |
| `life.js` | building ahead, doors, the lift, prompts, drinks, sound, camera |
| `till.js`, `cashier.js`, `chip-art.js` | B2070: the page's side of the chips and requests; the cashier's window and its moment; the chips one sees |
| `seat.js`, `pokker/` | B2070: sitting at a table, for every game (`addTable`); poker |
| `card-art.js`, `table-view.js` | the playing cards of poker and blackjack; the camera that fits a table into the free part of the screen, for roulette and blackjack |
| `lines.js`, `music.js` | words and drinks; our own songs and the hum of the hall |

* **Made ahead.** Within 75 m of the door the rooms are built at 2 ms a picture, beyond 190 m they are let go. The hall's doors open when the hall stands. Only the zones one can see are drawn.
* **The same people for everybody.** 36 guests (9 on a phone) go their rounds by the shared clock; nothing is sent. Every guest has their own seats, so two never want one chair.
* **The stage** plays at 12, 16, 20 and 23 o'clock of the city's clock for 80 city minutes (2.5 real minutes).
* **The lift** is the shopping centres' (`mall-lift.js`, `server/lift.mjs`), id `kasiino`.
* **Phone:** half-size pictures, fewer sides, no mirror, 9 guests.

```sh
node dev/casino-look.mjs --url http://127.0.0.1:8252 [--speed] [--phone --size 390x844] [--renderer webgpu]   # the rooms from fixed places, measures
node dev/casino-look.mjs --url http://127.0.0.1:8252 --style meri                                              # the sample of the VIP floor
node dev/casino-check.mjs --url http://127.0.0.1:8252 [--part keys,two,phone,pad]                              # played with real keys
```

The sample of style B stays in `dev/casino/hall.js` and `dev/casino/meri.js` for B2234; it uses the game's `mold.js`, `pieces.js` and `sheet.js`.

Measured (RTX 3070, 1080 × 640, the whole frame until the card is through with it, median, 53 people):

| | WebGL | WebGPU | Phone size (390 × 844), WebGL | Draw calls | Triangles with the mirror |
|---|---|---|---|---|---|
| The street before the house | 11.2 ms | 12.9 ms | 9.9 ms | 160 | 881 000 |
| The broker's hall, to compare | 8.1 ms | 11.2 ms | 9.6 ms | 37 | 49 000 |
| The hall from the door | 11.6 ms | 6.7 ms | 6.8 ms | 89 | 387 000 |
| The hall from the gallery | 10.2 ms | 9.8 ms | 6.6 ms | 82 | 389 000 |
| Across the hall | 9.9 ms | 9.8 ms | 6.8 ms | 72 | 358 000 |

Two runs differ by some milliseconds. Draw calls and triangles are those of WebGL on the computer; the phone's hall has 41 and about 180 000.

Not measured: a real Xbox and a real phone.

### For the games (B2080, B2081, B2082, B2070)

`places.js` has the list `places`; `placeOf(id)` finds one.

| Field | What |
|---|---|
| `id` | `rulett-1`…`2`, `blackjack-1`…`4`, `pokker-1`…`3`, `automaat-1`…`28`, `onneratas-1` |
| `kind`, `name` | `rulett`, `blackjack`, `pokker`, `automaat`, `onneratas`; the name a player reads |
| `x, z, a, y` | the middle, the turn (one looks along −sin a, −cos a), the height of the cloth or the screen |
| `seats` | `[{x, z, a, low}]`; `low`: a machine's lower chair |
| `dealer` | where the dealer stands, `{x, z, a}`, or null |
| `camera` | `{from: [x, y, z], to: [x, y, z], fov}` for the game's own view |
| `chips` | the dealer's rack: `{x, y, z, w, d}`, `w` along the table, or null |
| `bets` | the middle of the cloth the players bet on, or null |
| `theme` | machines: 0 Tõuksiralli, 1 Kuldkilu, 2 Viimane tramm, 3 Laulupidu |

## The base: chips, cashier, tables (B2070)

Everything is play money: a chip of 1 is 1 euro of the game, there is no fee, and nothing can be bought for real money. All limits stand in one table, `limits` in `public/casino-rules.js`: the least and most for a bet of each kind of game, the most one may lose in a day (half of what one has that day, at least 200, at most 1000), the most in one exchange, what the cashier pays out an hour beyond the player's own money. A balance of the game's money changes numbers only there.

| File | What |
|---|---|
| `public/casino-rules.js` | pure: `limits`, the chips' values and colours, the amounts at the cashier, what is said when something is refused (`words`) |
| `server/casino-chips.mjs` | the accounts, the chips on the tables, the book, the answers; new tables `casino_*` in the purse's file |
| `server/casino-tables.mjs` | the keeper of all tables: seats, requests, the clock, broken connections, restarts, what each page sees |
| `server/casino-house.mjs` | `house({…})`: a round against the house, for roulette, blackjack, the machines and the wheel |
| `server/casino-poker.mjs`, `server/casino-roulette.mjs`, `server/casino-blackjack.mjs`, `server/casino-slots.mjs`, `server/casino-fortune.mjs`, `server/casino-games.mjs` | poker; roulette; blackjack; the machines; the wheel of fortune; the list of the games |
| `server/msg/casino.mjs` | what goes over the socket |

**Chips do not vanish or appear.** Every step is one transaction: the player's chips, the chips on the table (`casino_held`), the line in the book, the finished round, the answer to the request. Before it counts, the keeper adds up: what the players gained on the table and in the hand together must be what the house paid; else nothing happens and the log has `casino-fault`. A request has a name (`op`); sent twice it counts once and is answered twice. A server that stops calls its rounds off and gives everything back; what a killed one held goes back 15 seconds after its last sign of life. A round that was called off is no loss.

**Who leaves.** The connection is gone: the seat waits 20 seconds and belongs to the same player under the new connection. The page names its old connection in its hello, so this holds also while the server still takes that one for alive. Out of the room: 3 seconds. X or walking away: at once. Chips in one's own stack and bets that are still open come along; a bet in a closed round stays, and what it wins still comes. At poker what is in the pot stays there, as always.

**The book.** `casino_log` has every move of chips with what is left after it; `casino_rounds` every finished round with its chance (the deck, the number) and who had which bet. Both are kept for 30 days.

**Chance** comes only from the server (`node:crypto`). A game gets `rand()` and `pick(n)` and uses nothing else; what a page may not know yet, `view` leaves out.

### A new game on the server

Against the house, only what is its own; this is the whole of the tests' example "kull ja kiri" (`tests/helpers/coin-game.mjs`, which also has a machine and a game with turns):

```js
import {house} from './casino-house.mjs'
export const coin=house({kind:'rulett',seats:6,
  bets:10000,show:3000,                                  // ms from the first bet till they are closed (0: at once, a machine); the result
  wager:on=>on==='kull'||on==='kiri'?on:null,            // what a bet may lie on
  deal:({bets,pick})=>({up:pick(2)?'kull':'kiri'}),      // the chance, once: r, plain JSON
  pays:(r,bet)=>bet.on===r.up?bet.n*2:0})                // what comes back for a bet, the bet itself included
```

and put it into the list of `server/casino-games.mjs`. The states are `open` (bets), `play` (only with `turn`), `show`. A page asks `{bet:{on,n}}`, `{bets:[{on,n}…]}` (all of them or none), `{back:{on,n}}` (that much of a bet back), `{clear:true}`, `{ready:true}` (all who bet are ready: closed at once; with `hurry` whoever sits there without a bet gets that many ms more) and, with turns, `{act:…}`. For turns (blackjack): `turn(r)` is the key of who decides, `act(r,{key,what,pick})` gives `{r, more:{on,n}}` (more: a second bet, as when doubling), `idle(r,key,{rand,pick})` decides for somebody who is late or gone, `view(r,key)` hides the dealer's card. A game that is not of this form (poker) writes the functions listed at the top of `casino-tables.mjs` itself.

`show` may be a function of `r` when some results take longer to see. `keep` and `mark(r)` let the table remember its last results (`g.last`), `g.since` is when the first player sat down. A machine (`bets:0`) names its round: `for:n` beside a bet is the number of the round it is meant for, so a second press is refused ("again") and not a second round; `rest` is how long before the end of `show` the next round may begin, earlier it is "soon". `deal`, `ask` and `tick` also get `place`, the table's line of `places.js`. A bet that comes when the time is up is refused also if the clock has not closed the round yet.

A player is a `key` in a game: a number for one seat taken once. `seats` of the published table says whose it is.

### A new game on the page

```js
import {addTable} from './seat.js'
addTable('rulett',{
  begin(t){…}, end(t,answer){…},         // sat down, stood up: the game's own buttons
  tick(t,dt,now){ return 'Panused lauale' }, // every picture while one sits; the line at the top
  key(t,code){…},                        // keys; X and walking away stand up by themselves
  felt(place){ return {update(t){…},tick(dt,now){…},free(){…}} } // what lies on that table, drawn for everybody in the room
})
```

and import the file in `life.js`. `t` is `{id, place, g, seats, mine, ask}`: `t.g` the game as this player may see it, `t.mine` the own seat, `t.ask({bet:{on:'17',n:5}})` a request; a refusal is told to the player there. From then on E at a free seat sits down, the figure sits for everybody, the camera looks over the own shoulders (at a machine from the place's `camera`), a guest whose chair is taken gets up and looks on from behind. `chipPiles` in `chip-art.js` draws chips on the cloth (two draws a table), `chipSvg` one in a window. A game that lays chips on a cloth also has `hands:true` (the arrows and W, A, S, D are its own), `view(t,camera,k)` (its own camera) and `always:true` (its felt is there also while nobody plays); `guestsAt(place)` says in which chairs guests sit, `till.veil` keeps a win out of the corner till the ball lies. Buttons follow [ui.md](ui.md); Y, LB and RB of a controller are F, Q and T (`pad-rules.js`).

The layouts, the wheel and the screens are parts of `sheet.js`; what the games themselves lay on a table is not in the hall's mesh (`pieces.js`, `live`). The wheel of fortune is a mesh of its own, `rooms().wheel`.

```sh
node --test tests/casino-base.test.mjs tests/casino-poker.test.mjs   # the base with the example game; poker on it
node dev/casino-chips-check.mjs [--part two,phone,pad]                # played: chips, a hand, the server killed in the middle; phone; controller
```

## Roulette (B2080)

One zero, 37 numbers, two tables of six. `public/roulette-rules.js` is the whole of it, pure: the wheel's order, the 157 places of the cloth a chip may lie on (number, split, street, corner, two streets, 0-1-2, 0-2-3, 0-1-2-3, column, dozen, even chances), what each pays, their names in Estonian, how a finger and an arrow key find them, the times. What comes back is always 36 / numbers covered, so every place gives the house the same 1 of 37 (2.70 %); zero takes the even chances too. At least 1 €, at most 200 € on one place and 40 places a player.

**A round.** 20 s for bets from the first chip on (without a chip the table waits); *Keeruta* closes them at once, or 6 s later while somebody at the table has no chip out. Then the server draws the number and pays in the same step (`server/casino-roulette.mjs`), so a lost connection or a restart afterwards changes nothing; before that the number does not exist and no message can tell it. The ball lies after 9.6 s, the result stays till 16 s after the closing. The page learns the number when the bets are closed, because it has to let the ball fall into it; what one has won is shown when the ball lies.

| File (`public/plugins/kasiino/rulett/`) | What |
|---|---|
| `ball.js` | pure: the wheel's turn and the ball's way as a function of the clock, the moment of closing and the number, worked out backwards from the pocket: round the track, off a brass stop, over the pockets, still. All pages show the same. Also the rounds of a table without players (46 s, no money) and the guests' chips |
| `wheel.js` | the part that turns, the ball, the marker; the bowl is the table's (`pieces.js roulette`, `live`) |
| `table.js` | what lies on a table for everybody (chips in the six players' colours, the guests' in a muted one, the lit number, the board of the last numbers), and one's own seat: hand, keys, controller, camera |
| `panel.js` | the line of the dealer, the last numbers, who plays in which colour, chips and buttons |
| `sound.js` | the ball on wood, on a brass stop, over the pockets; quieter with the distance |

The camera is worked out from the free part of the screen, so that the whole cloth is seen on any screen; on an upright phone the cloth stands on end. Each `chipPiles` has shapes of its own: two tables in one picture with the same ones were sometimes drawn without their chips.

```sh
node --test tests/casino-roulette.test.mjs
node dev/casino-roulette-sim.mjs [rounds]        # what the house keeps of every kind of bet, and the well-known systems
node dev/casino-roulette-check.mjs [--shots dir] # played by three at once: mouse and keys, phone, controller; the connection lost, the server killed
```

## Blackjack (B2081)

Four tables of five. `public/blackjack-rules.js` is the whole of it, pure. At least 5 €, at most 200 € on a hand (`limits`).

| Rule | Here |
|---|---|
| Cards | six decks, shuffled anew for every round: each card is drawn by the server from those that are not on the table, so there is no shoe to look into and nothing to count |
| Dealer | draws to 17, stands on every 17, also with an ace; looks for a blackjack at once and then the round is over; no insurance, no giving up |
| Blackjack | pays 3:2, half a euro is rounded down (5 € wins 7 €, 25 € wins 37 €); against the dealer's own the bet comes back |
| Double | on any first two cards, also after a split; one card more, then the hand stands |
| Split | two cards of the same rank (K and 10 are no pair), once a round; split aces get one card each; 21 after a split is no blackjack |

**A round.** 20 s for bets from the first chip on; *Alusta* deals at once, or 6 s later while somebody at the table has no bet. The players decide one after another, from their right to their left, 20 s for each decision; who is late stands. Then the dealer turns the hidden card and draws, 0.7 s a card, and the result stays 5 s.

**The hidden card** is drawn with the others, as the dealer looks for a blackjack. Till it is turned every page gets `??` in its place (`hide`); the cards after it do not exist yet. The test plays two games that differ only in that card and compares every message, byte by byte.

**Who leaves** in the middle of a hand, by X, by a lost connection of more than 20 s or by being late: the hand stands and is settled, and what it wins comes. When the server stops or is killed, the whole stake comes back, with what doubled and split it.

**What the house keeps** of the first bet when it is played as well as it is known how to (`wise`), 40 million rounds: 0.43 % ± 0.02 at 100 €, 0.58 % ± 0.04 at 25 € and 0.92 % ± 0.04 at 5 € (the half euro). Who plays as the dealer does loses 5.6 %. A counter of cards who bets ten times as much when the count is high meets 0.43 % then and 0.46 % else: the same.

| File (`public/plugins/kasiino/blackjack/`) | What |
|---|---|
| `table.js` | the cards that come from the shoe, turn over and go to the tray, the bets; one's own seat: keys, words on the cloth, camera |
| `panel.js` | the roulette's bar and buttons (`rulett/panel.js`) and the small words beside the hands |
| `idle.js` | pure: the rounds of the house's guests at a table without players, from the shared clock, no money |
| `sound.js` | a card that slides |

All four tables together are three draws: the cards one mesh, the chips two, written only while something moves. As soon as a player sits down the guests get up from that table. Keys: E takes a card (before the cards: lays a chip), F stands (begins), T doubles (another chip), Q splits (takes back), X gets up; on a controller A, Y, RB, LB and B.

```sh
node --test tests/casino-blackjack.test.mjs
node dev/casino-blackjack-sim.mjs [rounds]                          # the house's edge, a counter of cards, players by feeling
node dev/casino-blackjack-check.mjs [--port 8581] [--shots dir]     # played by two at once: mouse and keys, controller, phone
```

## The machines (B2082)

28 machines of four themes: Tõuksiralli, Kuldkilu, Viimane tramm, Laulupidu. `public/slots-rules.js` is the whole of it, pure: the reels, what the lines pay, the bonus rounds, what comes back, the times. A bet is 1, 2, 5, 10, 25 or 50 €.

* **The reels.** Three of 24 pictures each, every stop as likely as any other, drawn apart (`pick(24)` three times). Three rows, five lines (the rows and the two slanting ones). A line pays for three of a kind, at least twice the bet, so whatever is called a win is one. What stands beside a line is what the strip has there: no reel waits longer, nothing is put there to look nearly won.
* **The bonus round** begins when the theme's bonus picture is on all three reels, on any row: exactly 1 round in 64. Four games of their own; the player decides, and in the long run no way of deciding is better than another (the test weighs every branch).

| Theme | Lines | Bonus round | Its mean | Comes back | Written | A line pays |
|---|---|---|---|---|---|---|
| Tõuksiralli | 76.32 % | five stretches of three lanes, a hole in one; all five clean brings the flag | 11.98 × | 95.03 % | 95,0 % | 22.8 % of rounds |
| Kuldkilu | 76.79 % | nine tins, three may be opened; the cat doubles | 11.67 × | 95.02 % | 95,0 % | 28.1 % |
| Viimane tramm | 72.92 % | step in for the prize, or run on for nearly twice as much, half the time left behind with 4 × | 14 × | 94.79 % | 94,7 % | 21.8 % |
| Laulupidu | 72.52 % | four voices called in, 1 to 6 singers each; the size of the choir is the prize | 14.36 × | 94.95 % | 94,9 % | 20.8 % |

The percentage on the screen of every machine is rounded down (`RETURNS`; a test holds it to what `returnOf` counts over all 13 824 stands). `node dev/casino-slots-sim.mjs 5000000` agreed within its error (about ±0.1 to 0.25 %) for deciding by chance, always the first and always the last way.

**One press, one round.** The bet, the stand of the reels and, without a bonus, the payment are one step of the keeper. The page names the round (`for`) and in a bonus the step (`k`), so two presses, two pages or a repeated request are never two rounds; a request whose answer was lost is answered again. Who is late (30 s) or gone in a bonus gets the usual choice and what it wins; a server that is killed there gives the bet back. There is no playing by itself. Every ten minutes at the machines the line at the top says how long one has played and what may still be lost today.

| File (`public/plugins/kasiino/automaat/`) | What |
|---|---|
| `signs.js` | every picture by code: the 24 signs, what the bonus rounds need, a whole screen at rest (also for `sheet.js`) |
| `screen.js` | the screens in play: reels, lines, amounts, the four bonus rounds, the lamp of a big win |
| `table.js` | one's own machine: keys, buttons, finger, camera; which machines are shown; the word to the hall |
| `sound.js` | each theme's sounds, the bell; the wheel of fortune's too |

All screens in play are **one draw**: one mesh with one 2048 × 1024 picture (half on a phone), written only while something moves. In it are only machines within 13 m that somebody plays, the player's own first, at most 14 (6 on a phone); the others show the hall's own picture, which costs nothing more. The guests who sit at machines play for themselves by the shared clock (`guestStops`), the same for everybody and with true reels. A win of at least 25 times the bet and 100 €, or of 1000 €, rings the bell, turns the lamp and tells the hall in one line.

Keys: E spins (in the bonus round: chooses), Q and T the bet, F the table of pays, arrows and numbers in the bonus round, X gets up; on a controller A, LB, RB, Y, the D-pad and B; a finger on the screen of the machine.

## The wheel of fortune (B2082)

One free turn a day for every player, by the server's clock and Tallinn's calendar. `public/fortune-rules.js`: sixteen equal parts.

| Prize | Of 256 | |
|---|---|---|
| chips 5, 10, 15, 25, 50 € | 102, 68, 34, 17, 17 | |
| the golden cap (Kuldne nokamüts) | 17 | owned already: 25 € in chips |
| the car Opaal Aster | 1 | owned already, or no room for one more: 750 € in chips, what the shop pays for it |

The golden acorn turns the wheel once more by itself; the acorn a second time is the car. A turn is worth 16.21 € on average when everything is owned. The odds stand on the sign at the wheel's foot (F goes close). The player pulls the wheel round with the mouse or a finger, or presses when the bar is high; the push makes it run longer and never decides (it is said on the sign).

* **Once a day.** `casino_free` has a row for player and day, written in the same transaction as the prize; a second one is refused by the row itself, whatever page, window or clock asks, also after a restart.
* **The prizes.** Chips are booked as `casino-wheel` (`server/economy.mjs`); they are no loss won back for the daily limit. What is no chips stands in `casino_things`: the cap is asked of it whenever somebody wears gear 7 (`server/msg/position.mjs`; who has not won it wears the common cap), a car is handed to `server/autod.mjs` (`give`, by a key, so once) and tried again at the next hello if that failed.
* **As money** ([economy.md](economy.md)): the wheel brings money in, about 16 € a day and player, for coming to the foyer; the same for a rich player as for a poor one. Somebody with two accounts gets two turns; between accounts chips go only at the poker table, within the cashier's 300 € an hour for what was won from others. The machines take out about 5 % of what is staked.
* The wheel is the room's own mesh, turned by `angleAt` from the shared clock, so all see the same; it stands still when nobody turns it. The sign is one draw.

```sh
node --test tests/casino-slots.test.mjs
node dev/casino-slots-sim.mjs [rounds]                          # what comes back, the bonus rounds included; what the wheel gives
node dev/casino-slots-check.mjs [--port 8582] [--shots dir]     # played: every theme and bonus round, phone, controller, the wheel
```

## The VIP floor Süvameri (B2234)

A lift from the gallery goes down to a hall on the bottom of the sea: a tower of water with the bar round it, a shoal of sprats in it and under the ceiling, which is the surface of the sea from below, a stage in a shell of mother-of-pearl, amber over the tables. One roulette table, two of blackjack, one of poker, two machines. The games, the money and the seats are the hall's own code: a table is a line of `places.js` with `vip:true`, and that is all a game knows of the floor.

**Who gets in.** Who has staked `limits.vip.from` (25 000) chips in finished rounds, in the hall and below together (`public/casino-rules.js`, the only place to change it). Won or lost, or what is in the pocket, does not count; poker counts what somebody else has met. The server adds it up in `casino_accounts.staked`; the rounds of the last 30 days were added when the column came (`casino-chips.mjs`, step 3), and the casino was not older than that. Once a VIP one stays one. `node dev/casino-vip-sim.mjs 200` counts how many evenings it takes: an ordinary roulette player 7 with 2000 € of wealth or more, 14 with 400; blackjack 5 to 12, the machines 8 to 17, quiet roulette 20 to 26. By then such a player has lost some 550 to 1600 € in all.

**Stakes** (`limits.vip.bet`, `limits.vip.poker`, `chipsOf`):

| | The hall | Süvameri |
|---|---|---|
| Roulette, on one place | 1 to 200 € | 25 to 500 € |
| Blackjack | 5 to 200 € | 25 to 500 € |
| Machines | 1 to 50 € | 5 to 100 € |
| Poker, blinds and buy-in | 5/10, 100 € | 25/50, 500 € |

**The limit of a day's loss is one and the same for both floors** (200 to 1000 €, one account): what is lost in the hall is missing below. The floor lets one play faster, not longer.

**The friend.** A VIP names one player who is in the casino to the porter by the lift. The friend is let in while the VIP is in the car or below and 25 seconds after, and only watches: a seat is refused. The invitation ends when the VIP has left the casino for a minute.

**The server decides** (`server/casino-vip.mjs`): the lift does not hear others (`liftDesk`), a position below is put back before the lift upstairs (`msg/position.mjs`), the tables below are told only to who may be there, and a seat asks once more. The page makes the floor (`A.dive`, room.js) only for who may go, when a VIP comes to the gallery or a friend is invited.

**The lift** (`vip-lift.js`; the shared one, `kasiino-vip` in `lift-rules.js`). The two floors lie apart in the room: `x,z` of the sea are 100 m behind the hall (`plan.js` `M`, in its own u and v). The car looks the same at both ends, and halfway, with the doors shut, everybody in it is carried over by `vipShift`; behind the round window a long picture goes by, from the shaft through the surface to the sea's bed. Doors of the page whose floor is not made yet stay shut.

| File | What |
|---|---|
| `meri.js` | the style and all shapes of the floor; `shoal`, `swarm`: the sprats that turn |
| `vip-lift.js` | car, doors, the ride |
| `folk-rules.js` `seaFolk` | who is there: staff, a pianist, guests who stay in their places (on a phone the first 11) |
| `dev/casino-vip-check.mjs` | plays it all in the page: keys, two players, a phone, a controller; `--part look` takes pictures, `stall` rides on a page that freezes or whose clock is put right, `voices` listens to the porter and the hostess (B2365), `pocket` walks out from between a table and its chair |
| `tests/casino-vip.test.mjs`, `tests/casino.test.mjs` | the rules; the room's weight, seats and stakes |

Drawn: 11 meshes on a computer with the mirror, 7 on a phone, the car 8 more while it is seen, one for each person. The porter and the hostess speak (B2365) in two voices that nobody else in the house has (`m3`, `w3`; `tools/voice-gen.py` `AGES`), from where they stand, and never both at once. What is heard stands in „…“; the player's name, the sums and the friend's name are told beside it (`lines.js` `vip`).

## Styles

Common to both: grown-ups only, with a guard at the door who checks; made-up names; players' texts in Estonian; machines TÕUKSIRALLI, KULDKILU, VIIMANE TRAMM and LAULUPIDU.

| | A "Kuldne Tamm" | B "Süvameri" |
|---|---|---|
| Idea | a grand hotel of the 1930s | the hall lies on the bottom of the Baltic |
| In the middle | an oak of brass, nine twisted strands growing out of the bar, gilded leaves and lit acorns (crown 16 m wide) | a tower of water 6.4 m high with a living shoal of sprats; 1000 silver ones swirl out of it under the ceiling |
| Walls | walnut boards in brass frames, bottle-green silk upstairs, arched mirrors | standing waves in deep blue, amber light behind the machines, round windows into the sea |
| Ceiling | walnut coffers round a green dome with golden ribs, a line of light | the sea's surface from below |
| Columns | green marble, capitals of oak leaves | lit water with rising bubbles, silver bases |
| Floor | cream marble, a star of green and walnut round the bar, dark red carpets with oak leaves | blue-black stone with rings of pearl, blue carpets with sprats; mirrors strongly |
| Lamps over the tables | cream shades on brass | clusters of glowing amber drops |
| Seats, cloth | dark red leather, green cloth | amber leather, blue cloth |
| Stage | dark red velvet, golden cords | a shell of mother-of-pearl |
| Dealers | white shirt, green waistcoat, golden bow | white shirt, navy waistcoat, amber bow |
| Metal, wood | `0xf0b54a`, `0x55311c` | `0xd5e2ea`, `0x0d2c4a`, amber `0xffa733` |

The hall is A, the VIP floor B.

## Ground plans

Metres; the street door is at the bottom of the drawing (`dev/casino-page.mjs`). Plan 1 is the one the samples show and the recommended one.

**Plan 1, one great hall** (48 × 52 m, two floors)

* Foyer 16 × 12: the wheel of fortune in the middle, the guard, cloakroom and toilets on the left (14 × 12), the cashier on the right (9 × 12) with windows to the foyer and to the hall.
* Hall 32 × 30, 9.4 m high (12 m in the middle). The round bar in the middle (counter r 3.15–3.95 m, 14 stools). Two roulette tables of 6 places, four of blackjack with 5, 14 machines along each side wall under the galleries (the sample has 12). The stage (9.8 m wide, .7 m high) opposite the door. The walk from the door to the bar stays free, 4 m wide.
* Poker room 16.5 × 15 behind the left back door: three tables of 6 (the ring of seats is 2.65 m in radius today).
* Upstairs, 4.7 m over the hall: galleries on both sides with armchairs, reached by the two stairs by the stage (24 steps) and a lift; behind them the private room 44 × 11.6 with one roulette, one blackjack and two poker tables and its own bar.
* Behind: a corridor of the staff on the right side from the vault (9 × 12, next to the cashier) to the kitchen, the changing room and the back door. Kept simple now; it is laid so that a heist can use it later.

**Plan 2, rooms in a row** (48 × 74 m, one floor): foyer 16 × 12, machines 26 × 18 (40), tables 26 × 24 (3 roulettes, 4 blackjacks), club with bar and stage 26 × 20; poker 11 × 24 and the private room 11 × 18 at the sides. Only one room is drawn at a time. The thing in the middle would stand in the room of tables, the bar goes to the club. The samples do not show this plan.

Every room is entered and left by walking through its door (`way()` in `public/room-door.js`).

## Houses

| | Middle | Ground plan | Now | Cars | Plan 1 in the outline |
|---|---|---|---|---|---|
| 1. Corner of Kreutzwaldi and Gonsiori (recommended) | 1961, 500 | 3160 m² | the casino (B2084) and a hotel; before that a night club from the map data | about 10 m between the wall and Kreutzwaldi street: a lay-by has to be made | 96 % |
| 2. The old power station, Põhja puiestee | 919, −664 | 3000 m² | nothing in the hall itself; a museum next door | lawn of 10–15 m on the street side | 86 % |
| 3. Vana-Viru | 1031, 148 | 1040 m² | the poker game until B2070 (marker 1021, 125), a night club, a bar | none | no, the hall alone is as large |

* House 1: the entrance looks north to the crossing. The night club of the map data is left out by `server/geo.mjs`. The poker table of Vana-Viru has moved here (B2070).
* House 2 is drawn as a plain block of flats; it needs a model of its own first (`public/landmark-models.js`).
* The rooms stand apart from the street like the other minigames, so the outline does not bind the inside; it only decides whether the size is believable.

## Budget

Measured on the sample halls of the concept (what is built is in the table above) (RTX 3070, WebGL, 1920 × 1080, every pass drawn and waited for, so the times are for comparing rooms and are not frame times of the game). The times of two runs differ by up to 3 ms.

| | Draw calls | Triangles drawn | Time | Building the room |
|---|---|---|---|---|
| The broker's hall today | 37 | 52 000 | 24 ms | |
| A, full hall, 50 people, mirror | 95 | 848 000 | 30 ms | 0.6 s |
| B, full hall, 50 people, mirror | 99 | 685 000 | 28 ms | 0.45 s |
| A, phone's version (844 × 390, on the same PC) | 64 | 365 000 | 17 ms (broker's hall 14) | 0.55 s |
| B, phone's version (844 × 390) | 69 | 340 000 | 19 ms (broker's hall 14) | 0.45 s |

What the builder keeps to:

* **No real-time lights and no shadows.** The light of the hall is worked out once into the corners' colours; under things lie soft dark spots painted into the floor's picture. People are lit by the usual light of the rooms (`near-light.js`, kind `kodu`).
* **At most 100 draw calls** with 50 people: everything that stands still is 6–8 meshes, each person is one.
* **Triangles:** at most 600 000 on Xbox and PC with the mirror, 200 000 on a phone. The samples are above both, so the builder has to save. These two limits are estimates, not measured on the devices. One piece costs: a roulette table 13 500 (its chips and rails most of all), a blackjack table 2700, a chair 570, a machine 380, a bottle 100; the crown of the oak 86 000, the shoal outside the tower about 50 000. Where to save: chips and rails with fewer sides, bottles and leaves as instances, the mirror only of the large things.
* **The mirror** is the same meshes a second time upside down under a floor that lets 17 % (A) or 34 % (B) through. Not on phones.
* **People:** 50 in the full hall on Xbox and PC, 20 on a phone.
* **Building** in steps of a few milliseconds (as a room of `interiors.js` does) and behind the loading picture, or packed ahead of time. The samples do it in one go of half a second, which is felt as a stop.
* The picture of the tables and machines is one 2048 px canvas, the floor another; on a phone half of that.

Not measured: a real Xbox and a real phone.

## Left for later

* From the wide place the oak hides the sign over the stage.
* The private room of plan 1.
* A lay-by for cars in front of the door: the road's own drawing would have to change.
