# A business of one's own (B2086)

"Some big bizness where you can manage things." This page is the idea and the ground the later rows build on: staff, stock and prices (B2087), four businesses in real places (B2088), property (B2089), big projects (B2090), a submarine yard (B2091). What is here now: the ground, and one business, the scooter rental in the Tõuksihall by Põhja puiestee.

## What the owner decides

**One question carries it: how long will you be away?** The scooters go to one district at a time. In a lively one the batteries are empty in an hour and many scooters break on the cobbles; in a quiet one they last through the night. A round brings about the same either way, so the lively district is right for somebody who stays in the game and wrong for somebody who goes to bed. What goes on in town, the rain and customers who have had enough of you move the answer about, so yesterday's is not always today's.

Around it stand three small ones, each with something to see:

| Question | One way | The other | What one sees |
| --- | --- | --- | --- |
| Who fetches the empty ones? | Go yourself and change the batteries | The hired van, for money | They lie about in the street; with a new battery they ride home by themselves |
| What about the broken ones? | Mend them properly | Tape: cheap, breaks again soon | On the rack at the hall: whole, taped, on their side |
| What to do with the till? | More scooters | Into your pocket | A longer rack, and a longer round to fetch them |

## Why again tomorrow

A day has room for about three rounds: the city lets each scooter make so many rides a day. Letting out takes half a minute, fetching a few minutes of driving round one district. The app says one thing on top: what needs deciding now, or that nothing does. The book says in one line why the day was good or bad.

It grows in the scooters now; later in people who do the parts one is tired of (B2087), then in other houses.

## Why it is not a second deposit

- Money comes only from rides, and rides end when the batteries are empty. Nobody earns by waiting.
- Untended, it costs: rent, fines for scooters lying about, then a bill for towing them.
- **Away for long:** two days without a word from the owner and the hall shuts, the rent stops. Nothing is caught up when they come back but what one set of batteries gave.
- **Out of money:** the till can owe a small sum and no more. Nothing is ever taken from the owner's own purse. When the debt stands and the hall has shut, one puts in what is missing and opens again; name, sign and scooters are still there.
- Closing brings back a part of the price, always less than was paid.

## Left out, and why

- **Prices, wages, candidates, orders of goods:** B2087. With them now there would be six sliders and no reason for any.
- **Scooters shared out over many districts:** a table to fill in, with one right answer. One district at a time is a choice.
- **Something breaks and calls you at any moment:** it would punish whoever is driving a mission. One notice comes, when the batteries are empty, and there are hours to act.
- **One owner for each place:** somebody who stopped playing would keep it for good. Everybody can have their own firm in the same hall; over the gate one sees one's own sign, and on the board the names of others.
- **Dealings between players:** none yet, so no way to move or make money with a friend.

## How it is built

| File | What |
| --- | --- |
| `public/business-rules.js` | every rate, in `rates` (`scale` changes all sums at once), what time does (`settle`), what the owner can do (`acts`), the words |
| `public/business-spots.js` | where the scooters stand in each district |
| `server/business.mjs` | the store: `business` (a row for each owner and kind of business), `business_book` (a line for each kind of a day), `business_done` (marks of messages already counted) |
| `server/msg/business.mjs` | the messages `{firm:{…}}`, and the notice to owners in the game |
| `public/business.js`, `business-hall.js` | the app "Äri"; the hall, the rack and the street |
| `dev/business-year.mjs`, `dev/business-check.mjs` | a year with different owners; the whole thing played in a browser |

Rules to keep:

1. The page only asks. Every sum, place and chance is the server's; what will break is not sent before the round is over.
2. The purse, the till and the book change in one transaction. Each act has a key, kept in the same transaction: a message that comes twice counts once.
3. Time is worked out from the clock when somebody looks, never by a timer, so a restart loses nothing. A new rule of time belongs in `settle` and must end by itself.
4. Profit leaves the till as an earning with the reason `business` and its cap in `earn-rules.js`. The owner's own euros come back without it. They come from the pocket only and up to `rates.put`: a till is neither a cash machine nor a place to hide from robbers.
5. Change a rate and run `node dev/business-year.mjs`: `tests/business.test.mjs` holds the limits for a good, a middling and a careless owner, one who never sleeps and one who only looks for holes.
6. Another kind of business is a new `id` in the same tables with a `settle`, `acts` and `places` of its own; the till, the book, the keys and the names stay as they are.

`BUSINESS=off` shuts it for everybody; what is in the tables stays.
