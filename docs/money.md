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
| accounts, terms, loans | yes | what the bank adds or takes: `interest`, `bank-fee`, `loan-cost`, `risk-won`, `risk-lost` |
| `table`: chips, bags | yes | what a game adds or takes: `casino-won`, `casino-lost`, `poker`, `bag-lost` |
| `market`: shares, orders, bonds, coins | no: what they are worth is the market's | `shares`, `order`, `fund`, `bond`, `ipo`, `coin` |
| `till`: a firm's own | no: it pays rent and wages by itself | `till-put`, `till-back`, `guest`; the profit comes in as `business` |
| `project`: a big project with others (B2090) | no: it is being built | `project-put`, `project-back`; what it earned comes in as `project` |
| `goods`: smuggled goods (B2324) | no: they may be lost on the way | `goods-put`, `goods-back`; the gain of a sale comes in as `salakaup` |
| `kaubad`: the market of goods (B2255, [market.md](market.md)) | no: goods, wishes' money and the box | `kaup-put`, `kaup-back`, `kaubamuuk` (paid by another player); what the city pays comes in as `kaup` |
| `post`: an envelope not opened yet | no | `envelope` |

`money_day` keeps the sums of each day (Tallinn) and reason for good, with no player in them. `money_part` knows who had a part in the running week's sums, only until that week's page is written. `books.totals(from,to)` adds up days, `books.audit()` compares the books with the purses. A server from before the ledger reads the same file; what it writes meanwhile is booked as `unseen` when the ledger is back.

A page of the game may say any reason, so only a known one with the right sign counts; the rest is `game` (in) or `spent` (out). An unknown reason in the server's own code is booked as `unsorted` with the log line `money-reason`, and fails the test.

**The makers' warning:** when a source has brought €5000 or more today, and three times its usual day of the last week, the server's log says `money-jump` with the reason and the sums, once a day for each (`jump` in the same file). A source without a past says so from €20 000.

## What somebody is worth

B2227; `server/net-worth.mjs` is the one place that adds it up, and the list of the rich (Kuldkajakas, `server/rich.mjs`) is made of it. Every store has a `worth()` that says what the game would pay back now by the same rule as its sale; there is no second price list, and asking changes nothing. A new thing that can be sold back needs a `worth()` in its store, a line there and a test in `tests/rich.test.mjs`.

Counted: pocket and chips, the account, deposits (a risk deposit at its stake), shares with their dividends, coins, the fund and bonds, homes without furniture, furniture, rents in the till, vehicles, firms as if closed, projects and deals, what one has on the market of goods at the city's price; less the loan. Not counted, as nobody buys it back: garages, plots, weapons, clothes, goods in the boot, a gang's till.

A round begins every five minutes and takes a few milliseconds at a time. A new issue begins with the first round of a day; the place and the sum of the last one stay beside the new. `node dev/rich-check.mjs` shows it on a real server, with a restart.

## What money earns while it waits

B2247; the numbers stand in `public/interest-rules.js`, the account's rules in `public/bank-rules.js`.

**One table for all.** The account and the deposits of one player, in whatever bank, fill the same steps from the first one up, and each step has its own interest a day. There is no most.

| Money | % a day at the full table |
|---|---|
| up to €2000 | 1 |
| to €10 000 | 0.5 |
| to €100 000 | 0.2 |
| to €1 million | 0.03 |
| to €10 million | 0.01 |
| more | 0.001 |

A deposit of 24 hours gives the full table, one of 6 hours 0.7 of it, one of 1 hour 0.5 and the account 0.4. Tuuleveski Krediit pays all of that, Kalevipoja Pank 0.8 and Vana Toomase Hoius 0.6; their fees go the other way. A deposit fills the lowest free steps when it is made, and its interest is fixed then; the account gets what is left. A step's place is used once, so the order and the number of the deposits make no difference. Broken off, a deposit gives the stake alone. Cents are kept in the account's fraction (`frac`). The account's own interest counts for a day after the last look at most.

**The risk deposit** (`risks`) lasts a day and cannot be broken off:

| | Goes badly | Then lost | On average brings |
|---|---|---|---|
| Ettevaatlik | 10 in 100 | 5 % | 1.25 times the safe interest of the same money |
| Julge | 30 in 100 | 20 % | 1.5 times |

The page says the chance, the sum lost, the sum won and the average before it asks, and again on the sheet that confirms. The server draws the end when the deposit is made (`bad` in its own record) and sends it to nobody; the page asks after the end. What it wins is booked as `risk-won` and is not taxed, because what it loses (`risk-lost`) is not taken off the tax either.

**Dividends** are waiting too: `rate` in `public/firms.js`, % of the value a day, 0.06–0.3. All the shares that one may hold, in every firm, bring together about what the bank would pay for the same money.

**New terms are told a week ahead.** `money_notice` keeps when they were told and when they begin: written once by the first server that has them, so a restart or a second server changes nothing. The date goes to every page with the account (`from`), which shows it in Pank and in the Börs, says it once by itself, and the paper writes about it. Interest and dividends are counted up to that moment on the old terms (`before` in bank-rules.js, `was` in firms.js) and after it on the new ones. A deposit ends on the terms it was made on. **Shares whose dividend falls are sold without the fee during that week**, as many as the player held when it was told (`invest_free` in server/invest.mjs, written once): every sale takes from that number and nothing adds to it, so shares bought later pay as always. Other terms have a line of their own in the same table (`noticeOf` in server/money.mjs): `passive` (B2248) is for insured shops and friends in the Riigikogu. `BANK_NOTICE_DAYS=0` starts a test server on the new terms. When no deposit from before is running, `before`, `was` and the tests of the old terms can go.

**Insured shops** (B2248, `public/insure-rules.js`): the dearest shop pays its whole premium, each next one 0.7 of the place before it; a street held whole adds a fifth. For four city days after a visit a shop pays for sure, then the owner may stop, each day with a chance of 5 in 100, until the player comes in person. The app tells all of it before, tells the stop at once and marks the shop on the map; the others pay on and the contract stays.

**Friends in the Riigikogu** (B2248, `public/friends-rules.js`): a friend thanks for a vote only when the bill ends his way. The house and what each side would bring are shown before the vote, the members who are still open are drawn when the city day ends.

**A coin's advert** (B2248, `coin.pump.share`): the buyers it brings pay 0.9 of its price into the coin's pool. What is more comes from other players. The page tells the sum before one pays; an advert that was running already ends on what it was bought for.

## What owning costs

B2254; the numbers stand in `public/costs-rules.js`, the store is `server/costs.mjs`, the phone's page is Kulud (`public/costs.js`).

A thing costs a share of its own price for every day of the city (45 minutes) its owner has really played: a home 0.015 %, a car 0.015 %, a helicopter, a boat or a yacht 0.002 %. By the thing and never by how much one has, so ten things on one account cost what they cost on ten. The bill comes when a day is full, from the account first and then from the pocket, in one transaction with the count of the time. Whoever is away, or stands still for three minutes, pays nothing.

- The last €200 stay (`keep`, the same as the tax's) and money that is borrowed from the bank is not counted as one's own. What cannot be taken is **forgotten, never owed**.
- A vehicle that could not be paid for wears: a day without care makes its repair 1.5 times dearer than the care was, up to wear 1 of 3. The car is then slower and the helicopter or the yacht waits for its repair. Nothing is lost. What costs less than €2 a day is let off. A home only skips its bill.
- **What its owner does to a car stays on it** (until B2254 it came back whole, free, when it was called again). What a thief does is not the owner's bill. A repair by phone: 0.5 % of the price, at most €20, and 0.1 % of the price for each level of wear. The workshop of another player is the cheaper way for a dearer car. A wreck is repaired beside it for the same price, or brought by the phone for the old 4 %.
- A home with a tenant costs its owner nothing. A garage and the lorry of the long hauls are not counted: the lorry has costs of its own.
- **Left out because it is there already:** a tax on a firm's profit and on a sale. e-Laks counts both as earnings (`business`, `car-sell`, `home-sale`), firms pay rent and wages from their tills, and a sale loses its fee or half the price. A second one would take twice.
- It begins 7 days after the first server that has it (`costs` in `money_notice`), for old and new things at once. Until then nothing is taken and no wear is kept; the phone and the paper tell the date, and the price lists tell the cost.

`node dev/costs-sim.mjs` plays 30 days with the prices and the pay of the game's own rules:

| | Algaja | Keskmine | Väga rikas |
|---|---:|---:|---:|
| hours a day | 1 | 1.5 | 2 |
| city days played | 40 | 60 | 80 |
| price of the things, € | 1000 | 27 700 | 1 572 400 |
| income, € | 4650 | 16 147 | 44 250 |
| homes, € | 1 | 21 | 2521 |
| care of vehicles, € | 4 | 190 | 4376 |
| repairs, € | 78 | 880 | 2262 |
| all costs, € | 83 | 1091 | 9159 |
| of the income | 1.8 % | 6.8 % | 20.7 % |
| an hour of play, € | 2.8 | 24.2 | 152.7 |
| the tax beside it, € | 24 | 828 | 4395 |
| costs and tax of the income | 2.3 % | 11.9 % | 30.6 % |

The income is counted low: plain jobs, firms kept by phone or once an evening, no missions and no shares. A car hits something hard once in a city day and is repaired by the phone when it has become a quarter slower. `tests/costs.test.mjs` holds the beginner under 5 %. `node dev/costs-check.mjs` plays the phone's page in a real browser.

## Long stories and missions

B2249; the numbers stand in `public/tale-rules.js`, the server's part in `server/tales.mjs`.

- **The price follows the time.** About €10 for each minute of play the first time, half of that again, three paid repeats in 20 hours. A story far out of the city adds ten minutes for the way the first time. Nothing pays less than it did before.
- **The time is worked out, not guessed.** `dev/tale-times.mjs` walks and drives each way at an ordinary pace, without the talk or a wrong turn: the shortest an honest player needs. People read, search and get lost, so the first time is priced at twice that time and a repeat at 1.3 times. `tests/tales.test.mjs` fails when a way or a timer changes and the price does not.
- **The server decides.** A story tells when it begins, is given up and ends. The server sees by its own copy of the player that the run went by its places in their order and took at least the shortest time there is, and pays under the reason `tale`, once for each run: told again, by a second tab or after a lost connection, it gives the same answer and no more money. A run is on disk, so it outlives a restart. When the limit of the hour is full, the pay waits.
- **Everybody hears the same number:** the map, the phone's book and who gives the job take it from the rules, and the end says what the next time brings.
- **Missions** are paid by their own engine under the same rule (`payFor` in `public/mission-rules.js`), €12–15 a minute for a new one, at most €600. A region's story brings the same once more when the whole of it is done, once to a player ([series.md](series.md)). Who was not there for a step has no part in it.
- A small job inside a story (a job for Andres or Pearu) keeps its own pay.

A new long story: a row in `tales` with its places, its way in `dev/tale-times.mjs`, and `begin`, `quit` and `end` of `public/tales.js` in the story.

## Deals of the bank

B2317; `public/deal-rules.js` (firms, people, terms, sums, hitches), `server/deals.mjs`, `public/deals.js` in the city, `public/deal-page.js` in Pank.

- **What it is.** One picks one of the day's three firms in Pank, goes to its owner, agrees the terms, puts 200 to 5000 euros in, solves one hitch and comes back to hear how it went. Each firm once a day.
- **Said beforehand.** What a good end adds, what a bad one takes and how often it goes badly stand on the row and in the question before the money goes in. More than that cannot be lost.
- **Playing well counts.** In each hitch two things can be done well. Each lowers the chance of a bad end, and the new chance is told at once. The server draws the luck when the money goes in and never tells it; a restart, a second tab or a new try draws nothing again.
- **The pay follows the time**, worked out by `dev/tale-times.mjs`. More capital raises the pay and the loss slowly, up to 1.8 times.
- **The money.** `deal-put` and `deal-back` move the capital out of the account and back; `deal` is the pay, `deal-lost` the loss, `deal-fee` the bank's fee when a deal is given up or its three days are over. Then the capital comes back by itself, whether the player is there or not.
- **A new firm:** its people in `people`, an entry in `firms`, its numbers in `make`, its steps in `whom`, `talk` and `answer`, its way in `dev/tale-times.mjs`; then `node tools/voice-lines.mjs --add folk`. `node dev/deals-check.mjs --url …` plays all of them in the page.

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
| waiting | comes while one is away | up to 700 a real day from one source, 5 % of the capital a day; all that comes to somebody who never looks, together: up to 1600, two hours of play that takes a hand or a head |
| a firm, homes to let | needs looking after and can lose money | up to 700 a real day |

"Too much" is judged by the clock (a treat that comes seldom may pay well by the minute), "too little" by the time played. Ten per cent either way is let through.

## A new source or cost of money

1. Answer the questions of [economy.md](economy.md) on the board row.
2. Move the money through `server/money.mjs` with a reason of its own: `earn` for pay, `adjust` or `fee` for a price; money given back goes under the reason it was paid for. Give the reason its kind in `server/economy.mjs`, and an earning its caps in `public/earn-rules.js`.
3. Work out from the rules what it brings an hour of play and a day of waiting, put it on the row and hold it to the scale. When it is off, change the pay.
4. `node --test tests/economy.test.mjs tests/passive-scale.test.mjs`. The second knows every reason money comes in under as played or waiting: a new one fails until it stands in one of the two, and one that waits needs its day worked out there from its own rules and must fit the scale.
