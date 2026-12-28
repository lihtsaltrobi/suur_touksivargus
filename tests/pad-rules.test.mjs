// B1982: the controller reaches what the keyboard does: the mini-games' keys, and ☰ → Tegevused for the rest.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {B,keyOf} from '../public/gamepad-rules.js'
import {layers,rooms,roomKey,roomMark,forPad,padRows} from '../public/pad-rules.js'

const reach=room=>new Set(Object.values(B).map(i=>roomKey(room,i)||keyOf(i)).filter(Boolean))
test('every key a mini-game listens to is on a button there',()=>{
  const base=new URL('../public/plugins/',import.meta.url)
  // Steering is the left stick (stickToKeys); Enter confirms; the flat's M, C, H and V are the ☰ menu's own.
  const elsewhere=new Set(['KeyA','KeyD','KeyW','KeyS','Enter','KeyM','KeyC','KeyH','KeyV'])
  for(const room of readdirSync(base)){
    let src;try{src=readFileSync(new URL(room+'/index.js',base),'utf8')}catch{continue}
    const got=reach(room)
    if(room==='home')for(const l of ['design','furnish'])for(const c of Object.values(layers[l]))got.add(c) // B2068: furnishing has its own buttons
    for(const [,k] of src.matchAll(/'(Key[A-Z]|Space)'/g))if(!elsewhere.has(k))assert.ok(got.has(k),room+' '+k)
    for(const [,a,b] of src.matchAll(/\^(?:Digit|\(\?:Digit\|Numpad\)\(?)\(?\[(\d)-(\d)\]/g))for(let n=+a;n<=+b;n++)assert.ok(got.has('Digit'+n),room+' '+n)
  }
  assert.ok(reach('band').has('Digit8'))
})
test('no room takes away its way in and out: E and X stay',()=>{
  for(const room of Object.keys(rooms)){assert.ok(reach(room).has('KeyE'),room);assert.ok(reach(room).has('KeyX'),room)}
  assert.equal(roomKey('',B.triangle),null)
})
test('a room says the pad\'s marks, words stay words',()=>{
  assert.equal(roomMark('gym','F',true),'Y');assert.equal(roomMark('','F',true),null)
  assert.equal(forPad('Oota showd · F käed üles taktis','hiphop',true),'Oota showd · Y käed üles taktis')
  assert.equal(forPad('7 s pärast · F taktis · E lahku','hiphop',true),'7 s pärast · Y taktis · X lahku')
  assert.equal(forPad('A ja D sihivad · Q pööre','jaakeegel',true),'vasak pulk sihib · LB pööre')
  assert.equal(forPad('sorteeri klotsid 1–4 · E alusta · X lahku','varvitehas',true),'sorteeri klotsid ◀ ▼ ▲ ▶ · X alusta · B lahku')
  assert.equal(forPad('Rada E9 · Ago F. lõi','race',true),'Rada E9 · Ago F. lõi')
})
test('Tegevused lists what has no button, once',()=>{
  const codes=s=>padRows(s).map(r=>r.code)
  assert.deepEqual(codes({foot:false,ride:true}),['Comma','Enter','Backquote','KeyP','Equal','Minus','KeyM'])
  const foot=codes({foot:true,fists:true,drone:true,umbrella:'shut',listed:['KeyP']})
  for(const c of ['Digit9','Digit5','Digit6','Slash','KeyG','Period','Comma','Enter'])assert.ok(foot.includes(c),c)
  assert.ok(!foot.includes('KeyP'))
})
