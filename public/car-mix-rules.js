// B1884: which car stands or drives where: the shares of the body styles by place, one table for the traffic (traffic.js
// bodywork) and the cars that stand (car-parks-rules.js carAt). Pure: a car's type is a number (0..31) at a tile or a place,
// the same for everybody.
// Every kind of body in sight costs some draw calls (its near mesh, its far one, the parked ones, their shadows), so more
// kinds may not mean more kinds at once: beside the few that are everywhere, a stretch of the country STRIP metres wide has
// two of the others at most, and the stretch beside it shares one of them. Whoever stands on the border of two sees six
// kinds, as many as there were in all before; nobody sees the third stretch from there. The two exotics (exoticOf) are extra.
import {project} from './projection.js'
import {cars} from './car-types.js'

// ---- B2127: the cars of the traffic: {type, tags: where one belongs, share: how many beside one of share 1, rare, exotic}, from the rows
// of car-types.js (lives, many). The ordinary car is whatever the others leave. Everybody reads them through carRows().
const rows=cars.filter(c=>c.street&&c.type!=='Car').map(({type,lives:tags,many:share,rare,exotic})=>exotic?{type,exotic}:{type,tags,share,rare})
const first=new Set(['Pemm','Estate','Aukude','Tosla','Coupe','Crossover','SUV','Toidujota','Laada','Aiksamm','Hiiluks','Sport','Fantoom'])
let used=rows,line=null
export const carRows=()=>used,firstRows=rows.filter(q=>first.has(q.type))
// For the tests: other rows (none: the game's own).
export function useRows(list=rows){used=list;line=null;mixes.clear()}
// While there are only the first of them they stand where they stood (mixAt below); with any more the streets are dealt anew (dealt).
const grown=()=>used.some(q=>!first.has(q.type))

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
export function placeOf(x,z){
  if(Math.hypot(x-600,z)<downtown)return 'downtown'
  if(centres.some(([u,v])=>Math.hypot(x-u,z-v)<city))return 'city'
  return towns.some(([,u,v,r])=>Math.hypot(x-u,z-v)<r)?'town':'country'
}

// ---- The others, by the strip. Strip 0 has the whole of downtown Tallinn. A strip has its own and the next one's.
export const STRIP=3000
const near={'-4':'Tosla','-3':'Aiksamm','-2':'Toidujota','-1':'Aukude',0:'Coupe',1:'Tosla',2:'Aukude',3:'SUV',4:'Toidujota',5:'Tosla',6:'Crossover',
  [stripOf(centres[1][0])]:'Tosla'} // Tartu
const rare=['Coupe','Crossover'],tall=['SUV','Toidujota']
export function stripOf(x){return Math.floor((x-600)/STRIP+.5)}
export function own(i){
  if(i in near)return near[i]
  const k=((i%8)+8)%8,odd=((Math.floor(i/8)%2)+2)%2
  return k===0||k===4?'Laada':k===1||k===5?'Aukude':k===2?'Hiiluks':k===6?tall[odd]:k===3?'Aiksamm':rare[odd]
}
// The electric one keeps to Tallinn, Tartu and their suburbs, the moped car to the small towns and the suburbs of all.
export const plugged=18e3
const fits=(kind,x,z)=>kind!=='Tosla'||centres.slice(0,2).some(([u,v])=>Math.hypot(x-u,z-v)<plugged)
// The shares in 32 cars, the rest are the ordinary car. The big saloon is everywhere; the old square one keeps to the
// country and the small towns, the pickup too (one in the city now and then). The long estate takes its places from the ordinary estate, and in the middle of Tallinn (the
// strips -1 to 1) it stands instead of it: so there is room there for one more kind.
const few={city:{Laada:1,Aiksamm:1,Hiiluks:1,SUV:4,Aukude:4,Tosla:4},town:{Laada:2,Aiksamm:1,Aukude:4,Hiiluks:3}}
// ---- B2127: the same with many kinds. They stand in one line over the country, south-east by north-west, a kind each LANE metres;
// a place has the RUN kinds from its own on, but only those that belong there. Within sight (700 m) there are never more than two
// lanes, so beside the ordinary car no more than RUN+1 kinds: six in all, as before, whatever the borders of the districts are.
// The line is dealt lane by lane: next comes who belongs to the most districts of its lanes that have few yet, and has been
// away for long. So a row more changes who stands where, but it is the same for everybody.
export const LANE=1500,RUN=4
const FROM=-90,LANES=340 // the country is within these; beyond them it begins again
export const laneOf=(x,z)=>Math.floor((x+z)*Math.SQRT1_2/LANE)
function deal(){
  const kinds=used.filter(q=>!q.exotic),there=Array.from({length:LANES+RUN},()=>new Set(['country'])),out=[],last=new Map()
  const mark=(tag,x,z,r)=>{const m=(x+z)*Math.SQRT1_2;for(let i=Math.floor((m-r)/LANE);i<=Math.floor((m+r)/LANE);i++)there[i-FROM]?.add(tag)}
  centres.forEach(([x,z],i)=>{mark('centre',i?x:600,i?z:0,downtown);mark('suburb',x,z,city)})
  for(const [tag,x,z,r] of districts)mark(tag,x,z,r)
  for(const [,x,z,r] of towns)mark(districtOf(x,z)==='small'?'small':'suburb',x,z,r)
  for(let j=0;j<LANES+RUN-1;j++){
    let best=null,most=-Infinity
    kinds.forEach((q,k)=>{
      const away=j-(last.get(q)??-kinds.length-k%7);if(away<=RUN&&kinds.length>RUN)return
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
const mixes=new Map() // lane and district -> its shares
function dealt(x,z){
  const lane=((laneOf(x,z)-FROM)%LANES+LANES)%LANES,tag=districtOf(x,z),key=tag+lane,had=mixes.get(key);if(had)return had
  line??=deal()
  const mix={},own=[...new Set(line.slice(lane,lane+RUN))].filter(q=>q.tags.includes(tag)),all=own.reduce((s,q)=>s+q.share*(q.rare?.4:1),0)
  for(const q of own)mix[q.type]=Math.max(1,Math.min(9,Math.round(23*q.share*(q.rare?.4:1)/all)))
  mixes.set(key,mix);return mix
}
export function mixAt(x,z){
  if(grown())return dealt(x,z)
  const place=placeOf(x,z),i=stripOf(x),pair=[own(i),own(i+1)].filter(k=>fits(k,x,z))
  if(place==='downtown')return {Crossover:2,Coupe:4,Tosla:4,Pemm:6,Aukude:5}
  if(place==='city'){
    const others=Object.fromEntries(pair.map(k=>[k,few.city[k]||3]))
    return Math.abs(i)<2&&x<centres[1][0]/2?{Pemm:5,...others,Aukude:6}:{Pemm:5,...others,Estate:others.Aukude?5:8}
  }
  if(place==='town'){
    const [a,b]=[...pair].sort((p,q)=>(few.town[q]||0)-(few.town[p]||0)),mix={Pemm:a==='Aukude'?2:3}
    if(a)mix[a]=few.town[a]||2
    if(b)mix[b]=1
    if(b==='Laada'){mix[a]--;mix[b]++}
    return {...mix,Estate:a==='Aukude'?16:18}
  }
  // The country has one of the pair, its own where that fits: no moped car on the highways.
  const one=pair.find(k=>k!=='Aiksamm')
  return one==='Laada'?{Pemm:2,Laada:4,Estate:18}:one==='Aukude'?{Pemm:2,Aukude:5,Estate:16}:one==='Hiiluks'?{Pemm:2,Hiiluks:4,Estate:17}:one?{Pemm:3,[one]:tall.includes(one)?3:2,Estate:18}:{Pemm:3,Estate:19}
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
