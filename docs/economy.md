# The economy: ground rules for everything that touches money

Every new thing in the game that pays, costs, wears out or can be traded follows these rules, like every window follows [the UI rules](ui.md). The aim: money is worth something, because it takes effort to get and there are always good reasons to spend it. Being very rich is fine; getting there without any effort is not.

## Rules

1. **Effort or risk first.** Large money comes from playing, deciding or risking a loss. Waiting alone brings little, however much one has.
2. **No ceilings where a risk or an effort can do the job.** Rather than capping a sum, make the way to more of it demand something. The hourly caps in `public/earn-rules.js` stay as a fuse against mistakes and cheating.
3. **Harder pays better.** A long, dangerous or difficult thing pays more an hour than a simple one done again and again. A story or a mission is priced by the time it takes, worked out and not guessed ([money.md](money.md), "Long stories and missions").
4. **Beginners start from the bottom.** No special pay for new players: the first poor flat is a prize because it was earned. It must still be within reach in a reasonable time.
5. **Money also leaves.** Whatever is worth owning costs something to keep: upkeep, repairs, taxes, fees. A beginner hardly notices them, a rich player does. They never pile up into a debt while a player is away.
6. **Things wear out, and are lost only by one's own risk.** What can be lost is written down before the player takes the risk.
7. **Players need each other.** Where a business needs goods, other players can supply them. The city always buys and sells too, at a worse price, so that nothing stands still when few are playing.
8. **No free circles.** Buying and selling back, cancelling, closing and reopening, or using a second account never brings a profit.
9. **What was earned stays.** Changes take no money away, running deposits and contracts end on their old terms, and worse terms are announced in the game 7 days ahead.
10. **The server decides.** Every euro goes through `server/money.mjs` with its own reason, in one transaction. Money and goods neither vanish nor appear when a connection breaks or the server restarts.
11. **Game money only.** It is never sold for real money.

## Before a new source or cost of money is released

Answer these on the board row:

- Does it bring money in, take it out, or move it between players? What is its reason in the money log?
- What does it bring in an hour of play, and what in a day without playing? How does that compare with what is there?
- What does the player have to do, decide or risk for it?
- What does somebody with €1 000 000 get from it? And somebody with two accounts?
- What does it make players buy, use up or need from each other?

Measure with a small simulation, not by feeling. The player sees costs and risks in plain words before paying, but the game never ranks jobs by what they bring ([jobs](jobs.md)).

## What is being built

The rules above already hold. The machinery comes step by step. Built: a ledger of where money comes from and where it goes, a weekly page in the game's newspaper, the scale of what a source may bring, the interest that falls as the money grows, a test that weighs everything that comes in while one waits, and what owning things costs with the wear of what is not kept ([money.md](money.md)). To come: pay that falls where everybody works and rises where nobody does, and a market for goods between players' businesses. The rows are on the board.
