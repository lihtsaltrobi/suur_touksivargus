// B2212: the wrecks on the bottom of Tallinn's bay: where each lies, how deep, how it lies there, and the one thing in it that a grab can
// lift; and what the server lets a crew do there. Pure: the floor (deep-rules.js), the submarine (sub.js), the sonar (sonar-rules.js), the
// book (nature-rules.js), the server (server/msg/wrecks.mjs) and the tests ask here. The kinds are those that do lie in the gulf: a cog, a
// coaster (no shipworm lives in this water, so wood stays whole), a steamer, a tug, a seaplane near its hangar and a trawler. The ships
// themselves are made up.
// a wreck looks along −z like everything in the game: u to its right, v towards its stern. floor: metres of water; long and wide: its size;
// blocks: [from v, to v, half a width, height] of what stands up from the floor, coarse, for hulls and grabs that meet it;
// find: what is lifted: where it lies {u, v, up} and what it is; pay: euros the first time; big: how well the sonar hears it.
export const wrecks={
  jonnakas:{ship:'puksiir „Jonnakas“',x:-700,z:-3000,a:.7,floor:18,long:19,wide:5.6,big:.75,blocks:[[-9.5,9.5,2.6,2.7],[-4.6,1.4,1.7,5]],
    find:{name:'masinatelegraaf',what:'Osuti on ikka „Täiskäik edasi“ peal. Edasi läks ta sellegipoolest alla.',u:-3.9,v:-3.2,up:.35},pay:15,
    near:'Paljassaare ja Lennusadama vahel, kolmsada meetrit kaldast',say:'Vedas suuri laevu ja vaidles kõigiga. Viimasena vaidles ta kiviga.'},
  kajakas:{ship:'vesilennuk „Kajakas 3“',x:150,z:-2600,a:-1.1,floor:25,long:12,wide:17,big:.5,blocks:[[-5,5,1,1.7],[-3,-.4,7.4,1.9]],
    find:{name:'kompass',what:'Näitab põhja. Selles mõttes oli tal lõpuni õigus.',u:2.4,v:-5.2,up:.3},pay:15,
    near:'Lennusadamast otse põhja pool, kilomeeter merele',say:'Maandus ilusti. Unustas ainult, et ujukid jäid angaari.'},
  leena:{ship:'aurik „Kohvi-Leena“',x:1400,z:-3600,a:2.2,floor:36,long:44,wide:8.4,big:1,blocks:[[-22,-3,4,4.6],[2,22,4,4.6],[4,11,2.4,7.2]],
    find:{name:'vaskne kohvikann',what:'Kakskümmend liitrit. Kapteni oma, meeskonnal oli suurem.',u:-1.2,v:-.4,up:.4},pay:25,
    near:'Paljassaare ja Pirita vahel, kus laht läheb sügavaks',say:'Vedas kohvi ja jõudis alati kohale. Ühel ööl jäi kohv keetmata ja kõik jäid magama.'},
  peeter:{ship:'koge „Paks Peeter“',x:2300,z:-6200,a:-.5,floor:32,long:21,wide:7,big:.55,blocks:[[-10,10,3.2,2.6]],
    find:{name:'tinakann',what:'Põhja on kraabitud: „Peeter maksab“. Peeter ei maksnud.',u:.6,v:4.6,up:.55},pay:30,
    near:'Pirita ja Aegna vahel, lahe keskel',say:'Kuussada aastat vana hansakaupmees. Läänemere vees laevauss ei ela, sellepärast on puit alles.'},
  muret:{ship:'kaljas „Kolm Muret“',x:-600,z:-5200,a:1.35,floor:29,long:26,wide:6.6,big:.6,blocks:[[-13,13,3,2.9]],
    find:{name:'laevakell',what:'Kõliseb siiani. Kokk arvab, et lõuna on valmis.',u:3.7,v:-7.4,up:.35},pay:20,
    near:'Paljassaarest põhja pool, lahe suudme poole',say:'Purjekas, mis vedas kartuleid. Üks mure oli leke, teine tuul ja kolmas kapten.'},
  traaler:{ship:'traaler „Räimerahva Võit“',x:900,z:-4600,a:-2.5,floor:28,long:27,wide:7,big:.85,blocks:[[-13.5,13.5,3.3,3.6],[-9,-2.5,2.6,7]],
    find:{name:'rändkarikas',what:'Parimale brigaadile. Rändas neli aastat ringi ja jäi siis siia.',u:-1,v:7.4,up:2.5},pay:20,
    near:'Paljassaarest kirdes, lahe keskpaiga pool',say:'Täitis plaani sada kolmkümmend protsenti. Laev oli mõeldud sajale.'}
}
export const ids=Object.keys(wrecks)
for(const id of ids){const w=wrecks[id];w.id=id;w.c=Math.cos(w.a);w.s=Math.sin(w.a);w.r=Math.max(w.long,w.wide)/2}
// A place of the wreck's own in the world, and back: [u, v].
export const outOf=(w,u,v)=>[w.x+u*w.c+v*w.s,w.z-u*w.s+v*w.c]
export const into=(w,x,z)=>{const p=x-w.x,q=z-w.z;return [p*w.c-q*w.s,p*w.s+q*w.c]}
for(const id of ids){const w=wrecks[id];[w.find.x,w.find.z]=outOf(w,w.find.u,w.find.v)}

// The wreck whose ground x,z is on, or null. margin: metres round it.
export function wreckAt(x,z,margin=0){
  for(let i=0;i<ids.length;i++){const w=wrecks[ids[i]],r=w.r+margin;if(Math.abs(x-w.x)<r&&Math.abs(z-w.z)<r)return w}
  return null
}
// The floor under it is even: how much of its own depth counts at x,z, 1 there … 0 some way off.
const slope=45
export function evened(w,x,z){const d=Math.hypot(x-w.x,z-w.z)-w.r;return d<=0?1:d>=slope?0:(f=>1-f*f*(3-2*f))(d/slope)}
export const shelf=slope
// How high the wreck stands over the floor at x,z.
export function rise(x,z){
  const w=wreckAt(x,z,2);if(!w)return 0
  const [u,v]=into(w,x,z);let h=0
  for(const [a,b,half,high] of w.blocks)if(v>a&&v<b&&Math.abs(u)<half)h=Math.max(h,high)
  return h
}
export const least=2.6 // seconds the lamp has to have been on the find before a grab may close on it

// ---- What the server allows. boat: the captain's submarine {x, z, sub:{d}} (null: none), lit: when the crew lit this wreck, or 0.
// Returns '' or the reason in words.
export function mayLight(boat,id){
  if(typeof id!=='string'||!Object.hasOwn(wrecks,id))return 'Sellist vrakki pole'
  const w=wrecks[id]
  if(!boat?.sub)return 'Selleks on vaja allveelaeva'
  if(Math.hypot(boat.x-w.x,boat.z-w.z)>w.r+30)return 'Vrakk on liiga kaugel'
  if(boat.sub.d<w.floor-20)return 'Sukeldu sügavamale'
  return ''
}
export function mayTake(boat,id,lit,now){
  const no=mayLight(boat,id);if(no)return no
  const w=wrecks[id]
  if(!lit)return 'Enne tuleb leid lambiga üles leida'
  if(now-lit<least*1000)return 'Haarats alles laskub'
  if(Math.hypot(boat.x-w.find.x,boat.z-w.find.z)>24)return 'Leid on liiga kaugel'
  if(boat.sub.d<w.floor-17)return 'Haaratsi tross ei ulatu põhja'
  return ''
}

// ---- As a book (nature-rules.js): what the hints tell. Only the server says that one was found.
export const names=ids
export const kinds=Object.fromEntries(ids.map(id=>{
  const w=wrecks[id]
  return [id,{name:w.ship,pic:id,latin:'Leid: '+w.find.name+' · '+w.floor+' m sügaval',where:w.near+', '+w.floor+' m sügaval',when:'aasta läbi, sonariga',say:w.say+' '+w.find.name[0].toUpperCase()+w.find.name.slice(1)+': '+w.find.what,pay:w.pay,seasons:['spring','summer','autumn','winter']}]
}))
export const places=ids.map(id=>({id:id+'@laht',kind:id,x:wrecks[id].x,z:wrecks[id].z}))
export const about=()=>true
export const placeOf=()=>null
export const reach=()=>0
