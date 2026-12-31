# A business of one's own (B2086, B2087, B2088, B2089, B2090, B2091, B2106, B2108, B2115, B2213, B2232)

"Some big bizness where you can manage things." This page is the idea and the ground the later rows build on: four businesses in real places (B2088), property (B2089), big projects (B2090), a submarine yard (B2091). What is here now: the ground, homes to let (B2089), two big projects with others (B2090), and five businesses, the scooter rental in the Tõuksihall by Põhja puiestee, the submarine yard at Noblessner, the café in Vana-Kalamaja the bar in Kesk-Ameerika and the car workshop in Kopli, and the parts every kind of business can use: staff, a good name, equipment and surprises (B2087), proved on the rental.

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

## The submarine yard (B2091)

One great thing instead of many small rounds: a ship takes four to seven real days, and each look at it shows something new. **The question that carries it: how much of a hurry is this ship worth?** What is done badly is not seen before the trial, where the whole quay sees it.

The order is hull, engine, fitting out, launch, trial, hand-over. Each stage waits for the owner's look, but the hours are the people's: whoever looks in twice a day has a ship too, only later. A pressure test before the launch finds most leaks and takes three hours. After the trial one may hand the ship over as it is, for less, or have it lifted out and mended, if the time allows. Lateness is fined by the day from the till, for six days at most.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Which order? | the scientists | one is slow and careful | the travel agency | one is quick |
| Which order? | the millionaire | there is time for a dear ship | the travel agency | three people hurry |
| Which pace? | a hurry | time is money, few mind a leak | with care | nothing gets tested |
| Pressure test? | yes | it was a hurry | no | it was built with care |
| Which steel? | by ship | one looks in seldom anyway | from the store | people would stand idle |
| Which steel? | scrap | the work is careful and tested | from the store | nobody looks for the leaks |
| Which engine? | new | a dear ship goes out as it is | mended | the ship is small |
| Which engine? | from a tram | somebody has golden hands | mended | the ship is dear |
| How many people? | three | the owner is there all day | two | one looks in once |
| Whom? | the quick one | the ship gets tested | the careful one | it does not |
| What equipment? | the welding robot | nothing gets tested | the test basin | everything is |
| After the trial? | back into the hall | it leaks like a sieve | hand it over | it drips |

Here steel and engines are goods with a real question: the cheap ones are slow to come or give trouble, and prices change by the day.

**The ship may be kept (B2212).** After a trial without a fault the owner may let the client go and keep it. The till gives the client's first payment back with a tenth on top, as for an order given up; the owner pays half of the shop's price (`R.keep`) for the sonar, the grab, the radio and the papers. From then on it is a boat like the shop's (`docs/nature.md` has what one does with it): it lies at the outer end of one of three jetties (`berths`), costs nothing to lie there, is brought by the phone, and is sold for half of what was paid. Sunk, it comes back for the same repair. Purse and till are one write; the boat is in another store, so the firm keeps `kept` until the boat has been made (`toQuay` in `server/msg/business.mjs`).

**In the hall** the owner can weld eight seams a day. It helps a little and is there because it is fun; the people build the ship.

**What others see.** Whoever has a yard sees their own, in the hall and at the quay. Whoever has none sees that of an owner who is there, or else the one looked after last: the sign, the ship, who works there. No sums. A launch and a trial are seen by everybody on the quay, whatever they own, one at a time, all by the server's clock (`yard-launch-rules.js`), so they need one message each.

**Left out:** choosing what the ship looks like inside (nothing would follow from it), telling each welder what to do, two ships at once (the hall has one slip), and gifts or sales of ships between players.

## The café (B2088)

Kohvik Kõrvetis, on the ground floor of Vana-Kalamaja 9a: a room one walks into, with a shelf, a slate, tables and people who come, queue, sit down and leave. **The question that carries it: how much will be asked for tomorrow?** The baker comes at six and fills the shelf up to what the owner wrote down. What runs out is not sold and people remember it; what is left over goes off, a bun the same evening, soup too, a sandwich and a cake on the next day, coffee hardly ever.

Nothing is drawn by lot. How many come and what they want follows from the hour (coffee and buns before work, soup at noon, cake in the afternoon), the day of the week, the good name, the price, the rain, and **what goes on in town tomorrow**, which the app says a day before: a run, a wind from the sea, a street fair, a tram that stands still. The app also says what a day would ask for, and what was sold, missing and thrown away yesterday, so the list is a judgement and not a riddle.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Which price? | dear | people like the place | usual | nobody knows it yet |
| Which price? | cheap | there are hands to spare | usual | one person is at work |
| How much? | a little over | there are hands to spare and a cold counter | a little under | one person is at work |
| How long a menu? | five things | somebody looks at the list every evening | three things | one looks in every other day |
| Soup or lemonade? | soup | the list is minded | lemonade | it is not: lemonade keeps |
| How many people? | three | there are more tables and a good name | two | it is small |
| How many people? | two | people like the place | one | they do not |
| Whom? | the quick one | there is a crowd | the careful one | the name sets the price |
| What equipment? | the big coffee machine | one person is at work | the cold counter | the shelf is full |
| What equipment? | the terrace | there are hands to spare | the big coffee machine | there are not |
| Send for more now? | yes | the list was short and it is early | no | it is late in the day |

`node dev/cafe-year.mjs --choices` sets them beside each other; a test fails when one wins everywhere.

**Behind the counter** the owner can serve ten customers a day: hear what they want, take it from the shelf, hand it over. It sells what is on the shelf anyway and does the good name good; the staff run the café.

**Regulars.** Five people come every day at their hour for their own dish, and stay away when it is not there. They bring others.

**What one sees:** the goods on the shelf as many as there are, the prices on the slate, more tables, the coffee machine, the cold counter, the tables in the street, the staff in the firm's colour. The customers follow from the clock and the café's seed (`plugins/kohvik/room-rules.js`), so everybody in the room sees the same people and nothing is sent; they are for the eye, the book counts by its own rules.

**Other players** eat there: at the counter, at the price on the slate rounded up to whole euros, and get the food into their hand. Whoever has no café sees that of an owner who is in the room, or else the one looked after last; the board by the door leads to the others. The owner hears who ate what, and the book has a line for it. What keeps two players from making money together:

- The buyer pays with money they have, the till gets the same sum, and the owner takes it out under the same caps as any other profit. Nothing is added on the way.
- The price is one of the three the rules know; the server looks at it again when the money moves, so it cannot be raised while a friend is at the counter.
- The food was paid for by the till and is eaten: it cannot be given back, sold on or put on a shelf. There are no refunds.
- Three things a day for one buyer, twelve for one café. A buyer is an identity, not a page: a second tab is the same buyer, and nobody buys from themselves.
- The purse, the shelf, the till and the book change in one write, once for each message. A guest does not count as the owner looking in, and buys nothing where the café is shut.

## The bar (B2213)

Baar Vaikne Nurk, on the ground floor of Kesk-Ameerika 10. The place is a quiet street of old houses with flats and balconies right above the door, so how loud the bar is matters to somebody; nothing else in the game uses it. **The question that carries it: what kind of evening will it be?** It opens at five, the performer comes on from eight, after ten the house wants to sleep, and at midnight it shuts. Drinks need no store: what is poured is paid for as it is sold, so there is no second shelf to mind.

An evening is put together from parts that suit each other or do not. Guests who are glad make the name, others wear it down, and the name brings the next evening's guests. Nothing is drawn by lot but the hour of trouble: the app says what goes on in town, who is free, and how many would come to what is planned.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Which evening? | a dance | Friday and Saturday | a quiet one or a quiz | from Sunday to Thursday |
| Who performs? | a great name | a good name, three at work, a side room | a small one | one at work, nobody knows the bar |
| Who performs? | somebody | two at work | records only | one at work and a bad name |
| How loud? | loud | a dance behind thick walls | middling | nobody turns it down at ten |
| How full? | crammed | a dance, more taps and three at work | middling | a quiet evening: people came to talk |
| Who gets in? | somebody at the door | three at work and the owner away | everybody | two at work and the owner there |
| What is poured? | slow and dear | three at work | fast and cheap | one at work |
| How many people? | three | a side room and a good name | two | it is small |
| Whom? | the quick one | there is a crowd | the calm one | the owner is away: they settle what goes wrong |
| What equipment? | more taps | one at work | thick walls | dances that nobody turns down |
| What equipment? | the great stage | three at work | more taps | one at work |

`node dev/bar-year.mjs --choices` sets them beside each other; a test fails when one wins everywhere. The same kind of evening again and again draws fewer.

**The owner on the spot** opens the evening from the stage once a day (words that suit the evening do more), and turns the sound at the desk.

**What goes wrong** comes once in some evenings, more often when it is full, loud or open to everybody: a fuse, a quarrel over an answer, a performer shut in a cupboard, an inflatable moose, a neighbour in slippers. It stands in the room and is settled there for the best result, from the phone for a middling one; else the staff see to it in the end and the evening's mood has suffered. After ten a loud bar first gets the neighbour, and only then a fine. Nobody is punished for being offline: it costs that evening's mood and never the owner's purse.

**What one sees:** the guests by the clock and the bar's seed (`plugins/nurk/room-rules.js`), so everybody sees the same ones at the same tables, on the same floor, and the same performer at the same bar of the same song (`bar-music.js`, by the shared clock); the stage's sign, the drinks on the taps, the side room, the equipment; outside the sign, somebody at the door, a queue when it is full and the music through the wall. The sound goes over the game's stage bus and follows the player's music volume.

**Other players** buy a drink as in the café, under the same rules, and an owner's change is seen and heard at once by all who are in the room.

**Adults only, and nobody drinks for sport:** all guests are grown up, the drinks and performers are made up, and a drink does to a player what any other drink in the game does. There are no rounds, contests or drunk guests.

## The car workshop (B2232)

Töökoda Viltune Velg, in an old hall of the machine works at Kopli 72a (OpenStreetMap; the front and the inside are made up). The place is a real industrial building with a high blank wall to a lane of its own, more than 700 m from the nearest place of the game, and far from Jasper's bay on Laki and from the garages where players tune cars: those two change a car, this one finds out what is wrong with it. **The question that carries it: what do you promise?** A customer brings a car, a sound and a story. What is wrong, what it costs, with which part and by when is the owner's word, and a wrong word drives back in at the gate a day later.

**Finding the fault** is done by ear, eye and head. There are eight sounds (`repair-sounds.js`) and 17 faults; two or three share each sound, and some only an electric car has, others only one that drinks. At the car one starts it and listens, lifts it, and looks at two to four places: one shows the fault, one something that only looks like it. Then one says which of four it is. Nobody tells whether that was right; when the work is done the engine can be started once more. The same sound again means a new try before the customer knows, at the price of a second part.

**By hand** a car takes five moves: two bolts, the part, two bolts again, each a mark that goes to and fro in the prompt and a press in the middle (the swing of `laks-job-rules.js`). Misses only leave some of the work for another go, and a really careless hand may bring the car back. Eight cars a day, then the hands are tired. Jasper's tyre change (B2291) runs by itself, so there was nothing of it to press; what was taken from it is that the server alone writes the car.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| What price? | dear | a very good name, few hands | fair | a bad name, one at work |
| What price? | cheap | to become better known | dear | known already |
| Which part? | new | fast hands and a good name | used | golden hands at work, an empty shelf |
| For when? | today | in the morning, parts on the shelf | tomorrow | in the evening |
| Whom to take? | also the shady ones | the owner answers the inspector in person | honest ones | the owner is away |
| How many people? | two | the owner is away, a good name | one | the owner repairs much |
| What equipment? | the tester | staff that errs, on their own | air wrenches | one at work, many cars |
| A lift more? | a fourth lift | many cars, waiting for parts | three | few cars |

`node dev/repair-year.mjs --choices` sets them beside each other; a test fails when one wins everywhere. The page says in words how likely the customer agrees; each kind of customer (in a hurry, thrifty, exact, calm) decides by something else.

**What comes back:** a wrong fault always, a used part three times in ten. The customer then pays nothing: mend it again, or give the money back. A car that is late pays less; for a little money somebody stays in the evening.

**Shady customers:** a number filed off, a quick respray before Friday, a boot one must not open. They pay more and agree to anything. Taking one may bring Uurija Tuvi some hours later: an honest answer on the spot costs least, papers by phone more, doing nothing the full fine. One may also say no, or say no and tell the police.

**The town's word** ([reputation.md](reputation.md)): a mended car, one that came back, a shady one and a word to the police are deeds in `fame-rules.js`. What people and trade say of the owner brings a few customers more or fewer, the underworld's esteem brings shady ones, and the law's makes an inspector's visit less likely. The workshop's own name is a small number of the firm, as with the café and the bar: how well it works.

**Without the owner** the staff take a car half an hour after it came, look, offer and mend by the owner's rules (price, part, whom), and err once in five times or so. An owner of several firms finds them slower: they take fewer cars for each other firm. After a long absence the doors shut, the cars go home and nothing more is owed.

**Other players** see the same cars, lifts, customers and staff. Whoever stands before the gate at the wheel of a dented car of their own has it mended with U, while somebody is at work: the server reads the damage from the city's state, takes the money, pays the till and writes the car in one go. Parts eat nearly half of that price, so two friends lose by it.

**What everybody sees of an upgrade:** air hoses and a compressor, the tester on the bench, a second shelf, a corner with a sofa, the fourth lift where a broken one lay.

## The clearing firm (B2106)

It begins with the shovel (B2099): five paths cleared and two customers served twice, and one may found it from the phone, wherever one is. `server/lumi.mjs` counts the paths, the app shows how far one has come, and whoever gave the path says so once. The yard is open ground between the houses of Mustamäe, the nine places it may work at lie round it: three yards of housing cooperatives, three car parks, three streets.

**The question that carries it: who will be there before the hour is over?** What falls is the same for everybody and told three days ahead. When it falls every customer waits, all at once, each with an hour and a fine of its own. A machine costs its rent on dry days too, half of which comes off its price.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Which places? | yards: fourteen hours, a small fine | nobody works there | car parks: seven hours, a great fine | two are at work |
| How many contracts? | six | three at work with three tractors | three | one at work with the pickup |
| How is it paid? | by the day | dry weeks | for each time | weeks of snow |
| Rent or buy? | rent | for two weeks | buy it out | for three months |
| Which machine? | the tractor | much snow | the pickup | dry weeks |
| Do it oneself? | hire somebody | six contracts, one look in the evening | alone | two contracts and one is there twice a day |
| How many people? | two | six contracts | one | three yards |
| How fast? | quickly | six contracts, one at work | with care | three yards |
| Whom? | the quick one | many contracts | the neat one | the owner is away |
| Whom? | an owl | seven contracts in a hurry | the quick one | four streets |
| Too late? | pay the neighbour's firm | car parks | be late | yards, when one comes later oneself |
| What equipment? | a wide blade | one at work | a sander, or lights and a camera | enough people; people in a hurry |

`node dev/plough-year.mjs --choices` sets them beside each other; `tests/plough.test.mjs` fails when one wins everywhere.

**At the wheel.** G (left on the cross of a controller, a button of its own for the thumb) puts the blade down. What it takes goes aside to the right into a bank, and nothing is ever lost: it only lies elsewhere. The place is handed over at 90 %. Each kind has its own way to go wrong: in a yard two cars stand under the snow, in a car park the hydrant and the trolleys must stay free, along a street there are garages on one side. A thing struck costs its repair, a bank where none may be takes from the pay and the name.

**The staff** take the jobs by the hour or as they are told. Each needs a machine. Now and then one buries a neighbour's car, takes a flower bed along or sits at the kebab stand: seen to on the spot it costs little, by phone more, left alone most. At most three of their machines are seen at a time, by the clock and without a message; they go up to where the place is clear and back, and wait for whoever stands before them.

**A word from the owner.** Two days without one and the firm rests: what is rented goes back, what was paid off its price is lost. Here opening the app is such a word too (`visits:true` in the kind and on the page), for on dry days there is nothing to press.

**The other seasons** use the same places, machines and contracts with a brush: in spring and summer the sand of the winter on the ground, in autumn the leaves. They pay a little less.

**Whose snow?** One ground for everybody (`server/plough.mjs`): the page moves it at once, the server does the same by the same functions, and only its copy counts at the end. A place is worked by one player at a time; left for four minutes it goes back to the staff.

## The haulage firm (B2115)

It begins at the wheel for *Otse ja Edasi* (docs/jobs.md): with 110 of experience one may found it from the phone. Rules `public/haul-firm-rules.js`, words `haul-firm-lines.js`, page `haul-firm.js`, garages in the street `haul-firm-yard.js`, rates `veod` in `business-rates.js`.

**A garage is a row.** `garages` in `haul-firm-lines.js` names the towns, each one of the haul yards (`haul-places.js`); the lines from it to the nine other yards, their length and the ferry follow from `haul-roads.js`. A garage has room for three lorries and two drivers. The second one costs 1500, the third twice that.

**The question that carries it: long or short?** A long line pays more and keeps a lorry and a driver for the whole day; a short one leaves room for a second trip. A load goes every one, two or three days and has to leave on its day: a missed one is a fine, half the pay and a dent in the name, and after three the customer goes. A dear price counts a missed day twice.

**When to the workshop?** A lorry wears with every kilometre. *Early* costs more and hardly ever breaks down; *seldom* saves the call and leaves one by the road now and then, four hours late; *I say when* is for whoever looks in often.

**Trips go by the clock** (`ts`: loaded, there, unloaded, home), so nothing runs for them. Lorries that are at home stand in the free lane of the yard, the drivers who wait beside them. The owner does not drive the firm's lines: driving oneself is the job.

`node dev/haul-firm-year.mjs` plays owners for months: a good one has some 130 to 190 a day, one with two garages some 300, a careless one loses.

## The waste firm (B2108)

It begins on Kolm Kotti's bin lorry (B2107): two rounds driven to the end, and one may found it from the phone, wherever one is. `server/waste.mjs` counts the rounds, the app shows how far one has come, and Ülo Kolk himself says that one could. The yard is open ground by Silde street in Lasnamäe; the first lorry is an old one and comes with the firm. Eighteen customers, housing associations, shops and places to eat, stand at stops the job's rounds use too.

**The question that carries it: how much can one promise?** A customer's bins are full again after one, two or three days and have to be emptied on that very day. A missed day is a fine, half the pay and a dent in the name; three of them and the customer goes to Kolm Kotti. Many contracts pay well and need people, lorries and a short way round.

**Kolm Kotti, the same firm the job is for, is the rival.** Every week it asks a price of each customer; one that asks more is not taken unless its name is good. On some days it bids under a contract one has, the likelier the dearer one is and the worse one's name. Then there is a day and a bit to answer: cheaper by phone, or a talk by the customer's bins, where Kolk stands too, and the price stays.

**The round** goes from the yard over the customers to the tip and home, in the shortest order over the real streets (`public/waste-ways.js`). Each kilometre is fuel, each bin costs at the tip's gate. The owner chooses whom to call on; a lorry pressed fuller than it holds breaks down more easily. The round one drives oneself IS the job's round (`dealt()` in `waste-firm-places.js`): the same bins, lift, press, bridge and pit, with one's own bins in one's own colour, and each customer pays the till as soon as their last bin is up. The staff drive theirs by the clock.

**Sorted or not?** Paper, metal and deposit bottles are worth something: sorting takes time, makes the gate cheaper and fills three heaps in the yard. Their price goes up and down over some days, a heap has an end and rain spoils paper without a roof.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| What does one ask? | the dear price | one is there three times a day and talks to the customer | the usual one | one looks in every other evening |
| Kolm Kotti bids less? | a step cheaper | few look for somebody | let them go | there are many to choose from |
| Which customers? | the far ones too | ten contracts, two at work | only near ones | four contracts |
| Which customers? | places to eat | somebody is at work every day | houses | the owner drives every other day |
| How full? | to the brim | far customers, good hands and a workshop | what fits | one old lorry, many contracts |
| Which lorry? | a newer one | twelve contracts, three months | the old one | six contracts, a month |
| Drive or hire? | hire somebody | nine contracts, one look in the evening | alone | three contracts, there twice a day |
| How many people? | two | twelve contracts and sorting | one | five contracts |
| Sort it? | sort | six contracts | all to the tip | twelve contracts, one at work |
| Sell when? | wait for a good price | a roof over the heaps | at once | rain day after day |
| Whom? | the quick one | many contracts | the neat one | the owner is away |
| Too late? | send Kolm Kotti | places to eat | be late | a lorry goes at night |
| What equipment? | a press | twelve contracts, one lorry | a workshop | always to the brim |
| What equipment? | a roof | shops, sorting, much rain | a press | one lorry for many |

`node dev/waste-firm-year.mjs --choices` sets them beside each other; `tests/waste-firm.test.mjs` fails when one wins everywhere, when bad running does not end in loss or good running not in growth.

**A second player** may take a round of the firm at the board by its gate, or ride along on the owner's, once the owner looks for somebody. They get 35 % of what the round's customers paid, whole euros, as an earning of the job (`waste`, with its cap), and the till pays it. So two players only move what customers pay; a test plays them against each other. Whoever has a firm of their own is a rival like any other: both may serve the same customer, each with bins of their own.

**In the street** everybody sees every firm (`{jaat:{…}}`, at most eight): bins at the customers' walls in its colour and with its sign, full ones with the lid up, and the staff's lorries. A lorry's place follows from the clock (`whereRound`), at most three are drawn, within 175 m. The traffic goes round one that stands and behind one that drives; the lorry waits for whoever is in its way, for a minute at most, and then makes up for it. It stands in the drives of the houses, where nobody passes; the one customer in a street that cars use (Arbu 9) has its lorry by the kerb (`kerb`), and a long vehicle behind a long one goes round it too (`detour` in `spacing.js`). `dev/waste-firm-check.mjs --only traffic` counts how long a car stands behind it.

**Left out on purpose**, with room for them: what the odd finds lead to, the way of the rivals who do not ask nicely and the way of the honest man are later rows. They have a place in `chance` (whoever turns up), in Kolk's bids and in `waste_finds`.

### Its story (B2109)

Once the firm has six contracts, a good name (60) and five days with work done, the first worker calls: `server/waste-story.mjs` looks every minute, `ripe()` in `public/waste-story-rules.js` says when. A call that is not taken waits in the app *Äri*, a quarter of an hour lies between two of them. The five missions are owned missions ([missions.md](missions.md), `owner`): the owner decides, a friend helps and is paid 70 €, and the friend's own story is untouched. What was decided is kept as `{decision: what}`; from it come the memory of each person (`memory`), how people feel (`mood`), whose hand is still held out at the end (`offered`), the worker's sentence (`sentence`) and the end, `pere` or `aus` (`endOf`), which B2110 and B2111 read as `w.wasteStory.view(who).end`. No number is shown anywhere. The firm itself is never lost: the last contract and the last lorry stay.

**The mafia road (B2110)** goes on from `pere`: eight more owned missions, rules in `public/waste-family-rules.js`, state in `pere` of the same row, the tab *Pere* in the firm's page (`waste-family.js`: the jar, the black book, whom the boss sends, what one has found out). Black money reaches the till only as `erivedu` in the firm's book, within what real sales bear. The server draws who talks to the inspector and tells no page before a name is said. `{jlugu:{pere:{op: wash|meet|send, …, key}}}` is answered with `did`; a key counts once. The end for B2111: `familyEnd()`. A road over sixty days: `dev/waste-family-year.mjs`.

**The honest road (B2111)** goes on from `aus`, and both roads end in `viimane`: rules in `public/waste-clean-rules.js`, state in `aus` of the same row, the tab *Jaam* in the firm's page (`waste-clean.js`) and the plant itself south of Peterburi tee, where the same order of machines is set by hand (`waste-plant.js`). It earns once a day and only when its owner starts it. Whatever can lead to the loss of everything is warned of first and asked again. Messages `{jlugu:{aus:{op: run|buy|town|meet, …, key}}}`; the ends are in [waste-story.md](waste-story.md).

The back table, the summer house, the wood and the yard of boxes stand in the city for everybody (`waste-story-street.js`); the people stand there for an owner who has met them, and say what they remember.

## Homes to let (B2089)

A home one owns and does not live in is repaired, let and sold through the portal Uksematt. **The question that carries it: who gets the keys?** The one who pays on time may break the shelves, the careful one may leave in a week. What somebody is like shows only in what they say. Three or so apply at a time, others every eight hours. On the phone each answers two questions; whoever goes to the home meets them there and asks as much as they like. The hints are about how somebody lives (pays, looks after things, stays, is quiet) and about nothing else: no origin, belief, health or family, and the work they do says nothing either. What somebody is like never leaves the server.

- **The home.** Each room has a state that wears by the day, faster or slower by who lives there. Repairs go room by room and are seen: stains, cracks and loose paper before, clean walls after; a cheap repair leaves patches and tape, goes only so far, wears twice as fast and brings little when the home is sold. Done on the spot, at the bucket by the door, it costs a quarter less.
- **The rent.** The owner sets it. The server knows a fair one from the home's price (place and size), its state and its furniture. Each of the four who look has a limit of their own: at a low rent all apply, a little above a fair one one or two, a fifth above nobody. A tenant who pays little is in a better mood.
- **The lease** lasts from some days to some weeks; the rent comes once a day from the hour they moved in, whether the owner is there or not. Now and then something wants a decision within thirty hours: late rent, a leak, a neighbour, something broken, a wish to paint, a pet. It is answered in the app, or better by knocking at the door: the tenant is at home with a thing of their own and their pet. Whoever is unhappy moves out by themselves; the owner may end the lease with three days' notice. Then the home is offered again, but nobody moves in before the owner has chosen.
- **The furniture** stays the owner's. While somebody lives there it cannot be moved.
- **Selling:** at once to the agency for 85 % of the value, or to buyers, of whom one comes every eight hours and offers 88–100 %; the portal takes 8 % of either. The value is never more than what was paid and put into repairs, plus a gain of a fifth of a percent of the price a day, at most 14 %. So buying and selling on always loses. Furniture goes to the store room, or stays with the home for less than it cost.
- **The home one lives in** is marked and is neither let nor sold. It is the first one bought, until the owner says otherwise; moving out is a step of its own. That, offering, letting and selling are each asked twice.
- **Five homes** at the most are offered or let at one time.

A year by the rules (`node dev/rent-year.mjs`), euros a day after repairs, the portal's fee and all else. *Careful* looks in three times a day, asks, waits for somebody good and repairs well; *evening* once a day, with cheap repairs; *careless* every third day, takes the first and never repairs; *greedy* asks for a fifth more than is fair. The last two columns are the careful and the evening owner's days until the home is paid back, and what the careful one's homes sell for after the year.

| Homes | Price | Careful | Evening | Careless | Greedy | Days | Sale |
| --- | --- | --- | --- | --- | --- | --- | --- |
| one room | €100 | 7.8 | 6.8 | 0.4 | 0.2 | 13 / 15 | €156 |
| one room | €560 | 15.5 | 13.3 | 0.7 | 1.4 | 36 / 42 | €683 |
| two rooms | €1600 | 26.1 | 20.9 | 2.7 | −0.4 | 61 / 77 | €1637 |
| three rooms | €2900 | 34.1 | 27.1 | 3.5 | 2.3 | 85 / 107 | €2956 |
| luxury | €5200 | 43.2 | 35.3 | 5.7 | 1.6 | 120 / 147 | €5163 |
| luxury | €9800 | 60.8 | 49.5 | 9.4 | 1.3 | 161 / 198 | €9666 |
| five cheap ones | €500 | 39.2 | 33.4 | 2.0 | 0.0 | 13 / 15 | €778 |
| five middling ones | €11 300 | 150.9 | 123.0 | 15.7 | 1.0 | 75 / 92 | €11 590 |
| five of the best | €43 800 | 284.0 | 234.0 | 42.7 | 6.2 | 154 / 187 | €42 964 |
| one of each class | €14 960 | 143.8 | 118.2 | 15.8 | 6.0 | 104 / 127 | €15 082 |

The rent grows with the root of the price, so a dear home brings more, but not in step. `node dev/rent-year.mjs --choices` sets the choices beside each other; a test fails when one wins everywhere.

| Question | One | is better when | The other | is better when |
| --- | --- | --- | --- | --- |
| Which rent? | a little under | one looks in every third day | a little more | one looks in often |
| Whom? | somebody good enough | the best of all is seldom there | not just anybody | one can wait a day |
| Which repair? | well | one keeps the home | cheaply | the money is wanted back in weeks |
| Late rent? | give them time | they are cross and stay long | ask for it now | they leave in a few days |
| A leak? | the plumber | they stay on | tape | they leave tomorrow |
| The neighbour? | talk to the tenant | they stay long and are content | a cake | they are about to decide whether to stay |
| Something broke? | have it mended | they are cross and stay long | let them mend it | they leave soon |
| Paint? | buy it | the room is worn | leave it | the room is good |
| A pet? | let it come | somebody careful is about to decide | no | somebody careless |
| A pet? | for a higher rent | they stay long | let it come | it decides whether they stay |

**Holes looked for:** a rent above twice the fair one, below a euro or not a number is refused; the price of a repair or a sale must be the one the server has now; a home that is let is not sold, furnished, lived in or let again; offers do not change by putting the home up anew, nor the applicants. The rent, and what a sale brings above the owner's own money, goes into the till and leaves it as `business`, under the cap common to all businesses. There are no deals between players.

A home needs nothing but its line in `plugins/maakler/rules.js`: price, class, size and plan (`cond` there sets the state it is sold in, if the class's will not do).

**Left out:** shops and offices (they have no rooms, furniture or deed yet; a row of its own), deposits (one right answer), a landlord's good name, letting to other players (a way to move money).

## Big projects with others (B2090)

A tower house or a small harbour, far too dear for one: anybody puts money in, from €300 or €200, and owns exactly that part of everything that comes of it, good and bad. One of each kind stands in the city at a time. The page is in the same app, in the line "Suured projektid".

**How it goes.** Someone begins with a name and the first euros. For two days others may join; when the whole sum is there it closes at once and the work begins six hours later. The players must bring a quarter of it, or everybody gets all of it back; what is missing beyond that the city's fund puts in, as one more owner that has no vote and whose part leaves the game again. Then come the permit, the ground, the frame, the facade, the opening at seven in the evening, some days of rent, and the sale. The house is taken apart and the plot is free for the next ones.

| | Tower house | Small harbour |
| --- | --- | --- |
| The whole, the smallest part | €36 000, €300 | €18 000, €200 |
| Where | the empty field by Ahtri tänav, at 1421, -273 | the bare beach by Pirita tee, at 3365, -705 |
| Longest, with the two days of collecting | 12 days | 10 days |
| Back on the average, careful / bold in everything | 115 % / 120 % | 115 % / 118 % |
| Ends in a loss, careful / bold | 20 % / 28 % | 20 % / 27 % |
| The worst that can happen | 63 % comes back | 60 % comes back |

**Why so long.** Each stage lasts a day (the tower's frame a day and a half), so whoever looks in once a day, at any hour, sees each of them in the city and has a say in the next. A longer one would keep the plot from other groups, and money locked for more than two weeks is lost on somebody who plays now and then.

**Decisions.** During each stage the owners vote about the next one: six votes, two choices each, a vote weighs as much as the money behind it. The first choice is the careful one and holds when nobody votes or both weigh the same. The bold one brings a little more on the average and goes wrong more often; no choice is right in every case, and `tests/project.test.mjs` holds that. What goes wrong is paid from what was collected, so nobody is ever asked for more, and the worst case is known before the start.

**The risk is written before the money goes in**, for the sum one is thinking of: what comes back on the average, at best and at worst, how many projects in a hundred lose, and each trouble with its chance and price. These are worked out from the same table the server rolls by (`outcomes`), not written by hand. The server rolls when a stage ends and keeps the result in the same write.

**On the spot.** Once a day one owner can look the work over with the site manager at the gate: the risk of that stage falls to 70 % of what it was, twice a stage at the most, for all together. A second account gains nothing by it. At the opening the ribbon waits half an hour for an owner; whoever cuts it adds a tenth to everybody's first day. People gather, music plays, and everybody who has come sees the same.

**Money.** What is put in leaves the purse as `project-put`. Each payment is split to the cent, with the odd cents going to whoever is owed the most of a cent, and waits in `project_purse` for as long as it takes, for those too who have stopped playing. First one's own money comes out (`project-back`, no cap), then what was earned (`project`, €1000 an hour).

**Not a money machine.** Whoever paid for all of it alone would earn up to €690 a day on the average with the best choices, under the €700 of the scale in [money.md](money.md), and 1.3–2.1 % of the capital a day, under its 5 %. Every number is in `R` and `kinds` of `public/project-rules.js`; after a change `node dev/project-odds.mjs` prints the table above anew. The bank as it stands today pays far more than the scale allows on the first €10 000; B2247–B2250 change that, and `income` and `sale` are the two numbers to follow it with.

**The places.** Nothing of the town stands on either: no house, tree, street, rail, parking place, shop, door or mission. This was looked for in the tiles, in every pair of coordinates in the code, on the aerial photograph and in the built city (`dev/project-check.mjs` counts what stands on the plot). Without a project nothing is drawn there; the map has a mark for each.

**Left out: a share of the casino.** It has no permit, no building and no plot, so it would be a second engine. A share of the house's week would also tell its owner what the few others had lost, which the paper is careful never to do ([money.md](money.md)).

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
- **Dealings between players:** only a bite to eat in a café (B2088, above), and a big project everybody puts money in at the same terms (B2090). No gifts, loans, shares or sales of a firm: each would be a way to move money.
- **The price of a drink in the bar, a cellar to stock** (B2213): the first is the café's question and the second its shelf; here what is poured decides how fast it goes and whom it suits.
- **Practising with a band, wages to haggle over with a performer** (B2213): the fee stands beside the name, and whether it is worth it is question enough.
- **A price in cents for each dish, recipes, suppliers to compare** (B2088): three price steps ask the same question as a hundred, and the other two have one right answer.
- **The car workshop:** no tuning, paint shop or tyre hotel (Jasper and the garages have those), no opening hours to set, no list of tools to wear out: each would be a slider without a reason. No deals about a car's price either: one offer and a second one, then the customer goes.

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
| `public/business.js`, `business-hall.js`, `business-people.js` | the app "Äri" with the list of all businesses; the hall, the rack and the street; the people in both and talking to them |
| `public/yard-rules.js`, `yard-lines.js` | the submarine yard: its time, acts, orders and words; who says what |
| `public/yard.js`, `plugins/laevatehas/` (the room, and in `life.js` what goes on there), `yard-launch.js`, `yard-launch-rules.js` | its page in the app; the hall and its front; the quay, the launch and the trial, and how these go by the second |
| `public/cafe-rules.js`, `cafe-lines.js` | the café: its time, demand, acts and words; who says what |
| `public/cafe.js`, `plugins/kohvik/` (`room.js` the room and the front, `room-rules.js` who comes when, `life.js` what goes on), `cafe-street.js` | its page in the app; the room; the sign and the tables in the street |
| `dev/cafe-year.mjs`, `dev/cafe-check.mjs` | months of the café with different owners, hole-seekers and two friends; the whole thing played in a browser |
| `public/firm-rules.js`, `firm-page.js`, `venue-people.js`, `firm-street.js` | shared by the café and the bar: days and sums; the page with people, till and equipment; the figures in the room and their words; the front in the street |
| `public/bar-rules.js`, `bar-lines.js`, `bar-music.js` | the bar: its evening, acts and words; the songs, by the clock |
| `public/bar.js`, `plugins/nurk/` (as the café's), `bar-street.js` | its page in the app; the room; the front, the door and the queue |
| `public/plough-rules.js`, `plough-ground-rules.js`, `plough-lines.js` | the clearing firm: contracts, machines and acts; the ground and what a blade does to it; words |
| `public/plough.js`, `plough-street.js`, `plough-art.js`, `server/plough.mjs`, `server/msg/plough.mjs` | its page in the app; the places, the driving, the staff's machines and the yard; how it looks; the ground on the server and its messages (`{pind:…}`) |
| `dev/plough-year.mjs`, `dev/plough-check.mjs` | months of it with different owners; played in a browser from the shovel to the first worker |
| `public/waste-firm-rules.js`, `waste-firm-lines.js`, `waste-firm-places.js`, `waste-ways.js` (made by `tools/waste-ways.mjs`) | the waste firm: contracts, rounds, lorries, heaps and acts; words; its customers, yard and shortest way; the streets between them |
| `public/waste-firm.js`, `waste-firm-street.js`, `waste-firm-art.js`, `waste-livery.js` | its page in the app with the small map; the bins, the staff's lorries, the yard and the people; how the yard looks; the name, colour and sign on lorries and bins |
| `server/waste.mjs`, `server/msg/waste.mjs` (B2107's, `own`), `server/msg/waste-firm.mjs` | the rounds somebody drives, for Kolm Kotti or a firm; what everybody sees of the firms |
| `dev/waste-firm-year.mjs`, `dev/waste-firm-check.mjs` | months of it with different owners; played in a browser with keys, fingers and a controller |
| `dev/bar-year.mjs`, `dev/bar-check.mjs` | months of the bar with different owners; the whole thing played in a browser, the clock moved on for the evening |
| `public/waste-story-rules.js`, `waste-story-people.js`, `waste-story-places.js` | the waste firm's story (B2109, [waste-story.md](waste-story.md)): decisions, memory, both ends, what it does to the firm; the people; the places |
| `public/waste-story.js`, `waste-story-street.js`, `waste-story-art.js`, `public/missions/raskekast.js` to `talgud.js` | the calls and the card in the firm's page; places and people in the city; its five missions |
| `server/waste-story.mjs`, `server/msg/waste-story.mjs` | its store `waste_story` and `{jlugu:{…}}` |
| `public/waste-clean-rules.js`, `waste-clean-calls.js`, `waste-clean.js` | the honest road (B2111): the city's contract, the plant, the rival, other towns, the ends; calls; the tab *Jaam* |
| `public/waste-plant.js`, `waste-plant-art.js`, `waste-plant-rules.js` | the plant in the city: machines moved by hand and the belt; how it looks; its measures |
| `dev/waste-clean-year.mjs`, `dev/waste-clean-check.mjs` | a year of both roads with different owners; the tab, the plant and the ends played in a browser |
| `public/project-rules.js` | the big projects: the two of them, every number, stages, votes, risks, the split, what stands there when |
| `server/project.mjs`, `server/msg/project.mjs` | their store (`project`, `project_part`, `project_purse`, `project_done`) and messages; what stands on the plots is told to everybody |
| `public/project.js`, `project-site.js`, `project-art.js` | their page in the app; the plots in the city, the site manager and the opening; how each step looks |
| `dev/project-odds.mjs`, `dev/project-check.mjs` | what comes of each choice; both projects played by two players in a browser |
| `public/rent-rules.js`, `rent-lines.js` | homes to let: state, rent, people, time (`settle`), acts, sale; who says what |
| `server/rent.mjs`, `server/msg/rent.mjs` | their store: `rent_home` (a row for each home acted upon), `rent_owner` (the till, where one lives), `rent_book`, `rent_done`, in one transaction with the purse, the deeds and the furniture; the messages `{rent:{…}}` |
| `public/rent.js`, `rent-page.js` (in `portal.js`), `rent-room.js`, `rent-room-rules.js`, `plugins/home/wear.js` | the state and the line in "Äri"; the pages in Uksematt; who one meets in the home, and where they stand; the worn walls |
| `dev/rent-year.mjs`, `dev/rent-check.mjs` | a year with different owners; the whole thing played in a browser |
| `public/sub-art.js` | the submarine, from the keel to the paint |
| `dev/yard-year.mjs`, `dev/yard-check.mjs` | months of the yard with different owners; the whole thing played in a browser |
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
9. A reader leaves alone what it does not know: equipment, surprises and lines of the book of a later release (`tests/yard.test.mjs`). A new kind of business has a word of its own in the messages (`{yard:{…}}` beside `{firm:{…}}`), so that a page from before never takes it for a rental.
10. A kind registers its page with `others` in `business.js`; with more than one the app shows a switch on top.

`BUSINESS=off` shuts it for everybody; what is in the tables stays.

## Goods from other players

B2255: the café, the workshop and the submarine yard may keep a stock of their own (`b.ladu`) from the market of goods, which makes some of their costs less; the waste firm sells its metal there. Without a stock they buy from the city by themselves as ever. See [market.md](market.md).
