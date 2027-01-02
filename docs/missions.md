# Missions and the party that plays them (B2011)

The main story ([story.md](story.md)) is played in missions by a **party** (in the game *brigaad*) of one to six. This page is for whoever writes a mission or a new kind of work. The party is not a players' gang (*jõuk*, in the code `crew`): it is free, lasts an evening and owns nothing.

## A new mission

One file and one line:

1. `public/missions/<id>.js` exports `mission`, plain data (functions only in `when`).
2. `public/missions.js`: the import and its place in the list, in the order of the story.

Nothing else is touched, so several missions can be written at the same time. A whole one:

```js
// public/missions/akud.js
export const mission={
  id:'akud',                                         // a-z0-9, also the key in the database: never changed later
  title:'Kõik akud ajaga',
  line:'Vii tühjad akud laokasti enne, kui valve tagasi tuleb.',   // one line for its card on the map
  start:{x:1611,z:1214,a:.5,label:'Staadioni tänav'},              // E begins it here
  minutes:8,people:[1,6],
  pay:120,                                           // euros to each, the first time
  perk:'soup',                                       // rarely: perk-rules.js; once a person
  needs:['proloog'],                                 // who begins it must have done these
  steps:[
    {id:'kogu',text:'Akud tuleb kasti viia',         // text: the line for who may still join
      cp:{x:1611,z:1214,a:.5},                       // the checkpoint; a step without one uses the last
      do:[
        {kind:'reach',text:'Mine hoovi',at:{x:1640,z:1230},r:6},
        {kind:'carry',text:'Vii akud kasti',name:'aku',thing:'box',n:[2,1],  // two for one player, one more for each other
          items:[{x:1650,z:1240},{x:1655,z:1236},{x:1660,z:1231},{x:1648,z:1226},{x:1643,z:1246},{x:1662,z:1242},{x:1666,z:1236}],
          to:{x:1640,z:1230,r:4}}
      ]},
    {id:'valve',text:'Valve tuli tagasi',do:[
        {kind:'choose',id:'kuidas',text:'Valve tuleb!',options:[{id:'jookse',text:'Jookseme'},{id:'jaa',text:'Jääme'}]},
        {kind:'escape',text:'Jookse valve eest ära',name:'Valvur',from:{x:1625,z:1250},n:[1,1],when:c=>c.kuidas==='jookse'},
        {kind:'wave',text:'Pane valve pikali',name:'Valvur',at:{x:1650,z:1262},n:[2,1],when:c=>c.kuidas==='jaa'}
      ]}
  ]
}
```

`tests/mission.test.mjs` checks every listed mission (`faults` in `mission-rules.js`): the names, places for six, the pay's cap, and no opponents within 25 m of a checkpoint. `debug:true` keeps one off the real server. `public/missions/proov.js` and `proovkaks.js` use every kind once.

**A step** is what is begun again when everybody is down, and where a mission goes on after a break. **Its parts** (`do`) are done one after the other. `when(chose)` leaves a step or a part out by the earlier choices. Put a checkpoint where nobody is shot at, and a fight behind at least one of them.

Text is short, plain Estonian: what to do now, not what it is for. The numbers (`2/3`, `12 s`) are added by the page.

## The kinds of work

`n` is a number, or `[for one, for each one more]`: more players mean more opponents and places, never tougher ones. The list of places must have enough for six.

| kind | fields | done when |
|---|---|---|
| `reach` | `at`, `r`, `all` | somebody (with `all` everybody at the mission) is there |
| `carry` | `items`, `n`, `to`, `name`, `thing` | all are at `to`; without `to`, picked up |
| `hold` | `spots`, `n`, `r`, `secs` | each place was held that long; one player holds one, a left one waits |
| `wave` | `at`, `n`, `name` | all opponents are down |
| `escape` | `from`, `n`, `name`, `speed`, `gap`, `secs`, `to` | nobody within `gap` m for `secs`, or everybody at `to` |
| `use` | `spots`, `n`, `secs`, `verb`, `name`, `thing` | each was worked at that long |
| `fight` | `at`, `n`, `name`, `gun`, `dress`, `lines` | all opponents are down (B2012, below) |
| `sneak` | `guards`, `n`, `to`, `all`, `range`, `name`, `dress`, `lines` | somebody (with `all` everybody) whom no guard is after is at `to` |
| `chase` | `from`, `n`, `name`, `car`, `speed`, `gap`, `secs`, `to` | no car within `gap` m for `secs`, or everybody at `to` |
| `choose` | `id`, `text`, `options`, `secs` | all have answered or the time is up; the most voices win |

**A new kind** is an entry in `mission-steps.js` (the rules, for the server), one in `mission-art.js` (how it looks), one in `does` of `mission.js` (its words and what E does) and one in `dev/mission-bot.mjs`. `thing` is a small model in `props` of `mission-art.js`.

One of `stand` with `part: 1` is there during that part of the step only. What is `held` hangs the right way up, with `over: true` upside down. Somebody of `folk` with `ghost: true` stands there pale and seen through (`ghostly` in `mission-rist-art.js`) (B2394). Any part may have `torch: true`: everybody on foot carries a torch that lights the ground (`hand-torch.js`, light kit). The words of a kind may also have `afloat(s,d)` (what E does in a boat) and `goal(s,d)` (where the arrow points for this player) (B2394).

## Companions and opponents (B2012)

People the server runs, in the same place for everybody. All of it is plain fields:

```js
export const mission={
  id:'hoov',title:'Hoovist läbi',line:'Too Liis hoovist välja.',
  start:{x:-2578,z:-424,a:0,label:'Pelguranna hoov'},minutes:6,people:[1,6],pay:120,
  with:['rasmus'],                                   // who comes along all the way: mission-people.js
  solid:[[-2570,-440,6,2.5,.3]],                     // what stands there and the map does not know: x, z, width, depth, turn
  steps:[
    {id:'hiili',text:'Hoovis käivad valvurid',cp:{x:-2570,z:-422,a:0},do:[
      {kind:'sneak',text:'Hiili hoovi taha',name:'Valvur',n:[2,.5],to:{x:-2634,z:-494,r:4},
        guards:[{way:[{x:-2566,z:-472},{x:-2566,z:-504}]},                // each walks his round; one place with an `a`: he stands
          {way:[{x:-2608,z:-504},{x:-2608,z:-468}]},{way:[{x:-2586,z:-506},{x:-2586,z:-482}]},{way:[{x:-2624,z:-476},{x:-2598,z:-462}]}],
        with:['rasmus',{who:'liis',at:{x:-2573,z:-420}}],                 // for this part: Liis waits there
        talk:[{who:'liis',text:'Mina vaatan tänavat.'},{who:'rasmus',text:'Sosistame!'}]}    // companions speak and stand in scenes without an entry in `folk`
    ]},
    {id:'kaklus',text:'Suvilamehed tahavad hoovi',cp:{x:-2634,z:-462,a:0},with:['rasmus','liis'],do:[
      {kind:'fight',text:'Pane nad pikali',name:'Suvilamees',at:{x:-2588,z:-490},n:[3,1]},
      {kind:'fight',text:'Nad tulistavad, mine varju',name:'Vuntsidega mees',dress:'tuhin',gun:true,at:{x:-2574,z:-496},n:[2,.5]}
    ]},
    {id:'soit',text:'Autoga minema',cp:{x:-2604,z:-411,a:-1.6},with:['rasmus','liis'],do:[
      {kind:'chase',text:'Sõida eest ära',name:'Must buss',car:'Van',n:[1,.4],to:{x:-2380,z:-276,r:9},
        from:[{x:-2542,z:-450},{x:-2533,z:-452},{x:-2522,z:-452}]}
    ]}
  ]
}
```

**Companions** (`server/minds.mjs`) walk in the player's own track: the server keeps it with height and room, so they come round every wall, through every door, up every stair and over every fence the player did, and cannot get stuck. They are drawn a little to the side of it where the page finds room. They take free seats in a car (a player who wants the seat gets it), stand along in a bus or tram, and get out. Left behind (a flight, a swim, a ride without a seat, over 45 m) they come after unseen: behind the player's back, and after 14 s wherever it is seen least.

They go with whoever began the mission, or else with somebody who is there. They help when there are fewer than three players: both of them for one, the first for two, nobody for three. A kind says what they could do in `help()`: `hold`, `carry`, `use` and `fight` have it. Alone, a part with two places can therefore be done without a second player only if companions are along. They lift a player who lies within 40 m, twice in one try of a step. Nobody aims at them, they do not fall, and no part waits for them.

A new companion is an entry in `public/mission-people.js`: name, looks (the numbers of `appearance.js`), and lines for what happens by itself.

**Opponents** (`public/mission-foes.js`). `fight`: a ring round whom they are after, two at a time go in, wind up for half a second (step back or guard with the block), then back off; the badly hurt keep away for a while. With `gun` they keep 12 m and two of them fire every 2.6 s when nothing is in between. `sneak`: a guard sees 17 m in a cone that is drawn on the ground, hears running 9 m, walking 3 m and a vehicle 16 m off, looks (`?`), chases (`!`), calls those within 22 m, searches for 13 s and gives up. `chase`: along the car streets, and close by in the player's own track, so never through a house; they tire after a minute. They do not collide with the players' cars, they ram: 6 health in a car, 14 on foot.

**The ground** (`server/mind-ground.mjs`) is made of the bundled map: houses with courtyards and passages, water and bridges, in half-metre cells. Fences, stalls, parked cars, trees and anything built by hand are only on the pages. `node dev/mission.mjs` counts how often a character stood in one and says where; name it in `solid`, or move the guard's round. A way is looked for within some 100 m.

What the pages hear is a row for each that changed, `cast` in `server/msg/mission.mjs`; they are drawn 450 ms late by the server's clock. A kind with characters gives `cast()`, and its art asks `sample()` of `mission-cast.js` for the place. Nothing of them is on disk: after a restart they begin with the step.

## What the engine does

`server/mission.mjs` runs one mission a party, four rounds a second. A page sends wishes (`server/msg/mission.mjs` lists them) with the run, step and part they are for; an old one is refused. Place, time, reach and rate come from the server's own copy of the player. A jump costs the time the way would have taken before the place counts, and what was carried stays behind.

- **Joining midway**: a member who is not in it sees one line and *Mine juurde* (E, the line's button, or the map). It brings them to the checkpoint. Not with stars, in a vehicle or while opponents are within 25 m of it, and once in two minutes. Who then goes away without having finished a step is put back where they came from.
- **A lost connection**: the place is kept five minutes, for any device of the same player. What they carried lies where they were.
- **Down** within 300 m of the mission: no ambulance, fee or bag. A mate helps up in 3 s (50 health); after 20 s one is back at the checkpoint (80 health); when all lie, the step begins again. Everywhere else dying is as before.
- **A restart of the server**: the party and the step are on disk (each step, each change, once a minute and at the stop). Who comes back within ten minutes is in the same party, and the step begins again at its checkpoint.
- **Left unfinished**: each player keeps their own checkpoint and begins there next time.

## Scenes seen together, and talk (B2013)

A **scene** is for a turn of the story that play cannot show; use few. It stands on a step and plays before the step begins. Write it where the mission is, with the characters in `folk`:

```js
folk:{velda:{name:'Supi-Velda',voice:'w2',look:1,profile:{…}}},   // voice: w, w2, m, m2; look and profile as of `characters` in story-rules.js
steps:[{id:'supp',text:'…',cp:{x,z,a},
  scene:{
    at:{x,z,a},                                   // the anchor; points are [side, up, ahead] from it, as in cutscene-rules.js
    told:'Velda keedab suppi. Pliidid on külmad.', // two sentences for who comes late
    cast:[{who:'velda',at:[-.5,1.1],face:[0,-1.6]}],
    party:[[0,-1.6],…six],                        // optional: where the players stand
    shots:[{cut:{pos:[.9,1.75,-3],look:[-.4,1.45,1.1]},dur:5}],
    lines:[{who:'velda',text:'Supp on külm.'}]},
  stand:[{who:'velda',at:{x,z,a}}],               // who stands there during the step and looks at whoever is near
  do:[{kind:'reach',…,talk:[
    {who:'velda',text:'Siiapoole!'},
    {who:'velda',text:'Kiiremini!',wait:3},       // seconds after the line before
    {who:'velda',text:'Võti on mul.',keep:true},  // said also when the part is over already
    {who:'velda',text:'Tasa!',when:c=>c.viis==='vaikselt'}]}]}]
```

`faults()` (and so `npm test`) refuses a scene over 60 s, more than 90 s of them in a mission, a line over 110 letters, two figures in one place and a camera that goes through a head when all six stand there.

* **One clock.** The server says when a scene begins (1.2 s ahead) and ends; every page works out its place in it from the server's clock, so a slow page skips and does not lag. The players' figures in it are copies in the order of the party.
* **Skipping.** Hold Esc, Space, ✕ or a finger. More than half of those watching must want it: 1 of 1, 2 of 2, 2 of 3, 4 of 6. A page says every 2 s that it watches; one never heard of counts for 3 s and one gone quiet for 6 s, then the rest decide. If nobody watches it is over.
* **Meanwhile** the step has not begun: the companions stand still (whoever watches sees only the scene's own `cast`), no opponents, no clock, and the players take no harm. Who sits in a car stops and watches. Who is in the air, in a taxi or in a room reads the words.
* **Late, back or after a restart**: `told` of the last scene is shown as text. A scene is never played twice in a run; a restarted server goes straight to the step.
* **Talk** never stops anybody: a subtitle, and a bubble over the speaker if they are near (not on an upright screen, where the two would lie over one another). The server queues it: one line at a time, `wait` between, the rest of a part's lines dropped when the part is over, and any line 15 s late. Each part is said once a run.
* **Voices**: without a clip there is only text. `node tools/voice-lines.mjs --add mission` puts all new lines of the missions in `voice/lines.json` in their speakers' voices; those of `debug` missions are left out.
* **The map's „Missioonid“** (B2418; key M) is the one place of the stories: the invitations, what is on, who is along, the acts, the regions' stories, what was found in town and *Kuldne Tõuks*. Choosing a row moves the map there and opens the start's card, the same as pressing its sign: *Näita teed*, and near by *Alusta*, *Jätka* or *Algusest*. The party's page *Brigaad* is in the phone and opens from there too. A real mission needs `act` (1–5) or `side` (whose it is).
  * `story-rows.js` says what there is, as plain rows, and knows nothing of where it is drawn; `story-book.js` gathers what it needs and does what its buttons say; `map-panel.js` draws it. Another list that belongs to places (the sights, B2411) is one more `tab({…})` of `map-panel.js`.
  * From far off a story is one badge with how many are done („Hiiumaa · 2/7“, `gathered` in `big-map-rules.js`); nearer its missions stand apart, those done pale, the one to do now larger with a white edge.
  * An invitation, or a story one has not seen in the list, puts a dot on the small map and on *Kaart* in the menu, never on the phone.

Files: rules `public/scene-rules.js`, server `server/mission-film.mjs`, page `mission-scenes.js` (over `cutscene.js`), `mission-talk.js`, `story-acts.js`, `story-rows.js`, `story-book.js`, `map-panel.js`. `node dev/scenes.mjs --url …` checks them on three pages and three socket players.

## Act I and what it brought (B2014)

**The switch**: `RELEASED` in `public/missions.js` says how many missions of the main story, in their order, are open to players. `0`: nothing of it is seen anywhere, not on the map, and the server refuses to begin one. A DEBUG server shows them all.

More kinds of work, all plain data, usable in any mission. `most` is how many mistakes are allowed; each lost try makes the next one a little milder.

| kind | fields | done when |
|---|---|---|
| `swap` | `items` (`no`), `want`, `n`, `from`, `secs`, `most` | so many of the wanted numbers have a new battery |
| `blink` | `spots`, `also`, `n`, `secs`, `wait` | so many blinking scooters were hushed in time |
| `stray` | `way` (a loop), `from`, `tire`, `to`, `memm` | what rides off by itself was cornered or run flat and brought to `to` |
| `haul` | `ride`, `to`, `most` | the van is at `to`; hard braking and bumps count |
| `hide` | `from`, `to`, `spots`, `guards`, `n` | the scooter came from hiding place to hiding place to `to` |
| `answer` | `asks` (`who`, `text`, `options`: `ok`, `who`, `say`), `most` | every question was answered |
| `polite` | `at`, `to`, `from`, `n`, `tricks` (`how`: `kast`, `lugu`, `pilt`, `uks`), `most` | 0471 was led on foot to `to`; tricks stop those who run after it |
| `roll` | `pile`, `patch`, `to`, `sizes` | the snowballs are rolled and lifted |
| `watch` | `at`, `from`, `n`, `secs`, `way`, `who`, `most` | so long nobody took a picture and nobody moved when looked at |

| `aisle` | `n`, `most`, `front`, `back`, `heavy`, `ask` | everybody of the other side was helped off the tram; lost when they pulled 0471 away `most` times |

| `ambush` | `way`, `hides` (`name`), `who`, `range` | whoever came along `way` with a torch was jumped at while his head was in the heap at its end; seen, he runs and the step begins again (B2109) |
| `tail` | `way` (300 m or more), `from`, `ride`, `car`, `speed`, `near`, `secs`, `boxes` (metres along it), `least` | the car ahead was followed within `near` m for `secs` in the vehicle `ride`; its boxes fall off and slow it, before `least` of them it cannot be held (B2109) |

| `guard` | `targets`, `from`, `n`, `secs`, `most`, `name`, `verb` | the time is over and fewer than `most` targets were spoilt; whoever fiddles with one runs when lit in the face with E (B2111) |
| `gust` | `items`, `n`, `to`, `mid` (`r` 6 or more), `blow`, `load` | `n` loose things are tied down at `to`; in a blast only what is held with E stays in the hand (B2111) |
| `sweep` | `field` (`x`, `z`, `a`, `w`, `d`), `n`, `to`, `hold`, `secs`, `need` | `need` of the litter was gathered by walking over it and emptied at `to` (B2111) |
| `doubt` | `way`, `to`, `ride`, `riders`, `claims` (`m`, `pool`: `who`, `text`, `ok`, `end`, `thing`), `most`, `id` | the truck came to `to` past every claim; the riders in its bed say something 230 m and more before each place, and what most believed when it is passed counts. `most` wrong ones and it begins again from there. Whoever lies holds their nose. With `id` the last answer is chosen: `usun` or `ei` (B2394) |
| `beam` | `lamp` (`up`: no lower than that), `bay`, `coast`, `shoals`, `way`, `ships`, `gate`, `foot`, `shore`, `fire`, `first`, `wind` | `ships` ships came past `gate` by the light of a lighthouse turned by hand. They follow the light ahead of them, slowly; the false light at one of the `fire` places draws them in until the beam rests on it a second or somebody on the shore puts it out. With two or more, E takes one to the shore; alone the keeper does that half. Measures in metres east of `bay` and out to sea. The course, by the same rule as the server's, is drawn ahead of the ship: green, or red where it ends on the rocks (B2394) |
| `salvage` | `shore` (`x`, `z`, `out`: the way to the sea), `coast`, `boats`, `foot`, `home`, `things`, `thing`, `n`, `need`, `more`, `tow` or `hold`, `stones`, `rivals`, `base`, `stay` | `need` of the `n` things rolling in the breakers are on the sand. E hooks one only at the top of a wave; `tow`: one at a time on a rope, `hold`: so many in the boat. `rivals` take them to their `base` meanwhile, and a wave off a fast boat close by shakes them off. The boats are lent for the part (`embarkLent` in `boats.js`). Measures along the shore and out from it (`toSea`) (B2394) |
| `flock` | `herd`, `pens`, `guards` (a round each), `spots` (`verb`, `name`), `edge`, `n`, `most` | everything at `spots` was looked at by sheep: in a fleece one goes on all fours by itself, and running (the game's sprint) gets one up. What rouses a guard who sees one: two legs, being away from the flock, moving while it grazes. The flock follows its ram round the `pens`, or to hay (E), one bale at a time. Caught: back to `edge`; `most` times and it begins again with what was found (B2394) |
| `flood` | `line`, `speed`, `lead`, `washes` (`m`, `w`, `off`), `to`, `most` | all are at `to` at the end of a spit, with the sea over it `lead` metres behind. At each of `washes` a wave runs right across every 9 s; whoever is in it is set back (B2394) |
| `mask` | `guests` (`who`, `x`, `z`, `tale`, `fits`, `slips`), `seer`, `n`, `most` | the `n` guilty of the guests are blamed, others in every game. E hears the tale, then lifts the lantern: the `seer` says what is seen, `fits` or `slips`, never who it is. E means the nearest not looked at yet; whoever was can be blamed when none of those is in reach. `most` wrong words and it begins again with others. Somebody of `folk` with `mask` wears that mask (`mission-mask-art.js`) (B2394) |
| `sheets` | `from`, `sheets`, `gate`, `names` | those under the sheets at `from` are held: the first pull takes the sheet and they run to another, the second holds them. They go to `gate` while nobody's torch is on them (`lit`); one there and it is lost (B2394) |
| `rist` | `wait` | everybody here has set up a cross of their own on Ristimägi, with the hill's own E (`hiiu-work.js`): the real one, which stays. After the first the others have `wait` s (90) (B2394) |
| `wake` | as `salvage`: `shore`, `coast`, `boats`, `foot`, `home`, `stones`; `course` (`[[u,v],…]`), `holds`, `things`, `secs`, `who`, `name` | the boat of `who` goes round `course` from the moment somebody is at sea. Who keeps within 9 m of it for some five seconds wins a hold: it throws the next of `things` overboard and shoots off; after the last its engine stops and all are put ashore at `foot`. Things and stones slow a boat for a moment; a hold once won is kept when the step begins again (B2394) |
| `cellar` | `at` (`x`, `z`, `a`), `n`, `secs`, `from` (rooms), `names`, `rooms` (a word for each of the 15) | whoever run through the cellar at `at` (`n` of them, three at most) are gripped three times each; after each of the first two one tears loose and all doors fly open. E shuts a door: he has to kick it open, so shut doors make dead ends. The baron tells every few seconds which room he is in. The building is drawn and solid only for those in the part, and one who comes back above it is led down; the ground under it must be free and even. Grips once won are kept when the step begins again; each lost try gives a quarter more time, double at most, and from the third on he is slower and stops for breath (`quips.puff`), so that one who only walks wins it too (B2394) |
| `lights` | `shore` (`x`, `z`, `out`: the way to the sea), `marks` (`[along, side]`), `rides`, `n`, `secs`, `ship` (`from`, `off`, `shoal`, `to`), `yard` | `n` vehicles stand still on their marks on the shore, noses to the sea: each is lit by itself, without a key, and stays when left on foot. The ship turns to the line as it grows; at the `shoal` with too few it is lost, when all are lit it comes in, sounds its horn, shows its side and sails on. The vehicles are the step's `cars` (B2394) |

`chase` also has `through` (they push traffic aside), `ride` (one of them has to bring this vehicle, B2110), `crates: [a, b]` (boxes to throw from the car), and `most` (how often they may ask you to stop).

More fields, of a mission, a step or a part:

- B2109: `owner: true` of a mission: it belongs to the story of whoever begins it. They alone decide in `choose`, it is kept for them alone and is over when they leave; `friend` is what whoever helps is paid. Whether it is open says `own` in `missions.js` on the page and `server/waste-story.mjs` on the server. The companion `tootaja` is then one of the owner's own staff.
- B2110: what the server knows about a decision comes back into `chose` once it is made (`answers(uid, part, pick)` of `missionEngine`), so a later `when` can use it; an owned job may be open again after a day (`mayAgain` in `waste-family-rules.js`).
- B2111: `sky` of a step: its weather (`weather-rules.js`), on the pages of those who play it only. `blink`: `look: 'kast'` (bin lids) and `verb`. `haul`: `top` (the thing on the roof, `''` for none), `roof` and `back` (where), `seat` (its words); `reach` of any part: metres from the straight way within which one still takes part (300), for streets that go far round. `use`: quips `done0`, `done1` …. A line of `quips` may have `when(chose)`.
- `see: {x, z}` of a part: whoever stands still is turned to it when the part begins. `riders` of a `reach`, `use` or `carry`: who sits in the back of the truck meanwhile. `held` of a `hold`: what the first of the party has in the hand, upside down. `up` of `at`, `to` or an item: how high it is, in a tower or on a table (B2394).
- `bring: true` of a step: whoever is on foot is at its checkpoint at once, for another hour and place.
- `when(chose)` of an option of `choose`, of somebody in `stand` and of a thing in `show`: only then there. `sit: true` in `stand`: on a chair. `fire: true` of a thing in `show`: a fire burns there and lights who stands round it (B2394).
- `carry`: `load` (the pace left, 0 to 1), `gentle` (m/s; who is faster drops it), `up` and `ahead` (metres, how something big is held).
- `hold`: `ride` (only standing in this vehicle), quips `done0`, `done1` … when that place is done.
- `answer`: `secs` (then the option with `wait` counts: silence), `listen: true` (the first question waits for the part's `talk`).
- `stray`: `look: 'koer'` with `name`, `power`, `flat`, `verb` runs as a dog.

- `hour`: the time of day for those who are in the mission, on their own pages only. Buses, shops and jobs keep the city's clock (`G.clock`). `sky` does the same for the weather; a step's own goes before the mission's.
- `cars: [{id, type, x, z, a, color}]`: a car that stands ready during the step (`server/mission-cars.mjs`). A wrecked or lost one comes again.
- `show: [{thing, at, when?}]`: things that only stand there. `lumi` is a patch of snow lying on the slope, so there is snow in any season.
- `up` of somebody in `stand`: metres above the ground, for a balcony.
- `lost`: what is said when the step begins again.
- `hit` (B2352) makes one fight or one watch milder than the rest. `fight`: `{dmg, wind, rest, most, warn, help, shy}`; for `warn` ms after they have seen somebody nobody strikes, the quip `seen` is said (it waits for the line in the air and goes before the others) and the line on the screen counts down; `shy`: ms before the next goes in once a player has struck one; `help`: ms between a companion's blows. `sneak`: `{dmg, every, warn}`, `warn` ms from the shout to the first blow. Without `hit` the numbers are `F` and `S` of `mission-foes.js`. Standing still must still lose (`tests/waste-family-missions.test.mjs`).
- `quips: {key: [{who, text}]}`: what the characters say when something happens; one of the list, never two at once.

- `gentle: true` of a mission: its chasers hurt nobody, so one may join beside them (else the party's checkpoint has to be clear first).
- `parked: line`: a special tram that stands with open doors during the step.
- `tram: line`: the step is played aboard. Everybody is brought in, a new tram drives for each try, and it stays for the next steps with the same line. `riders: [{who, x, z, a, sit, away}]` are its passengers, in the tram's own metres; `away` has only its look, no name tag.
- `guard`, `verb`, `rest` of `hide`: what the seekers are called, what one does to keep them talking, what the line says before 0471 is taken.

**The inside of a moving tram** (part 2 of B2016). `public/special-tram.js` has lines that are in no timetable: they drive a stretch of the ordinary track, only for their riders, with jolts between the stops. Inside, a player walks by the ordinary rules of riding (`buswalk.js`: seats, poles, windows, aisle), `fling` throws whoever holds no pole, and `block` keeps people from walking through each other. `public/tram-fight.js` has the rules of the fight (bell, brake, shove, open doors) without knowing the mission, so another job can use the same tram and fight. A new line is an entry in `special-tram.js`.

Rules: `mission-tricks.js`, `mission-polite.js`, `mission-snow.js`. Their looks: `mission-tricks-art.js`. Their words and buttons: `mission-tricks-ui.js`.

## Pay

The whole pay the first time, half of it after that, three times in 20 hours, then nothing. Set it by the measured time (`node dev/tale-times.mjs`), €12–15 a minute and at most €600; the end screen says what the next time brings. The first-time pay changed with B2249, so who did a mission before gets it once more. It needs half of the steps; who was there for less gets a repeat's pay for their part and may do it again in full. The money and the run's key are written together (`money.once`), so a run pays a player once whatever happens. A perk or a thing comes once a person. Who has not done `needs` may play along and has it done ahead.

## Perks

`public/perk-rules.js` has the numbers and the rules: 15 % at most, the larger of two on the same thing, four carried, not changed during a mission, and none for a minute after a player hurt another. *Salme supp* and *Viimane reisija* (helping a mate up, `helpBy` of the engine) work so far. A new one is a line there and `w.perk('what')` (page) or `perkOf(w,p,'what',now)` (server) where the thing is worked out.

## Left open for later rows

- **B2024**: `shown()` and `start` of each mission for the maps; the places of the current part are `view.go`.

## Trying it out

```
DEBUG=1 PORT=8890 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
node dev/mission.mjs --url http://127.0.0.1:8890 --mission proov                       # alone, on a real page
node dev/mission.mjs --url … --players 6 --pages 2 --phone --story --shots .debug/six   # six, two of them pages
node dev/mission.mjs --url … --players 2 --pages 0                                      # connections only, no browser
node dev/mission.mjs --url … --mission akud --step 1                                    # from a later step
node dev/mission-load.mjs --parties 20                                                  # what it costs the server
OFFLINE=1 node dev/mission-load.mjs --parties 8 --foes 12 --kind fight                  # with 12 opponents and 2 companions each
node --import ./dev/mission-ways.mjs server.mjs                                         # a server for the next one
node dev/mission-ways.mjs --url …                                                       # do companions come along ten different ways?
```

`--every 8` takes a picture every 8 s, and `PACE=4.7` walks as fast as a person jogs (7 m/s without it), so the times are those of play.

On a DEBUG server the map's *Missioonid* begins any mission from anywhere. `node dev/stories-check.mjs` plays the panel with a mouse, keys, a controller, a finger and two players.
