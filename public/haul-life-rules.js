// B2116: life on the road of the long-haul driver: how tired one gets and what helps, what happens on the way (haul-life-lines.js has the
// words), and driving in a column. Pure, for the page (haul-life.js), the server (server/haul-life.mjs) and the tests. Nothing here can end
// a haul: every surprise has a way out that costs no money, and the tired driver yawns and sees a darker edge, no more.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// ---- Tired: 0 fresh … 100. Driving adds to it, the long way of the skip too; away from the wheel it goes by itself, slowly.
export const tired={yawn:45,heavy:70,perKm:2.2,most:100,
  skip:m=>Math.min(32,6+Math.max(0,m)/1000*.1),
  away:s=>s/45} // one a 45 s away from the wheel
export const tiredWord=n=>n>=tired.heavy?'silmad vajuvad kinni':n>=tired.yawn?'väsinud':n>=20?'veidi väsinud':'puhanud'
export const edge=n=>clamp((n-tired.yawn)/(tired.most-tired.yawn),0,1) // how dark the edge of the picture is
// What helps. cost: euros; down: how much less tired; sec: what it takes of the haul's time; stop: only at a rest stop.
export const rests={
  uinak:{name:'Uinak kabiinis',cost:0,down:60,sec:60,said:'Uni oli lühike, aga päris. Kell käis minuti edasi'},
  kohv:{name:'Kohv',cost:3,down:25,sec:10,stop:true,said:'Kohv on kange. Nüüd oled sina ka'},
  supp:{name:'Hernesupp',cost:6,down:50,sec:25,stop:true,said:'Supp oli kuum ja kauss sügav'}
}

// ---- What happens on the way. at: 'road' (it stands on the road ahead), 'side' (beside it), 'quay' (at the ferry), 'park' (after a nap or
// a meal). ways: [does…]: cost: euros, sec: seconds of the haul's time, harm: per cent of the load, tired, taps: work with one's own hands
// at the spot, take: somebody comes along. pass: what driving on past it does. The first way without a cost is the plain way out.
export const events={
  kaal:{at:'side',ways:[{sec:25},{sec:12}],pass:{cost:15}},
  politsei:{at:'side',fast:15,ways:[{sec:20},{sec:30,tired:-10}],pass:{cost:20}},
  puu:{at:'road',ways:[{taps:6,sec:10,tired:6},{sec:45},{cost:12,sec:8}],pass:{harm:6}},
  poder:{at:'road',ways:[{sec:6},{sec:20}],pass:{harm:4}},
  rehv:{at:'self',ways:[{taps:5,sec:15,tired:8},{cost:25,sec:20},{harm:5}],pass:{harm:5}},
  praam:{at:'quay',ways:[{sec:35},{cost:3,sec:35,tired:-25}],pass:{sec:35}},
  varas:{at:'park',ways:[{sec:4},{sec:10,tired:5},{harm:6}],pass:{harm:6}},
  haal:{at:'side',ways:[{take:true,sec:5},{}],pass:{}}
}
export const least=.6 // seconds between a surprise and its answer that nobody can beat by hand
export const wayOf=(id,i)=>Object.hasOwn(events,id)?i===-1?events[id].pass:Number.isInteger(i)&&events[id].ways[i]||null:null
// The fine of one who was too fast is asked by the police only: seconds over the limit, from 8 on (haul-rules.js tooFast).
export const fineOf=(id,fast=0)=>events[id]?.fast&&fast>8?events[id].fast:0

// What this haul brings: at most two, none that came on the haul before, nothing on the first one. r: random 0…1.
export function plan(r,{n=0,had=[],ferry=false}={}){
  if(n<1)return []
  const u=r();let many=u<.15?0:u<.62?1:2
  const left=Object.keys(events).filter(id=>!had.includes(id)&&(events[id].at!=='quay'||ferry)),out=[]
  while(many-->0&&left.length){
    const id=left.splice(Math.min(left.length-1,Math.floor(r()*left.length)),1)[0]
    out.push({id,at:Math.round((out.length?380:650)+r()*350),st:0})
  }
  return out
}
// Whether the next one comes now. q: {since: metres driven since the start or the skip, gap: metres since the last one was over, skipped,
// left: metres to the yard, from: metres from the yard one left, quay: at the harbour of the ferry, rested: just had a nap or a meal}
export function opens(e,i,q){
  if(!e||e.st)return false
  const at=events[e.id].at
  if(at==='park')return !!q.rested
  if(at==='quay')return !!q.quay
  if(q.left<750||q.from<350||q.gap<500)return false
  return i>0&&!q.skipped&&q.since<4500?false:q.since>=(q.skipped?Math.min(e.at,650):e.at)
}

// ---- One who came along tells a story in pieces: one when they get in, then as the way goes on, the last at the dock.
export const pieceEvery=420 // metres
export const pieceAt=(metres,all)=>clamp(Math.floor(metres/pieceEvery),0,all-2)

// ---- A column: up to six with the same order from the same yard. Each brings their own trailer and gets their own pay, a little more for
// every other one who drives it too.
export const column={most:6,each:.03,top:.15,drove:900,room:32}
export const extra=others=>Math.min(column.top,Math.max(0,others)*column.each)
export const riderIds=['tuba','kapsas','lamp','sokk'] // haul-life-lines.js riders
export const company=2 // the experience of having listened to one all the way
