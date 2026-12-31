# Poker at home (B2184)

*Pokkerilaud* is a piece of furniture with six chairs, bought in the shop at home and put where 2.6 × 2 m is free, in luxury homes too. E at it opens the start: how long the evening lasts, how many neighbours sit down, at once or with friends. Everybody gets 1000 counters. They are worth nothing: no chips of the casino, no euros, nothing goes from one player to another, and in the end they go back into the box. Only a lifetime count of evenings won is kept, and only the player sees it.

## The files

| File | What |
| --- | --- |
| `public/home-poker/rules.js` | the evening: seats, blinds that rise, who is out, who has won, what each may see. Pure |
| `public/home-poker/folk.js` | the five neighbours: how each plays, what each says |
| `public/home-poker/art.js` | table and chairs, the places on them, the cards in the hands |
| `public/home-poker/play.js` | what lies on the table, the figures, one's own seat, keys, camera |
| `server/home-tables.mjs` | the games at the tables of all homes, billiards too: who sits, lost connections, who is told |
| `server/home-poker.mjs` | this game on that base, the count of evenings won |

The hands themselves are dealt and played by the casino's `plugins/kasiino/pokker/rules.js` as it is; its panel (`pokker/panel.js`), its cards and its chips are drawn here too. A table elsewhere gives the panel its own words (the comment over `render`). The casino's table (`server/casino-poker.mjs`) knows nothing of this one.

## An evening

`lobby` (the host chooses the length and the neighbours, friends sit down, a person goes before a neighbour) → `play` → `over` (the host opens the next lobby). Who is out of counters stays in the chair and looks on; who comes late looks on and sits down for the next evening. When no person is in it any more, the neighbour who leads has won.

The casino's rules know one size of blinds, 5 and 10. So a hand is played in units of `k` counters, and as the blinds rise (`units`, each for `lengths[…].step` ms) so does `k`. Between hands `change` turns the stacks into whole new units: the total stays, and nobody is put out by it. `view` tells the page everything in counters, `can` what the player may do; a raise comes back in counters.

With eight big blinds or fewer a neighbour goes all in or folds before the first three cards. That and the rising blinds end an evening: 200 of them, with one to four people and up to five neighbours, end near 15 and 30 minutes (`EVENINGS=200 node --test tests/home-poker.test.mjs`).

## What a page gets

`view(t, key)` is made for each page by itself: the board so far, one's own two cards, and at the end the hands that were shown; every other card is `??`. The tests go through every view of whole evenings, `dev/home-poker-check.mjs` through every message two pages get.

## The seats

One evening for each table, by home (`p.home`) and the thing's key, at most two in a home, in memory: a restart ends them, and nothing is lost by it. A lost connection holds the seat for 30 s while the clock of the turns (20 s) goes on; if it is the host's, the visitors stay meanwhile (`server/msg/homelock.mjs`). Out of the door is up from the table: the hand is folded, and what is in the pot stays there. Three turns in a row without a move are up from the table too. An evening counts as won only when it was played to its end, not when the others went, and only after more than two hands.

- New table in the database: `home_poker(who, won)`.
- A home without company on the server (viewing one, say) keeps its evening in the page, with the neighbours only.

## Voices

The lines are spoken in the five voices of the game (`voiced` in `folk.js`, `tools/voice-lines.mjs --add folk`). A new line needs a clip; without one it is only shown.

## Checks

`node --test tests/home-poker.test.mjs`; `node dev/home-poker-check.mjs [--only pad,touch,pair]`, about a minute a part, with a server of its own.
