# The market of goods (Kaubaturg)

B2255. What players gather, players' businesses can use, and they buy it from each other; the city always buys and sells too, at a worse price. It is in the phone's app Äri, and a business's own window says where its goods are cheaper just now. The smugglers' markets (B2324) are something else: other goods, another store, no way from one to the other.

| What | Where |
|---|---|
| Prices, limits, fee, what a firm saves; pure | `public/market-goods-rules.js` |
| Goods, orders, box, news; one transaction with the purse | `server/goods.mjs` |
| Messages `{kaup:{…}}` | `server/msg/goods.mjs` |
| The page and the card in a firm's window | `public/goods.js` |
| A month with 1, 5 and 30 players | `dev/goods-sim.mjs` |
| Played by two in the page | `dev/goods-check.mjs` |

## Which goods, and why these

Only goods that the server knows at both ends: it sees them come and a business really uses them.

| Good | Unit | Comes from | Used by | What it does there | `quick` |
|---|---|---|---|---|---|
| `kala` fish | a portion, €1 of catch | fishing: the server draws the fish and its worth | the café | one portion makes one sandwich €1.50 cheaper (of 2.20) | €1 |
| `aed` vegetables | a box, €2 of produce | Lapitalu: the server's own count of the harvest | the café | half a box makes one soup €1.50 cheaper (of 2.80) | €2 |
| `osa` used car parts | €3 of a part | Kapajev's box | the workshop | goes against the price of a used part, €4.50 each | €3 |
| `raud` scrap metal | a kilo | the waste firm's heap | the submarine yard | goes against the price of Vanaraua-Villu's plates, €0.66 each | €0.44 |

- **Nobody is worse off.** Fish and parts are sold at once as before until the player turns on "Jäta endale". A business without a stock buys from the city by itself at the old price; no act of the owner is needed.
- **Kept instead of paid.** A kept fish or part uses up the same hourly limit as its pay would have (`money.allow`), and what does not fit in the store is paid as before. Kapajev's pay is still the page's word, as it was before; the server adds that the player stands by the box and the same limit. That is as sure as the pay was, not surer.
- **Left out.** The bar uses drinks that nobody makes. New parts for the workshop's shelf and engines for the yard have no maker. Paper and bottles of the waste firm have no user. Milk, eggs and wool have none that would fit without a new dish. A new good is one row in `goods`, one in `firms[…].takes`, and its use in that firm's rules.

## The prices

All of them are parts of `quick`: what the finder gets for a unit without the market.

| Who | Part of `quick` | Fish |
|---|---|---|
| The city buys | 0.70–1.00, now in the middle 0.85 | €0.70–1.00 |
| Players among themselves | 1.10–1.45 | €1.10–1.45 |
| The city sells | 1.50–2.20, in the middle 1.85 | €1.50–2.20 |
| What a unit saves a business | 1.50 | €1.50 |

- **Round by way of the city always loses:** the dearest it buys is a third below the cheapest it sells.
- **Another player is always better, for both.** The fee is 5 % of a sale, from the seller; the cheapest offer less the fee (1.045) is still above the city's best (1.00).
- **The city's goods never make a business cheaper to run,** only a player's do: the city sells for no less than a unit saves.
- **It cannot be bought empty.** Each unit traded with the city moves its price a little (`scale`: the units from the middle to the edge), up to the limit and no further; half of a push is forgotten in a day. A lot costs the same in one go and in parts.
- **A second account of one's own** has nobody to sell to but the same people: each trade between them loses the fee, so both together get less than the city pays for the goods. `tests/goods.test.mjs` tries all prices.

## Orders

- An offer puts the goods aside, a wish puts the money aside. An order lasts three days, a player may have eight. What is left comes back exactly.
- Orders that cross are met at once at the price of the one that waited. Nobody meets their own.
- An order belongs to the player's own store and purse or to one of their firms: then the till pays and the firm's stock is filled. When the firm has been closed or is full, the goods and the money go to its owner.
- The purse has whole euros, the market cents. The rest waits in the market's box and is paid when it makes a euro. What the hourly limits hold back waits there too: `kaup` €150, `kaup-muuk` €600 an hour. Nothing is lost.
- Every act carries the page's own mark, kept with it in the same write, so one that comes twice counts once. The sum the page showed goes with it; when the price has moved, nothing is taken and the new sum is told.
- The other one is told at once, or by news when they come back.

`kaup_sum` keeps what came and went for good (goods made and used, the city's money, fees), so the fuzz test counts everything to the unit: thousands of random acts of five players with twenty firms, messages sent twice, restarts and a firm closed in the middle.

## A month of it

`node dev/goods-sim.mjs`: 30 days, the mean of three runs. Everybody gathers one good for about an hour a day and has one business that uses one. **Careful** keeps only what somebody may want and sells the rest at once as today; **keeps all** leaves the switch on all the time, and what is over goes to the city.

| Players | How | Today, € a day each | With the market | Change | Sold to players | Businesses supplied by players | Fees | City pays | City's price push |
|---|---|---|---|---|---|---|---|---|---|
| 1 | careful | 94.6 | 101.4 | +7 % | 0 % | 97 % | 0 | 7.3 | -0.3 … 0 |
| 5 | careful | 72 | 79.3 | +10 % | 96 % | 81 % | 1.1 | 1.6 | -0.46 … 0 |
| 30 | careful | 66.4 | 73.5 | +11 % | 95 % | 79 % | 1.1 | 1.2 | -1 … 0 |
| 1 | keeps all | 94.6 | 81.3 | -14 % | 0 % | 97 % | 0 | 54.5 | -1 … 0 |
| 5 | keeps all | 71.2 | 64.1 | -10 % | 33 % | 79 % | 1.1 | 36.9 | -1 … 0 |
| 30 | keeps all | 66.3 | 60 | -10 % | 42 % | 78 % | 1 | 30.8 | -1 … 0 |

- The market adds €7 a day to somebody who plays an hour: far from a source of its own on the scale of [money.md](money.md).
- Players gather several times more than the businesses use. Whoever keeps everything gets less than by selling at once, and the page says so beside the switch.
- With one player nobody else is there: they supply their own business, and the city takes the rest.
- The hours of gathering and the use of the workshop and the yard are assumptions of the simulation (`gather`, `use`), not measured from players.
