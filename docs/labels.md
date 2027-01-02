# Floating labels: what hangs in the air and why

A label in the air is the cheapest way to say something and the worst looking one: the player reads it instead of looking. B2433 takes away
those that say „this person needs something": there a scene, a gesture and one spoken line do it ([chores.md](chores.md)). This list has every
place in `public/` that makes one (`sign(…)` with its tenth argument true), so that a new one is a decision and not a habit:
`tests/labels.test.mjs` fails when a file makes more or fewer than its row says.

**Before you add one:** can it be seen instead? Somebody who waves, a thing that is empty or broken, a light. Words that somebody says go into
`bubble()` of `chats-bubble.js` (text of the page, sharp at every distance, no draw). Only then a row here, with the reason.

| Kind | What it is | Its fate |
| --- | --- | --- |
| need | a sign that somebody wants something or that a thing is to be fetched | goes; B2433 takes them one after another, each with a scene |
| speech | words somebody says or a sound one sees | the words stay, as `bubble()` of the page wherever the module is opened next |
| name | whose face it is: players, those one looks for in a mission, known people | stays: without it nobody knows whom they met |
| place | a mark over a place or a thing | open: each to be judged by itself, a real board or plate on the thing is better |

## What is gone

| Was | Now |
| --- | --- |
| `chores.js`: a post with a round „!" for each of the 18 village chores | the 18 scenes of `chores-art.js` with their people, B2433 |
| what somebody says, drawn as a picture in the 3D view by 50 files | `sayOver(g,text,x,y,z)` of `chats-bubble.js`: called where `sign()` was and taken away by `dispose()` like it, but the text stands on the page: sharp at every distance, never wider than the screen, none over another, none through a house, no draw. B2444 |

## What there is

The kind was given by the words when the list was begun (02.01.2027); only `chores.js` has been worked through. Where a row says need, it waits for its turn.

| File | Labels | Kind | Words in the code |
| --- | --- | --- | --- |
| `airlift.js` | 1 | need | `'SOS'` |
| `bags.js` | 1 | name | `b.mine?words.own:words.tag(b.name//'?')` |
| `balta.js` | 2 | speech | `text ; l.text` |
| `bank.js` | 1 | place | `'€'` |
| `business-hall.js` | 1 | place | `'0%'` |
| `camp.js` | 1 | need | `'OKSAD'` |
| `camps.js` | 2 | need | `'?' ; '!'` |
| `canvass.js` | 3 | name | `c.kind==='party'?c.party.name:c.fund.name ; t ; '📢 '+s` |
| `care.js` | 4 | need, name | `'?' ; need.cat ; c.need.whose+' kodu' ; '♥'` |
| `cemetery.js` | 2 | place | `'Kalmistu' ; 'Mälestusmärk · Mälesta (E)'` |
| `chat.js` | 1 | speech | `b.text` |
| `cider.js` | 1 | name | `colleague.name` |
| `city.js` | 1 | name | `m.name` |
| `codriver.js` | 1 | name | `'KAARDILUGEJA'` |
| `concerts-play.js` | 1 | name | `roamer.name+' · E jootraha'` |
| `courier-way.js` | 1 | need | `'J · TEINE PAKK'` |
| `crew-job-art.js` | 1 | speech | `text` |
| `deals.js` | 1 | place | `firms[f].name` |
| `depots.js` | 1 | place | `'PÄÄSTE'` |
| `dish.js` | 1 | place | `'Legendaarne roog · €'+dish.price` |
| `fares.js` | 2 | need | `'TAKSO!' ; 'L · SÕIT'` |
| `farm.js` | 1 | place | `site.name` |
| `favours-art.js` | 1 | speech | `text` |
| `favours-play.js` | 4 | need, name | `'?' ; '✗' ; c.who.split(' ')[0]+' '+c.q.g+' kodu' ; '?'` |
| `favours.js` | 2 | need | `'!' ; '♥'` |
| `flag.js` | 1 | place | `'Pikk Hermann'` |
| `gangs.js` | 2 | name | `sides[side].name ; text` |
| `garden.js` | 1 | place | `'Aed'` |
| `gifts.js` | 1 | place | `'🎁 Kuller · '+(gift.from||'kink')` |
| `glider-course.js` | 3 | place | `'+'+q.points ; 'TÕUSEV ÕHK' ; 'TUULEIIL'` |
| `glider.js` | 1 | place | `'PARAPLAAN €'+fee` |
| `guns.js` | 1 | speech | `'KLÕNK!'` |
| `hangar.js` | 1 | name | `person.name` |
| `hitch.js` | 2 | need | `'→ '+to.name ; 'HÄÄLETAJA · SIHT'` |
| `idavirumaa.js` | 2 | place | `plant.name.toUpperCase() ; monument.name.toUpperCase()` |
| `island-market.js` | 1 | place | `'KURESSAARE TURG'` |
| `island-work.js` | 1 | need | `'AUK AIAS'` |
| `jasper.js` | 1 | name | `name` |
| `jobs.js` | 1 | need | `'J · PAKK'` |
| `kaarealune.js` | 1 | name | `talk.name` |
| `kapajev.js` | 1 | name | `name` |
| `kevadtuli-art.js` | 1 | speech | `'VÕTA SÜLETÄIS!'` |
| `kilekott.js` | 1 | name | `q.name+' · '+q.role` |
| `maestro.js` | 1 | name | `who` |
| `mayors.js` | 1 | name | `actor.name` |
| `melee.js` | 3 | speech | `'TÕRJE!' ; text ; 'NOKAUT!'` |
| `mission-art.js` | 4 | need, name | `'0471' ; '?' ; '!' ; d.name//'Jälitaja'` |
| `mission-bay.js` | 3 | need | `'LAHTINE VESI' ; 'VALE TULI' ; 'ÕIE'` |
| `mission-cast.js` | 1 | name | `man.name` |
| `mission-firm-art.js` | 2 | need, name | `'?' ; name` |
| `mission-flock-art.js` | 3 | name, need | `'Leiger' ; '?' ; '!'` |
| `mission-isle-art.js` | 4 | place, name | `'ÕUDNE HIIUMAA' ; '4 km' ; 'TÄHTSAD PABERID' ; folk[who].name` |
| `mission-mask-art.js` | 1 | need | `'✕'` |
| `mission-sea-art.js` | 1 | place | `'KANDI KAST ON KINDEL KAST'` |
| `mission-talk.js` | 1 | name | `name` |
| `mission-tricks-art.js` | 4 | speech | `no ; 'SEISA!' ; i%2?'♪':'♫' ; 'Pilt?'` |
| `mob.js` | 2 | name | `lads[i] ; mob.boss.name` |
| `office-lot.js` | 1 | place | `'KHB'` |
| `pets.js` | 2 | place | `n ; '♥ 🎂 ♥'` |
| `pickups.js` | 2 | name | `label(q) ; 'Võetud · '+w.name(by)` |
| `piro.js` | 1 | speech | `'♪ ♫ ♪'` |
| `places.js` | 1 | place | `'i'` |
| `plugins/arena/index.js` | 2 | name, need | `'ARVUTI' ; '!'` |
| `plugins/blocks/index.js` | 1 | name | `'ARVUTI'` |
| `plugins/ctf/index.js` | 1 | name | `'ARVUTI'` |
| `plugins/diamond/index.js` | 2 | name | `roles[i].toUpperCase() ; 'ARVUTI'` |
| `plugins/duel/index.js` | 2 | name, need | `'ARVUTI' ; '!'` |
| `plugins/lembitu/index.js` | 1 | name | `'Lembitu'` |
| `police-play.js` | 2 | name | `'POLITSEI' ; label` |
| `powers.js` | 1 | name | `coach.name+' · ⚡ '+coach.drink` |
| `rail.js` | 3 | place | `label ; 'RONG' ; label` |
| `reaalkool.js` | 1 | place | `'Reaali vilistlased'` |
| `residents.js` | 1 | speech | `text` |
| `rob.js` | 1 | speech | `'RÖÖV!  −'+d.n+' €'` |
| `run.js` | 4 | place | `name ; 'JOOK' ; c.fork[k] ; next+1===R.gates?'FINIŠ':next+1+' / '+R.gates` |
| `seaboss.js` | 1 | name | `boss.short` |
| `shady.js` | 1 | name | `name` |
| `simulation.js` | 2 | name | `o.name ; text` |
| `street-side.js` | 1 | speech | `l[0]` |
| `sync.js` | 5 | name | `crew?'◆ '+label:label ; '' ; titleOf(q.badge) ; fame[1] ; '★'.repeat(stars)` |
| `thief.js` | 1 | name | `who.name` |
| `tookassa.js` | 1 | place | `'VÕTA NUMBER'` |
| `trainride-art.js` | 1 | place | `ref+'  '+to` |
| `treeman.js` | 1 | name | `NAME+' · ei tule alla'` |
| `turniir.js` | 1 | speech | `text` |
| `tv.js` | 1 | name | `crew.reporter.name+' · '+show.name` |
| `van-art.js` | 1 | place | `'KIIRABI'` |
| `varbola-court.js` | 1 | name | `l.name` |
| `vosu.js` | 2 | name | `m.name ; words` |
| `waste-bins.js` | 1 | place | `r.q.stops[q.stop].address` |
| `witness.js` | 1 | speech | `text` |
| `work.js` | 4 | need | `'€' ; 'TÖÖ · '+byId[id].title ; 'Vitriin' ; 'Postkast'` |
| `wreck.js` | 1 | speech | `big?'KABUUM!':'PÕMM!'` |
