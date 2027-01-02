# Floating labels: what hangs in the air and why

A label in the air is the cheapest way to say something and the worst looking one: the player reads it instead of looking. B2433 takes away
those that say „this person needs something": there a scene, a gesture and one spoken line do it ([chores.md](chores.md)). This list has every
place in `public/` that makes one (`sign(…)` with its tenth argument true), so that a new one is a decision and not a habit:
`tests/labels.test.mjs` fails when a file makes more or fewer than its row says.

**Before you add one:** can it be seen instead? Somebody who waves, a thing that is empty or broken, a light. Words that somebody says go into
`bubble()` of `chats-bubble.js` (text of the page, sharp at every distance, no draw). Only then a row here, with the reason.

| Kind | What it is | Its fate |
| --- | --- | --- |
| need | a sign that somebody wants something or that a thing is to be fetched | goes: whoever wants something waves and calls (`calling.js`), a thing to be fetched has a soft ring on the ground (`halo()`, `glints()` of `plea.js`), a door one is led to a lantern |
| speech | words somebody says or a sound one sees | the words stay, as `bubble()` of the page wherever the module is opened next |
| name | whose face it is: players, the other side of a game, those one looks for in a mission | stays for these. Known people of the town have none: their name is on the button one meets them with |
| place | a mark over a place or a thing | a real board: `board()` of `boards.js`, with two faces, on posts or hung on what is there |

## What is gone

| Was | Now |
| --- | --- |
| `chores.js`: a post with a round „!" for each of the 18 village chores | the 18 scenes of `chores-art.js` with their people, B2433 |
| what somebody says, drawn as a picture in the 3D view by 50 files | `sayOver(g,text,x,y,z)` of `chats-bubble.js`: called where `sign()` was and taken away by `dispose()` like it, but the text stands on the page: sharp at every distance, never wider than the screen, none over another, none through a house, no draw. B2444 |
| „!" and „?" over those who ask for help (favours, care), „?"/„!" over the guards of a camp | they wave and call, and throw up their arms when helped; a guard lifts his weapon, speaks, and his cone on the ground changes colour. B2444 |
| names over 20 known people of the town | on the button: „Räägi · …". B2444 |
| a label over a parcel, a letter box, a stick, a stop, a garden, a bank | the thing itself, a ring on the ground or a real board. B2444 |
| the names of companions, of those one talks to and of whoever stands guard without a gun in a mission; the gangs' names | the button, the speaker's name on the line, their clothes. Those who shoot keep a name: one must know whom to fight. B2444 |
| „Pikk Hermann” over the tower, the names over the gates of the mini-games | the flag and the tower themselves, a small board on posts beside a gate (`markers()` of `city.js`), unless the place has a sign of its own (`named:true` in the game's manifest). The names of known places are on the map, and are said once at the edge of the screen on first coming there ([sights.md](sights.md)). B2411 |
| „0471” over a scooter, „KANDI KAST”, „4 km”, „LAHTINE VESI”, „POLITSEI” | plates on the thing and boards on posts. B2444 |

## What there is

Worked through on 02.01.2027. The points of a ring in the sky (`glider-course.js`), a rival's name (`run.js`), a player's pet and the sounds
of a fight (KLÕNK!) stay. No place has a name in the air: `tests/labels.test.mjs` takes the kind „place” from `glider-course.js` alone.

| File | Labels | Kind | Words in the code |
| --- | --- | --- | --- |
| `bags.js` | 1 | name | `b.mine?words.own:words.tag(b.name//'?')` |
| `balta.js` | 2 | speech | `text ; l.text` |
| `canvass.js` | 2 | name | `t ; '📢 '+s` |
| `chat.js` | 1 | speech | `b.text` |
| `crew-job-art.js` | 1 | speech | `text` |
| `glider-course.js` | 1 | place | `'+'+q.points` |
| `guns.js` | 1 | speech | `'KLÕNK!'` |
| `kevadtuli-art.js` | 1 | speech | `'VÕTA SÜLETÄIS!'` |
| `melee.js` | 3 | speech | `'TÕRJE!' ; text ; 'NOKAUT!'` |
| `mission-tricks-art.js` | 1 | speech | `i%2?'♪':'♫'` |
| `mob.js` | 2 | name | `lads[i] ; mob.boss.name` |
| `pets.js` | 2 | name | `n ; '♥ 🎂 ♥'` |
| `pickups.js` | 2 | name | `label(q) ; 'Võetud · '+w.name(by)` |
| `piro.js` | 1 | speech | `'♪ ♫ ♪'` |
| `plugins/arena/index.js` | 2 | name, need | `'ARVUTI' ; '!'` |
| `plugins/blocks/index.js` | 1 | name | `'ARVUTI'` |
| `plugins/ctf/index.js` | 1 | name | `'ARVUTI'` |
| `plugins/diamond/index.js` | 2 | name | `roles[i].toUpperCase() ; 'ARVUTI'` |
| `plugins/duel/index.js` | 2 | name, need | `'ARVUTI' ; '!'` |
| `plugins/lembitu/index.js` | 1 | name | `'Lembitu'` |
| `residents.js` | 1 | speech | `text` |
| `rob.js` | 1 | speech | `'RÖÖV!  −'+d.n+' €'` |
| `run.js` | 1 | name | `name` |
| `seaboss.js` | 1 | name | `boss.short` |
| `simulation.js` | 1 | name | `o.name` |
| `street-side.js` | 1 | speech | `l[0]` |
| `sync.js` | 5 | name | `crew?'◆ '+label:label ; '' ; titleOf(q.badge) ; fame[1] ; '★'.repeat(stars)` |
| `turniir.js` | 1 | speech | `text` |
| `vosu.js` | 1 | name | `words` |
| `witness.js` | 1 | speech | `text` |
| `wreck.js` | 1 | speech | `big?'KABUUM!':'PÕMM!'` |
