# Money: the ledger, the weekly page and the scale

The rules for everything that touches money are in [economy.md](economy.md). This page is about the tools that keep them true: the ledger counts what happens (B2252), the scale says what a thing may bring (B2096).

## The ledger

`server/economy.mjs`, over the purse (`server/money.mjs`). Every euro is booked with its reason in the transaction that moves it, and every reason has one kind in `reasons`:

| Kind | What it does | Examples |
|---|---|---|
| `in` | comes into the players' money | pay, interest, a dividend, a sale to the city |
| `out` | leaves it | prices, fees, fines, what the casino wins |
| `move` | changes its place only | a robbery, a gang's till; with `store`: shares, chips, a firm's till, an envelope |

**The players' money** is what is in pockets and accounts, in running terms and on the game tables (chips), less what is owed on loans. At any moment the start, plus everything in, less everything out, plus the moves to and from the stores outside it, is the money there is; `tests/economy.test.mjs` holds it to that over thousands of random steps with restarts and messages sent twice. Interest and the cost of a loan come by themselves and are booked with the next change of the record.

| Store | Counted in the players' money? | Its reasons |
|---|---|---|
| accounts, terms, loans | yes | what the bank adds or takes: `interest`, `bank-fee`, `loan-cost` |
| `table`: chips, bags | yes | what a game adds or takes: `casino-won`, `casino-lost`, `poker`, `bag-lost` |
| `market`: shares, orders, bonds, coins | no: what they are worth is the market's | `shares`, `order`, `fund`, `bond`, `ipo`, `coin` |
| `till`: a firm's own | no: it pays rent and wages by itself | `till-put`, `till-back`, `guest`; the profit comes in as `business` |
| `project`: a big project with others (B2090) | no: it is being built | `project-put`, `project-back`; what it earned comes in as `project` |
| `post`: an envelope not opened yet | no | `envelope` |

`money_day` keeps the sums of each day (Tallinn) and reason for good, with no player in them. `money_part` knows who had a part in the running week's sums, only until that week's page is written. `books.totals(from,to)` adds up days, `books.audit()` compares the books with the purses. A server from before the ledger reads the same file; what it writes meanwhile is booked as `unseen` when the ledger is back.

A page of the game may say any reason, so only a known one with the right sign counts; the rest is `game` (in) or `spent` (out). An unknown reason in the server's own code is booked as `unsorted` with the log line `money-reason`, and fails the test.

**The makers' warning:** when a source has brought €5000 or more today, and three times its usual day of the last week, the server's log says `money-jump` with the reason and the sums, once a day for each (`jump` in the same file). A source without a past says so from €20 000.

## Majandusleht

The second page of the phone's Uudised (`public/news-money.js`), written once a week by `server/economy-page.mjs`: what came in and went out, what got dearer and cheaper, which work many do and which few. **Nobody can be read out of it**, however few play:

- A sum is printed only when at least five people had a part in it and no part is so large that another could work it out; otherwise the page says that the sums are not printed.
- Money that is no one purse's (a game table, a gang's till) and newcomers of that week count against printing, not for it.
- A printed sum has one digit that says something.
- Work is named without numbers and in the order of the alphabet, never by pay ([jobs.md](jobs.md)). What few did stands beside what nobody did, without a word about which is which.
- Prices are the city's own list, without what one player's selling does to them.

A new kind of work gets its words in `work` in `server/economy.mjs`, a new price its line in `priceList`.

## The scale

What a source may bring, in euros:

| Kind | What it is | Range |
|---|---|---|
| `easy` | the same simple thing again | up to 300 an hour |
| `skill` | needs a hand, a way or a head for it | 100–800 an hour |
| `hard` | long, dangerous, or a mission | 300–1100 an hour |
| `gift` | once a day or once ever, or another player's money | not measured |
| waiting | comes while one is away | up to 700 a real day from one source, 5 % of the capital a day |
| a firm, homes to let | needs looking after and can lose money | up to 700 a real day |

"Too much" is judged by the clock (a treat that comes seldom may pay well by the minute), "too little" by the time played. Ten per cent either way is let through.

## A new source or cost of money

1. Answer the questions of [economy.md](economy.md) on the board row.
2. Move the money through `server/money.mjs` with a reason of its own: `earn` for pay, `adjust` or `fee` for a price; money given back goes under the reason it was paid for. Give the reason its kind in `server/economy.mjs`, and an earning its caps in `public/earn-rules.js`.
3. Work out from the rules what it brings an hour of play and a day of waiting, put it on the row and hold it to the scale. When it is off, change the pay.
4. `node --test tests/economy.test.mjs`.
