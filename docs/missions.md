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
  line:'Vii tühjad akud laokasti enne, kui valve tagasi tuleb.',   // one line for the phone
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

`tests/mission.test.mjs` checks every listed mission (`faults` in `mission-rules.js`): the names, places for six, the pay's cap, and no opponents within 25 m of a checkpoint. `debug:true` keeps one off the real server. `public/missions/proov.js` uses every kind once.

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
| `choose` | `id`, `text`, `options`, `secs` | all have answered or the time is up; the most voices win |

**A new kind** is an entry in `mission-steps.js` (the rules, for the server), one in `mission-art.js` (how it looks), one in `does` of `mission.js` (its words and what E does) and one in `dev/mission-bot.mjs`. `thing` is a small model in `props` of `mission-art.js`.

## What the engine does

`server/mission.mjs` runs one mission a party, four rounds a second. A page sends wishes (`server/msg/mission.mjs` lists them) with the run, step and part they are for; an old one is refused. Place, time, reach and rate come from the server's own copy of the player. A jump costs the time the way would have taken before the place counts, and what was carried stays behind.

- **Joining midway**: a member who is not in it sees one line and *Mine juurde* (E, the line's button, or the phone). It brings them to the checkpoint. Not with stars, in a vehicle or while opponents are within 25 m of it, and once in two minutes. Who then goes away without having finished a step is put back where they came from.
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
* **Meanwhile** the step has not begun: no opponents, no clock, and the players take no harm. Who sits in a car stops and watches. Who is in the air, in a taxi or in a room reads the words.
* **Late, back or after a restart**: `told` of the last scene is shown as text. A scene is never played twice in a run; a restarted server goes straight to the step.
* **Talk** never stops anybody: a subtitle, and a bubble over the speaker if they are near. The server queues it: one line at a time, `wait` between, the rest of a part's lines dropped when the part is over, and any line 15 s late. Each part is said once a run.
* **Voices**: without a clip there is only text. `node tools/voice-lines.mjs --add mission` puts all new lines of the missions in `voice/lines.json` in their speakers' voices; those of `debug` missions are left out.
* **The phone's „Lugu“** is the one app of the story: what is on, who is along, the acts, the side missions and *Kuldne Tõuks*. The party's page *Brigaad* opens from it and has no tile of its own. A real mission needs `act` (1–5) or `side` (whose it is); until the first one, players see only *Kuldne Tõuks*. Places come from `mission-starts.js`, so the map and the phone have one list.

Files: rules `public/scene-rules.js`, server `server/mission-film.mjs`, page `mission-scenes.js` (over `cutscene.js`), `mission-talk.js`, `story-acts.js`, `story-book.js`. `node dev/scenes.mjs --url …` checks them on three pages and three socket players.

## Pay

The whole pay the first time, 30 % after that, three times in 20 hours, then nothing. It needs half of the steps; who was there for less gets a repeat's pay for their part and may do it again in full. The money and the run's key are written together (`money.once`), so a run pays a player once whatever happens. A perk or a thing comes once a person. Who has not done `needs` may play along and has it done ahead.

## Perks

`public/perk-rules.js` has the numbers and the rules: 15 % at most, the larger of two on the same thing, four carried, not changed during a mission, and none for a minute after a player hurt another. Only *Salme supp* works so far. A new one is a line there and `w.perk('what')` (page) or `perkOf(w,p,'what',now)` (server) where the thing is worked out. `helpBy` of the engine is ready for a faster helping hand.

## Left open for later rows

- **B2012**: opponents and companions with minds of their own: a new kind, or `foes`, `tick` and `view` of `wave` and `escape`, with `foe()` in `mission-art.js`.
- **B2024**: `shown()` and `start` of each mission for the maps; the places of the current part are `view.go`.

## Trying it out

```
DEBUG=1 PORT=8890 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
node dev/mission.mjs --url http://127.0.0.1:8890 --mission proov                       # alone, on a real page
node dev/mission.mjs --url … --players 6 --pages 2 --phone --story --shots .debug/six   # six, two of them pages
node dev/mission.mjs --url … --players 2 --pages 0                                      # connections only, no browser
node dev/mission.mjs --url … --mission akud --step 1                                    # from a later step
node dev/mission-load.mjs --parties 20                                                  # what it costs the server
```

On a DEBUG server the phone's *Lugu* begins any mission from anywhere.
