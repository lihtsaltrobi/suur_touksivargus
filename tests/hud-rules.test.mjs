// B1650, B1651: one message at a time, an objective that folds away, no keys on a phone and no internals for the player.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {LEAST,PATIENCE,secondsFor,pages,notices,bare,repeats,REPEAT,goals,hints,HINT,goalKey,urgent,chip,forTouch,human,state,aimShown,placeName} from '../public/hud-rules.js'
import {layout} from '../public/touch-rules.js'
import {text as letter,fresh} from '../public/kutse-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8').replace(/\r/g,'')

test('one message at a time: the next one waits until the first has been read, then replaces it',()=>{
  const n=notices()
  n.push({text:'esimene'},0)
  assert.equal(n.push({text:'teine'},.3).text,'esimene','too soon')
  assert.equal(n.tick(LEAST-.1).text,'esimene')
  assert.equal(n.tick(LEAST).text,'teine')
  assert.equal(n.push({text:'kolmas'},LEAST*2+.1).text,'kolmas','later ones replace at once')
  assert.equal(n.tick(LEAST*2+.1+secondsFor('kolmas')),null,'and go by themselves')
})
test('the same message again only stays longer, and a burst keeps the last three',()=>{
  const n=notices()
  n.push({text:'x'},0);n.push({text:'x'},1)
  assert.equal(n.waiting,0);assert.equal(n.tick(secondsFor('x')+.5).text,'x')
  const m=notices();for(const t of ['a','b','c','d','e'])m.push({text:t},0)
  const seen=[];for(let now=0;now<12;now+=.1){const s=m.tick(now);if(s&&seen.at(-1)!==s.text)seen.push(s.text)}
  assert.deepEqual(seen,['a','c','d','e'])
})
test('a toast goes before an objective, the objective comes back after it, and a place waits only a moment',()=>{
  const n=notices()
  n.push({kind:'goal',text:'vii pakk',seconds:6},0)
  assert.equal(n.push({text:'Pakk käes'},.2).kind,'toast')
  assert.equal(n.tick(.2+secondsFor('Pakk käes')).text,'vii pakk')
  const m=notices()
  m.push({text:'t'},0);m.push({kind:'place',text:'Kopli'},.1)
  assert.equal(m.shown.text,'t');assert.equal(m.tick(secondsFor('t')).text,'Kopli')
  const late=notices()
  late.push({text:'t',seconds:PATIENCE+2},0);late.push({kind:'place',text:'Kopli'},.1)
  assert.equal(late.tick(PATIENCE+2),null,'a place left behind long ago is not named')
  assert.equal(late.due(99),null)
})
test('a long message comes in short pieces, nothing lost',()=>{
  const long='Tallinn on selle rongi lõpp-peatus, uksed jäävad kinni ja rong läheb depoosse. Oota perroonil järgmist rongi või vali jaama postil „Mine rongile“.'
  const list=pages(long,70)
  assert.ok(list.length>1&&list.every(p=>[...p].length<=70),JSON.stringify(list))
  assert.equal(list.join(' '),long)
  assert.deepEqual(pages('Pakk käes · Kopli'),['Pakk käes · Kopli'])
  const n=notices();n.push({pages:['üks','kaks']},0)
  assert.equal(n.tick(secondsFor('üks')).text,'kaks')
})

test('an objective opens when it says something new, not when its numbers run',()=>{
  const isNew=goals()
  assert.equal(isNew('Taxi · Kopli · 340 m · 25 s for a bonus',0),true)
  assert.equal(isNew('Taxi · Kopli · 320 m · 24 s for a bonus',1),false)
  assert.equal(isNew('Taxi · Kopli · 1.2 km · 31 s',2),false)
  assert.equal(isNew('Taxi · Lasnamäe · 1.2 km · 31 s',3),true)
  assert.equal(isNew('',4),false)
  assert.equal(isNew('Taxi · Lasnamäe · 1.1 km',10),false,'back within a minute: not again')
  assert.equal(isNew('',11),false);assert.equal(isNew('Taxi · Lasnamäe · 1 km',100),true)
  assert.notEqual(goalKey('Metsalaager 1/5 · korja oksi · 0/5'),goalKey('Metsalaager 2/5 · tee lõke'))
  assert.equal(goalKey('Metsalaager 1/5 · korja oksi · 0/5'),goalKey('Metsalaager 1/5 · korja oksi · 4/5'))
})
test('the chip names the task and keeps the numbers that count; only a real alarm stays open',()=>{
  assert.equal(chip('✉ Kiri ootab telefonis'),'✉ Kiri ootab telefonis')
  assert.equal(chip('Taxi · Põhja-Tallinna linnaosa · 340 m · 25 s for a bonus · €12'),'Taxi · 340 m · 25 s for a bonus')
  assert.ok(urgent('TÕMBA! · E'));assert.ok(urgent('Lennuk · LIIGA AEGLANE'));assert.ok(!urgent('Kaitse · 8 s · MUPO'));assert.ok(!urgent(''))
})

test('no keys on a phone: brackets, whole parts and words go, the rest stays',()=>{
  for(const [from,to] of [
    ['✉ Ootamatu kutse · loe kirja telefonis (O → Post)','✉ Ootamatu kutse · loe kirja telefonis'],
    ['✉ Sulle tuli kiri: Ootamatu kutse · ava telefon (O) → Post','✉ Sulle tuli kiri: Ootamatu kutse · ava telefon → Post'],
    ['Auto on romu · E väljub','Auto on romu'],
    ['X · Return to Tallinn','Return to Tallinn'],
    ['Riding with Anu · E get out','Riding with Anu'],
    ['Rahulik režiim · P','Rahulik režiim'],
    ['Skis on · A/D carve · S brake · Space jump · X off','Skis on'],
    ['Kukkusid! · E paneb lumel uuesti alla','Kukkusid!'],
    ['Paat · W/S gaas · A/D rool · B kiikar · randu kai ääres (E)','Paat · randu kai ääres'],
    ['Seisad · WASD kõnnib, C või E vabal istmel istub','Seisad'],
    ['Kuppel avaneb · A ja D pööravad, W kiiremini','Kuppel avaneb'],
    ['Miisu tuleb jalutama · 7 lõpetab','Miisu tuleb jalutama'],
    ['Faster sprint with Shift for 30 s','Faster sprint for 30 s'],
    ['Jaht jooksis madalikule · tagurda S-iga','Jaht jooksis madalikule · tagurda'],
    ['Graffiti · hoia Space, et ronida','Graffiti'],
    ['Fists · click punch · right click or K kick · hold Z guard','Fists'],
    // These are not keys.
    ['A fare is waving · stop beside them','A fare is waving · stop beside them'],
    ['Kopter Kiil K-2 · lenda','Kopter Kiil K-2 · lenda'],
    ['Repair · €15','Repair · €15'],
    ['1. klass · istud laua taga','1. klass · istud laua taga'],
    ['Oks · 2/5','Oks · 2/5'],['Ring 2/3 · 12 s','Ring 2/3 · 12 s'],['3 lasku · 2 min','3 lasku · 2 min'],
  ])assert.equal(forTouch(from),to)
  assert.equal(forTouch('Pall · hoia F ja lase lahti · X lahkub',['E','F']),'Pall · hoia F ja lase lahti','a letter that is a button now may be named')
  assert.ok(forTouch('E väljub'),'never an empty message')
})
test('no toast or action in the game keeps a bare key hint on a phone',()=>{
  // Every literal of the page's toasts and prompts with a key in it, through the filter.
  const hint=/(?:^|· )(?:[B-HJ-Z]|Space|Shift|WASD|Esc|Tab)(?= [a-zõäöü])|\((?:[A-Z]|Space)[) ]/
  const files=readdirSync(new URL('../public/',import.meta.url)).filter(f=>f.endsWith('.js')&&!/^(controls-data|menu-rules|hud-rules)/.test(f))
  let n=0
  for(const f of files)for(const [,s] of src(f).matchAll(/(?:toast|ask)\([^\n]*?'((?:[^'\\\n]|\\.){6,})'/g))if(hint.test(s)){n++;assert.doesNotMatch(forTouch(s),hint,f+': '+s)}
  assert.ok(n>20,'found '+n)
})

test('internals never reach the player: no damage fraction, no lives, no server words',()=>{
  assert.doesNotMatch(src('rides.js'),/damage '\+|p\.wear\+'\/3|\/3'/)
  assert.doesNotMatch(src('police-play.js'),/toast\([^\n]*userData\.(?:hp|lives)/)
  assert.equal(human('Not saved · No key'),'Not saved · Oota, ühendus alles käib')
  assert.equal(human('Pakk käes'),'Pakk käes')
  assert.deepEqual([90,50,5].map(state),['mõlkis','kõvasti pihta saanud','kohe katki'])
  const s=fresh();s.letter=true
  assert.equal(forTouch(letter(s,0)),'✉ Kiri ootab telefonis')
})

test('the crosshair and the rounds show only with a gun in hand; in a car with bare hands nothing of it',()=>{
  const none={cross:false,ring:false,ammo:false},all={cross:true,ring:true,ammo:true}
  for(const touch of [true,false]){
    assert.deepEqual(aimShown({touch,mode:'drive',fists:true}),none)
    assert.deepEqual(aimShown({touch,mode:'seat',fists:true}),none)
    assert.deepEqual(aimShown({touch,mode:'drive',fists:false}),all,'a gun can be fired from a car')
    assert.deepEqual(aimShown({touch,mode:'foot',fists:false}),all)
    assert.deepEqual(aimShown({touch,mode:'boat',fists:false}),none)
  }
  assert.deepEqual(aimShown({touch:true,mode:'foot',fists:true}),none)
  assert.equal(aimShown({touch:true,mode:'foot',fists:true,holding:true}).cross,true,'to aim a throw')
  assert.equal(aimShown({mode:'foot',fists:true}).cross,true,'the dot stays on a computer')
  assert.deepEqual(aimShown({room:'arena',fists:true}),all);assert.equal(aimShown({room:'poker',peaceful:true}).ammo,false)
  const base={room:'',armed:true,grenades:0,exit:null,prompt:null}
  assert.deepEqual(layout({...base,mode:'drive',fists:true,weapon:'Võta relv'}).chips,[])
  assert.deepEqual(layout({...base,mode:'drive',fists:false,weapon:'Püstol'}).chips.map(c=>c.id),['weapon'])
  assert.deepEqual(layout({...base,mode:'foot',fists:true,weapon:'Võta relv'}).chips.map(c=>c.id),['weapon'])
})
test('one name for one arrival: the town when it is a new one, else the smallest place',()=>{
  const names=['Harju maakond','Tallinn','Kesklinna linnaosa','Vanalinna asum']
  assert.deepEqual(placeName(names,''),{title:'Tallinn',city:'Tallinn',arrived:true})
  assert.deepEqual(placeName(names,'Tallinn'),{title:'Vanalinna asum',city:'Tallinn',arrived:false})
  assert.equal(placeName(['Ida-Viru maakond','','',''],'Tallinn').title,'Ida-Viru maakond')
  assert.equal(placeName(['','','','']),null)
})
test('the page has one place for messages and one for what one is doing, on every device',()=>{
  const html=src('index.html'),from=s=>html.slice(html.indexOf(s)),notes=from('<div id="notes"').split('<button id="mapButton"')[0],tasks=from('<div id="tasks"').split('<div id="notes"')[0]
  for(const id of ['objective','toast','area','tip','chatLine'])assert.ok(notes.includes('id="'+id+'"'),id)
  assert.ok(tasks.includes('id="goal"'))
  const css=src('screen.css')
  for(const id of ['care','pet','busride','objective','toast'])assert.doesNotMatch(css,new RegExp('#'+id+'\\{[^}]*(?:top|left):'),id)
  for(const [f,name] of [['care.js','care'],['pets.js','pet'],['busride.js','ride']])assert.ok(new RegExp("task\\(\\w+,'"+name+"'\\)").test(src(f)),f)
})
test('B2272: the time, the place, the city and what one has are in the menu, not on the screen',()=>{
  const html=src('index.html'),menu=html.slice(html.indexOf('<dialog id="menu"'),html.indexOf('</dialog>',html.indexOf('<dialog id="menu"')))
  for(const id of ['clock','street','online','mode','nowMoney','nowBody','nowTasks','chatOpen'])assert.ok(menu.includes('id="'+id+'"'),id)
})
test('B2272: the next message waits for room, what must be done at once goes first, a line of the chat after the toasts',()=>{
  const n=notices()
  n.tick(0,false);assert.equal(n.push({text:'esimene'},0),null);n.push({kind:'chat',text:'Mari: tere'},.1);n.push({text:'TÕMBA! · E'},.2)
  assert.equal(n.tick(3,false),null);assert.ok(n.due(3)>0,'it asks again')
  assert.equal(n.tick(3.1,true).text,'TÕMBA! · E');assert.equal(n.tick(4.4,true).text,'esimene')
  assert.equal(n.tick(8,true).text,'Mari: tere')
})
test('B2272: the same words do not come round and round, but an answer to a key does',()=>{
  const r=repeats()
  assert.equal(r('Levi pole',0),false);assert.equal(r('Levi pole',20),true);assert.equal(r('Levi pole',21,true),false);assert.equal(r('muu',22),false);assert.equal(r('Levi pole',21+REPEAT),false)
})
test('B2272: no emoji in a message, and never an empty one',()=>{
  assert.equal(bare('📖 Jasperi jutt · Müü'),'Jasperi jutt · Müü');assert.equal(bare('Välju · 5 €'),'Välju · 5 €');assert.equal(bare('☰ avab menüü'),'☰ avab menüü');assert.equal(bare('👍'),'👍')
})
test('B2272: a letter is told once; then only the dot on the phone and the menu',()=>{
  assert.doesNotMatch(src('kutse.js'),/state\.letter&&!G\.objective/)
})
test('B1759: the hint of a whole ride goes after a few seconds and comes back only when it says something else',()=>{
  const on=hints(),out=['E','Välju'],turbo=['U','Turbo · €75 · E välju']
  assert.equal(on(out,true,10),true);assert.equal(on(out,true,10+HINT-.1),true)
  assert.equal(on(out,true,10+HINT),false);assert.equal(on(out,true,500),false,'and stays away')
  assert.equal(on(turbo,false,501),true);assert.equal(on(turbo,false,560),true,'an offer at a place stays')
  assert.equal(on(['E','Välju · auto on romu'],true,561),true,'another word on the same key')
  assert.equal(on(null,true,570),false);assert.equal(on(out,true,571),true,'the next ride')
  // The fare counts on every few metres: still the same hint.
  assert.equal(on(['E','Get out · €4'],true,600),true);assert.equal(on(['E','Get out · €12.50'],true,600+HINT),false)
})
test('B1759: every way out of a vehicle is such a hint; a phone keeps its button, which does not ask',()=>{
  for(const [f,call] of [['rides.js',"getOut(),true)"],['prompts.js','seats.leave(),true)'],['boats.js','land(l),true)'],['heli.js','leave(),true)'],['plane.js','leave(),true)'],['jetpack.js','unstrap(),true)'],['taxi.js','api.leave,true)']])
    assert.ok(src(f).includes(call),f)
  assert.doesNotMatch(src('touch.js')+src('input.js'),/briefHint|\.brief\b/)
})
