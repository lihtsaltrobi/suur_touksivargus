// B2278: the maintenance hangar of Tallinn airport (OSM way 203009349, Väike-Sõjamäe 1a), open to the apron: a player walks
// in, and a plane rolls out of it by its own power. Pure rules: where its walls, doors and things stand, what of it stops
// whom, its lamps, what the mechanic says. What stands in it and when is the airport's timetable (airport-rules.js bays);
// hangar-art.js draws it, hangar.js plays it. Metres of the game's map: x to the east, z to the south.
//
// Measured: the hall's walls and ridge on the Land Board's orthophoto (Maa- ja Ruumiamet, 2024), the outline in OSM, 27 m to the
// ridge in both. From photographs (Commons: "Magnetic Group.jpg", CC BY-SA 4.0, for the front): blue-green panels, cobalt fabric
// doors that fold up under the lintel, three higher slots for the tails, a row of small panes at the doors' foot. The two lanes
// lie where the yellow lines on the apron lead in.
export const hall={x0:4602,x1:4659,z0:2237,z1:2331,eave:24,ridge:27.3,mid:2284,wall:.4}
// The lower parts round it: [x0, z0, x1, z1, height].
export const annexes=[[4602,2214.5,4670.5,2237,11.5],[4659,2237,4670.5,2338.5,9],[4602,2331,4659,2338.5,11.5]]
// How high the roof is over z.
export const roofOver=z=>hall.ridge-(hall.ridge-hall.eave)*Math.min(1,Math.abs(z-hall.mid)/(hall.mid-hall.z0))
// The two doors, open all the time, from z0 to z1, and the slots in the middle of each for a tail: how high one may pass under the
// folded doors. Between them and at both ends stand the door frames.
export const doors=[{z0:2239.2,z1:2280.5},{z0:2287.5,z1:2328.8}].map(q=>({...q,mid:(q.z0+q.z1)/2,h:13.3,slot:4.7,tail:15}))
export const frames=[[hall.z0,doors[0].z0],[doors[0].z1,doors[1].z0],[doors[1].z1,hall.z1]]
// Where the two planes stand, nose to the door (the apron lies to the west), by the number of their stand.
export const lanes={6:{x:4637,z:doors[0].mid,a:Math.PI/2},7:{x:4637,z:doors[1].mid,a:Math.PI/2}}
export const indoors=(x,z,more=0)=>x>hall.x0-more&&x<hall.x1+more&&z>hall.z0-more&&z<hall.z1+more

// ---- What stands on the floor. Nothing of it lies in the way of a plane that rolls straight out or is pushed back in: what stands
// by a lane is behind the wing, as far back as its own plane's wing never comes, or nearer the wall than a wing tip.
// [kind, x, z, turn, width along its own x, depth, height]; `no` is a number for the picture only.
export const things=[
  // By the big plane: the stairs to its rear door, a work stand under the tail, an engine taken off, on its cradle.
  ['stairs',4647.3,lanes[6].z-4.6,0,2.2,4.4,3.5],['stand',4652.6,lanes[6].z+5.2,0,4.6,2,4.2],['engine',4651.5,lanes[6].z-12,Math.PI/2,2.5,4.4,2.9],
  // By the smaller one.
  ['stand',4654.6,lanes[7].z-5.6,0,3.4,2,3],['lift',4653.4,lanes[7].z+11.6,.35,2.6,1.3,2.1],
  // Along the back wall: benches, chests, drums, a rack of sheet metal, wheels.
  ['bench',4657.7,2246,0,1.2,5,1],['chest',4657.9,2250.6,0,.8,1.6,1.3],['chest',4657.9,2252.6,0,.8,1.6,1.3],['rack',4657.6,2271.5,0,1.4,6.5,3.6],
  ['wheels',4657.3,2277.4,0,1.6,3.2,1.2],['bench',4657.7,2290.6,0,1.2,5,1],['chest',4657.9,2295,0,.8,1.6,1.3],['drums',4657.4,2325.4,0,1.5,3.1,1],
  // In the middle aisle, which no wing crosses: the mechanic's desk, a chest he wheels about, the tug's corner, a hydraulic cart.
  ['desk',4640,2284,0,2.4,1.1,1.1],['chest',4644.4,2284.3,.4,1.6,.8,1.3],['cart',4623,2284.6,.1,2.8,1.4,1.5],['tug',4612.5,2284,Math.PI/2,2.5,5.2,1.9],
  // Along the side walls.
  ['bottles',4630,2238.3,0,2.4,.9,1.7],['rack',4642,2238.2,Math.PI/2,1.4,6.5,3.6],['bottles',4618,2329.8,0,2.4,.9,1.7],['rack',4634,2329.9,Math.PI/2,1.4,6.5,3.6]
].map(([kind,x,z,a,w,d,h])=>({kind,x,z,a,w,d,h}))
export const mechanic={x:4641.2,z:2282.6,a:-.6,reach:3.6}

// The posts along the side walls that carry the trusses, and the two under the gallery at the back: [x, z, width, depth, height].
export const rows=[4606,4614.6,4623.2,4631.8,4640.4,4649,4657]
export const posts=[...rows.flatMap(x=>[[x,hall.z0+hall.wall+.25,.34,.5,23.7],[x,hall.z1-hall.wall-.25,.34,.5,23.7]]),...[-5.2,5.2].map(d=>[hall.x1-hall.wall-2,hall.mid+d,.24,.24,3.9])]

// ---- The lamps: rows under the roof. Each lights a round of floor below it.
export const lamps=[]
for(const z of [2243,2259.85,2276,2292,2308.15,2325])for(const x of [4610,4623,4636,4649])lamps.push([x,roofOver(z)-4.1,z])

// The hall reaches over the edge of its tile to the north and the east, where the tile's own heights end; the ground rises there by this
// much a metre (the Land Board's heights, as the neighbouring tiles have them).
export const rising=ground=>(x,z)=>ground(x,z)+Math.max(0,2250-z)*.0107+Math.max(0,x-4650)*.0055

// ---- What stops whom. floor(x,z): the ground there; out: {x,z,w,d,h,base?,a,wings?} with heights in the world, as shapes.js solid() wants them.
// wings: a plane on the ground hits it with the whole of its wing (plane.js), not with the shorter one that goes between lamps.
export function walls(floor,base=floor(4630,hall.mid)){
  const {x0,x1,z0,z1,wall}=hall,out=[]
  const put=(a,b,c,d,h,more)=>out.push({x:(a+c)/2,z:(b+d)/2,w:c-a,d:d-b,h:base+h,a:0,...more})
  for(const [a,b,c,d,h] of annexes)put(a,b,c,d,h,{wings:true})
  put(x1-wall,z0,x1,z1,24,{wings:true});put(x0,z0,x1,z0+wall,24,{wings:true});put(x0,z1-wall,x1,z1,24,{wings:true})
  for(const [a,b] of frames)put(x0,a,x0+1.2,b,24,{wings:true})
  // Over the doors and the roof itself, for who flies or stands up there.
  for(const q of doors)for(const [a,b,h] of [[q.z0,q.mid-q.slot,q.h],[q.mid-q.slot,q.mid+q.slot,q.tail],[q.mid+q.slot,q.z1,q.h]])put(x0,a,x0+1.2,b,24,{base:base+h})
  put(x0,z0,x1,z1,hall.ridge,{base:base+21,roof:true})
  for(const q of things)out.push({x:q.x,z:q.z,w:q.w,d:q.d,h:floor(q.x,q.z)+q.h,a:q.a,low:true})
  for(const [x,z,w,d,h] of posts)out.push({x,z,w,d,h:base+h,a:0,low:true})
  return out
}
// The camera of a plane that is still inside stays inside too (plane.js): through the back wall one saw only the wall. The last number is
// how high over the plane's own height it may be: under the trusses.
export function keepIn(at,x,z){
  if(!indoors(at.x,at.z))return null
  const m=1.2;return [Math.max(Math.min(x,hall.x1-m),hall.x0-60),Math.max(hall.z0+m,Math.min(hall.z1-m,z)),18]
}

// ---- The mechanic. Names of people and firms are made up.
export const firm='NEET & TIIB',trade='LENNUKIHOOLDUS'
export const person={name:'Needi-Arvo',look:3,profile:{model:0,skin:0,hair:0,hairColor:6,gear:3,fit:[10,3,1,3,2,2],bag:3,jewel:0,tall:6,mass:7}}
const jobs={jet:['Vahetasin esirataste rehvid ja üks tiivatuli põles läbi.','Mootori katted käisid maas, puhastasin õlifiltrid.'],
  freighter:['Lastiruumi uks kiilus kinni. Seal vahel oli kast kilu.'],prop:['Parema propelleri laba oli kõver. Nüüd on sirge, ma usun.','Salongis lõhnas heeringa järele. Kolm päeva tuulutasime.'],
  small:['Lennuklubi linnuke. Süüteküünlad on uued ja paak on täis.','Klubi poisid maandusid põllule. Kraapisin savi ratastelt maha.']}
// What he says: `here` the planes in the hangar ({kind, name, doing}), `coming` the next to come in or go out ({way, name, minutes}),
// wanted: the police are after the player; n which of his lines comes.
export function talk({here=[],next=null,wanted=false,n=0}={}){
  if(wanted)return 'Siin käis politsei. Ma ei ole kedagi näinud, ja sind ka mitte.'
  const out=[],still=here.filter(q=>!q.speed)
  if(!here.length)out.push('Angaar on tühi. Nii vaikne, et kuulen, kuidas rooste tekib.')
  for(const q of still){
    const list=jobs[q.kind]
    out.push((q.name?q.name+': ':'')+list[n%list.length]+(q.kind==='small'?' Istu sisse ja proovi järele, uks on lahti.':''))
  }
  if(here.some(q=>q.speed))out.push('Hoia eest! Lennuk liigub, ja pilot näeb ainult ette.')
  if(next)out.push(next.way==='out'?'Umbes '+next.minutes+' minuti pärast veereb '+(next.name||'klubi lennuk')+' siit välja.':'Järgmine tuleb umbes '+next.minutes+' minuti pärast'+(next.name?': '+next.name:'')+'. Seni joon kohvi.')
  out.push('Välja saab otse ette. Uksepiit on kõvem kui tiib, ma olen seda kaks korda parandanud.')
  return out[n%out.length]
}
