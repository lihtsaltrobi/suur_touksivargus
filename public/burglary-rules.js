// B871: break-ins, only into made-up NPC flats. A few doors in real Tallinn buildings of the map data (each building
// point and its street door checked against the tile data by tests/burglary.test.mjs, as the Maakler homes are); the
// residents and their names are invented and no address is shown. A player's own home is never one of them: its door
// is the owner's to lock (homelock-rules.js) and nothing can be taken from it.
// The lock is a short minigame (burglary.js): a pick runs along a bar and each pin is set by pressing when it is in the
// green. The server (server/msg/homelock.mjs) checks the door, the player's own position, the time taken and the
// cool-down, picks the loot and pays it with money.earn ('burglary', capped in earn-rules.js). A failed pick sets off
// the alarm, which the server reports as a seen burglary (wanted.mjs); a pick that police or passers-by see is reported
// by the page (police-play.js offend). Pure: no drawing and no game state here.

// x/z: a point inside the building; door: its street door (frontageFor on the tile data); loot: euros, least and most.
export const flats=[
  {id:'sostra',name:'Vanaproua Sõstrapõõsa korter',x:-72.1,z:99.2,door:{x:-78.9,z:89.2,a:-2.544},loot:[5,25],
    finds:['suhkrutoosist','raamatu vahelt','vana kohvipurgi põhjast']},
  {id:'korvits',name:'Ärimees Kõrvitsa korter',x:244.2,z:669.9,door:{x:240.65,z:660.07,a:-2.795},loot:[15,40],
    finds:['kingakarbist','lipsusahtlist','pintsaku taskust']},
  {id:'pintsel',name:'Kunstnik Pintslimehe korter',x:-260.8,z:-587.2,door:{x:-266.18,z:-590.89,a:-2.172},loot:[5,20],
    finds:['värvipurgi alt','molberti tagant','kasti pealt, kus on kiri „Mitte müüa“']},
  {id:'kapsapea',name:'Pensionär Kapsapea korter',x:-1401.3,z:1251.5,door:{x:-1397.9,z:1243.12,a:2.756},loot:[5,25],
    finds:['padja alt','hoidiste riiulilt','lauakella tagant']},
  {id:'kohvioa',name:'Tudeng Kohvioa korter',x:-3178.8,z:3317.4,door:{x:-3178.73,z:3323.4,a:.011},loot:[5,15],
    finds:['pesukorvist','tühja pitsakarbi alt','arvutikoti taskust']},
  {id:'lumehelbe',name:'Perekond Lumehelbe korter',x:6505.9,z:41.9,door:{x:6512.54,z:39.04,a:1.977},loot:[10,30],
    finds:['lastetoa hoiupõrsast','esiku kapist','külmiku pealt']},
  {id:'trummipulk',name:'Muusik Trummipulga korter',x:-813.4,z:-126.7,door:{x:-817.2,z:-120.14,a:-.705},loot:[8,30],
    finds:['kitarrikohvrist','trummi seest','plaadiriiulilt']}
]
export const byId=Object.fromEntries(flats.map(f=>[f.id,f]))
export const flatOf=id=>typeof id==='string'&&Object.hasOwn(byId,id)?byId[id]:null

// reach: metres from the door the pick may start (the server's own copy of the position); slack on top at the end.
// cooldown: one break-in per door and player in this long; failCooldown after a failed pick (the alarm went off).
export const reach=3.5,slack=3
export const cooldown=30*60000,failCooldown=10*60000
// The most one break-in brings; earn-rules.js caps 'burglary' with the same each.
export const most=40

// The loot of one break-in: euros from the flat's range by r (0…1), never over most.
export function lootOf(f,r){
  const [lo,hi]=f.loot,n=lo+Math.floor(Math.max(0,Math.min(.999999,Number.isFinite(r)?r:0))*(hi-lo+1))
  return Math.min(most,n)
}
export const findOf=(f,r)=>f.finds[Math.floor(Math.max(0,Math.min(.999999,Number.isFinite(r)?r:0))*f.finds.length)]
export const restText=ms=>'Siin käisid hiljuti · proovi '+Math.max(1,Math.ceil(ms/60000))+' min pärast'

// The minigame. pins pins to set; misses wrong presses end it (the alarm). A pin's marker runs 0…1 and back at its
// speed (bars a second); its green zone is c±h. minMs/maxMs: the shortest and longest pick the server takes.
export const game={pins:4,misses:2,minMs:2000,maxMs:30000}
// A seeded lock, the same on the page for one seed: the zones get narrower and the marker quicker pin by pin.
export function lockOf(seed){
  let s=(Number.isSafeInteger(seed)?seed:1)>>>0||1
  const rnd=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}
  return Array.from({length:game.pins},(_,i)=>({c:+(.25+rnd()*.5).toFixed(3),h:+(.12-i*.015).toFixed(3),speed:+(.75+i*.15+rnd()*.15).toFixed(3)}))
}
// Where a pin's marker is t seconds after the pin started (0…1, back and forth).
export function markerAt(pin,t){
  const u=(Math.max(0,t)*pin.speed)%2
  return u<1?u:2-u
}
export const fresh=(seed,t=0)=>({pins:lockOf(seed),i:0,misses:0,t0:t,done:null})
// One press at time t (seconds): sets the pin when the marker is in its green, else counts a miss. done: 'open' when all
// pins are set, 'fail' at the last allowed miss. A new pin starts its marker from 0 at t.
export function press(s,t){
  if(s.done)return s
  const pin=s.pins[s.i],hit=Math.abs(markerAt(pin,t-s.t0)-pin.c)<=pin.h
  if(hit){const i=s.i+1;return {...s,i,t0:t,done:i>=s.pins.length?'open':null}}
  const misses=s.misses+1
  return {...s,misses,t0:t,done:misses>=game.misses?'fail':null}
}
