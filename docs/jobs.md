# Jobs and missions (B1881)

The phone's **Tööotsad** app shows what one can do near by, leads there and says the next step. Everything in it comes from one register: `public/job-registry.js` (the rules), `public/job-list.js` (the entries), `public/job-book.js` (the app and the guidance). The book pays nothing itself.

## Rules

* The list goes by distance only. Never sort, mark or describe work by how much it brings, here, in the code or on the screen.
* A side mission is not listed before the player has been there (`near`, or `there(p)`). Random events are in no list at all. The one line "Kuuldus" may hint at an undiscovered one, without its name.
* Pay is a text made from the job's own rules, never a number typed in again.
* One thing is guided at a time. The way is the map's own destination (`trip.js`). A destination the player sets later wins, one the player removes stays removed for that step, and work with its own marks keeps them.

## Add a paid job

1. Pay with `earn(stats, sum, 'reason')` and give the reason its caps in `public/earn-rules.js`.
2. Register it in `public/job-list.js` with `register({id, kind, title, line, at, pay, earns: ['reason'], steps, …})`. The fields are described at the top of `job-registry.js`. If it is not work one can go to (a chance event, a crime, a gift), put the reason in `exempt` there with a word on why.
3. For guidance beyond the way there, call `track(id, {step, at, note, start, stop, tick})` in the module that runs it. `step()` returns `{i, at, text}`: the step's number, where to (null while the work shows its own way) and a sentence in place of the step's own. The guidance ends when the pay with one of its `earns` arrives; pay the server puts in the purse itself is told with `earned(sum, 'reason')` (`earn.js`).

`tests/job-book.test.mjs` fails when a reason of pay in `public/` or `server/` is in neither place. `node dev/jobs-check.mjs URL` plays the whole thing in a browser in about 45 s.

## What pays

In the order of `job-list.js`. "Steps" means each step is followed; "place" means the book leads there and says what to do.

| Work | Where | Pay from | Needs | Guidance |
| --- | --- | --- | --- | --- |
| Kuller | Industry62, Balti jaam, Tartu in turn | `work-rules.js` | | steps |
| Taksojuht | the nearest taxi in the traffic | `work-rules.js`, `fares.js` | a taxi | steps |
| Aknapesija | Balti Jaama Turg | `work-rules.js` | rest between rounds | steps |
| Flaierijagaja | Kalamaja park | `work-rules.js` | rest between rounds | steps |
| Poeskäik kontorile | Industry62, Toidupood 62 | `errand-rules.js` | money for the goods | steps |
| Programmeerija | Industry62, 3rd floor | `desk-rules.js` | | steps |
| Kalapüük | Šnelli tiik | `fish-rules.js` | | steps |
| Abitöö külas | posts with "!" outside Tallinn, in the loaded tiles | `chores-rules.js` | | steps |
| Sõida kaardilugejaga | the starts of the four roads | `codriver-rules.js` | a car | place |
| Põllumees | Lapitalu | `farm-trade-rules.js` | time | place |
| Paid games: Teemandirööv, Ringrada, Depot 62, Kahevõitlus, Klotsisõda, Lipuvargus, Viis miinust, Tunnelijooks, Laulupidu, Värvitehas, Lehola linnus, Jääkeegel | their markers | `earn-rules.js` prizes, `plugins/*/rules.js` | some a partner, Jääkeegel winter | place |
| Main mission Kuldne Tõuks | its chapters' places | | | a step for each chapter (`story.js`) |
| Side missions: Poevaras, Valge daam, Õhupallid tornist, Jasperi nimekiri, Kapajevi garaaž, Omatehtud siider, Ootamatu kutse, Tamsalu garaaž, Varbola plats, Bänd Võsul | found by going there | each one's `*-rules.js` | | place; each has its own guidance after that |

Left out on purpose, with the reason in `exempt`: chance meetings and events (`care`, `event`, `gang`, `hitch`, `finns`, `canvass`, `seaboss`), crimes (`burglary`, `rob`), finds and presents (`pickup`, `police`, `gift`), the poker table, and what has an app of its own (insurance, dividends, friends).
