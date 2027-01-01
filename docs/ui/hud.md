# The game screen (HUD)

B2272. A player on a phone counted more than fifteen things on the screen at once: the number of people online, the mode, the date, the clock, a letter that never left, pedals beside a wreck. Two rows had moved them about before. This one asks the other question: **what does the player decide in this moment, and what must they see for it?** The rest is one press away in ☰ or on the phone.

## The rules

1. **At most four things** at once, besides the touch buttons and what belongs to a thing in the world (the crosshair, a frame round a target, a speech bubble, a name over a head).
2. **A number comes when it changes or matters, then goes.** Health after a blow (and always under 36), the vest and the money for 4–5 s; the money also while the yellow hint has a price in it. **One number stays** (the players' vote, B2289): with a weapon in the hand its outline and the rounds left, below.
3. **One place for messages, one at a time.** What must be done at once first, then answers, the task, the line of a ride, the chat, a place, a tip. Each leaves by itself; the same words do not come again within a minute. A message waits while more important things fill the screen.
4. **One line for what one is doing**, top left: mission, gang job, event, ride, goal, favour, care, pet, offer of work, in this order. The others stand in ☰. It says the next step in words that need no knowledge of what went before, and a press on it tells the rest (B2290, below).
5. **A letter is told once.** After that a red dot on ☰ and on the phone; for an invitation to a party or a new story on the small map and on *Kaart* in ☰ (B2418), as that is where they are.
6. **The clock, the date, the place, the mode, who is online, all of one's money and gear: in ☰**, first thing, and on the phone. A mission that runs against time shows its own seconds.
7. **Buttons follow the situation.** What cannot be done now has no button. Fingers get at least 44 px, letters at least 12.
8. **In Estonian**, without emoji.
9. **On a television** (a controller on a computer, an Xbox, or *Seaded → Graafika → Mänguekraani kirjad → Suur*): letters at least 24 px on a 1080-line screen, everything 5 % from the edge.

GTA Online shows the small map all the time and the rest when it changes: the money, the weapon, the stars, a line of help that leaves; the rest is on the phone and in the pause menu. So does this. Different here: the speed is shown (there are speed cameras and fines), health is a number under the stars and not a bar under the map (the map is round, and on a phone it is in the other corner), and there is one place for messages, not three.

## Situation and device

The places are the same everywhere: **messages** top middle, **task** top left, **state** (stars, health, rounds, speed, money) top right, **hint** bottom middle. The small map is bottom left; on a phone it is top left, as the thumb is below, with the task under it, and ☰ is top right.

| Situation | The player decides | Must see | Phone upright | Phone on its side | Mouse and keys | Controller, television |
|---|---|---|---|---|---|---|
| On foot | where to go, what to touch | map, the hint | hint is the button over the thumb: right, above *Löö*, *Hüppa* | the same, in the right corner | yellow line at the bottom with the key | the same with the pad's button, larger |
| Driving | how fast, which way, where out | map, speed with the limit | *Gaas*, *Pidur*, *Käsipidur* right, *Välju* above | pedals in the right corner, *Välju* left of them | speed top right; the way out as a hint for 6 s | the same |
| In a wreck | to get out | the way out | only *Välju* | only *Välju* | hint | hint |
| Passenger | where to get off | map, line and next stop | one line, a tap opens it | the same | line top left | the same |
| Weapon in the hand (B2289) | whether what is left will do | map, the weapon and its rounds | on the weapon's button: *Püstol 45* | the same | outline and number top right | the same, larger |
| Fight, aiming | shoot, flee, heal | crosshair, health when low, rounds | *Tulista*, *Siht*, *Püstol 45*; *Jalahoop* only near a foe | the same | rounds and health top right | the same |
| Wanted | hide or give up | map, stars with one word: why, then *näeb sind*, *otsib*, *kaotas su* | under ☰ | left of ☰ | top right | the same |
| Mission | what next | map, the task, who speaks | task under the map | the same | top left | the same |
| Minigame | its own | its instrument | instrument under the middle, its keys as buttons, no map | instrument in the middle | the same | the same |
| Indoors | what to use, the way out | the hint | *Lahku* top left | the same | hint | the same |
| In a window | what the window asks | the window | window, a message only if urgent | the same | the city beside it | the same |

A new player gets the controls as tips, six seconds each, one after another in the place of the messages, never in a fight. They are always in ☰ → *Seaded → Juhtimine*.

## The line of the task

B2290. A player saw *Salavedu · 10 × Kummikanad → Tartu* and knew neither what it was nor what to do. So the line must be understood **alone, also by one who comes back after days**.

1. **It begins with a verb**: what, where, to whom, how long there is. *Vii kast kummikanu Tartusse, jaama juurde Porgandi-Paulile · 35 min*. Not the name of the job, not a sign (→, ×, an emoji) instead of a word. Only an alarm may stand before it (*POLITSEI · peatu tee ääres*).
2. **At most 72 characters** without the key hints at its end: two or three lines on a phone 360 px wide, never cut by the screen. `fit(head, name, tail)` shortens a long name and keeps the verb and the numbers.
3. **A press on it** (finger or mouse; by keyboard ☰ with *Tab*, arrow up, *Mis see on?*; by controller ☰ or the wheel's *Mis ülesanne see on?*) opens one small window: what it is, what one gets, *Juhata kohale* where there is a place, *Loobu* where giving up makes sense. *Loobu* asks once more and says what is lost.
4. **Giving up never pays and never saves from a loss** (docs/economy.md, 8): it uses the job's own end, with its fee, or it loses what was paid. What cannot be given up (a deal, a step of a gang job, a chase) has no button.
5. *Juhata kohale* sets the map's target again, however it was changed.

A new line:

```js
import {about,fit} from './goal-rules.js'
G.goal('smuggle',lineOf(run,now))          // each frame while it goes on; the id is in `lines` of goal-rules.js
about('smuggle',{to:()=>dealers[run.town],quit:giveUp,can:()=>!!run})  // what the window can do; a job of the job book has this from there
```

`lines` holds the words of the window: `what` (one sentence), `gets`, `lose`. `tests/goal-lines.test.mjs` fails on a line without an id or a verb, or with too many letters; `dev/hud-check.mjs` looks at the line really shown. All old and new lines: [goal-lines.md](goal-lines.md).

## The weapon in the hand

B2289, after a vote of the players. An outline of the weapon and the rounds left stand top right as long as the weapon is in the hand; the name comes for four seconds when the weapon changes.

* **Bare hands:** nothing. The game has no bat and no knife; a thing without rounds would show nothing but its name when it is taken.
* **Empty:** a red 0 stays, on a phone also the button *Padrunid*. There are no magazines and no loading: the number is all one has for that weapon.
* **Grenades:** not in the hand but on Q: their number stands beside the weapon's name for four seconds after a throw, on a phone on their own button. The drone shows its bombs, on a phone on *Pomm*. The rifle of Pikk Hermann has ∞.
* **At the wheel or in a seat:** the same, but under the speed, the stars, a message and the task: when all of them ask, it waits, and comes back for four seconds after each shot. In a wreck, a boat, a helicopter or an aeroplane nothing can be shot, and there is nothing.
* **Homes, shops and quiet games:** nothing. In the shooting games it stays, on a phone too, as there is no weapon button.
* **An open window or the phone, a crate in the arms:** away until it closes.
* **On foot** it stands before the yellow hint, a talk and the task. In a chase a message hides the hint for its few seconds, not the weapon (the key works all the same). It gives way itself only for the seconds of a message that comes while the stars and the health are there too, so that no message is kept out by it.

## Everything that can be there, and what became of it

| Thing | Before | Now |
|---|---|---|
| Online count, mode, date, clock, street, logo | always | ☰ |
| Chat button and box | always | ☰ → *Vestlus* and Enter; the box while one writes, a new line as a message |
| Cash | always | when it changes or something costs; all of it in ☰ |
| Account | always | ☰ and the phone's bank; in the bank's room beside the cash |
| Health, vest | always | when they change; health also while it is low |
| Weapon and rounds | always | as long as a weapon is in the hand (B2289): on a phone on the weapon's button; its name 4 s when it changes |
| List of gear | always | ☰ |
| Speed, limit, charge | with every vehicle, also a wreck | while it moves and 3 s after |
| Stars and the police line | stars, crime, seconds and sight at once, in English | stars and one word, under them the signs of what the police know (B2122), one thing together |
| Small map | always | stays; not in rooms, flights and under windows |
| Letter *Kiri ootab telefonis* | until it was read | once; then the dot |
| Objective | a wide bar | said once, then the task line, whole; a press opens what it is |
| Toasts, place name, tips, fight feed, chat | five places | one place, one at a time |
| Name of the vehicle (B2224) | 3 s | the same 3 s, in the place of the messages |
| Yellow hint | middle of the screen on a phone | the action button by the thumb; on a computer as it was |
| Offer of work | until answered | 20 s, then ☰ |
| Mission line, gang job, event, bus line, favour, care, pet | each its own box | one task line; the others in ☰ |
| Boss or gang fight far away | a bar | ☰ and the map |
| Mission talk, co-driver, captain | own boxes | stays, one at a time |
| Snack button | always with a snack in hand | hint for 6 s; ☰ → *Tegevused* |
| Weapon, grenade, drone, umbrella and other small buttons on a phone | all that could be | three; the others ☰ → *Tegevused* |
| Pedals in a wreck, kick without a foe, *Tulista* without a weapon | always | gone |
| Breath, legs, turbo | bars | only while they matter, one at a time |
| Fishing line, rhythm, gym, score, lock, dice, sonar and other instruments | own boxes | stays while the game is on, one at a time |
| Cards and dialogs (tables, bank, phone, answers) | own windows | stays: a window |
| KO, knocked out, arrested, emergency alert | middle | stays, the first of all |
| Microphone on | corner | stays while one talks |
| New version | banner | stays, the last of all |
| Crosshair, target frame, hit marks, scope, flashes, bubbles | in the world | stays, not counted |
| Bug report veil, cutscene bars, loading | whole screen | stays, not counted |

## A new thing on the screen

First ask whether it can be a message (`toast`), the objective (`G.goal(id, text)`, see above) or a line in ☰. If it cannot:

```js
import {show,task,over} from './screen.js'
show(el,'panel')                      // seen while it is not hidden and among the four most important
show(el,'vital',{wants:()=>changed}) // and only when it matters
task(el,'favour')                     // a line of what one is doing
over(el)                              // belongs to the world or the thumbs: a frame, a flash
```

The names, their importance and their families are in `public/screen-rules.js`. A name that is not there throws. The order decides what goes when there is more than fits; nobody has to hide anything by hand.

Three guards keep it so:

* `tests/screen-rules.test.mjs` (in `npm test`): never more than four whatever asks, in each situation what must be seen is among them, and no module puts an element on the page beside `screen.js`.
* `dev/tour.mjs` counts at every stop what is really seen and fails over four, or on an element that did not ask.
* `dev/hud-check.mjs` goes through all situations on seven screens and also fails on overlaps, on anything over the edge, letters that are too small, thumb buttons under 44 px and an action button over the figure. `--add` shows that it fails when something is added.
