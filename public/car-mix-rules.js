// B1884: which car stands or drives where: the shares of the body styles by place, one table for the traffic (traffic.js
// bodywork) and the cars that stand (car-parks-rules.js carAt). Pure: a car's type is a number (0..31) at a tile or a place,
// the same for everybody.
// Every kind of body in sight costs some draw calls (its near mesh, its far one, the parked ones, their shadows): RUN and LANE below say how
// many there may be. The two exotics (exoticOf) are extra.
import {project} from './projection.js'
import {cars} from './car-types.js'
import {late,finish} from './build-steps.js'

// ---- B2127: the cars of the traffic: {type, tags: where one belongs, share: how many beside one of share 1, rare, exotic}, from the rows
// of car-types.js (lives, many). The ordinary car is whatever the others leave. Everybody reads them through carRows().
const rows=cars.filter(c=>c.street&&c.type!=='Car').map(({type,lives:tags,many:share,rare,exotic})=>exotic?{type,exotic}:{type,tags,share,rare})
let used=rows,line=null,dealing=null
export const carRows=()=>used
// For the tests: other rows (none: the game's own).
export function useRows(list=rows){used=list;line=dealing=null;mixes.clear()}
export const centres=[[24.734286,59.43847],[26.7066249,58.3736865],[28.1990496,59.3684526]].map(project)
export const downtown=1500,city=6500
// The small towns and suburbs: [longitude, latitude, metres].
export const towns=[['Maardu',25.02,59.47,3000],['Keila',24.41,59.304,2000],['Saue',24.55,59.323,1500],['Tabasalu',24.55,59.428,1500],['Viimsi',24.83,59.505,2500],
  ['Pärnu',24.5,58.385,4200],['Kohtla-Järve',27.27,59.4,4200],['Jõhvi',27.41,59.359,1800],['Sillamäe',27.76,59.393,2000],['Viljandi',25.59,58.364,2600],['Rakvere',26.36,59.346,2400],
  ['Haapsalu',23.54,58.943,2000],['Kuressaare',22.485,58.253,2200],['Võru',27.0,57.834,2000],['Valga',26.05,57.777,2000],['Paide',25.557,58.886,1700],['Türi',25.43,58.809,1500],
  ['Rapla',24.79,59.007,1500],['Jõgeva',26.39,58.747,1500],['Põlva',27.07,58.053,1500],['Põltsamaa',25.97,58.652,1500],['Tapa',25.96,59.26,1500],['Kärdla',22.75,58.997,1500],['Otepää',26.5,58.058,1100]
].map(([name,lon,lat,r])=>[name,...project([lon,lat]),r])
// The parts of the towns one tells from the rest by their cars.
const districts=[['flats',24.84,59.44,2600],['flats',24.69,59.405,1700],['flats',24.645,59.417,1300],['flats',26.765,58.37,1300],['rich',24.83,59.505,2500],['rich',24.68,59.385,1900],
  ['rich',24.84,59.468,1300],['rich',24.79,59.44,600]].map(([tag,lon,lat,r])=>[tag,...project([lon,lat]),r])
const nearTown=20e3 // a small place this near a big one is a suburb
const inside=(x,z,[,u,v,r])=>(x-u)**2+(z-v)**2<r*r
export function districtOf(x,z){
  if(Math.hypot(x-600,z)<downtown||centres.some(([u,v],i)=>i&&Math.hypot(x-u,z-v)<downtown))return 'centre'
  for(const q of districts)if(inside(x,z,q))return q[0]
  if(centres.some(([u,v])=>Math.hypot(x-u,z-v)<city))return 'suburb'
  const q=towns.find(q=>inside(x,z,q));if(!q)return 'country'
  return centres.some(([u,v])=>Math.hypot(q[1]-u,q[2]-v)<nearTown)?'suburb':'small'
}
// ---- B2127, B2128: the kinds stand in one line over the country, south-west by north-east, a kind each LANE metres; a place has the RUN
// kinds from its own on, but only those that belong there. Within sight (700 m) there are never more than seven lanes, so beside the
// ordinary car no more than RUN+6 kinds, whatever the borders of the districts are. The line is dealt lane by lane: next comes who belongs
// to the most districts of its lanes that have few yet, and has been away for long. So a row more changes who stands where, but it is the
// same for everybody.
export const LANE=250,RUN=6 // narrower: more kinds find room in Tallinn (all 55 that belong there), wider: fewer in sight (B2132)
const FROM=-Math.ceil(135e3/LANE),LANES=Math.ceil(510e3/LANE) // the country is within these; beyond them it begins again
export const laneOf=(x,z)=>Math.floor((x+z)*Math.SQRT1_2/LANE)
// B1982: the whole country's line at once held a console for some 60 ms, in the middle of the first tile: whoever can wait has it dealt in
// steps before the first car is asked for, and whoever cannot (mixAt) has the rest of the same deal done at once. Whether it is all dealt.
export function* dealt(){while(!line){dealing??=deal();const {done,value}=dealing.next();if(done){line=value;dealing=null}else yield}}
function* deal(){
  const kinds=used.filter(q=>!q.exotic),there=Array.from({length:LANES+RUN},()=>new Set(['country'])),out=[],last=new Map()
  const mark=(tag,x,z,r)=>{const m=(x+z)*Math.SQRT1_2;for(let i=Math.floor((m-r)/LANE);i<=Math.floor((m+r)/LANE);i++)there[i-FROM]?.add(tag)}
  centres.forEach(([x,z],i)=>{mark('centre',i?x:600,i?z:0,downtown);mark('suburb',x,z,city)})
  for(const [tag,x,z,r] of districts)mark(tag,x,z,r)
  for(const [,x,z,r] of towns)mark(districtOf(x,z)==='small'?'small':'suburb',x,z,r)
  // Tallinn is where most play, so its lanes are dealt first, by hand as it were: every kind that belongs in a town gets the lane that suits it
  // best, those few places suit by turns with those of the suburbs.
  const home=(centres[0][0]+centres[0][1])*Math.SQRT1_2,from=Math.floor((home-city)/LANE)-FROM,to=Math.floor((home+city)/LANE)-FROM,set=new Map()
  const suits=(q,j)=>{let n=0;for(let i=Math.max(from,j-RUN+1);i<=Math.min(to,j);i++)for(const tag of there[i])if(tag!=='country'&&tag!=='small'&&q.tags.includes(tag))n+=tag==='suburb'?.5:1;return n}
  const towny=kinds.filter(q=>q.tags.some(t=>t!=='small'&&t!=='country')),picky=towny.filter(q=>!q.tags.includes('suburb')),easy=towny.filter(q=>q.tags.includes('suburb'))
  for(let n=0;n<Math.max(picky.length,easy.length);n++)for(const q of [picky[n],easy[n]]){
    if(!q)continue
    if(late())yield
    let best=-1,most=0
    for(let j=from+1;j<to+RUN-1;j++){
      if(set.has(j))continue
      const worth=suits(q,j);if(!worth)continue
      const w=worth+(Math.imul(j*31+n,0x9e3779b1)>>>16)/65536*2;if(w>most){most=w;best=j}
    }
    if(best>=0)set.set(best,q)
  }
  const soon=(q,j)=>{for(let i=j+1;i<j+RUN;i++)if(set.get(i)===q)return true;return false}
  for(let j=0;j<LANES+RUN-1;j++){
    if(late())yield
    let best=set.get(j)||null,most=-Infinity
    if(!best)kinds.forEach((q,k)=>{
      const away=j-(last.get(q)??-kinds.length-k%7);if((away<=RUN||soon(q,j))&&kinds.length>2*RUN)return
      let worth=0
      for(let i=Math.max(0,j-RUN+1);i<=Math.min(j,LANES-1);i++)for(const tag of there[i])if(q.tags.includes(tag)){
        let had=0;for(let n=i;n<j;n++)if(out[n].tags.includes(tag))had++
        worth+=had?had<2?2:.1:i===j-RUN+1?50:4 // (50: its last chance to have any)
      }
      if(!worth)return // it belongs nowhere here
      worth+=away/kinds.length*(q.rare?.5:1)*6+(Math.imul(j*31+k,0x9e3779b1)>>>16)/65536*.5
      if(worth>most){most=worth;best=q}
    })
    out.push(best??=kinds[j%kinds.length]);last.set(best,j)
  }
  return out
}
const FILL=27,MOST=7 // of 32 cars: all the kinds of a place together, and one of them
// The middle of a town and its rich parts have the cars of the suburbs too, but half as many of each.
export const belongs=(q,tag)=>q.tags.includes(tag)?1:(tag==='centre'||tag==='rich')&&q.tags.includes('suburb')?.5:0
const mixes=new Map() // lane and district -> its shares
export function mixAt(x,z){
  const lane=((laneOf(x,z)-FROM)%LANES+LANES)%LANES,tag=districtOf(x,z),key=tag+lane,had=mixes.get(key);if(had)return had
  if(!line)finish(dealt())
  const mix={},own=[...new Set(line.slice(lane,lane+RUN))].map(q=>[q.type,belongs(q,tag)*q.share*(q.rare?.4:1)]).filter(q=>q[1])
  // B2131: beside Tallinn's lanes the country may have none of its own: then the nearest one in the line that belongs there.
  for(let i=1;!own.length&&i<LANES;i++)for(const q of [line[lane-i],line[lane+RUN-1+i]])if(!own.length&&q&&belongs(q,tag))own.push([q.type,q.share])
  const all=own.reduce((s,q)=>s+q[1],0)
  for(const [type,part] of own)mix[type]=Math.max(1,Math.min(MOST,Math.round(FILL*part/all)))
  mixes.set(key,mix);return mix
}
// n: 0..31.
export function kindAt(x,z,n){
  let sum=0
  for(const [kind,share] of Object.entries(mixAt(x,z)))if(n<(sum+=share))return kind
  return 'Car'
}
// B2127: all kinds that stand or drive in a square of 2r metres (one may see), the exotics of its tiles too: what sport-model.js should have in.
export function kindsBy(x,z,r,step=r){
  const out=new Set()
  for(let u=-r;u<=r;u+=step)for(let v=-r;v<=r;v+=step)for(const k in mixAt(x+u,z+v))out.add(k)
  for(let i=Math.round((x-r)/TILE);i<=Math.round((x+r)/TILE);i++)for(let j=Math.round((z-r)/TILE);j<=Math.round((z+r)/TILE);j++){const q=exoticOf(i*TILE,j*TILE);if(q)out.add(q.type)}
  return out
}

// ---- The two exotics (round 3), the supercar and the great limousine, come on top of the six kinds, so no more than one of them may be
// in sight. They live only where money does: the middle of Tallinn and Tartu, Pärnu's beach side, Viimsi. The game draws the
// traffic and the car parks of 3 by 3 tiles (city.js), so every third tile each way may have one, and of any nine tiles there is
// never more than one that may. There it is either one car of the traffic or one that stands in a car park, never both.
export const exotics=rows.filter(q=>q.exotic).map(q=>q.type),TILE=300
const rich=[[600,0,downtown],[...centres[1],downtown],[-12300,118200,1500],[...project([24.83,59.505]),2500]]
export const luxury=(x,z)=>rich.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)
// What the tile with its middle at (x,z) may have: null or {type, where: 'road' or 'park'}.
export function exoticOf(x,z){
  const i=Math.round(x/TILE),j=Math.round(z/TILE)
  if(i%3||j%3||!luxury(x,z))return null
  let h=Math.imul(i,0x27d4eb2d)^Math.imul(j,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);h=(h^h>>>13)>>>0
  return {type:exotics[h%exotics.length],where:(h>>>1)%5<3?'road':'park'}
}
// The exotic for a car of the traffic with the hash h of its id, or null. One id in six draws it; the first of a tile keeps it
// (road-art.js) and the others are what they would be without it.
export const exoticAt=(x,z,where,h)=>{const q=exoticOf(x,z);return q&&q.where===where&&h%6===0?q.type:null}
// Of a tile's car parks the one place that has it: the least hash of its place. cars: [{x,z}], home as they are laid out.
export function exoticPlace(x,z,cars){
  const q=exoticOf(x,z);if(!q||q.where!=='park'||!cars.length)return null
  let best=0,least=Infinity
  cars.forEach((c,k)=>{let h=Math.imul(Math.round(c.x*10),73856093)^Math.imul(Math.round(c.z*10),83492791);h=(h^h>>>14)>>>0;if(h<least){least=h;best=k}})
  return {type:q.type,k:best,h:least}
}

// ---- The moped car goes 45 km/h: it keeps to the streets where that holds nobody up much, none above SLOW km/h.
// A street without a limit of its own on the map counts as fast when it is a main road (its noise: jams-rules.js roadClass).
export const SLOW=60,slow=type=>type==='Aiksamm'
export const slowWay=way=>!!way&&!(way.limits||[]).some(l=>l[2]>SLOW)&&!(way.noise>=70)
// Whether it may take an edge of the street network (traffic.js network): the one function for all, as the ways found with it are kept by it (rounds.js).
export const slowEdge=e=>e.width>=5&&slowWay(e.way)
// One whose own stretch is a main road (cls: jams-rules.js roadClass) or has a limit above SLOW (km/h, null: none on the
// map) stays at home (jams.js): it never comes out there.
export const housed=(type,cls,limit)=>slow(type)&&(cls!=='street'||limit>SLOW)
