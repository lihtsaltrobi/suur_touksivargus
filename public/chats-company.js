// B2313: who stands together on the pavements, beside two grown-ups. Andres saw only a man with a woman, and that was so: the two were
// dressed by seed*2 and seed*2+1, whose last bit is a man's or a woman's (crowd.js), so the talks of two men and of two women were
// never told. Which sort a spot has now comes from its number among its neighbours (ranks) and from the clock, so nobody's page
// differs, and side by side they are of different sorts. Pure, for chats.js, chats-talk.js, the voices and the tests.
import {hash} from './chats-rules.js'
import {wardrobe} from './crowd.js'

// ---- The voices: whose sample (tools/voice-gen.py has the same table), age, a woman or not. Nobody in a company sounds like another.
export const voices={
  m:{base:'albert'},m2:{base:'kalev'},w:{base:'mari',woman:true},w2:{base:'vesta',woman:true},
  om:{base:'kalev',age:'old'},om2:{base:'albert',age:'old'},ow:{base:'vesta',age:'old',woman:true},
  tm:{base:'albert',age:'teen'},tm2:{base:'kalev',age:'teen'},tw:{base:'mari',age:'teen',woman:true},tw2:{base:'vesta',age:'teen',woman:true},
  cb:{base:'vesta',age:'child'},cg:{base:'mari',age:'child',woman:true}
}
// ---- The sorts. who: their voices; share: how often, beside the others that fit the place; place: one of these must hold
// (chats-talk.js placesAt); not: none of these may; hour: [from, to[; season; bench: they like to sit; ways: 'one' when they come and
// leave together. child: there are children or teenagers in it: never near a bar, a club, a casino or a weapon shop, and nobody in
// it is a target.
export const sorts={
  mw:{who:['m','w'],share:1.1},mm:{who:['m','m2'],share:1.1},ww:{who:['w','w2'],share:1.1},
  vanaema:{who:['ow','cg'],share:.8,hour:[9,19],ways:'one',child:true},
  noored:{who:['tm','tw','tm2','tw2'],share:1.2,hour:[12,22],not:['office'],child:true},
  pensionarid:{who:['om','ow'],share:1,hour:[9,20],bench:true,ways:'one'},
  kolleegid:{who:['w','m','w2','m2'],share:3,hour:[8,18],place:['office','work']},
  ema:{who:['w','cb'],share:.8,hour:[8,19],ways:'one',child:true},
  turistid:{who:['m','w','w2'],share:1.6,hour:[9,21],place:['old','beach','parnu'],ways:'one'},
  sobrad:{who:['m','w','m2'],share:1},
  naabrid:{who:['ow','m','w'],share:1.8,hour:[8,22],place:['country','lasna']},
  vanaisa:{who:['om','cb'],share:.6,hour:[9,19],ways:'one',child:true},
  kullerid:{who:['m','m2','tw'],share:.8,hour:[10,23],not:['country','beach']},
  tudengid:{who:['w2','tm2','tw'],share:2.4,hour:[9,24],place:['tartu']},
  harrad:{who:['om','om2'],share:.6,hour:[9,20],bench:true},
  ehitajad:{who:['m','m2','om'],share:.8,hour:[7,17],not:['beach']}
}
const names=Object.keys(sorts)
export const duo=sort=>sort==='mw'||sort==='mm'||sort==='ww'
export const minors=sort=>!!sorts[sort]?.child
// at: {places: Set, minutes, season, calm: false where no child may stand}.
export function suits(sort,at){
  const s=sorts[sort],h=((at.minutes/60)%24+24)%24
  return !(s.place&&!s.place.some(q=>at.places.has(q)))&&!s.not?.some(q=>at.places.has(q))&&!(s.hour&&(h<s.hour[0]||h>=s.hour[1]))&&!(s.child&&at.calm===false)
}
// The sort at u (0..1) of those that suit: each as wide as its share, so the numbers of neighbours, evenly apart, never fall all on one.
export function sortAt(u,at){
  let sum=0;for(const n of names)if(suits(n,at))sum+=sorts[n].share
  let r=(u-Math.floor(u))*sum
  for(const n of names)if(suits(n,at)){r-=sorts[n].share;if(r<0)return n}
  return 'mw'
}
// ---- The numbers: 0 to STEPS-1 for each spot of a tile, the one that fewest within `about` metres have, nearer ones counting more.
export const STEPS=8,about=300
export function ranks(list){
  const order=list.map((_,i)=>i).sort((a,b)=>list[a].seed-list[b].seed||a-b),out=new Array(list.length).fill(-1),used=new Float64Array(STEPS)
  for(const i of order){
    used.fill(0)
    for(let j=0;j<list.length;j++)if(out[j]>=0){const d=Math.hypot(list[j].x-list[i].x,list[j].z-list[i].z);if(d<about)used[out[j]]+=2-d/about}
    let best=0;const from=hash(list[i].seed,3)%STEPS
    for(let k=0;k<STEPS;k++){const n=(from+k)%STEPS;if(!k||used[n]<used[best]-1e-9)best=n}
    out[i]=best
  }
  return out
}
// The sorts change places with the clock, a third or so of the way round every quarter of an hour; since: when this meeting began.
export const turnOver=900
export const sortOf=(rank,since,at)=>sortAt((rank+.5)/STEPS+Math.floor(since/turnOver)*.382,at)
// The company at spot s whose meeting begins at `since`: its own number's, unless a neighbour within `sight` with a smaller seed is or
// will be of that sort before this meeting is over; then the next number whose sort the fewest of them have. So two in sight are not
// alike, over the tiles' edges too, and every page finds the same. By the seed and not by who came first: that would go back in time
// without an end. o: near(s): the spots about; meets(s,t): its meeting at t {since,next}; at(s): place and hour; known: a Map kept between.
export const sight=150
export function chosen(s,since,o,depth=4){
  if(s.lang&&s.lang!=='et')return plain(s.seed)
  const id=s.seed+':'+Math.round(s.x)+':'+Math.round(since)+':'+depth,had=o.known?.get(id)
  if(had)return had
  const taken={},at=o.at(s),end=o.meets(s,since+1).next;let out=null,least=Infinity
  if(depth)for(const q of o.near(s))if(q.seed<s.seed){
    const his=new Set();for(let t=since+1;t<end;){const m=o.meets(q,t);his.add(chosen(q,m.since,o,depth-1));t=m.next+1}
    for(const n of his)taken[n]=(taken[n]||0)+1
  }
  for(let k=0;k<STEPS&&least;k++){const sort=sortOf(((s.rank??0)+k*3)%STEPS,since,at),n=taken[sort]||0;if(n<least){least=n;out=sort}}
  if(o.known){if(o.known.size>300)o.known.clear();o.known.set(id,out)}
  return out
}
// Pairs that speak another language: two grown-ups of either kind.
export const plain=seed=>['mw','mm','ww','mw'][hash(seed,29)%4]

// Whether a child may stand at x,z: nothing for grown-ups within `far` m. places: the tile's.
export const far=45
const rough=/baar|pubi|klubi|kasiino|alkohol|relv|strip|õlu|vein/i
export function calm(places,x,z){
  for(const q of places||[])if(Math.abs(q.x-x)<far&&Math.abs(q.z-z)<far&&(q.kind==='ooklubi'||rough.test(q.type||'')||rough.test(q.shop||'')||rough.test(q.name||'')||rough.test(q.kind||'')))return false
  return true
}
// Whether people work here: an office within 40 m.
export const atWork=(places,x,z)=>!!places?.some(q=>Math.abs(q.x-x)<40&&Math.abs(q.z-z)<40&&/kontor|büroo|pank|ametiasutus/i.test((q.type||'')+' '+(q.kind||'')+' '+(q.name||'')))

// ---- Where each stands: two face each other as before (chats-rules.js members), three and four in a loose ring, squeezed across the
// pavement. a: the yaw towards the middle.
import {headingOf} from './facing.js'
import {members} from './chats-rules.js'
export const ring={3:[.72,.6],4:[.86,.62]}
export function places(s,n){
  if(n<3)return members(s)
  const [along,across]=ring[n],turn=(hash(s.seed,17)%100/100-.5)*.5,out=[]
  for(let k=0;k<n;k++){
    const a=turn+(k+(n===4?.5:.25))*2*Math.PI/n,u=Math.cos(a)*along,v=Math.sin(a)*across
    out.push({x:s.x+u*s.dx-v*s.dz,z:s.z+u*s.dz+v*s.dx,a:headingOf(-(u*s.dx-v*s.dz),-(u*s.dz+v*s.dx))})
  }
  return out
}
// How far somebody at `me` turns from the middle (yaw a) to who speaks: at most `most_` radians either way.
const most_=.75
export function towards(me,x,z){
  const d=headingOf(x-me.x,z-me.z)-me.a,t=Math.atan2(Math.sin(d),Math.cos(d))
  return Math.max(-most_,Math.min(most_,t))
}

// ---- How they look: a profile for person-art.js, the height and the way they walk. All from the seed, so the same on every page.
export const CHILD=.66,TEEN=.94
const pick=(list,h)=>list[(h>>>0)%list.length]
export function looks(sort,k,seed,season='summer'){
  const code=sorts[sort].who[k],{age,woman}=voices[code],own=(hash(seed,k*7+5)%4986)*2+(woman?1:0)
  const o=wardrobe(own),h=n=>hash(seed,n+50)+k,cold=season==='winter',warm=season==='summer';let tall=1,stride=null
  o.model=woman?1:0
  if(age==='child'||age==='teen')o.face=0
  if(age==='old'){
    // Grey, buttoned up, sensible shoes; a cap or a beret, a handbag, and he has a stick.
    o.hairColor=6;o.hair=woman?pick([1,3,5],h(1)):0
    o.gear=pick(woman?[4,5,4,0]:[3,4,5],h(2));o.bag=woman?1:3;o.jewel=woman?2:0
    o.fit=woman?[pick(cold?[9,9]:[7,7,9],h(3)),pick([7,8,10,5,3],h(4)),pick([4,3],h(5)),pick([5,10,3],h(6)),1,10]:[pick(cold?[9,6]:[7,5,6],h(3)),pick([5,10,8,3],h(4)),1,pick([5,10,3],h(6)),1,2]
    o.tall=woman?1:3;o.mass=woman?6:7
    stride={stride:.72,arms:.55,bounce:0,lean:.1};if(!woman&&h(8)&1)o.with='kepp'
  }else if(age==='teen'){
    // Hoodies, tees, caps, trainers; hair of any colour.
    o.hair=woman?pick([4,2,1,5],h(1)):pick([0,5,1],h(1));o.hairColor=pick([0,1,3,4,7,9,2],h(9))
    o.gear=pick([0,0,3,1],h(2));if(o.gear===1&&warm)o.gear=3
    o.fit=[warm?pick([1,1,0],h(3)):0,pick([0,2,5,8,9,11,6],h(4)),warm&&h(5)&1?2:0,pick([1,2],h(6)),0,pick([4,6,2],h(7))]
    o.bag=pick([2,3],h(8));o.jewel=0;o.tall=woman?2:4;o.mass=woman?1:3;tall=TEEN
    stride={stride:1.08,arms:1.3,bounce:.03}
  }else if(age==='child'){
    o.hair=woman?pick([6,7,2],h(1)):pick([0,5],h(1));o.hairColor=pick([0,2,3,4],h(9));o.gear=cold?1:pick([0,3,0],h(2))
    o.fit=woman&&!cold?[8,pick([6,9,11,8],h(4)),3,1,0,pick([4,6],h(7))]:[warm?1:0,pick([6,8,11,3,9],h(4)),warm?2:0,1,0,pick([4,6],h(7))]
    o.bag=3;o.jewel=0;o.shape=0;tall=CHILD;stride={stride:.9,arms:1.4,bounce:.05}
    if(sort==='ema'&&season!=='summer')o.with='ranits'
  }else if(sort==='ehitajad'){o.gear=0;o.fit=[pick([10,6,0],h(3)),pick([3,5,2],h(4)),1,pick([2,5],h(6)),2,10];o.bag=3}
  else if(sort==='kolleegid'){o.gear=pick([0,4],h(2));o.fit=woman?[pick([5,4],h(3)),pick([3,5,4],h(4)),pick([1,3],h(5)),2,1,2]:[pick([5,4],h(3)),pick([3,5,2],h(4)),1,pick([2,5],h(6)),1,2];o.bag=pick([2,3],h(8))}
  else if(sort==='turistid'){o.gear=pick(warm?[6,2,3]:[1,3,5],h(2));o.bag=pick([0,2],h(8));o.fit=[warm?1:6,pick([6,11,8,3],h(4)),warm?2:0,pick([7,5,1],h(6)),0,4]}
  if(sort==='ehitajad'){o.gear=0;o.with='kiiver'}
  if(sort==='kullerid'){o.with='kast';o.gear=pick([3,0],h(2));o.bag=3;o.fit=[pick([6,0],h(3)),pick([8,3,11],h(4)),1,2,0,2]}
  if(sort==='turistid'&&!k)o.with='kaart'
  return {profile:o,tall,stride,age:age||'adult',woman:!!woman,code}
}
