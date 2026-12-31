# Billiards at home (B2184)

*Piljardilaud* is a piece of furniture like any other: bought in the shop at home (`plugins/home/items.js`, `prices.js`), put where it fits, in luxury homes too. E at it opens the start: practise alone, play against the computer at three strengths, or open the table for friends (two to four, two sides). Nothing is staked and nothing is paid; only a lifetime count of wins is kept, against people and against the computer apart, and only the player sees it.

## The files

| File | What |
| --- | --- |
| `public/billiards/sim.js` | how the balls roll: pure numbers |
| `public/billiards/rules.js` | the game: seats, turns, what a shot means, the clock. Pure |
| `public/billiards/npc.js` | how the computer chooses and hits |
| `public/billiards/art.js` | table, balls, cues, the aiming line |
| `public/billiards/play.js` | one's own play: aim, keys, camera, figures |
| `public/billiards/panel.js`, `sound.js` | the parts on the screen; what one hears |
| `server/home-tables.mjs`, `server/billiards.mjs` | the games at the tables of all homes (poker's too, [home-poker.md](home-poker.md)); billiards and its count of wins |

`plugins/home/use.js` makes one `billiards()` for a home and asks it for the prompt, each picture, the view and the poses.

## Everybody sees the same balls

A shot is four whole numbers: `a` the way (thousandths of a degree), `p` the strength (1–100), `x`, `y` where the white ball is hit (hundredths of its radius, at most 50 from the middle). The page sends only those. The server works the whole shot out at once (about 1 ms), keeps where the balls end as whole numbers of 0.01 mm, and sends the places before, the shot, the server's time at which the cue hits (0.42 s later, for the stroke) and the places after. Each page works the same shot out, as far as the clock has come, and shows it. Whoever comes in the middle, or was away, is at the right moment at once.

That needs the same arithmetic everywhere. `sim.js` has a fixed step of 1/1024 s and uses only `+ - * /` and `Math.sqrt`, which every browser rounds alike to the last bit; `Math.sin`, `hypot` and `pow` are not, so the way of a shot has its own series and a test keeps the others out. `dev/billiards-proof.mjs` makes one number of 400 shots; `npm test` checks it in Node and `dev/billiards-check.mjs --only same` in Chrome and Firefox. Change anything in `sim.js` and that number changes: write the new one there after both browsers agree. When a page ends elsewhere than the server all the same, it takes the server's places (`felt.off` counts those).

In the simulation a ball slides until its spin suits its speed and then rolls, so a ball hit low comes back and one hit high runs on. Balls are pushed back to the moment they touched before the blow is worked out. A cushion takes some speed and most of the roll, and side spin bends the way off it.

## The rules

The player reads them at the start and with Q (`rules.js` `text`). Whole and striped, the black last; the first ball down decides the kinds; a ball of one's own down: play on. A foul (white down, no ball touched, another's or the black touched first, time out) lets the opponent put the white ball anywhere. The black too early or with the white loses; from the break it is put back. There is no rule about cushions and no pocket is called.

A turn has 60 s. Who twice running does nothing gets up. When a side is empty the game is over. The states are `lobby` → `aim` ⇄ `roll` → `over`.

## The server

One game for each table, by home (`p.home`) and by the thing's key (`use-rules.js` `keyOf`), at most four in a home, in memory. A restart of the server ends the games; nothing is lost with them. The messages are at the top of `server/home-tables.mjs`. Pages get the seats by connection number and name, never by account.

- **Lost connection**: the seat waits 30 s; the page that comes back names its old connections and has the seat at once.
- **Out of the door, put out, or the owner gone**: up from the table at once. For who stays that is no counted win, so locking the door wins nothing.
- **The table is sold or moved**: its game is over.
- **A win** by leaving counts only after more than three shots.
- New table in the database: `billiards(who, wins, npc)`.

In a home without company on the server the page keeps the game itself with the same `rules.js`.

## Another place for a table

`server/home-tables.mjs` knows only a place's name and a key, so a table in a bar needs: a name for the place in `p.home`'s stead, the key accepted in `ask()`, and `billiards()` of `play.js` made by that room with `w`, `room()`, `layout()`.

## Speed

A table with nobody at it is part of the home's one mesh; its balls, their shadows and the cues are three draws and nothing about them is worked out. While one plays there are the aiming line and the computer's figure besides. The corners of the balls are written again only while balls move.

## Checks

`node --test tests/billiards.test.mjs`; `node dev/billiards-check.mjs [--only same,npc,pair]`, about a minute a part, with a server of its own.
