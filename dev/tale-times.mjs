// B2249: the shortest time an honest player needs for the paid stories, worked out from their own places, distances and timers (public/tale-rules.js): walked at the
// game's walking pace and driven along the map's streets, without the talk, which can be skipped.
//   node dev/tale-times.mjs [--json]      also the missions, played by the bot of dev/mission-bot.mjs
import {gunzipSync} from 'node:zlib'
import {data} from '../server/geo.mjs'
import {graph,plan} from '../public/taxi.js'
import {WALK} from '../public/boost.js'
import {pace} from '../public/riding-rules.js'
import {tales,taleOf,firstPay,againPay,shortest} from '../public/tale-rules.js'
import {brew,colleague} from '../public/cider-rules.js'
import {minute,garden} from '../public/garden-rules.js'
import * as K from '../public/kutse-rules.js'
import * as H from '../public/horse-thief-rules.js'
import * as V from '../public/vargamae-place.js'
import * as J from '../public/vargamae-rules.js'
import {by,sights} from '../public/vabaohu-place.js'
import * as Z from '../public/zurr-place.js'
import {stand,eyes,jars,beam,grey} from '../public/zurr-rules.js'
import {byId as island} from '../public/island-work-rules.js'
import {spot} from '../public/venues.js'
import {people as dealers,buyers,deciding} from '../public/deal-rules.js'

// foot: a way on foot is a fifth longer than the straight line. town, country: metres a second by car. hand: a press of E and what
// one looks at before it. load: how much slower somebody goes with a heavy thing.
export const usual={foot:WALK,round:1.2,town:14,country:22,bike:9,hand:1.5,sit:4,load:.75}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),U=usual
export const walk=(...l)=>l.slice(1).reduce((s,q,i)=>s+gap(l[i],q),0)*U.round/U.foot
// A tour of all the places, always to the nearest one.
export function tour(from,list){let at=from,s=0;const left=[...list];while(left.length){left.sort((a,b)=>gap(a,at)-gap(b,at));const q=left.shift();s+=walk(at,q);at=q}return {s,at}}
// Metres along the streets; the straight line and a third where the map has none.
const tiles=new Map()
async function roadsOf(i,j){const k=i+','+j;if(!tiles.has(k))tiles.set(k,await data('roads',i,j).then(b=>JSON.parse(gunzipSync(b))).catch(()=>[]));return tiles.get(k)}
export async function road(a,b){
  const lo={x:Math.min(a.x,b.x)-900,z:Math.min(a.z,b.z)-900},hi={x:Math.max(a.x,b.x)+900,z:Math.max(a.z,b.z)+900},ways=new Map()
  for(let i=Math.round(lo.x/300);i<=Math.round(hi.x/300);i++)for(let j=Math.round(lo.z/300);j<=Math.round(hi.z/300);j++)
    for(const [width,oneway,...flat] of await roadsOf(i,j)){const line=[];for(let k=0;k+1<flat.length;k+=2)line.push([flat[k],flat[k+1]]);if(line.length>1)ways.set(JSON.stringify(flat),{width,oneway:false,line})}
  const l=ways.size?plan(graph([...ways.values()]),a,b)?.points:null
  if(!(l?.length>1))return {m:gap(a,b)*1.33,mapped:false}
  let m=gap(a,{x:l[0][0],z:l[0][1]})+gap(b,{x:l.at(-1)[0],z:l.at(-1)[1]});for(let i=1;i<l.length;i++)m+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);return {m,mapped:true}
}
const drive=async(v,...l)=>{let s=0;for(let i=1;i<l.length;i++)s+=(await road(l[i-1],l[i])).m/v;return s}

const ways={
  async vargamae(){
    // The ditch, the fence and the stones, then the court: the least that brings both of them there.
    const dig=J.spades*.8,andres=V.quarrel.andres,pearu=V.quarrel.pearu
    // One plug is open from the start; Pearu throws one more back.
    const kraav=walk(andres,...J.spots.map(d=>V.at(V.ditch,d)),andres)+J.spots.length*dig+walk(V.at(V.ditch,J.spots[3]),V.at(V.ditch,J.spots[2]),V.at(V.ditch,J.spots[3]))
    let aed=walk(pearu,V.panel(0,false));for(let i=0;i<J.full.fence;i++)aed+=(walk(V.panel(i,false),V.panel(i,true))+(i+1<J.full.fence?walk(V.panel(i,true),V.panel(i+1,false)):0))/U.load+2*U.hand
    aed+=J.nap.look*2+walk(V.panel(J.full.fence-1,true),pearu) // he looks up now and then: one stands
    let kivid=0,q=andres;V.stones.forEach(([x,z],i)=>{const s={x,z},h=V.hole(i);kivid+=walk(q,s)+walk(s,h)/U.load+2*U.hand;q=h});kivid+=walk(q,andres)+walk(V.hole(1),{x:49325,z:35534})+20/3.5 // the pig, driven over the ditch at its own pace
    return kraav+aed+kivid+3*U.hand+Math.max(walk(andres,V.court),gap(pearu,V.court)/3)+U.hand // both must be there before it begins
  },
  async udunefoto(){
    let s=walk(Z.stop,Z.photo,Z.stop)+2*U.hand                                                        // 1
    s+=walk(Z.stop,Z.hilve,Z.ring)+2*Math.PI*Z.ring.r/U.foot+2*U.hand                                 // 2
    s+=walk(Z.ring,Z.stop,Z.door)+jars.length*(beam.look+1.5)+2*U.hand                                 // 3
    s+=walk(Z.silo,Z.yard)+U.sit+await drive(U.town,Z.yard,Z.table)+2*U.sit+await drive(U.town,Z.table,Z.cellar)+U.sit // 4
    s+=walk(Z.cellar,Z.kerb)+U.sit+await drive(grey.usual,Z.kerb,Z.yard)+U.sit                        // 5, no faster than the grey car
    for(const q of [Z.cooler,Z.house,Z.stove])s+=walk(Z.ship,q)+walk(q,Z.ship)/U.load+2*U.hand         // 6
    s+=6*U.hand // what may stand in for the dish is tried, the stove is cooled
    return s+stand.need/stand.rate+2*U.hand                                                           // 7
  },
  hobusevaras:async()=>walk(H.client,H.kennel,H.stall)+H.hears/3-H.hears/U.foot+H.gateWays.slow.time+3*U.hand+gap(H.stall,H.client)*U.round/((pace.trot+pace.gallop)/2)+6,
  // From the terrace's stop to the letter box, the camp, and to the bus back.
  async kutse(){const t=tour(K.arrive,K.sticks);return walk(K.home,K.mailbox)+2*U.hand+walk(K.checkpoint,K.campStop)+t.s+K.sticks.length*U.hand+walk(t.at,K.fire,K.tent,K.spring,K.post,K.checkpoint)+4*U.hand},
  // The apples are at hand (bought, or from one's own trees); the jug ferments, whatever one does meanwhile.
  async cider(){const desk=spot([colleague.u,colleague.v]);return 2*walk(desk,garden)+4*12+brew*minute/1000+5*U.hand},
  vabaohu:async()=>{const k=by('kolga',-6,7),j={x:-5113.5,z:594},m=by('sassi',3,9.5);return walk(k,j,m,k)+3*U.hand},
  muuseum:async()=>tour(sights[0],sights).s+sights.length*2,
  kihnu:async()=>{const w=island.kihnu;return U.sit+await drive((U.town+U.country)/2,w.at,...w.points)+w.points.length*U.sit},
  vormsi:async()=>{const w=island.vormsi;let s=U.sit,q=w.at;for(const o of w.points){s+=(await road(q,o)).m/U.bike;q=o}return s}
}
// B2317: a deal of the bank, from the first word with the owner to the last. The shortest way counts twice, as people look for it, and
// each time one reads, compares and decides is half a minute.
const dealWays={
  tookoda:async()=>await drive(U.town,dealers.rein,dealers.onne,dealers.rein)+4*U.sit+6*U.hand,
  async talupood(){const l=buyers.map(b=>dealers[b]);const t=tour(dealers.maie,l.slice(0,3));return t.s+walk(t.at,dealers.maie)+8*U.hand}, // three of the four, then home
  kohvik:async()=>walk(dealers.lembit,dealers.elle,dealers.valdek,dealers.lembit)+6*U.hand
}
export const dealWay=async id=>await dealWays[id]()/60
export const dealMinutes=async id=>await dealWay(id)*2+deciding[id]*.5
export const minutesOf=async id=>await ways[id]()/60
export const ids=Object.keys(ways)

if(process.argv[1]?.endsWith('tale-times.mjs')){
  const said={vargamae:25,udunefoto:45,hobusevaras:15,kutse:20,cider:20,vabaohu:10},rows=[]
  for(const id of ids){const t=taleOf(id),m=await minutesOf(id);rows.push({lugu:t.title,oletus:said[id]??'',arvutatud:+m.toFixed(1),reeglis:t.minutes,'lühim s':shortest(t),esimene:firstPay(t),edaspidi:againPay(t)})}
  const log=console.log;process.env.LOG_LEVEL='error'
  const {world,party}=await import('../tests/mission-world.mjs'),{missions}=await import('../public/missions.js'),{M}=await import('../public/mission-rules.js')
  process.env.PACE=WALK
  for(const def of Object.values(missions).filter(d=>!d.debug)){
    console.log=()=>{};const g=world(),[a]=party(g,1,def.id),t0=g.now
    g.run(3e6,()=>!!a.view?.result);console.log=log
    rows.push({lugu:def.title,oletus:def.minutes,arvutatud:+((g.now-t0)/6e4).toFixed(1),reeglis:'','lühim s':'',esimene:def.pay,edaspidi:Math.round(def.pay*M.share)});g.done()
  }
  if(process.argv.includes('--json'))log(JSON.stringify(rows));else console.table(rows)
}
