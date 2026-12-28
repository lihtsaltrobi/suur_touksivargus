// B1982: the controller on the street, at a wheel, in the air and on the water.
import test from 'node:test'
import assert from 'node:assert/strict'
import {B,sticks,keyOf} from '../public/gamepad-rules.js'
import {modeOf,streetKey,streetMark,forStreet,riseOf,guide,firstLine} from '../public/pad-street-rules.js'

const modes=['foot','drive','horse','ski','seat','boat','plane','heli','jet','drone']
test('no two face buttons do the same anywhere',()=>{
  for(const m of modes)for(const act of ['','E','U','K','F','S','Shift']){
    const keys=[B.square,B.triangle,B.cross].map(i=>streetKey(i,m,{act})).filter(Boolean)
    assert.equal(new Set(keys).size,keys.length,m+' '+act+': '+keys)
  }
})
test('X does what the hint offers, getting out stays possible beside the turbo',()=>{
  assert.equal(streetKey(B.square,'foot',{act:'T'}),'KeyT');assert.equal(streetKey(B.square,'foot',{act:'Shift'}),'KeyE')
  assert.equal(streetKey(B.square,'drive',{act:'U'}),'KeyU');assert.equal(streetKey(B.triangle,'drive',{act:'U'}),'KeyE')
  assert.equal(streetKey(B.triangle,'drive'),'Comma');assert.equal(streetKey(B.triangle,'drive',{tank:true}),'KeyF')
  assert.equal(streetKey(B.square,'seat',{act:'K'}),'KeyK');assert.equal(streetKey(B.triangle,'seat',{act:'K'}),'KeyC')
  assert.equal(keyOf(B.up,{mode:'drive',cruise:true}),'BracketRight')
})
test('the situation: what one flies comes before what one rides',()=>{
  assert.equal(modeOf({}),'foot');assert.equal(modeOf({ride:'Car'}),'drive');assert.equal(modeOf({ride:'x',ski:true}),'ski')
  assert.equal(modeOf({craft:'plane'}),'plane');assert.equal(modeOf({boat:{}}),'boat');assert.equal(modeOf({seat:true,ride:'Car'}),'seat');assert.equal(modeOf({drone:true,ride:'Car'}),'drone')
})
test('a plane: the triggers are the throttle, the stick pulled back lifts the nose',()=>{
  const up=sticks('plane',{r2:1,y:1});assert.equal(up.forward,1);assert.ok(up.rise>.99)
  assert.ok(sticks('plane',{y:-1}).rise<-.99);assert.ok(sticks('plane',{x:1}).side>.99);assert.equal(sticks('plane',{l2:1}).forward,-1)
})
test('what hovers climbs with the triggers and leans with the stick; a boat has pedals',()=>{
  for(const m of ['heli','jet','drone']){const s=sticks(m,{r2:.8,y:-1});assert.equal(s.rise,.8);assert.ok(s.forward>.99);assert.equal(sticks(m,{l2:1}).rise,-1)}
  assert.equal(sticks('boat',{r2:1}).forward,1);assert.equal(sticks('boat',{y:-1}).forward,0)
  assert.equal(sticks('foot',{r2:1}).rise,0);assert.equal(sticks('drive',{r2:1}).forward,1)
})
test('the climb adds the keys and the pad, never past one, and not behind a window',()=>{
  const none=()=>0,space=k=>+(k==='Space')
  assert.equal(riseOf(none,{on:true,rise:.5},false),.5);assert.equal(riseOf(space,{on:true,rise:1},false),1)
  assert.equal(riseOf(none,{on:true,rise:.5},true),0);assert.equal(riseOf(k=>+(k==='ShiftLeft'),{on:false,forward:0}),-1)
})
test('the hints name the buttons',()=>{
  const x={xbox:true}
  assert.equal(streetMark('foot','E',x),'X');assert.equal(streetMark('foot','F',x),'Y');assert.equal(streetMark('plane','S',x),'LT')
  assert.equal(streetMark('heli','Shift',x),'LT');assert.equal(streetMark('foot','T',{...x,act:'T'}),'X');assert.equal(streetMark('boat','B',{}),'△')
  assert.equal(forStreet('Kiil K-2 · rootor käivitub · Space tõuseb, Shift laskub, W/S kalle, A/D pööre','heli',x),'Kiil K-2 · rootor käivitub · RT tõuseb, LT laskub, vasak pulk kalle, vasak pulk pööre')
  assert.equal(forStreet('A/D kallutab · Space/Shift nina · W/S gaas','plane',x),'vasak pulk kallutab · vasak pulk taha ja ette nina · RT/LT gaas')
  assert.equal(forStreet('SAKKUMISOHT · nina alla, lisa gaasi (W)','plane',x),'SAKKUMISOHT · nina alla, lisa gaasi (RT)')
  assert.equal(forStreet('Purjekas · W/S mootor · R purjed üles · A/D rool · B kiikar · maale kai ääres (E)','boat',x),'Purjekas · RT/LT mootor · RB purjed üles · vasak pulk rool · Y kiikar · maale kai ääres (X)')
  assert.equal(forStreet('W traav · Shift galopp · Z samm · Space hüpe · E maha','horse',x),'pulk ette traav · LS galopp · pulk veidi ette samm · A hüpe · X maha')
  assert.equal(forStreet('Droon õhus · klõps või Q pomm · X tagasi','drone',x),'Droon õhus · X pomm · B tagasi')
  for(const s of ['Mine A. H. Tammsaare teele','Liin T1 · Kopli','Ostsid C vitamiini','E'.repeat(3)])assert.equal(forStreet(s,'foot',x),s)
})
test('the controls window tells every situation, and nothing on it is empty',()=>{
  assert.ok(guide().length>=7);for(const [n,rows] of guide()){assert.ok(n);for(const [k,t] of rows)assert.ok(k&&!/undefined/.test(k)&&t,n)}
  assert.match(firstLine('drive',true),/^🎮 RT gaas · LT pidur · X väljub · Y vaade/);assert.equal(forStreet(firstLine('drive',true),'drive',{xbox:true}),firstLine('drive',true));assert.equal(firstLine('foot',true),'')
})

test('B2140: the courier line has no key in front with a controller',()=>{
  assert.equal(forStreet('J · Mine paki järele · Industry62 · 1.3 km · €45','foot',{xbox:true}),'Mine paki järele · Industry62 · 1.3 km · €45')
})
