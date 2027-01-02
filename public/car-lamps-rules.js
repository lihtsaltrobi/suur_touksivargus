// B2410: the lamps of the cars as fixtures (light-kit-rules.js): where each piece of lamp glass is comes from the models (car-lamp-places.js),
// what sits behind it from the kind of the car's lamps (car-types.js light), so an old car's round lamps have a bulb behind thick fluted
// glass, a newer one's a reflector or a projector, the newest small cells or bars of light diodes. Pure, for lamps.js, car-shine.js and the tests.
import {cars} from './car-types.js'
import {places} from './car-lamp-places.js'
import {codeOf} from './light-kit-rules.js'

// For each kind of lamps what stands behind the glass of a lamp in front [source, glass], in its day light, behind in the tail lamps, in the
// indicators and in the brake lamp high up.
export const styles={
  sealed:{front:['bulb','ribbed'],day:['bulb','clear'],tail:'bulb',turn:'bulb',stop:'bulb'},
  ribbed:{front:['halogen','ribbed'],day:['bulb','clear'],tail:'bulb',turn:'bulb',stop:'bulb'},
  clear:{front:['halogen','clear'],day:['bulb','clear'],tail:'halogen',turn:'halogen',stop:'led'},
  projector:{front:['projector','clear'],day:['ledstrip','frosted'],tail:'led',turn:'led',stop:'led'},
  halo:{front:['projector','clear'],ring:true,day:['ledstrip','frosted'],tail:'ledstrip',turn:'led',stop:'led'},
  cells:{front:['led','clear'],day:['ledstrip','frosted'],tail:'ledstrip',turn:'led',stop:'led'},
  blade:{front:['projector','clear'],day:['ledstrip','frosted'],tail:'led',turn:'led',stop:'led'},
  // Of what is no car: a small lamp of light diodes, a bar of them.
  small:{front:['led','clear'],day:['led','clear'],tail:'led',turn:'led',stop:'led'},
  bar:{front:['ledstrip','frosted'],day:['ledstrip','frosted'],tail:'ledstrip',turn:'led',stop:'led'},
}
// Every other vehicle that has lamps, by lamp-rules.js' name: an old tram shines with bulbs behind fluted glass, a new one with light diodes.
export const otherStyles={Truck:'clear',TruckTeal:'projector',Rig:'projector',Timber:'clear',BinLorry:'ribbed',FireEngine:'cells',Dozer:'ribbed',Tank:'sealed',Tractor:'sealed',
  Moto:'halo',Sidecar:'sealed',Quad:'ribbed',Bike:'small',Cargo:'small',Bolt:'small',Kick:'small',Solo:'bar',
  bus:'projector',Bus:'projector',Troll:'projector',long:'clear',tram:'cells',old:'sealed',coach:'halo',flirt:'cells',skoda:'projector'}
// Bodies that are no row of car-types.js, and those that wear another's body.
const others={Hatch:'clear',Touring:'projector',Van:'clear',Patrol:'projector'},wears={PatrolVan:'Van',Mupo:'Patrol'}
export const styleOf=Object.assign(Object.fromEntries(cars.map(c=>[c.type,c.light||'clear'])),others,otherStyles)
function fixture(type,[part,role,x,y,z,w,h,more]){
  const s=styles[styleOf[type]],round=more.startsWith('o'),ring=more.includes('ring')
  const made=(source,glass,beam,shape=round?'round':'rect')=>({role,part,at:[x,y,z],lens:{shape,w,h,glass},source,beam})
  if(part==='tail')return made(role==='stop'?s.stop:s.tail,'red',role==='main'||role==='stop'?'red':'none')
  if(part==='amber')return made(s.turn,'amber','red')
  if(part==='white'&&role!=='day')return made(role==='back'?'halogen':s.front[0],'clear',role==='back'?'round':'none')
  if(role==='day')return made(...s.day,'none',ring?'round':w>1.7*h?'strip':round?'round':'rect')
  if(role==='none')return made('halogen','clear','none')
  return made(...s.front,role==='high'?'high':'low',s.ring&&role==='main'?'outline':round?'round':'rect')
}
const area=f=>f.lens.w*f.lens.h
// {type: its fixtures, those of the right side and of the middle}.
export const carFixtures=Object.fromEntries(Object.entries(places).map(([type,list])=>[type,winking(list.map(q=>fixture(type,q)))]))
// A car without amber glass blinks with a lamp it has: wink: the day light or the high beam all of it, the headlight and the tail lamp with
// the outer part of their glass (car-shine.js).
function winking(list){
  const f=faceOf(list)
  if(!f.turnFront)(f.day??f.high??f.front).wink=true
  if(!f.turnRear)f.rear.wink=true
  return list
}
export const fixturesOf=type=>carFixtures[type]??carFixtures[wears[type]]

// The places the light of a kind comes from (lamps.js): the one of each sort that shines furthest out, or null where it has no glass of its own.
function best(list,ok,score){let b=null;for(const f of list)if(ok(f)&&(!b||score(f)>score(b)))b=f;return b}
export function faceOf(list){
  const ahead=f=>f.at[2]<0,end=f=>Math.abs(f.at[2])
  const zs=list.map(f=>f.at[2]),nose=Math.min(...zs),tail=Math.max(...zs)
  return {
    front:best(list,f=>f.part==='head'&&f.role==='main',area),
    high:best(list,f=>f.role==='high',area),
    day:best(list,f=>f.role==='day'&&f.source==='ledstrip',f=>area(f)-.1*(f.at[2]-nose)),
    rear:best(list,f=>f.part==='tail'&&f.role==='main',area),
    back:best(list,f=>f.role==='back',area),
    // Not the repeaters on the wings and mirrors.
    turnFront:list.find(f=>f.wink&&ahead(f))??best(list,f=>f.role==='turn'&&ahead(f)&&f.at[2]<nose+.75,f=>area(f)+.02*end(f)),
    turnRear:list.find(f=>f.wink&&!ahead(f))??best(list,f=>f.role==='turn'&&!ahead(f)&&f.at[2]>tail-.75,f=>area(f)+.02*end(f)),
  }
}
export const faces=Object.fromEntries(Object.entries(carFixtures).map(([type,list])=>[type,faceOf(list)]))
export const faceFor=type=>faces[type]??faces[wears[type]]
// lamp-rules.js spots of the cars: {front:[x,y,z], rear}.
export const carSpots=Object.fromEntries(Object.entries(faces).map(([type,f])=>[type,{front:f.front.at,rear:f.rear.at}]))

// Which fixture a piece of glass of a baked body is, for car-shine-rules.js lensCorners: part 'head' | 'tail' | 'amber' | 'white',
// box [x0,x1,y0,y1,z0,z1,fill]. The plainer bodies for afar have their lamps a little elsewhere and in other sizes, so the nearest one counts; what is white is mostly no
// lamp (a number plate, a strip), so there only the very piece. Answers codeOf() of it, or null.
const codes=new Map()
// far: of a plainer body, whose one pane a side stands for all the lamps there: it is the headlight, the tail lamp.
export function glassOf(type,part,far=false){
  if(part!=='head'&&part!=='tail'&&part!=='amber'&&part!=='white')return null
  const key=type+part+far;if(codes.has(key))return codes.get(key)
  const list=fixturesOf(type)?.filter(f=>f.part===part&&(!far||part!=='head'&&part!=='tail'||f.role==='main'))
  if(!list?.length){const plain=part==='head'||part==='tail'?plainGlass(type,part):null;codes.set(key,plain);return plain}
  const all=list.map(codeOf)
  const pick=box=>{
    const x=Math.abs(box[0]+box[1])/2,y=(box[2]+box[3])/2,z=(box[4]+box[5])/2,w=box[1]-box[0],h=box[3]-box[2]
    let k=-1,d=part==='white'?.16:part==='amber'?.6:9
    list.forEach((f,i)=>{const off=Math.hypot(Math.max(0,Math.abs(f.at[0]-x)-(part==='white'?.05:0)),f.at[1]-y,.5*(f.at[2]-z))+Math.abs(f.lens.w-w)+Math.abs(f.lens.h-h);if(off<d){d=off;k=i}})
    if(k<0)return null
    // Its own size, which the drawing in it goes by.
    const f=list[k];return Math.abs(f.lens.w-w)+Math.abs(f.lens.h-h)<.02?all[k]:codeOf({...f,lens:{...f.lens,w,h},source:far&&f.source==='led'&&area(f)<.5*w*h?'projector':f.source}) // one point in a pane that stands for more than the lamp
  }
  codes.set(key,pick);return pick
}
// The source in front and behind of a kind without places of its own (lamp-rules.js faceAt).
export const sourcesOf=kind=>{const s=styles[styleOf[kind]??'clear'];return {front:s.front[0],rear:s.tail,turn:s.turn}}
// A body without places: a hand-built one, a lorry, a motorcycle.
function plainGlass(type,part){
  const s=styles[styleOf[type]??'clear']
  return box=>{
    const w=box[1]-box[0],h=box[3]-box[2],fill=box[6],shape=fill>.6&&fill<.86&&w<1.6*h&&h<1.6*w?'round':'rect'
    return codeOf(part==='head'?{role:'main',lens:{shape,w,h,glass:s.front[1]},source:s.front[0]}:{role:'main',lens:{shape,w,h,glass:'red'},source:s.tail})
  }
}
