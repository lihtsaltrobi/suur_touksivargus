import {camera,scene} from './game.js'
import {previewTiles} from './tile-ahead.js'
import {streamTile} from './tile-stream.js'
import {stepNpc,poseDue} from './npc-motion.js'
import {bay,ponds,tide,inWater,waterbed} from './sea.js'
import {growVerge} from './verges.js'
import {smoothWays} from './smooth-rules.js'
import {pushApart,besides,edges,fills,onIsland,inMedian} from './road-joins.js'
import {trafficObstacles,nearbyTraffic,clearance,travelSpeed,sidestep,patience,detour} from './spacing.js'
import {nearby,stops,platform} from './rail.js'
import {terrain,footing,pavement,datum,railHeight} from './streets.js'
import {prepare,underDeck} from './grades.js'
import {railBridges} from './rail-bridge.js'
import {roadDecks} from './road-deck.js'
import {pistes} from './slopes.js'
import {snowy,mud} from './winter.js'
import {classAt,ground as coverColor} from './landcover-rules.js'
import {now as today} from './season.js'
import {network,edgeBetween,walk as route,drive,laneMarks,walkerPath,sampler,bodywork,country} from './traffic.js'
import {tyreEffect} from './tyres.js'
import {animal,animalKind,kinds,pigeon,flee,perch} from './animals.js'
import {streetSigns,frontage} from './addresses.js'
import {facades} from './facades.js'
import {oldTown} from './oldtown.js'
import {inOldTown,oldTile,unpack} from './oldtown-rules.js'
import {station as fuelStation,site,covers,show} from './fuel.js'
import {fleet,platforms} from './buses.js'
import {shove,ease} from './transit-yield.js'
import {cab} from './taxi.js'
import {patrolCar,patrolPaint,patrolType} from './patrol.js'
import {spot,owns} from './venues.js'
import {T,group,box,cyl,orb,vehicle,octavia,tree,sign,ink,white,yellow,batch,dispose,pedestrian,figure} from './art.js'
import {wardrobe,gait} from './crowd.js'
import {monument} from './dish.js'
import {victory} from './victory.js'
import {market} from './market.js'
import {storefronts} from './shop-art.js'
import {hermann} from './flag.js'
import {arch} from './run.js'
import {grocery,kitchen} from './errand.js'
import {look,level,storey,under,outline} from './office-rules.js'
import {facade,windows,lobby,officeFloor} from './office-art.js'
import {portals} from './tunnel.js'
import {songArch,archLot,place as archSite} from './song-arch.js'
import {pier} from './fishing.js'
import {castleHeight} from './flag-rules.js'
import {shelterLots} from './service-places.js'
import {serviceBuildings} from './service-art.js'
import {balta,covered,excluded} from './balta.js'
import {replaced} from './busstation-rules.js'
import {replaced as ritaLot,gap as ritaGap,clear as ritaClear} from './rita-rules.js'
import {replaced as puhvetLot,onLot as puhvetYard,clears as puhvetClears} from './puhvet-rules.js'
import {replaced as jogevaLot,clears as jogevaClears,onSquare} from './jogeva-rules.js'
import {jogeva} from './jogeva.js'
import {landmarks,marks} from './landmark.js'
import {replaces,covers as onLandmark} from './landmark-rules.js'
import {rings,parkable} from './parking.js'
import {within,onRoad,fillers} from './roadway.js'
import {post} from './props-rules.js'
import {thing,stand,keep,hulls} from './thing-rules.js'
import {load,least,heavy} from './trucks-rules.js'
import './trucks-art.js'
import {mount,parkedAs} from './cycle-rules.js'
import {roll} from './cycle-pose.js'
import './cycle-art.js'

const angle=-Math.PI/4
export const local=(u,v)=>spot([u,v])
const chair=[-5.3,-6]
export const barber=local(...chair)
export const station={...local(13.6,-36),a:-3*Math.PI/4,y:.1}
// Where the ambulance brings a knocked-out player: in front of the hospital door.
export {hospital} from './service-places.js'
export function solid(x,z,w,d,h,a=0){
  return {x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)}
}
export function inside(b,x,z,r=.32){
  if(b.line){
    if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return false
    // A courtyard (B951) is open ground, its walls still count.
    return within(b.line,x,z)&&!b.holes?.some(h=>within(h,x,z))||distance(b.line,x,z)<r||!!b.holes?.some(h=>distance(h,x,z)<r)
  }
  x-=b.x;z-=b.z
  return Math.abs(x*b.c-z*b.s)<b.w/2+r && Math.abs(z*b.c+x*b.s)<b.d/2+r
}
const paint=[0xf1bd73,0xffe6b9,0xed9276,0xabcfbe,0xffdba0,0xacc7d6]
function house(tile,x,z,a,w,d,h,seed){
  const y=terrain(tile,x,z)
  const g=group(tile.g,x,y,z,a)
  const building=solid(x,z,w,d,y+h,a)
  tile.solids.push(building)
  const line=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
    x+(u*w*Math.cos(a)+v*d*Math.sin(a))/2,z+(v*d*Math.cos(a)-u*w*Math.sin(a))/2])
  building.roofAt=tile.faces.add(line,y,h)
  if(!building.roofAt){
    box(g,seed%3?0xba5943:0x465668,0,h,0,w+.55,.38,d+.55)
    box(g,white,0,h-.3,0,w+.25,.22,d+.25)
  }else h=building.roofAt(...line[0])-y+.75
  box(g,0x964f42,w*.32,h+.92,d*.26,1,1.8,1)
  box(g,ink,w*.32,h+1.79,d*.26,1.27,.14,1.32)
}
// Includes the adjacent tiles that can supply parts of the same building.
const nearArch=(tile,b)=>Math.abs(tile.x-archSite.x)<450&&Math.abs(tile.z-archSite.z)<450&&archLot(b)
// B1416: why a mapped block does not stand, or '' when it does (the debug inspector shows the reason).
export function dropped(tile,{line,h,holes},streets){
  if(line.length<4||h<=0)return 'pole kuju ega kõrgust'
  if(nearArch(tile,{line,holes}))return 'laulukaar on peal (B1469)'
  // B951: the road wins over a mapped house a street runs through, where the live map says that
  // street is no building passage, tunnel or bridge. Towers stay as landmarks.
  if(h<35&&streets.length&&onRoad({line,holes},streets))return 'tänav läbib (B951)'
  let [x,z]=line[0]
  if(Math.hypot(x,z)<35||inside({line},0,0,23))return 'kontori plats'
  h=castleHeight(line,h)
  // Replace overlapping footprints with the station, including on adjacent tiles.
  if(stops.some(s=>Math.hypot(s.x-tile.x,s.z-tile.z)<450&&inside({line},s.x,s.z,9)))return 'jaam on peal'
  // Hand-built models stand in for the generic blocks around Balti jaam.
  if(excluded(line)||replaced(line)||ritaLot(line)||puhvetLot(line)||jogevaLot(line))return 'käsitsi tehtud mudel on peal' // B1083: and the bus station, B1402: Rita pood, B1403: Puhvet, B1431: Jõgeva
  if(tile.marks?.length&&replaces(tile.marks,line))return 'landmarks.json joonistab selle' // B1414: landmark.js draws it from landmarks.json
  // A low canopy or kiosk on a mapped forecourt gives way to the drawn petrol station.
  if(h<12&&tile.fuel?.length){
    const u=line.reduce((a,p)=>a+p[0],0)/line.length,v=line.reduce((a,p)=>a+p[1],0)/line.length
    if(tile.fuel.some(f=>covers(f,u,v)))return 'tankla plats'
  }
  return ''
}
const stands=(tile,b,streets)=>!dropped(tile,b,streets)
// B1413: the steps of one LoD2 house stand on the ground under its first step, and hide the walls inside
// each other only while all of them stand (a street may take a low wing).
function steps(tile,blocks,streets){
  const houses=new Map(),out=new Map()
  for(const b of blocks)if(b.step)(houses.get(b.step)||houses.set(b.step,[]).get(b.step)).push(b)
  for(const parts of houses.values()){
    const ground=terrain(tile,...parts[0].line[0]),whole=parts.every(b=>stands(tile,b,streets))
    const address=tile.addresses.find(([u,v])=>parts.some(b=>inside({line:b.line,holes:b.holes},u,v,0)))
    const look={line:parts[0].line,h:Math.max(...parts.map(b=>b.h)),address}
    for(const b of parts)out.set(b,{ground,whole,look})
  }
  return out
}
function footprint(tile,{line,h,holes,old,cover},streets,step){
  if(!stands(tile,{line,h,holes},streets))return
  let [x,z]=line[0]
  h=castleHeight(line,h)
  const y=old?old.ground:step?step.ground:terrain(tile,x,z)
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  const building={line,holes,h:y+h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
  const address=tile.addresses.find(([u,v])=>inside(building,u,v,0))
  building.roofAt=old?old.roofAt??=tile.old.draw(old):tile.faces.add(line,y,h,address,holes,step?.whole&&cover,step?.look)
  tile.solids.push(building)
  if(address?.[3]&&h>2.6){
    const plate=frontage(line,address,tile.names,y)
    if(plate)tile.plates.push(plate)
  }
}

// Each minigame marker is drawn by the tile it stands in, with any scenery its plugin adds there.
function markers(t,plugins){
  for(const game of plugins){
    const m=game.manifest,{x,z}=spot(m.at)
    if(m.door||!owns(t.x,t.z,x,z))continue
    t.keep.push([x,z,2.5])
    game.scenery?.(t)
    const g=group(t.g,x,t.height(x,z),z)
    cyl(g,m.color,0,.12,0,2.1,.08,2.1)
    cyl(g,ink,0,.17,0,1.76,.05,1.76)
    const gem=orb(g,m.color,0,1.82,0,.74,1.24,.74)
    gem.rotation.z=.35
    const label=sign(g,m.name,0,2.94,0,2.65,.53,'#182435','#ffffff',true)
    label.userData.marker=true
  }
}
// B925: a group beside a marker on the side farthest from streets and buildings, its +z facing the
// marker, so a plugin's scenery can show what waits there before anyone joins.
export function aside(t,{x,z},r=2.2){
  const room=(u,v)=>Math.min(30,...t.ways.map(w=>distance(w.line,u,v)-w.width/2),...(t.blocks||[]).filter(b=>inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},u,v,3)).map(()=>0))
  const [dx,dz]=[[1,0],[0,1],[-1,0],[0,-1]].map(d=>[d,room(x+d[0]*r,z+d[1]*r)]).sort((a,b)=>b[1]-a[1])[0][0]
  return group(t.g,x+dx*r,t.height(x+dx*r,z+dz*r),z+dz*r,Math.atan2(-dx,-dz))
}
// B947: the glass body hangs over the plaza from `under` up. Colliders are its parts beyond the box
// that holds the lobby and the office.
function shellSolids(tile,top){
  const ring=outline(),part=keep=>{
    const line=ring.filter(keep).map(([u,v])=>{const q=local(u,v);return [q.x,q.z]});line.push(line[0])
    const xs=line.map(q=>q[0]),zs=line.map(q=>q[1])
    tile.solids.push({line,base:under,h:top,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
  }
  part(([,v])=>v>18.2);part(([,v])=>v<-18.2);part(([u,v])=>u<-7&&Math.abs(v)<19.5)
}
function office(tile,plugins){
  const g=group(tile.g,0,0,0,angle)
  // B910: Toompuiestee 35 takes its height from the OSM block under its address point and its
  // palette from the address tags (office, material when mapped).
  const address=tile.addresses.find(a=>a[2]==='Toompuiestee'&&a[3]==='35')
  const block=address&&tile.blocks?.find(b=>inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},address[0],address[1],0))
  const real=look(address,block?.h),{top,stone}=real
  // A wall on a floor at height y: drawn in that floor's group, its collider starts just below.
  const floorWall=(host,y)=>(x,z,w,d,h,color)=>{
    box(host,color,x,h/2,z,w,h,d)
    const p=local(x,z),b=solid(p.x,p.z,w,d,y+h,angle)
    if(y)b.base=y-.3
    tile.solids.push(b)
  }
  const wall=floorWall(g,0)
  // Ground floor stays open from the plaza, with clearance for the camera. Side and back walls
  // run to the roof; the front walls are drawn to the shopfront top, the storeys above are the mass.
  wall(-7,0,.4,36,level+storey,stone)
  for(const d of [-1,1]){
    wall(0,d*18,14,.45,level+storey,stone)
    const f=local(6.9,d*9.9)
    tile.solids.push(solid(f.x,f.z,.45,16.2,top,angle))
    box(g,stone,6.9,2,d*9.9,.45,4,16.2)
  }
  windows(g)
  box(g,0xddbfa0,0,.025,0,14,.1,36)
  // Solid storeys: slab mass up to the 3rd floor (it is that floor) and the mass above it.
  tile.solids.push({...solid(0,0,14,36,level,angle),base:4},{...solid(0,0,14,36,top,angle),base:level+storey})
  const gap=local(6.9,0)
  tile.solids.push({...solid(gap.x,gap.z,.45,3.6,level+storey,angle),base:level-.3})
  facade(g,real,wall)
  // The whole glass body above the street level, as one collider per half so the office floor stays free.
  shellSolids(tile,top)
  lobby(g,wall)
  const up=group(g,0,level,0)
  officeFloor(up,floorWall(up,level))
  kitchen(up,floorWall(up,level))
  // Lokilind's first chair, where the E prompt is (prompts.js), with mirror, lights and pole.
  const [u,v]=chair,red=0xc33548
  box(g,ink,-6.69,1.86,v,.13,1.95,1.85)
  box(g,0x88cede,-6.61,1.86,v,.05,1.8,1.69)
  box(g,ink,-6.48,.93,v,.54,.11,2.2)
  for(const d of [-1,1])for(let i=0;i<5;i++)orb(g,white,-6.57,1.22+i*.32,v+d*.87,.13,.13,.13)
  for(let i=0;i<12;i++)cyl(g,[red,white,0x386ccd,white][i%4],-6.35,1.24+i*.13,v+1.55,.31,.132,.31)
  for(const y of [1.1,2.81])orb(g,ink,-6.35,y,v+1.55,.43,.24,.43)
  cyl(g,ink,u,.17,v,.95,.15,.95)
  cyl(g,white,u,.46,v,.24,.58,.24)
  box(g,red,u,.71,v,.85,.21,.96)
  tile.solids.push(solid(barber.x,barber.z,.85,.96,1.52,angle))
  box(g,red,u+.36,1.11,v,.17,.82,.92).rotation.z=-.12
  for(const d of [-1,1])box(g,ink,u,.93,v+d*.46,.74,.15,.12)
  for(const [i,c] of [0x1183de,ink,white].entries())box(g,c,8.35,7.8-i*.44,-5,2.35,.44,.07)
  cyl(g,ink,7.4,6,-5,.085,4.2,.085)
  // Paving, street furniture and vehicles are aligned to the office frontage.
  box(g,0xccc1ba,10,.012,0,9,.09,47)
  for(let i=-22;i<24;i+=2)box(g,0xb1ada4,11,.06,i,7,.009,.025)
  for(let i=8;i<15;i+=2)box(g,0xb1ada4,i,.061,0,.026,.008,46)
  for(let i=-21;i<23;i+=7){
    box(g,0xe7ded0,14.45,.102,i,.27,.15,6.93)
    if(i===0||i===7)continue
    box(g,0x555663,13.43,.17,i,1.65,.28,1.7)
    tree(g,13.5,.25,i,.92)
  }
  for(let z=-51.61;z<80;z+=17){
    const at=local(15,z),head=local(16.95,z),from=g.children.length
    cyl(g,ink,15,2.9,z,.14,5.8,.14)
    box(g,ink,15.95,5.8,z,2,.14,.15);box(g,white,16.95,5.7,z,.98,.14,.5)
    // The lamp at the crossing carries the traffic light.
    if(Math.abs(z+.61)<.1){
      box(g,ink,15,4.521,-.407,.426,1.182,.367)
      for(let i=0;i<3;i++)cyl(g,[0x823737,0x976333,0x18f5a1][i],15,4.86-i*.331,-.192,.249,.078,.249).rotation.x=Math.PI/2
    }
    keep(stand(tile,thing('lamp',at.x,0,at.z),g.children.slice(from),post(at.x,at.z,.12,5.8)),tile.lamps,[head.x,5.6,head.z]) // B1384
  }
  box(g,0x535363,16.33,.012,0,3.65,.084,36)
  for(let i=-16;i<17;i+=6)box(g,0xf5ebca,16.24,.061,i-2,3.32,.014,.089)
  for(let i=0;i<10;i++)box(g,white,15.1+i*.831,.097,-11,.444,.013,2.25)
  // Small street details follow the office frontage and leave the entry clear.
  sign(g,'KOHV',8.39,2.79,3.77,1.28,.6,'#a82639','#fff1d2')
  box(g,ink,8.39,3.19,3.76,.05,.39,.052)
  sign(g,'Toompuiestee',7.4,2.92,5.25,2.19,.435,'#14549b').rotation.y=Math.PI/2
  for(const z of [-17,-8,8,16]){
    box(g,0x555666,8.15,.36,z,.91,.72,1.57)
    box(g,0x323441,8.15,.719,z,.99,.102,1.66)
    for(let i=-1;i<=1;i++)orb(g,i?0x80982f:0x9bbd35,8.15,.933,z+.44*i,.91,.737,.726)
  }
  for(const z of [-18,-11,-4,3,10,17]){
    cyl(g,0x383949,14.06,.491,z,.143,.923,.143)
    cyl(g,white,14.06,.784,z,.151,.117,.151)
  }
  for(const [x,z,a,type,color] of [[12.65,5,-.85,'Bolt'],[12.7,-10,.6,'Bolt'],[12.9,2.9,-.7,'Bike',0xd8352a],[12.5,-7.4,.15,'Skate',0x2f9c95],[12.5,-6.2,-.1,'Solo',0x3a6ea5],[16.71,-2.7,0,'Car'],[-12,6,1.57,'Car'],[13.1,10.5,1.2,'Moto'],[16.7,8.35,0,'Van'],[16.71,-14.5,0,'Sport',0xe01f26]]){
    const p=local(x,z)
    tile.rides.push({...p,a:a+angle,type,id:'v'+x+':'+z,color})
  }
  const skoda=octavia(g);skoda.position.set(-14,0,-6)
  sign(g,'ŠKODA',-14,.65,-3.716,1,.25,'#eff2ee','#131f26')
  const khb=figure(g,3);khb.position.set(-14,0,-1)
  sign(g,'KHB',-14,2.46,-1,1.1,.42,'#202838','#fff',true)
  // The police station past the last marker. An arrested player wakes up at its door.
  wall(9,-36,6,8,4.2,0x3b4a66)
  box(g,0x2b3650,9,4.35,-36,6.6,.3,8.6)
  orb(g,0x3d8bff,9,4.8,-36,.5,.6,.5)
  sign(g,'POLITSEI',12.05,2.6,-36,3.4,.7,'#1851a9','#ffffff').rotation.y=Math.PI/2
  box(g,0x1d2436,12.05,.95,-36,.1,1.9,1.1)
  for(const {manifest:m} of plugins){
    // A door marker opens off the office's own walls; markers() draws the rest.
    const [x,z]=m.at
    if(m.door){
      const door=group(g,x-1.42,0,z,Math.PI/2)
      box(door,ink,0,1.35,0,1.85,2.7,.1)
      box(door,0x714587,0,1.29,.07,1.57,2.58,.1)
      box(door,0x9d73bf,0,1.8,.14,1.29,1.17,.045)
      orb(door,yellow,.56,1.1,.19,.16,.16,.16)
      sign(door,m.name.toUpperCase(),0,3.05,.08,2.75,.55,'#46276e','#fff4ba')
      sign(door,'62',0,1.8,.18,.62,.44,'#46276e','#fff4ba')
    }
  }
  // Open workshop bay off the office drive, centred on local (20,-24).
  box(g,0x344452,20,.05,-24,5.8,.11,7)
  for(const d of [-1,1]){
    box(g,0xffc635,20+d*2.7,.12,-24,.16,.03,6.6)
    box(g,0x20696d,20+d*2.7,1.9,-24,.27,3.8,.3)
  }
  box(g,0x163346,20,3.8,-24,5.9,.4,3.2)
  sign(g,'TURBO 62',20,3.67,-22.36,4.1,.96,'#12605a','#ffda52')
  sign(g,'TURBO 62',20,3.67,-25.64,4.1,.96,'#12605a','#ffda52').rotation.y=Math.PI
  // A flock of pigeons on the plaza that scatters when a player walks up.
  const birds=[]
  for(let i=0;i<7;i++){
    const spot=local(8.5+(i*5)%4,5+(i*7)%6)
    birds.push({o:pigeon(tile.dynamic),state:{x:spot.x,z:spot.z},bob:i*.9})
  }
  tile.traffic.push((time,px,pz)=>{
    for(const bird of birds){
      bird.state=flee(bird.state,{x:px,z:pz},time)
      const at=perch(bird.state,time)
      const peck=at.flying?0:Math.abs(Math.sin(time*6+bird.bob))*.02
      bird.o.position.set(at.x,tile.height(at.x,at.z)+at.y+peck,at.z)
      if(at.flying)bird.o.rotation.y=Math.atan2(bird.state.x-bird.state.from[0],bird.state.z-bird.state.from[1])+Math.PI
    }
  })
}
// Leave space for the whole clump, including on the far side of a junction.
// Markers and their scenery keep street furniture and trees off their ground.
// B926: features add [x,z,r] clearings for ground they build on outside any marker.
export const clearings=[]
// B1395: large grounds of any shape, as functions (x,z) that say whether a point lies on them.
export const grounds=[]
// B1395: what features lay on the ground of a tile while it is built, as functions (tile).
export const floors=[]
export const kept=(t,x,z)=>grounds.some(f=>f(x,z))||!!t.marks?.length&&onLandmark(t.marks,x,z)||t.keep?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)||clearings.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)
export function clearVerge(t,x,z){
  return Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<148 && Math.hypot(x,z)>31 && !covered(x,z,1.35) &&
    !t.solids.some(b=>inside(b,x,z,1.35)) &&
    !t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.8) && !kept(t,x,z) && !waterbed(t,x,z) &&
    !t.ways.some(w=>{const r=w.width/2+(w.width>=6?2:0)+1.35;return distance(w.line,x,z,r)<r})
}
// Close the joints where a road changes direction: at the corners of its
// own line, and where it carries on as the next way, as the pieces of a
// roundabout do. Otherwise the gaps show the pavement or grass underneath
// as spikes across the carriageway.
function* bends(t,surface){
  const away=([x,z],[u,v])=>{const len=Math.hypot(u-x,v-z);return len<.1?null:[(u-x)/len,(v-z)/len]}
  const here=([x,z])=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<165
  const ends=new Map(),forked=new Set((t.forks||[]).map(f=>f.key))
  for(const way of t.ways){
    yield
    const {line,width}=way
    for(let k=1;k<line.length-1;k++){
      const from=away(line[k-1],line[k]),to=away(line[k],line[k+1])
      if(from&&to&&here(line[k]))surface.bend(line[k],from,to,width,way)
    }
    for(const [a,b] of [[0,1],[line.length-1,line.length-2]]){
      const out=line.length>1&&away(line[a],line[b])
      // A fork's node is drawn by its entry patch.
      if(!out||!here(line[a])||forked.has(line[a].map(v=>v.toFixed(1)).join(',')))continue
      const key=line[a].map(v=>v.toFixed(1))+','+width
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push({out,way,start:a===0})
    }
  }
  // Pair the ends at a node that run on most nearly straight. A way that
  // ends there without a partner joins another road, and its lane markings
  // stop at that road's edge.
  const trims=new Map()
  for(const [key,list] of ends){
    yield
    const [x,z,width]=key.split(',').map(Number)
    const open=[...list]
    for(;;){
      let best=null,straight=-.05
      for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
        const dot=open[i].out[0]*open[j].out[0]+open[i].out[1]*open[j].out[1]
        if(dot<straight){straight=dot;best=[i,j]}
      }
      if(!best)break
      const [a,b]=[open[best[0]],open[best[1]]]
      surface.bend([x,z],a.out.map(v=>-v),b.out,width,a.way.bridge?a.way:b.way)
      open.splice(best[1],1);open.splice(best[0],1)
    }
    for(const {way,start} of open){
      let reach=0
      for(const w of t.ways)if(w!==way&&distance(w.line,x,z,.5)<.5)reach=Math.max(reach,w.width/2+.3)
      if(!trims.has(way))trims.set(way,[0,0])
      trims.get(way)[start?0:1]=reach
    }
  }
  return trims
}
// B1385: a build stops for a moment at every yield, so that it can be spread over many frames (assemble()).
function* roads(t,heightAt,stolen,fallen,walls,watched){
  const surface=pavement(t),sites=[],streets=network([...t.ways,...t.reach||[]],t.bans||[]),loops=rings(t.ways)
  let index=0
  // B1361: many tracks converge by the station. Let the frame end between lines.
  for(const line of t.rails){yield;surface.rail(line)}
  for(const line of t.trams){yield;surface.tram(line)}
  yield
  const trims=yield* bends(t,surface)
  for(const f of t.forks||[])if(Math.max(Math.abs(f.at[0]-t.x),Math.abs(f.at[1]-t.z))<165)surface.fork(f)
  // Stand-in houses until the tile's buildings load, on its address points and free land (B951).
  if(!t.blocks){
    const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
    for(const f of fillers(t.addresses,t.ways,t.names,(x,z)=>own(x,z)&&Math.hypot(x,z)>=44&&!nearby(x,z,21)&&!covered(x,z,7)&&
      !waterbed(t,x,z)&&ritaGap(x,z)>9&&!(t.marks?.length&&onLandmark(t.marks,x,z))&&!puhvetYard(x,z,9)&&!onSquare(x,z)&&!t.solids.some(b=>inside(b,x,z,7))&&!t.rails.some(line=>distance(line,x,z,13)<13))){
      if(nearArch(t,f))continue
      const seed=Math.floor(Math.abs(f.x*7+f.z*3))
      house(t,f.x,f.z,f.a,f.w,f.d,f.h+seed%3*3.2,seed)
    }
  }
  for(const way of t.ways){
    yield
    const {line,width}=way,marks=laneMarks(way)
    // Scooters stand every 45 m or so along a street, however its line is cut up.
    let along=0,nextBolt=20
    const [trimStart,trimEnd]=trims.get(way)||[0,0],total=line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
    surface.arrows(way,trimStart,total-trimEnd) // B1418
    for(let k=1;k<line.length;k++){
      const [x,z]=line[k-1],[u,v]=line[k],len=Math.hypot(u-x,v-z)
      if(len<.1)continue
      const dx=(u-x)/len,dz=(v-z)/len,a=Math.atan2(dx,dz)
      const point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side]
      const own=([X,Z])=>Math.round(X/300)*300===t.x&&Math.round(Z/300)*300===t.z
      const count=Math.ceil(len/10)
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5),p=point(d)
        const [X,Z]=p
        if(Math.max(Math.abs(X-t.x),Math.abs(Z-t.z))>165)continue
        surface.add(point,d,len/count,width,trimStart-along,total-trimEnd-along,way,marks,edges(way,along+d),fills(way,along+d))
        if(!own(p))continue
        if(width>=3&&sites.length<240){
          const side=(Math.floor(X+Z)&1)?1:-1
          sites.push([...point(d,side*(width/2+(width>=6?4.25:2.4))),a])
        }
        if(Math.hypot(X,Z)>29 && along+d>=nextBolt && width>=6){
          const [tx,tz]=point(d,width/2+1.6)
          if(!own([tx,tz])||t.rails.some(line=>distance(line,tx,tz,3)<3))continue
          if(!parkable(tx,tz,dz,-dx,{ways:t.ways,loops,rides:t.rides}))continue
          // B931: no props in ponds or the bay.
          if(covered(tx,tz,1.3)||t.solids.some(b=>inside(b,tx,tz,1.3))||kept(t,tx,tz)||waterbed(t,tx,tz))continue
          t.rides.push({x:tx,z:tz,a,...parkedAs(tx,tz),id:'s'+tx.toFixed(1)+':'+tz.toFixed(1)})
          nextBolt=along+d+45
        }
      }
      along+=len
      if(len>18&&own(point(len/2))&&t.traffic.length<18){
        for(const walk of [false,true]){
          yield
          if(width<5&&!walk)continue
          const seed=index,police=!walk&&seed%8===5,step=gait(seed),id=[t.x,t.z,seed].join(',')
          const wheels=walk&&mount(seed) // B1393
          const style=police?{type:patrolType(seed)}:seed%8===2?load(id,width,country(id)):bodywork(id) // B1396
          const type=style.type,color=police?patrolPaint:style.color??paint[seed%6]
          // Each walker gets their own look, build and pace from the seed.
          // Every fifth plain car is a green Takso, never a patrol car.
          const actor=walk?pedestrian(t.dynamic,seed%4,wardrobe(seed),true):police?patrolCar(t.dynamic,0,0,type):!walk&&type==='Car'&&seed%5===3?cab(t.dynamic):vehicle(t.dynamic,type,color)
          // The build scales the 1.8 m person (person() sets its own scale), it does not replace it.
          if(walk)actor.scale.multiply({x:step.width,y:step.height,z:step.width})
          // B891: winter traffic wears the slush of the streets, some cars more than others.
          else if(today.season==='winter')mud(actor,type,seed%5/4)
          // One car in eight is a patrol car. During a chase the game takes it
          // off its route and drives it to the player itself.
          const car={actor,type,police,speed:7,color,pursuit:false,stolen:false,id,taxi:!walk&&!police&&type==='Car'&&seed%5===3}
          // A car stolen earlier stays off the streets when the tile is rebuilt.
          if(stolen.has(car.id)){car.stolen=true;actor.visible=false}
          if(walk){t.walkers.push({actor,look:seed%4,profile:wardrobe(seed),id,mount:wheels});if(wheels)actor.userData.bike=vehicle(actor,wheels.type,wheels.color)}
          else t.cars.push(car)
          const offset=index++*29,speed=wheels?wheels.speed:walk?step.speed:7
          // Each actor follows its own route through the junctions, out and back.
          const home=edgeBetween(streets,[x,z],[u,v]),legs=walk&&route(streets,home,[x,z],seed,()=>true,120)
          let path=walk?null:drive(streets,home,[x,z],seed,e=>e.width>=least(type),320,speed),planned=-1
          let held=0,last=null,honkAt=0,aside=0,turn=0,lane=null,dt=0,up
          const bump=car.bump={x:0,z:0}
          const neighbors=[]
          const calm=patience(5+Math.abs(seed)%7),around=detour(4+Math.abs(seed)%3)
          const rec=walk&&t.walkers.at(-1)
          // A conversation (talk.js) can hold a walker back and let it catch up along the same route.
          if(walk)Object.assign(rec,{route:time=>path?path.at(time-held+offset/speed):{x:5e5,z:0,heading:0},offset,speed})
          // B1010: the way round the houses, planned again when the houses around have changed.
          const plan=()=>{planned=walls.version;const wall=walls.along(legs),way=walkerPath(legs,0,(x,z)=>wall(x,z)||onIsland(t.forks,x,z)||inMedian(t.medians,x,z));path=way&&sampler(way,speed)}
          if(walk)actor.visible=false
          const tick=(time,px,pz,obstacles,horn,boxes,players)=>{
            if(car.pursuit||car.stolen)return
            // A shot walker lies as a body for a while and is hidden here meanwhile.
            if(walk&&fallen.has(id)){
              if(time<fallen.get(id)){actor.visible=false;return}
              fallen.delete(id);actor.visible=!!path
            }
            if(walk&&planned!==walls.version&&!rec.talking){
              if(!walls.stale(legs,planned))planned=walls.version
              else if(walls.turn()){plan();actor.visible=!!path}
            }
            if(!path){actor.position.set(5e5,-60,0);return} // no room to walk here
            // A walker waits while a player stands in its way, then carries on.
            // Not while a conversation holds it: talk.js places it then.
            if(walk&&!rec.talking&&last!==null&&px!==undefined){
              const {x:ax,z:az}=actor.position,r=actor.rotation.y
              const ahead=(px-ax)*-Math.sin(r)+(pz-az)*-Math.cos(r)>0
              if(ahead&&Math.hypot(px-ax,pz-az)<1.4)held+=time-last
            }
            if(!walk&&last!==null){
              dt=Math.max(0,time-last)
              const near=nearbyTraffic(obstacles,actor.position,lane||actor.position,neighbors)
              const yaw=lane?.a??actor.rotation.y,gap=clearance(actor.position,yaw,heavy(type)?hulls[type].size[1]/2+.1:type==='Van',near,calm.pushing(time))
              calm.stand(time,dt,gap)
              const round=lane&&around.aim(dt,lane,yaw,aside,gap,obstacles,(side,ahead)=>walls.free(lane,yaw,side,ahead))
              const to=round??(lane?sidestep(lane,yaw,near):0),drift=Math.max(-1.8*dt,Math.min(1.8*dt,to-aside))
              neighbors.length=0
              aside+=drift
              car.speed=travelSpeed(car.speed,dt,gap)
              // Pulling out round something it nearly touches: a crawl while it turns out.
              if(round!==null&&Math.abs(to-aside)>.3)car.speed=Math.max(car.speed,around.on.ride?.5:.2)
              turn+=((dt&&Math.abs(to-aside)>.05?Math.max(-.4,Math.min(.4,drift/dt/Math.max(car.speed,3)*(car.speed>.1?1:0))):0)-turn)*Math.min(1,dt*5)
              // Shot tyres (B872) hold the car to a limp.
              if(car.tyres)car.speed=Math.min(car.speed,speed*tyreEffect(car.tyres).speed)
              held+=dt*(1-car.speed/speed)
              if(gap<.15){
                if(!honkAt)honkAt=time+1.6
                if(time>=honkAt){
                  const d=Math.hypot(px-actor.position.x,pz-actor.position.z)
                  if(d<22)horn?.(d)
                  honkAt=time+11
                }
              }else honkAt=0
            }
            const prev=last
            last=time
            const clock=time-held
            let {x:X,z:Z,heading,gone,stopped}=path.at(clock+offset/speed,walk||car.entering?undefined:watched)
            if(!walk){
              if(stopped)car.speed=0
              // A new tile can arrive with a car already on the road in
              // front of the player. Run its route offstage until clear.
              if(car.entering&&!gone)car.entering=gone=watched({x:X,z:Z})
              lane=gone?null:{x:X,y:actor.position.y,z:Z,a:heading+Math.PI}
              // Pulled over to the right of the heading for oncoming traffic.
              X-=Math.cos(heading)*aside;Z+=Math.sin(heading)*aside
              // B1001: out of the way of a bus or tram that is on it or about to be: gently in view, at once
              // far off, where one is built over a car as it comes near the player.
              if(boxes?.length||bump.x||bump.z){
                const far=px===undefined||Math.hypot(px-X,pz-Z)>70
                ease(bump,!gone&&boxes?.length?shove(boxes,X,Z,heading+Math.PI,heavy(type)?hulls[type].size[1]/2:type==='Van'?2.45:2.3,heavy(type)?1.2:1,bump):null,far?1:dt)
                X+=bump.x;Z+=bump.z
              }
            }
            // A car between two trips waits far off the map, where nobody can meet or steal it, and
            // does not start again in front of the player.
            if(gone){up=-Infinity;actor.position.set(X+5e5,-60,Z);return}
            // B1419: from the height it stood at, so traffic under a bridge stays on the road below.
            up=heightAt(X,Z,up);actor.position.set(X,up+.08,Z);actor.rotation.y=heading+Math.PI-(walk?0:turn)
            if(walk&&!rec.talking&&poseDue(time,prev,seed,X,Z,px,pz,players)){if(!wheels)stepNpc(actor,time,offset);else if(!actor.userData.unseen)roll(actor,actor,wheels.type,speed,time)}
          }
          t.traffic.push(tick)
          if(!walk){
            car.tick=tick;car.entering=!t.initial||!!t.built
            actor.position.set(5e5,-60,0) // also between an idle build and the next update
          }
          // Every other walker shares its pavement with an animal closer to the walls.
          if(walk&&seed%2===0&&!wheels){
            const kind=animalKind(seed>>1),pet=animal(t.dynamic,kind,seed),pace=kinds[kind].speed
            let trail=null,known=-1,lift=0
            pet.visible=false
            // A petted animal stops until `until` and wriggles instead of walking.
            const friend={actor:pet,kind,until:0,held:0,last:null}
            t.animals.push(friend)
            t.traffic.push((time,px,pz,obstacles,horn,boxes,players)=>{
              if(known!==walls.version&&!walls.stale(legs,known))known=walls.version
              if(known!==walls.version&&walls.turn()){
                known=walls.version;const wall=walls.along(legs),hit=(x,z)=>wall(x,z)||onIsland(t.forks,x,z)||inMedian(t.medians,x,z),way=walkerPath(legs,1.1,hit)||walkerPath(legs,.2,hit)
                trail=way&&sampler(way,pace);pet.visible=!!trail
              }
              if(!trail){pet.position.set(5e5,-60,0);return}
              if(friend.last!==null)friend.held+=Math.max(0,Math.min(time,friend.until)-friend.last)
              const prev=friend.last
              friend.last=time
              const clock=time-friend.held
              const {x:X,z:Z,heading}=trail.at(clock+offset/pace+40)
              pet.userData.ground=heightAt(X,Z,pet.userData.ground==null?undefined:pet.userData.ground-.02)+.02
              pet.position.set(X,pet.userData.ground,Z);pet.rotation.y=heading+Math.PI
              if(pet.userData.unseen)return // B1385
              if(time<friend.until&&pet.userData.pleased){pet.userData.pleased(time);lift=0}
              else if(prev<friend.until||poseDue(time,prev,seed+7,X,Z,px,pz,players)){
                pet.userData.calm?.();pet.userData.animate(clock*pace*6)
                lift=pet.position.y-pet.userData.ground
              }else pet.position.y+=lift
            })
          }
        }
      }
    }
  }
  yield
  yield* surface.build()
  yield
  streetSigns(t,inside,distance)
  yield* growVerge(t,sites,inside,distance,clearVerge)
  yield
  platforms(t,distance)
}
// B1385: whoever only asks whether a line is nearer than some metres gives them as the limit: a line whose outer
// box lies further away is then not measured (Infinity). Building a tile asks this a few hundred thousand times.
const frames=new WeakMap()
function frame(line){
  let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity]
  for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
  const f=[a,b,c,d];frames.set(line,f);return f
}
export function distance(line,x,z,limit=0){
  if(limit){const f=frames.get(line)||frame(line);if(x<f[0]-limit||x>f[1]+limit||z<f[2]-limit||z>f[3]+limit)return Infinity}
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b
    const f=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    best=Math.min(best,(x-a-dx*f)**2+(z-b-dz*f)**2)
  }
  return Math.sqrt(best)
}
// Footprints from a better source replace only the ones they overlap. A
// sparse or empty later response must not wipe the buildings already there.
function bounds(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
}
function centre({minX,maxX,minZ,maxZ}){return [(minX+maxX)/2,(minZ+maxZ)/2]}
const middle=line=>[0,1].map(i=>(Math.min(...line.map(p=>p[i]))+Math.max(...line.map(p=>p[i])))/2)
export function mergeBlocks(base,top){
  if(!top)return base
  if(!base)return top
  const boxes=top.map(b=>bounds(b.line))
  const covered=b=>{
    const own=bounds(b.line)
    return boxes.some(o=>o.minX<own.maxX&&o.maxX>own.minX&&o.minZ<own.maxZ&&o.maxZ>own.minZ&&
      (inside(o,...centre(own),0)||inside(own,...centre(o),0)))
  }
  return [...top,...base.filter(b=>!covered(b))]
}
// Cars may outlive their home tile. Transfer the running clock, actor
// and collision entry together, then retire them once safely out of view.
export function passingCars(root,watched){
  const visiting=new Map()
  function attach(tile,car){
    const parent=tile.dynamic||root
    parent.add(car.actor)
    tile.cars.push(car);tile.traffic.push(car.tick)
  }
  function detach(tile,car){
    tile.cars.splice(tile.cars.indexOf(car),1)
    tile.traffic.splice(tile.traffic.indexOf(car.tick),1)
  }
  return {
    move(from,to,rebuilding=false){
      for(const car of from.cars){
        visiting.delete(car.id)
        if(car.stolen)continue
        if(to&&watched(car.actor.position)){
          attach(to,car)
          visiting.set(car.id,{car,tile:to})
        }else if(car.actor.parent===root)dispose(car.actor)
      }
      if(!rebuilding)return
      // Returning to the same streets must not create a second car with
      // the same id, even if the original now belongs to another tile.
      for(const [id,{car,tile}] of visiting){
        const copy=to.cars.find(c=>c.id===id&&c!==car)
        if(!copy)continue
        detach(to,copy);dispose(copy.actor)
        if(tile!==to){detach(tile,car);attach(to,car)}
        visiting.delete(id)
      }
    },
    release(){
      for(const [id,{car,tile}] of visiting)if(car.stolen||!watched(car.actor.position)){
        detach(tile,car);visiting.delete(id)
        if(!car.stolen)dispose(car.actor)
      }
    }
  }
}

// warm(...groups) prepares what is needed to draw them and returns a function that says whether it is ready.
export function city(root,plugins,warm=()=>()=>true){
  const tiles=new Map(),obstacles=[],carPool=[]
  const view=new T.Frustum(),matrix=new T.Matrix4(),ball=new T.Sphere()
  let playerX,playerZ
  function watched({x,z}){
    const d=(x-playerX)**2+(z-playerZ)**2
    if(d<60**2)return true
    if(!camera?.isPerspectiveCamera||d>((scene?.fog?.far??365)+40)**2)return false
    ball.center.set(x,heightAt(x,z)+2,z);ball.radius=18
    return view.intersectsSphere(ball)
  }
  // Routes may leave their own tile, so traffic asks whichever tile is under it.
  const heightAt=(x,z,y)=>current(x,z)?.height(x,z,y)||0
  // B1010: what a walker cannot pass: the houses, fences and stalls of every loaded tile, not posts and
  // not what hangs overhead. Only a few walkers a frame plan their way, so a new tile causes no hitch.
  // B1385: after a change only those near it plan again, and far fewer a frame once the game has got going.
  const calm=performance.now()+12000
  const walls={version:0,left:0,turn:()=>walls.left-->0,changes:[],
  changed(t){walls.version++;walls.changes.push([walls.version,t.x,t.z]);if(walls.changes.length>40)walls.changes.shift()},
  // Whether houses may have changed along these legs since that version.
  stale(legs,since){
    if(since<0||since<walls.version-walls.changes.length)return true
    return walls.changes.some(([v,X,Z])=>v>since&&legs.some(({from,to})=>[from,to].some(([x,z])=>Math.abs(x-X)<270&&Math.abs(z-Z)<270)))
  },
  // B1016: whether a car can drive side metres to the right of a lane point for so many metres ahead.
  free({x,z},yaw,side,ahead){
    const dx=-Math.sin(yaw),dz=-Math.cos(yaw),at=(f,s)=>[x+dx*f-dz*s,z+dz*f+dx*s]
    const hit=walls.along([{from:at(-3,side),to:at(ahead,side),width:0}])
    for(let f=-3;f<=ahead;f+=1.2)for(const s of [-.9,.9])if(hit(...at(f,side+s)))return false
    return true
  },along(legs){
    let [minX,maxX,minZ,maxZ]=[Infinity,-Infinity,Infinity,-Infinity]
    for(const {from,to,width} of legs)for(const [x,z] of [from,to]){
      const r=width/2+4;minX=Math.min(minX,x-r);maxX=Math.max(maxX,x+r);minZ=Math.min(minZ,z-r);maxZ=Math.max(maxZ,z+r)
    }
    const near=[]
    for(const t of tiles.values())for(const b of t.solids){
      if(b.key)continue
      if(b.line?b.minX>maxX||b.maxX<minX||b.minZ>maxZ||b.maxZ<minZ:Math.max(b.w,b.d)<1.5||b.x-b.w-b.d>maxX||b.x+b.w+b.d<minX||b.z-b.w-b.d>maxZ||b.z+b.w+b.d<minZ)continue
      near.push(b)
    }
    return (x,z)=>near.some(b=>{
      if(!inside(b,x,z,.35))return false
      const y=heightAt(x,z);return b.h>y+.9&&!(b.base>y+2)
    })
  }}
  // B1355: one photo per visit, shared by the visible ground and any
  // replacement being built as streets and houses arrive.
  const photos=new WeakMap()
  function paintGround(t){
    tintGround(t)
    if(!t.img||!t.ground)return
    const {signal}=t.controller
    if(signal.aborted)return
    let map=photos.get(signal)
    if(!map){
      map=new T.Texture(t.img)
      map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
      photos.set(signal,map)
      signal.addEventListener('abort',()=>{photos.delete(signal);map.dispose()},{once:true})
    }
    t.groundMesh.userData.sharedMap=true
    t.ground.map=map;t.ground.color.set(0xfff8d8);t.ground.needsUpdate=true
  }
  // B1401: the land cover colours the ground per vertex: fully on bare ground, a faint tint over the aerial photo.
  // Not under snow: the snow is mixed in before the vertex colours and would turn green in a wood.
  const tint=new T.Color(),blank=new T.Color(1,1,1)
  function tintGround(t){
    const geo=t.groundMesh?.geometry
    if(!geo||!t.cover||today.season==='winter')return
    const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),x0=t.x-150,z0=t.z-150,photo=!!t.img
    for(let i=0;i<pos.count;i++){
      // A vertex on a cell corner takes the cell to its south-east, nudged inside the tile at its edges.
      const x=t.x+Math.min(149,pos.getX(i)),z=t.z+Math.min(149,pos.getZ(i))
      tint.setHex(coverColor[classAt(t.cover,x0,z0,x,z)])
      if(photo)tint.multiplyScalar(1/Math.max(tint.r,tint.g,tint.b)).lerp(blank,.62)
      tint.toArray(colors,i*3)
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    if(!t.ground.vertexColors){t.ground.vertexColors=true;if(!photo)t.ground.color.set(0xffffff);t.ground.needsUpdate=true}
  }
  // B1385: builds a tile piece by piece. The tile keeps its former streets, houses and traffic until the new ones
  // are complete: those grow on `next`, which answers everything else from the tile itself.
  function* assemble(tile0){
    let t=tile0
    const {tile,streets,houses,oldtown,terrain:grid,cover}=t.pending
    t.pending={};t.dirty=false
    if(tile){
      for(const field of ['rails','trams','stops','labels','details','sea','ponds','places','areas','bans'])t[field]=tile[field]||[]
      t.grades=prepare(tile.grades,datum) // measured crossings (grades.js)
      // B1421: nothing grows through a measured deck or out of its ramp walls.
      if(t.grades.length)t.details=t.details.filter(([kind,x,z])=>kind==='wire'||!underDeck(t.grades,x,z))
      t.fuel=(tile.fuel||[]).map(row=>site(row,tile.ways))
      t.marks=marks(tile) // B1414: big buildings drawn from landmarks.json
      t.station=tile.station;t.sources.tile=tile.blocks;t.sources.ways=tile.ways
      // B1037: rounded street bends. The streets just past the tile (reach) come along, so the join keeps
      // shared nodes put and the traffic network runs on across the seam.
      if(!t.osm)t.unjoined={ways:smoothWays([...tile.ways,...tile.reach||[]]),n:tile.ways.length}
    }
    if(streets?.ways?.length){t.unjoined={ways:smoothWays(streets.ways),n:Infinity};t.osm=true}
    if(streets?.blocks)t.sources.live=streets.blocks.filter(b=>Math.round(b.line[0][0]/300)*300===t.x&&Math.round(b.line[0][1]/300)*300===t.z)
    if(houses){t.sources.houses=houses;t.lod=true}
    if(grid)t.grid=grid
    if(cover)t.cover=cover.grid
    // Merge once per build, keeping the previous geometry and collisions together until now.
    if(oldtown)t.sources.old=oldtown.map(unpack)
    if(tile||streets||houses||oldtown)t.blocks=shelterLots(mergeBlocks(mergeBlocks(t.sources.tile,t.sources.live),t.sources.houses),t.x,t.z)
    // B1012: inside the old town the packed houses with their real roofs replace every other source.
    if(t.sources.old){
      t.blocks=(t.blocks||[]).filter(b=>!inOldTown(...middle(b.line)))
      for(const house of t.sources.old){
        // A piece of the town wall has no height of its own: it stands on the ground under it.
        house.ground=house.floor===null?Math.min(...house.blocks[0].line.map(q=>terrain(t,...q))):house.floor-datum
        delete house.roofAt
        for(const b of house.blocks)t.blocks.push({...b,h:house.top,old:house})
      }
    }
    yield
    // B1417: forks pushed apart and carriageways side by side found (road-joins.js), each in a frame of its own.
    // Kept as unjoined until done, so a dropped build still joins them when it starts again.
    if(t.unjoined){
      const {ways,n}=t.unjoined,j=pushApart(ways)
      yield
      const medians=besides(j.ways)
      t.ways=j.ways.slice(0,n);t.reach=j.ways.slice(n).map(w=>({...w,far:true}));t.forks=j.forks;t.medians=medians
      delete t.unjoined;yield
    }
    t=Object.assign(Object.create(tile0),{faces:facades(),old:oldTown(),g:group(root),dynamic:group(root),solids:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],pumps:[],keep:[],benches:[]})
    // B1402: Rita pood's lot straddles a tile seam; no tree or bench of either tile grows on it.
    if(Math.abs(t.x-ritaClear[0])<170&&Math.abs(t.z-ritaClear[1])<170)t.keep.push(ritaClear)
    // B1403: so does the Puhvet's yard and car park by the E67.
    for(const c of puhvetClears)if(Math.abs(t.x-c[0])<170&&Math.abs(t.z-c[1])<170)t.keep.push(c)
    // B1431: and Jõgeva's square.
    for(const c of jogevaClears)if(Math.abs(t.x-c[0])<170&&Math.abs(t.z-c[1])<170)t.keep.push(c)
    t.g.visible=t.dynamic.visible=false;t.g.userData.building=t.dynamic.userData.building=true;building.next=t
    // A tile with a measured crossing gets a finer ground, so its cut and embankment show.
    const cells=t.grades?.length?96:16,plane=new T.PlaneGeometry(300,300,cells,cells).rotateX(-Math.PI/2)
    const pos=plane.attributes.position
    // The ground follows the elevation model and measured crossings; bridge decks only lift what stands on them.
    for(let i=0;i<pos.count;i++)pos.setY(i,terrain(t,t.x+pos.getX(i),t.z+pos.getZ(i)))
    plane.computeVertexNormals()
    const ground=new T.Mesh(plane,snowy(new T.MeshStandardMaterial({color:0x94bb66}),'ground'))
    ground.receiveShadow=true;ground.position.set(t.x,0,t.z);ground.userData.own=true;t.g.add(ground)
    ground.renderOrder=1 // B1385: after the houses in front of it, so hidden ground costs nothing
    t.ground=ground.material;t.groundMesh=ground
    paintGround(t)
    t.names=t.labels.filter(r=>r.length===4)
    t.addresses=t.labels.filter(r=>r.length===6)
    t.plates=[]
    bay(t);ponds(t)
    platform(t,solid)
    yield
    if(!t.x&&!t.z)office(t,plugins)
    yield
    markers(t,plugins)
    yield
    hermann(t)
    monument(t,solid);victory(t,solid)
    yield* market(t,solid)
    arch(t);grocery(t,solid);portals(t,solid);songArch(t,solid);pier(t,solid)
    yield
    balta(t)
    yield
    jogeva(t) // B1431
    landmarks(t) // B1414
    serviceBuildings(t,solid)
    pistes(t,solid)
    for(const f of floors)f(t)
    railBridges(t,solid)
    roadDecks(t)
    const surfaceStreets=t.ways.filter(w=>w.passage===false)
    const stepped=steps(t,t.blocks||[],surfaceStreets)
    for(const b of t.blocks||[]){yield;footprint(t,b,surfaceStreets,stepped.get(b))}
    yield
    storefronts(t,solid,inside) // B909, after the footprints it may hang a front on
    // Each station is drawn by the tile that holds its centre, unless a tall building stands there.
    for(const f of t.fuel)if(Math.round(f[0]/300)*300===t.x&&Math.round(f[1]/300)*300===t.z&&!t.solids.some(b=>inside(b,f[0],f[1],2)))fuelStation(t,f,solid,burned,clock)
    yield
    yield* roads(t,heightAt,stolen,fallen,walls,watched)
    t.faces.finish(t.g);yield
    t.old.finish(t.g);delete t.faces;delete t.old;yield
    batch(t.g,100);yield
    const ready=warm(t.g,t.dynamic);while(!ready())yield 'wait'
    // The change happens between two frames. What was built asks the tile itself from here on.
    passing.move(tile0,t,true)
    if(tile0.g){dispose(tile0.g);dispose(tile0.dynamic)}
    for(const key of Object.keys(t)){tile0[key]=t[key];delete t[key]}
    tile0.g.visible=tile0.dynamic.visible=true
    if(tile0.img&&!tile0.ground.map)paintGround(tile0) // its photo came while it was being built
    tile0.built=performance.now();walls.changed(tile0)
  }
  // The tile under construction. Work on it goes on for a few milliseconds a frame. Only a tile the player could
  // step into before it is there, and the first ones of a game, are not allowed to take long.
  let building=null
  const standing=(t,x,z,r)=>Math.abs(t.x-x)<150+r&&Math.abs(t.z-z)<150+r
  function drop(){
    if(building?.next)for(const g of [building.next.g,building.next.dynamic])g&&dispose(g)
    building=null
  }
  let idle
  function construct(x,z,slack){
    // New data for the tile, or a tile left behind: what stands half done is of no use.
    if(building&&(building.t.dirty||![...tiles.values()].includes(building.t))){const {t}=building;drop();t.dirty=true}
    let next,best=Infinity,done=0
    for(const t of tiles.values()){
      if(t.built)done++
      if(!t.dirty)continue
      const d=(t.x-x)**2+(t.z-z)**2
      if(d<best){best=d;next=t}
    }
    if(next&&!next.built&&standing(next,x,z,40)&&building&&building.t!==next){const {t}=building;drop();t.dirty=true}
    if(!building&&next)building={t:next,work:null,ms:0}
    if(!building)return
    building.work??=assemble(building.t)
    const start=performance.now(),budget=slack??(!building.t.built&&standing(building.t,x,z,40)?Infinity:done<4?30:3)
    try{
      for(let step=0;;step++){
        const {done:over,value}=building.work.next()
        if(over){building.t.buildMs=building.ms+performance.now()-start;building=null;return}
        // B1356: an urgent tile may finish geometry in one frame, but GPU
        // compilation needs the browser back. Never spin on an unready program.
        building.waiting=value==='wait'
        if(building.waiting||performance.now()-start>budget)break
      }
      building.ms+=performance.now()-start
    }catch(e){console.warn('tile',e);drop()}
  }
  const preview=previewTiles()
  function load(i,j,initial){
    const key=[i,j].join(','),x=i*300,z=j*300
    const t={x,z,initial,requested:performance.now(),ways:[],rails:[],trams:[],stops:[],platforms:[],fuel:[],pumps:[],labels:[],names:[],places:[],sea:[],ponds:[],details:[],schools:[],traffic:[],cars:[],walkers:[],animals:[],solids:[],rides:[],sources:{},pending:{},controller:new AbortController(),height(X,Z,y){
      return footing(t,X,Z,y)
    }}
    tiles.set(key,t)
    streamTile(t,i,j,oldTile(i,j),paintGround,preview.take(i,j))
  }
  function current(x,z){return tiles.get([Math.round(x/300),Math.round(z/300)].join(','))}
  const passing=passingCars(root,watched)
  // Traffic cars taken by a player, by id, so they stay gone across tile rebuilds.
  const stolen=new Set()
  // Walkers shot down, by id, with the time they get back on the streets.
  const fallen=new Map()
  // Burned pump islands, by id, with the time they are back in service.
  const burned=new Map()
  let clock=0
  const pumps=id=>[...tiles.values()].flatMap(t=>t.pumps).filter(q=>q.id===id)
  // Whether a trolley wire runs within r metres of a point.
  const wires=(x,z,r)=>(current(x,z)?.details||[]).some(([kind,a,b,u,v])=>kind==='wire'&&distance([[a,b],[u,v]],x,z)<r)
  // B1438: trains on the rail top, a bridge's too.
  const railAt=(x,z)=>{const t=current(x,z);return t?.grid?railHeight(t,x,z)??terrain(t,x,z):heightAt(x,z)}
  const transit=fleet(root,heightAt,wires,railAt)
  const movers=[]
  return {root,tiles,current,transit,movers,water:(x,z)=>inWater(current(x,z),x,z),height:(x,z,y)=>current(x,z)?.height(x,z,y)||0,
    steal(id){
      stolen.add(id)
      for(const t of tiles.values())for(const car of t.cars)if(car.id===id&&!car.stolen){car.stolen=true;dispose(car.actor)}
    },
    burned,
    burn(id,until){
      burned.set(id,until)
      for(const q of pumps(id))show(q,true)
    },
    fell(id,until){
      fallen.set(id,until)
      for(const t of tiles.values())for(const walker of t.walkers)if(walker.id===id)walker.actor.visible=false
    },
    // True on a street or within a metre of its edge; the office plaza counts too.
    onRoad(x,z){
      if(Math.hypot(x,z)<36)return true
      return (current(x,z)?.ways||[]).some(w=>distance(w.line,x,z)<w.width/2+3.5)
    },
    street(x,z){
      const stop=nearby(x,z,24)
      if(stop)return stop.label
      let best=60,name=Math.hypot(x,z)<180?'Toompuiestee':x< -550&&x> -2150&&Math.abs(z)<1300?'Pelgulinn':'Eesti'
      for(const w of current(x,z)?.ways||[]){
        if(!w.name)continue
        const d=distance(w.line,x,z);if(d<best){best=d;name=w.name}
      }
      return name
    },
    update(x,z,time,players=[],horn){
      tide.value=time%4096
      const i=Math.round(x/300),j=Math.round(z/300)
      const initial=!tiles.size
      clock=time;playerX=x;playerZ=z
      if(camera?.isPerspectiveCamera){
        camera.updateMatrixWorld()
        view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      }
      passing.release()
      for(const [id,until] of burned)if(time>=until){burned.delete(id);for(const q of pumps(id))show(q,false)}
      for(const [key,t] of tiles){
        if(Math.abs(t.x-300*i)>300||Math.abs(t.z-300*j)>300){
          passing.move(t,current(x,z))
          t.controller.abort();t.g&&dispose(t.g);t.dynamic&&dispose(t.dynamic);tiles.delete(key)
        }
      }
      for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        if(!current((u+i)*300,(v+j)*300))load(u+i,v+j,initial)
      }
      preview.follow(x,z,performance.now())
      // Coalesce responses and work on one tile at a time, nearest first.
      // Evicted tiles have already left the map, so stale work is never run.
      construct(x,z)
      // Between frames continue only this same build, leaving time for input.
      // Browsers without idle callbacks keep the regular frame budget.
      if(idle!==undefined){cancelIdleCallback(idle);idle=undefined}
      if(building&&!building.waiting&&globalThis.requestIdleCallback){
        const job=building
        idle=requestIdleCallback(deadline=>{
          idle=undefined
          const spare=deadline.timeRemaining()-1
          if(spare>1&&building===job&&!job.t.dirty)construct(x,z,Math.min(spare,10))
        })
      }
      walls.left=performance.now()<calm?4:1
      trafficObstacles(obstacles,carPool,players,tiles.values())
      // Buses and trams first, so traffic makes room for where they are this frame (B1001).
      transit.update(x,z,time)
      obstacles.push(...transit.pieces(),...transit.claims())
      for(const f of movers)obstacles.push(...f()) // B1391: what features want the traffic to wait for
      const boxes=transit.boxes()
      for(const t of tiles.values())for(const fn of t.traffic)fn(time,x,z,obstacles,horn,boxes,players)
      obstacles.length=0
    }}
}
