# A business of one's own (B2086, B2087)

"Some big bizness where you can manage things." This page is the idea and the ground the later rows build on: four businesses in real places (B2088), property (B2089), big projects (B2090), a submarine yard (B2091). What is here now: the ground, one business, the scooter rental in the Tõuksihall by Põhja puiestee, and the parts every kind of business can use: staff, a good name, equipment and surprises (B2087), proved on the rental.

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

It grows in the scooters, in people who do the parts one is tired of and in equipment; later in other houses.

## People, equipment, surprises (B2087)

A firm that hires nobody goes on as it did, to the cent; a test holds the year of B2086 to that.

**People.** Three look for work, new ones every other day; there is work for two. Each has a face, a made-up name, one thing they are good at and one they are not, both of which are seen in the work: the quick one brings a scooter home in half the time, the scatterbrain always leaves one in town, the owl works at night, the careful one looks the scooters over before they go. They bring the empty ones home by themselves during working hours. The wage falls due on a day with work only and comes from the till only. Beyond a day's fair share of work they are slower, cost overtime and lose heart. Whoever has had enough says so, gives a day's notice and goes, and the firm's name suffers; a good word on the spot, a day off or a bonus keeps them. Nobody walks out while the owner has not heard of it, or while the hall rests.

**Equipment.** Room for two of four, each seen at the hall: big batteries (longer rounds), a cargo bike (two scooters a trip), a workbench (fewer break), a corner to rest (the staff manage more).

**Surprises.** Somebody turns up, about every other day, only while the owner is in the game with their hands free. They wait for six hours. On the spot there are two answers, each good for something else; from the phone there is a middling one; not answering costs nothing.

**A good name** decides how the scooters are treated: a firm people like finds fewer of them broken. It comes back to the middle in some days.

No choice is always right. `node dev/business-year.mjs --choices` sets each beside its rival over months of play, and a test fails when one of the two wins everywhere:

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Who fetches? | one of the staff | there are many rounds | the van | one looks in once a day with few scooters |
| How many people? | two | sixteen scooters run all day | one | there are eight |
| Whom? | the quick one | time is short in the evening | the careful one | the whole day is played |
| Whom? | the one good with their hands | on the cobbles, where much breaks | the quick one | with a few looks a day |
| What wage? | offer less | there is little to do | what they ask | there is much: the underpaid walk out |
| What equipment? | big batteries | the van fetches | the workbench | one fetches oneself |
| What equipment? | the cargo bike | one person, eight scooters | the corner to rest | one person, sixteen |
| What equipment? | big batteries | evenings | the cargo bike | three looks a day, few scooters |
| A surprise? | a good name | there are many rounds to come | the cash | one round a day |

The app says each day in a sentence or two what helped and what cost most.

## Why it is not a second deposit

- Money comes only from rides, and rides end when the batteries are empty. Nobody earns by waiting.
- Untended, it costs: rent, fines for scooters lying about, then a bill for towing them.
- **Away for long:** two days without a word from the owner and the hall shuts, the rent stops. Nothing is caught up when they come back but what one set of batteries gave.
- **Out of money:** the till can owe a small sum and no more. Nothing is ever taken from the owner's own purse. When the debt stands and the hall has shut, one puts in what is missing and opens again; name, sign and scooters are still there.
- Closing brings back a part of the price, always less than was paid.

## Left out, and why

- **The price of a ride** (tried in B2087): a dear ride only empties the batteries more slowly, which is the question of the district once more. By the sums the dear price was right whenever one stayed away for longer than an hour or two, and the cheap one hardly ever: a slider with one right answer. A café, where the customer sees the price before coming in, is the place for it (B2088), with the firm's name as its other side.
- **Orders of goods** (B2087): the rental's only goods are batteries, and buying them when they are cheap has one right answer too. A kitchen with goods that spoil needs it; steel and engines for the yard as well.
- **Telling each of the staff what to do:** they do what lies in front of them. A table of tasks for two people is no decision.
- **A second hall:** other houses come as other businesses (B2088).
- **Scooters shared out over many districts:** a table to fill in, with one right answer. One district at a time is a choice.
- **Something breaks and calls you at any moment:** it would punish whoever is driving a mission. One notice comes, when the batteries are empty, and there are hours to act.
- **One owner for each place:** somebody who stopped playing would keep it for good. Everybody can have their own firm in the same hall; over the gate one sees one's own sign, and on the board the names of others.
- **Dealings between players:** none yet, so no way to move or make money with a friend.

## How it is built

| File | What |
| --- | --- |
| `public/business-rates.js` | every rate of every kind (`scale` changes all sums at once) |
| `public/business-staff.js` | shared: candidates, hours, wage, mood, leaving, and what the owner does about them |
| `public/business-parts.js` | shared: the firm's name, equipment, surprises |
| `public/business-lines.js` | what the staff and the guests say, for the voice recordings too |
| `public/business-rules.js` | the rental: what time does (`settle`), what the owner can do (`acts`), the words |
| `public/business-spots.js` | where the scooters stand in each district |
| `server/business.mjs` | the store: `business` (a row for each owner and kind of business), `business_book` (a line for each kind of a day), `business_done` (marks of messages already counted) |
| `server/msg/business.mjs` | the messages `{firm:{…}}`, and the notice to owners in the game |
| `public/business.js`, `business-hall.js`, `business-people.js` | the app "Äri"; the hall, the rack and the street; the people in both and talking to them |
| `dev/business-year.mjs`, `dev/business-check.mjs` | a year with different owners; the whole thing played in a browser |

Rules to keep:

1. The page only asks. Every sum, place and chance is the server's; what will break is not sent before the round is over.
2. The purse, the till and the book change in one transaction. Each act has a key, kept in the same transaction: a message that comes twice counts once.
3. Time is worked out from the clock when somebody looks, never by a timer, so a restart loses nothing. A new rule of time belongs in `settle` and must end by itself.
4. Profit leaves the till as an earning with the reason `business` and its cap in `earn-rules.js`. The owner's own euros come back without it. They come from the pocket only and up to `rates.put`: a till is neither a cash machine nor a place to hide from robbers.
5. Change a rate and run `node dev/business-year.mjs`: `tests/business.test.mjs` holds the limits for a good, a middling and a careless owner, one who never sleeps and one who only looks for holes.
6. Another kind of business is a new `id` in the same tables with a `settle`, `acts` and `places` of its own. It spreads the acts of the shared parts into its own (`...Staff.acts, ...Parts.acts`), keeps their fields in its `fresh()`, calls `Staff.feel()` and `Parts.forget()` from its time, and for each job `Staff.begin()`, `pull()` and `didOne()`; equipment and surprises that suit it are lines in `kits` and `surprises`; the till, the book, the keys and the names stay as they are.

7. What the owner should decide has to be right only sometimes: a new choice gets a line in `choices` of `dev/business-year.mjs` with a condition for either side.
8. Whoever has no firm sees another's at the hall (`front`): only what a passer-by could see. No sums, moods or plans.

`BUSINESS=off` shuts it for everybody; what is in the tables stays.
