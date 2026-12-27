import {camera,scene,G} from './game.js'
import {exotics} from './car-mix-rules.js' // B1884
import {previewTiles,leadPoint,velocity,airborne,passed,sky} from './tile-ahead.js'
import {streamTile} from './tile-stream.js'
import {bay,tide,swims,waterLevel,knownShore,seaOf,adoptShore} from './sea.js'
import {smoothWays} from './smooth-rules.js'
import {pushApart,streetEdges,splitLevels} from './road-joins.js'
import {trafficObstacles} from './spacing.js'
import {throngs} from './throng.js'
import {jams} from './jams.js'
import {turns} from './traffic-turns.js' // B1674
import {nearby,stops,platform} from './rail.js'
import {decksOf} from './platform-rules.js'
import {fineGround,terrain,road,footing,datum,railHeight,tramHeight,prepareKerbs} from './streets.js'
import {begin,late} from './build-steps.js'
import {part,steps,fault} from './tile-guard.js'
import './tile-faults.js'
import {prepare,underDeck,followStreets,nearest} from './grades.js'
import {railBridges} from './rail-bridge.js'
import {splitSkybridge} from './skybridge-rules.js'
import {skybridge} from './skybridge.js'
import {waterBridges} from './water-bridges.js'
import {roadDecks} from './road-deck.js'
import {pistes,trails} from './slopes.js'
import {scenery as hills,wants as byHills,ready as hillsReady} from './ski-hills.js'
import {kickersAt,raised} from './ski-kickers.js'
import {snowy} from './winter.js'
import {varied} from './material-variety.js'
import {floorAt as onLinnahall} from './linnahall-rules.js'
import {filtering} from './ground-detail.js'
import {classAt,ground as coverColor} from './landcover-rules.js'
import {groundLook,PAINT} from './ground-paint-rules.js'
import {STONE,townEdges} from './stone-ground-rules.js'
import {wetted} from './wet.js'
import {stands as withStandIn} from './stand-in.js'
import {ground as groundWork} from './tile-pool.js'
import {now as today} from './season.js'
import {houseSigns} from './house-signs.js'
import {facades,churchKinds,architecture} from './facades.js'
import {unpack as unpackWater} from './water-level-rules.js'
import {oldTown} from './oldtown.js'
import {kits as facadeKits} from './facade-kits.js'
import {signQuads} from './shop-signs.js'
import {kindOfPlace} from './shop-sign-rules.js'
import {kinds,drawnParts,inOldTown,oldTile,unpack,lift} from './oldtown-rules.js'
import * as model from './citymodel.js'
import {unpack as unpackStreet} from './rounds.js'
import {station as fuelStation,site,covers,show} from './fuel.js'
import {yards} from './fuel-yard.js'
import {homeOf} from './depot-rules.js' // B1790
import {onYard} from './fuel-yard-rules.js'
import {fleet,platforms} from './buses.js'
import {spot,owns} from './venues.js'
import {T,group,cyl,orb,sign,ink,batching,dispose} from './art.js'
import {serials,changedBy,reachOf,inReach,groundOf,tileKey,recent} from './standing.js'
import {freeze,hold,clearOut} from './freeze.js'
import {choose,begun,standing,allowance,spareIn,arrival,AHEAD,REACH} from './tile-build-rules.js'
import {plinthOf,footprintSamples} from './contact-rules.js'
import {monument} from './dish.js'
import {victory} from './victory.js'
import {locomotive} from './loco.js'
import {market,lacks as byMarket} from './market.js'
import {storefronts} from './shop-art.js'
import {hermann} from './flag.js'
import {arch} from './run.js'
import {grocery} from './errand.js'
import {portals} from './tunnel.js'
import {patkuli} from './patkuli.js'
import {plaza} from './plaza.js'
import {crossings,reach} from './patkuli-rules.js'
import {songArch} from './song-arch.js'
import {pier} from './fishing.js'
import {castleHeight} from './flag-rules.js'
import {shelterLots} from './service-places.js'
import {serviceBuildings} from './service-art.js'
import {balta,excluded} from './balta.js'
import {replaced} from './busstation-rules.js'
import {replaced as ritaLot,clear as ritaClear} from './rita-rules.js'
import {replaced as puhvetLot,clears as puhvetClears} from './puhvet-rules.js'
import {replaced as kaarealuneLot} from './kaarealune-rules.js'
import {replaced as jogevaLot,clears as jogevaClears} from './jogeva-rules.js'
import {replaced as vargamaeLot} from './vargamae-place.js'
import {replaced as vabaohuLot} from './vabaohu-place.js'
import {replaced as stadiumLot} from './stadium-rules.js'
import {jogeva} from './jogeva.js'
import {replaced as tartuJaamLot,clears as tartuJaamClears} from './tartu-jaam-rules.js'
import {tartuJaam} from './tartu-jaam.js'
import {replaced as ermLot} from './erm-rules.js'
import {erm} from './erm.js'
import {landmarks,marks} from './landmark.js'
import {replaces} from './landmark-rules.js'
import {onRoad,within} from './roadway.js'
import {planning} from './underpass-rules.js'
import {underneath,garage,ceilingLamps} from './underpass.js'
import {houses as housingTypes,withUse} from './housing.js'
import {shopsOf} from './shop-place-rules.js'
import {cached as cachedNear} from './grime-rules.js'
import './trucks-art.js'
import './cycle-art.js'
// B986: geometry helpers, the clear-ground registries, the streets and the office live in their own modules;
// every importer keeps importing them from here.
import {solid,inside,distance} from './shapes.js'
import {floors} from './clearings.js'
import {nearArch,roads} from './road-art.js'
import {labelsAt} from './areas.js'
import {tagsOf} from './ads-rules.js'
import {officeSteps} from './office-lot.js'
import {carParks} from './car-parks.js'
import {join,nextDoor,part as apart} from './next-door.js' // B2009
import {openHouse} from './parking-house-rules.js'
import {ownShelter} from './stop-spots.js'
import {streetAtms} from './street-atms.js' // B1909
import {bank as stoneBank} from './boulders.js' // B2006
import {stony} from './boulders-rules.js'
import {stood} from './parked-hours.js'
import {cells} from './near-cells.js'
export {solid,inside,distance} from './shapes.js'
export {clearings,grounds,floors,kept,clearVerge} from './clearings.js'
export {local,barber} from './office-lot.js'

// Where the ambulance brings a knocked-out player: in front of the hospital door.
export {hospital} from './service-places.js'
// B1416: why a mapped block does not stand, or '' when it does (the debug inspector shows the reason).
export function dropped(tile,b,streets,asPark=false){
  let {line,h,holes}=b
  if(line.length<4||h<=0)return 'pole kuju ega kõrgust'
  if(nearArch(tile,{line,holes}))return 'laulukaar on peal (B1469)'
  // B951: the road wins over a mapped house a street runs through, where the live map says that
  // street is no building passage, tunnel or bridge. Towers stay as landmarks.
  // B1751: a house high enough is raised over the street instead (underpass-rules.js).
  if(tile.under?.out.has(line))return 'tänav läbib madala maja (B1751)'
  if(h<35&&streets.length&&!tile.under?.over.has(line)&&onRoad({line,holes},streets))return 'tänav läbib (B951)'
  let [x,z]=line[0]
  if(Math.hypot(x,z)<35||inside({line},0,0,23))return 'kontori plats'
  h=castleHeight(line,h)
  // B1612: Tartu's station house, 4 m from its stop, is drawn by hand (tartu-jaam.js), not dropped for the platform.
  if(tartuJaamLot(line))return 'käsitsi tehtud mudel on peal'
  // B1613: and Eesti Rahva Muuseum, which the archives miss (a multipolygon in OSM), on its own outline (erm.js).
  if(ermLot(line))return 'käsitsi tehtud mudel on peal'
  // Replace overlapping footprints with the station, including on adjacent tiles.
  if(stops.some(s=>Math.hypot(s.x-tile.x,s.z-tile.z)<450&&inside({line},s.x,s.z,9)))return 'jaam on peal'
  // Hand-built models stand in for the generic blocks around Balti jaam.
  if(excluded(line)||replaced(line)||ritaLot(line)||puhvetLot(line)||jogevaLot(line)||kaarealuneLot(line)||stadiumLot(line)||vargamaeLot(line)||vabaohuLot(line))return 'käsitsi tehtud mudel on peal' // B1083: and the bus station, B1402: Rita pood, B1403: Puhvet, B1431: Jõgeva, B1488: the kaarealune, B1508: Lilleküla stadium's stands, B1801: Vargamäe
  if(tile.marks?.length&&replaces(tile.marks,line))return 'landmarks.json joonistab selle' // B1414: landmark.js draws it from landmarks.json
  // A low canopy or kiosk on a mapped forecourt gives way to the drawn petrol station.
  if(h<12&&tile.fuel?.length){
    const u=line.reduce((a,p)=>a+p[0],0)/line.length,v=line.reduce((a,p)=>a+p[1],0)/line.length
    if(tile.fuel.some(f=>covers(f,u,v)))return 'tankla plats'
  }
  if(!asPark&&openHouse(tile,b))return 'avatud parkimismaja (B2009)' // parking-house.js draws it
  if(!b.beyond&&ownShelter(tile,b))return 'bussiootekoda ise (B2009)'
  return ''
}
const stands=(tile,b,streets)=>!dropped(tile,b,streets)
// B1413: the steps of one LoD2 house stand on the ground under its first step, and hide the walls inside
// each other only while all of them stand (a street may take a low wing).
const sizeOf=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0))
function stepped(tile,blocks,streets){
  const houses=new Map(),out=new Map()
  for(const b of blocks)if(b.step)(houses.get(b.step)||houses.set(b.step,[]).get(b.step)).push(b)
  for(const parts of houses.values()){
    // B1284: on its highest point, with a plinth down to the lowest (contact-rules.js plinthOf).
    const {base:ground,need}=plinthOf(parts.flatMap(b=>footprintSamples(b.line)).map(q=>terrain(tile,...q))),whole=parts.every(b=>stands(tile,b,streets))
    const address=tile.addresses.find(([u,v])=>parts.some(b=>inside({line:b.line,holes:b.holes},u,v,0)))??churchOf(tile,parts[0].line)
    // B1786, B1793: main: its biggest piece, which gets a public building's entrance.
    const main=parts.length>1?parts.reduce((m,b)=>sizeOf(b.line)>sizeOf(m.line)?b:m):parts[0]
    const look={line:parts[0].line,h:Math.max(...parts.map(b=>b.h)),address:withUse(tile,address,parts.map(b=>b.line)),main:main.line}
    for(const b of parts)out.set(b,{ground,need,whole,look})
  }
  return out
}
// B1456: a LoD2 piece of a church, such as its tower, has no address point of its own: it takes the church's
// from the mapped outline its middle stands in, so it is drawn in stone and not as an office tower.
function churchOf(tile,line){
  tile.churches??=(()=>{
    const marks=tile.addresses.filter(r=>churchKinds.has(r[4]))
    if(!marks.length)return []
    return [...tile.sources.tile||[],...tile.sources.live||[]].flatMap(b=>{const a=marks.find(([u,v])=>inside(b,u,v,0));return a?[{b,a}]:[]})
  })()
  if(!tile.churches.length)return
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  return tile.churches.find(({b})=>inside(b,x,z,0))?.a
}
function* footprint(tile,b,streets,step){
  let {line,h,holes,old,cover}=b
  if(!stands(tile,b,streets)){
    if(openHouse(tile,b)&&!dropped(tile,b,streets,true))tile.openParks.push(b) // B2009
    return
  }
  let [x,z]=line[0]
  h=castleHeight(line,h)
  // B1284: a house on sloping ground stands on its uphill side (contact-rules.js plinthOf); facades.js draws the plinth
  // down to the ground on the other.
  const plinth=old||step?null:plinthOf(footprintSamples(line).map(q=>terrain(tile,...q)))
  const y=old?old.ground:step?step.ground:plinth.base
  b.ground=y // B1284: the base the house stands on, for what is built round it (parking-house.js)
  if(plinth?.need||!old&&step?.need&&step.look?.line===line)tile.plinths=(tile.plinths||0)+1
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  const building={line,holes,h:y+h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
  // B1468: a mapped passage under the house stays open on foot.
  const gaps=(tile.gates||[]).flatMap(gate=>{const long=reach(gate.line);return crossings(long,line).length>1?[{line:long,half:gate.half,gate}]:[]})
  // B1751: a street under the house: open ground up to the opening's top, the floors over it a solid of their own.
  const under=old?null:underneath(tile,line,y,(x,z)=>terrain(tile,x,z)),doors=old?null:garage(tile,line,y)
  if(under)gaps.push(...under.gaps.map(g=>({line:g.line,half:g.half-.12,street:true})))
  if(gaps.length)building.gaps=gaps
  tile.kits.clear(under||doors?{top:Math.max(under?.top??-Infinity,doors?.top??-Infinity),at:(x,z)=>!!(under?.at(x,z)||doors?.at(x,z))}:null)
  const address=tile.addresses.find(([u,v])=>inside(building,u,v,0)),own=step?address??churchOf(tile,line):withUse(tile,address??churchOf(tile,line),[line])
  // B1444: its housing type (housing.js): a Soviet block, a Tallinna maja, a wooden house, a functionalist or a new one.
  const house=old?null:tile.house(b,own,step?.look)
  building.kind=house?.type||'' // B1618: what fills the strip between its wall and the pavement (kerb-rules.js)
  if(old&&!old.roofAt)old.roofAt=yield* tile.old.drawing(old)
  building.roofAt=old?old.roofAt:yield* tile.faces.adding(line,y,h,own,holes,step?.whole&&cover,step?.look,house,under)
  doors?.draw(tile.kits)
  tile.kits.clear(null)
  if(under)ceilingLamps(tile.kits,tile.lamps,line,under,within)
  // B1480: the wall's look, so posters.js finds the piers between the ground-floor windows (a typed house's own wall).
  if(!old)building.face=house?{y,style:house.wall,tint:house.tint,shop:false,church:false}:{y,...architecture(step?.look?.line||line,step?.look?.h||h,step?.look?step.look.address:own)}
  // B1617: its blank ends (gable-rules.js), where ad-sites-rules.js may paint a big advert.
  if(!old&&tile.faces.blank.length)building.face.blank=tile.faces.blank
  tile.solids.push(building)
  if(under){
    const lid={line,holes,kind:'',base:under.top,h:building.h,roofAt:building.roofAt,minX:building.minX,maxX:building.maxX,minZ:building.minZ,maxZ:building.maxZ}
    tile.lids.push(lid);tile.solids.push(lid,...under.pillars.map(q=>solid(...q)))
  }
  for(const s of house?.solids||[])tile.solids.push({...bounds(s.line),h:s.h,roofAt:s.roofAt}) // a Tallinna maja's stairwell
  // B1763: its number and street go on its wall once all the houses stand (house-signs.js).
  if(address?.[3]&&h>2.6&&!(old&&(old.kind===kinds.fort||old.kind===kinds.church))){
    const last=old?null:tile.faces.last,face=building.face
    const look=last&&{ground:house?house.ground:face.style,upper:face.style,floors:last.floors,rise:last.rise,shop:last.shop,box:!!house?.box,typed:!!house}
    tile.numbered.push({line,address,y,top:last?y+last.floors*last.rise:y+h,look,gaps:building.gaps,parts:old&&((e,low,high)=>drawnParts(old,e,low,high))})
  }
}

// B960: whether x, z stands in one of the tile's houses (their plans with a box round each, made on the first ask).
function standsIn(t){
  let boxes=null
  return (x,z)=>(boxes??=(t.blocks||[]).map(b=>bounds(b.line))).some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&inside(b,x,z,0))
}
// Each minigame marker is drawn by the tile it stands in, with any scenery its plugin adds there.
function* markers(t,plugins){
  for(const game of plugins){
    const m=game.manifest,{x,z}=spot(m.at)
    if(m.door||!owns(t.x,t.z,x,z))continue
    yield
    t.keep.push([x,z,2.5])
    part(t,'mängu '+game.id+' koht',()=>game.scenery?.(t),{x,z})
    yield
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
// Footprints from a better source replace only the ones they overlap. A
// sparse or empty later response must not wipe the buildings already there.
function bounds(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
}
function centre({minX,maxX,minZ,maxZ}){return [(minX+maxX)/2,(minZ+maxZ)/2]}
const middle=line=>[0,1].map(i=>(Math.min(...line.map(p=>p[i]))+Math.max(...line.map(p=>p[i])))/2)
// B1791: whether half of a house's floor lies under others. The middle of an L, a U or a stepped row is outside its own
// walls, so by the middles alone such a house stood twice, its walls flickering through each other.
function mostlyIn(own,others,n=9){
  let all=0,under=0
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=own.minX+(own.maxX-own.minX)*(i+.5)/n,z=own.minZ+(own.maxZ-own.minZ)*(j+.5)/n
    if(!inside(own,x,z,0))continue
    all++
    for(let k=0;k<others.length;k++)if(inside(others[k],x,z,0)){under++;break}
  }
  return all>0&&under>=all/2
}
export function mergeBlocks(base,top){
  if(!top)return base
  if(!base)return top.some(b=>b.beyond)?top.filter(b=>!b.beyond):top
  const boxes=top.map(b=>bounds(b.line))
  const covered=b=>{
    const own=bounds(b.line),near=boxes.filter(o=>o.minX<own.maxX&&o.maxX>own.minX&&o.minZ<own.maxZ&&o.maxZ>own.minZ)
    return near.some(o=>inside(o,...centre(own),0)||inside(own,...centre(o),0))||near.length>0&&mostlyIn(own,near)
  }
  // B1791: a house of the next tile that reaches into this one (server/land.mjs reaches()) covers, but is drawn there.
  return [...top.filter(b=>!b.beyond),...base.filter(b=>!covered(b))]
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
      // B1884: while one of the exotics is still passing, the new tile's own stays away: never two of them from the traffic.
      const rare=[...visiting.values()].find(v=>exotics.includes(v.car.type))?.car
      for(const copy of rare?to.cars.filter(q=>q!==rare&&q.id!==rare.id&&exotics.includes(q.type)):[]){visiting.delete(copy.id);detach(to,copy);dispose(copy.actor)}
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

// warm(...groups) prepares what is needed to draw them and returns a function that says whether it is ready, or a generator
// that returns one (unseen.js warming).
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
  const lately=recent((x,z,y)=>current(x,z)?.height(x,z,y)||0,()=>walls.ground) // B1982
  const heightAt=(x,z,y,heading)=>heading===undefined?lately(x,z,y):current(x,z)?.height(x,z,y,heading)||0 // B958: a heading where it starts out
  // B1010: what a walker cannot pass: the houses, fences and stalls of every loaded tile, not posts and
  // not what hangs overhead. Only a few walkers a frame plan their way, so a new tile causes no hitch.
  // B1385: after a change only those near it plan again, and far fewer a frame once the game has got going.
  const calm=performance.now()+12000
  const walls={boxes:new Map(),version:0,ground:0,left:0,turn:()=>walls.left-->0,changes:[],raised:serials(),
  raise(t){walls.ground++;walls.raised.raise(t.x,t.z)}, // B1837: the ground of this tile is new
  changed(t){const k=tileKey(t.x/300,t.z/300),box=groundOf(t,walls.boxes.get(k));walls.boxes.set(k,box);walls.version++;walls.changes.push([walls.version,t.x,t.z,box]);if(walls.changes.length>40)walls.changes.shift()},
  // Whether houses may have changed along these legs since that version.
  stale(legs,since){
    if(since<0||since<walls.version-walls.changes.length)return true
    return changedBy(walls.changes,since,legs)
  },
  // B1016: whether a car can drive side metres to the right of a lane point for so many metres ahead.
  free({x,z},yaw,side,ahead){
    const dx=-Math.sin(yaw),dz=-Math.cos(yaw),at=(f,s)=>[x+dx*f-dz*s,z+dz*f+dx*s]
    const hit=walls.along([{from:at(-3,side),to:at(ahead,side),width:0}])
    for(let f=-3;f<=ahead;f+=1.2)for(const s of [-.9,.9])if(hit(...at(f,side+s)))return false
    return true
  },along(legs){
    const reach=reachOf(legs),near=[]
    for(const t of tiles.values())for(const b of t.solids)if(inReach(b,reach))near.push(b)
    // B1735: a walker's way asks this for every half metre, among all the houses of its street.
    const find=cells(near,b=>{
      if(b.line)return [b.minX-.35,b.maxX+.35,b.minZ-.35,b.maxZ+.35]
      const r=(b.w+b.d)/2+.7
      return [b.x-r,b.x+r,b.z-r,b.z+r]
    })
    return (x,z)=>{
      const list=find(x,z)
      for(let i=0;i<list.length;i++){
        const b=list[i]
        if(!inside(b,x,z,.35))continue
        const y=heightAt(x,z)
        if(b.h>y+.9&&!(b.base>y+2))return true
      }
      return false
    }
  }}
  // B1355: one photo per visit, shared by the visible ground and any
  // replacement being built as streets and houses arrive.
  const photos=new WeakMap()
  function paintGround(t){
    if(!groundLook.photo)return paintCover(t)
    tintGround(t)
    if(!t.img||!t.ground)return
    const {signal}=t.controller
    if(signal.aborted)return
    let map=photos.get(signal)
    if(!map){
      map=new T.Texture(t.img)
      // B1573: anisotropic, so the grass of a slope seen at a low angle (Toompea from Toompuiestee) stays sharp.
      // B1644: as far as the quality tier allows (ground-detail-rules.js ANISO), the ground's detail map with it.
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=filtering(G.quality);map.needsUpdate=true
      photos.set(signal,map)
      signal.addEventListener('abort',()=>{photos.delete(signal);map.dispose()},{once:true})
    }
    t.groundMesh.userData.sharedMap=true
    t.ground.map=map;t.ground.color.set(0xfff8d8);t.ground.needsUpdate=true
  }
  // B1714: the ground painted from the land cover, with a mown verge along the carriageways (ground-paint-rules.js), a
  // small map of the tile's own; no photo is asked for (tile-stream.js).
  // B1672: a worker paints it (and does a fine ground's normals) while the houses and streets are built; painted()
  // takes the result before the tile is shown.
  function paintCover(t){
    const geo=t.groundMesh?.geometry
    if(!geo||t.ground.map)return
    const x0=t.x-150,z0=t.z-150
    const roads=[...t.ways||[],...t.reach||[]].filter(w=>w.width>=4&&w.line?.length>1&&!w.bridge&&!w.tunnel&&!w.passage).map(w=>({line:w.line,half:w.width/2}))
    const pos=geo.attributes.position,uv=geo.attributes.uv,side=Math.sqrt(pos.count)-1
    // B1276: an old town's ground is stone between its houses (stone-ground-rules.js).
    const town=townEdges(t.areas,x0,z0),stone=town.length?{town,houses:(t.blocks||[]).filter(b=>b.line?.length>3&&!b.base).map(b=>[b.line,...b.holes||[]])}:null
    const size=stone?STONE.size:PAINT.size,step=300/(size-1)
    const heights=side>16?Float32Array.from({length:pos.count},(_,i)=>pos.getY(i)):null
    // B1728: the sea's shore for the sand, worked out in the same job unless an earlier build has it.
    const shore=knownShore(t)?.field||null,sea=shore?null:seaOf(t)
    t.painting=groundWork({cover:t.cover,x0,z0,roads,heights,side,shore,sea,stone});t.painting.sea=!!sea;t.painting.stone=!!stone
    t.stone=null;t.ground.userData.stone=!!stone
    const map=new T.DataTexture(null,size,size,T.RGBAFormat)
    map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
    map.anisotropy=filtering(G.quality)
    // Each texel's middle on its own point (ground-paint-rules.js uvAt).
    for(let i=0;i<pos.count;i++)uv.setXY(i,((pos.getX(i)+150)/step+.5)/size,((pos.getZ(i)+150)/step+.5)/size)
    uv.needsUpdate=true
    t.groundMesh.userData.sharedMap=false
    t.ground.map=map;t.ground.color.set(0xffffff);t.ground.needsUpdate=true
  }
  // Whether the ground is painted; the first time it is, its map and normals are put in place.
  function painted(t){
    const work=t.painting
    if(!work)return true
    if(!work.done&&performance.now()<work.late)return false
    const {size,data,normals,shore,soft}=work.take(),{map}=t.ground,geo=t.groundMesh.geometry
    map.image.data=data;map.needsUpdate=true
    if(work.stone)t.stone={x0:t.x-150,z0:t.z-150,size,data} // B1276: what the game asks (surface.js stony)
    if(normals)geo.setAttribute('normal',new T.BufferAttribute(normals,3))
    t.painting=null
    // B1728: the shore came with the paint: the water goes in now, before the tile is shown (worked out here if a
    // worker of an older page sent none).
    if(work.sea){if(shore)adoptShore(t,shore,soft);bay(t)}
    return true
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
  function* until(ready){while(!ready())yield 'wait'}
  function* assemble(tile0){
    let t=tile0
    const {tile,streets,houses,oldtown,terrain:grid,cover,water}=t.pending
    t.pending={};t.dirty=false;t.failed=null
    if(tile){
      for(const field of ['rails','trams','stops','labels','details','sea','places','areas','bans','gates','housing','kinds','fronts','crossings','signs','cameras','atms'])t[field]=tile[field]||[] // B978: crossings, B977: signs
      t.plaza=tile.plaza||null // B1481
      t.seaNear=tile.seaNear // B1728: the neighbours' sea by the seams (shore-rules.js); none from an older server
      t.grades=prepare(tile.grades,datum) // measured crossings (grades.js)
      t.platformPlans=tile.decks
      // B1421: nothing grows through a measured deck or out of its ramp walls.
      if(t.grades.length)t.details=t.details.filter(([kind,x,z])=>kind==='wire'||!underDeck(t.grades,x,z))
      t.fuel=(tile.fuel||[]).map(row=>site(row,tile.ways))
      t.yards=tile.yards||null // B1774
      t.depots=tile.depots?.map(homeOf)||[] // B1790
      t.marks=marks(tile) // B1414: big buildings drawn from landmarks.json
      t.parking=tile.parking // B959
      t.station=tile.station;t.sources.tile=tile.blocks;t.sources.over=tile.over;t.sources.ways=tile.ways
      // B1037: rounded street bends. The streets just past the tile (reach) come along, so the join keeps
      // shared nodes put and the traffic network runs on across the seam.
      // B1670: a tile worker has joined them already (tile-prep-rules.js), where the browser has workers.
      if(!t.osm)t.unjoined=tile.joined?{joined:tile.joined}:{ways:smoothWays([...tile.ways,...tile.reach||[]]),n:tile.ways.length,beyond:(tile.beyond||[]).map(unpackStreet)}
    }
    if(streets?.ways?.length){t.unjoined=streets.joined?{joined:streets.joined}:{ways:smoothWays(streets.ways),n:Infinity};t.osm=true}
    if(streets?.blocks)t.sources.live=streets.blocks.filter(b=>Math.round(b.line[0][0]/300)*300===t.x&&Math.round(b.line[0][1]/300)*300===t.z)
    if(houses){t.sources.houses=houses;t.lod=true}
    if(grid)t.grid=grid
    t.decks=decksOf(t.platformPlans,t.grid?datum:null) // B1813: the railway platforms on or by the tile
    if(cover)t.cover=cover.grid
    // B1491: the bundled ponds and the lakes and rivers fetched for a tile past the cities, whichever came first.
    if(tile)t.sources.ponds=tile.ponds||[]
    if(water){
      t.sources.water=water.ponds
      // B1743: the levels of the tile's water and the ground that gives way to it; none from an older server.
      t.lie=water.bed?.length&&water.levels?{...unpackWater(water),levels:water.levels,known:water.known||[]}:null
    }
    if(tile||water)t.ponds=[...t.sources.ponds||[],...t.sources.water||[]]
    // Merge once per build, keeping the previous geometry and collisions together until now.
    if(oldtown)t.sources.old=oldtown.map(unpack)
    if(tile||streets||houses||oldtown){
      const merged=mergeBlocks(mergeBlocks(t.sources.tile,t.sources.live),t.sources.houses)
      const {blocks,span}=splitSkybridge(merged,t.x,t.z)
      t.blocks=shelterLots(blocks,t.x,t.z)
      t.skybridge=span
    }
    // B1012: inside the old town the packed houses with their real roofs replace every other source.
    if(t.sources.old){
      t.blocks=(t.blocks||[]).filter(b=>!inOldTown(...middle(b.line)))
      for(const house of t.sources.old){
        // A piece of the town wall has no height of its own: it stands on the ground under it, up a bank too.
        if(house.floor===null){const g=house.blocks[0].line.map(q=>terrain(t,...q));house.ground=Math.min(...g);lift(house,Math.max(...g)-house.ground)}
        else house.ground=house.floor-datum
        delete house.roofAt
        for(const b of house.blocks)t.blocks.push({...b,h:house.top,old:house})
      }
    }
    walls.raise(t) // B1735: its height, decks and water may be new
    yield
    // B1417: forks pushed apart and carriageways side by side found (road-joins.js), each in a frame of its own.
    // Kept as unjoined until done, so a dropped build still joins them when it starts again.
    // B1734: their junctions and kerbs are worked out before the tile gets them: a car or a walker on it asks for a
    // height every frame, and would have them made at once.
    const onStreets=o=>{ // B1927: at once, before a height or a kerb is asked for
      const all=[...o.ways||[],...o.reach||[]],cuts=(t.grades||[]).filter(g=>g.broad)
      if(t.grades?.length)followStreets(t.grades,all)
      if(!cuts.length||!t.grid)return
      const floor=([x,z])=>cuts.some(g=>nearest(g.line,x,z)?.d<g.half+g.broad[2]),high=([x,z])=>road(t,x,z)??terrain(t,x,z)
      splitLevels(all,o.medians,(p,q)=>floor(p)!==floor(q)&&Math.abs(high(p)-high(q))>2)
    }
    if(!t.unjoined)onStreets(t)
    if(t.unjoined?.joined){
      const {joined}=t.unjoined;onStreets(joined);yield* prepareKerbs(Object.assign(Object.create(t),joined))
      Object.assign(t,joined);delete t.unjoined;walls.raise(t);yield
    }
    if(t.unjoined){
      const {ways,n,beyond}=t.unjoined,j=pushApart(ways)
      yield
      const medians=streetEdges(j.ways,j.forks,[t.x,t.z])
      yield
      const joined={ways:j.ways.slice(0,n),reach:j.ways.slice(n),beyond,forks:j.forks,medians}
      onStreets(joined);yield* prepareKerbs(Object.assign(Object.create(t),joined))
      Object.assign(t,joined)
      delete t.unjoined;walls.raise(t);yield
    }
    const parts=facadeKits() // B960: the walls' 3D parts, near the camera
    parts.signs=signQuads() // B1280: the texts of the shop signs, one mesh for the tile
    t=Object.assign(Object.create(tile0),{kits:parts,faces:facades(parts),old:oldTown(parts),g:group(root),dynamic:hold(group(root)),solids:[],lids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],pumps:[],forecourts:[],keep:[],benches:[],standing:[],decked:[],bays:[],berths:[],exotic:null,jams:0,throng:0,stood:stood(tile0)}) // a tile built again counts its rush hour cars and walkers anew; B1693: no standing car of the tile before twice
    // B1402: Rita pood's lot straddles a tile seam; no tree or bench of either tile grows on it.
    if(Math.abs(t.x-ritaClear[0])<170&&Math.abs(t.z-ritaClear[1])<170)t.keep.push(ritaClear)
    // B1403: so does the Puhvet's yard and car park by the E67.
    for(const c of puhvetClears)if(Math.abs(t.x-c[0])<170&&Math.abs(t.z-c[1])<170)t.keep.push(c)
    // B1431: and Jõgeva's square.
    for(const c of jogevaClears)if(Math.abs(t.x-c[0])<170&&Math.abs(t.z-c[1])<170)t.keep.push(c)
    // B1612: and Tartu's station house with its canopy.
    for(const c of tartuJaamClears)if(Math.abs(t.x-c[0])<170&&Math.abs(t.z-c[1])<170)t.keep.push(c)
    t.g.visible=t.dynamic.visible=false;t.g.userData.building=t.dynamic.userData.building=true;building.next=t
    // A tile with a measured crossing gets a finer ground, so its cut and embankment show.
    const cells=fineGround(t)?96:16,plane=new T.PlaneGeometry(300,300,cells,cells).rotateX(-Math.PI/2)
    const pos=plane.attributes.position
    // The ground follows the elevation model and measured crossings; bridge decks only lift what stands on them.
    for(let i=0;i<pos.count;i++){if(i%16===15&&late())yield;pos.setY(i,terrain(t,t.x+pos.getX(i),t.z+pos.getZ(i)))} // B1837: 9409 points, up to 67 ms in one go
    if(cells===16||groundLook.photo)plane.computeVertexNormals() // B1672: a fine ground's come with its paint
    const ground=new T.Mesh(plane,withStandIn(varied(wetted(snowy(new T.MeshStandardMaterial({color:0x94bb66}),'ground'),'ground'),'ground'),'ground')) // B1236: dry and lush patches
    ground.receiveShadow=true;ground.position.set(t.x,0,t.z);ground.userData.own=true;t.g.add(ground)
    ground.renderOrder=1 // B1385: after the houses in front of it, so hidden ground costs nothing
    t.ground=ground.material;t.groundMesh=ground
    paintGround(t)
    t.names=t.labels.filter(r=>r.length===4)
    t.addresses=t.labels.filter(r=>r.length===6)
    t.kits.places=(t.places||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z))
    t.shopAt=shopsOf(t.fronts,t.x,t.z,t.kits.places,kindOfPlace) // B1902: the map's shops, for the fronts of the houses they are in
    t.kits.blocked=standsIn(t) // B960: no door of ours against the next house
    t.kits.ways=[...t.ways,...t.reach||[]].filter(w=>w.name) // B1763: the streets, for the corner a shop's boards leave to their names
    const tagged=new Map()
    t.kits.tags=(x,z)=>{const k=Math.floor(x/30)+','+Math.floor(z/30);if(!tagged.has(k))tagged.set(k,tagsOf(labelsAt(t.areas||[],x,z)));return tagged.get(k)} // B1283
    t.plates=[];t.numbered=[];t.openParks=[]
    const fitted=model.attach(t,G.quality) // B1534: only the visible bridge details change
    if(!t.painting?.sea)bay(t) // B1728: else once its shore comes with the ground's paint (painted())
    part(t,'veesillad',()=>waterBridges(t,fitted)) // B1500: a deck and railings for a bridge over water
    yield
    part(t,'perroon',()=>platform(t,solid))
    yield
    if(!t.x&&!t.z)yield* steps(t,'kontor',officeSteps(t,plugins))
    yield
    yield* steps(t,'mängude kohad',markers(t,plugins))
    yield
    // B1979: each part under a guard (tile-guard.js): what throws is left out and told, the rest of the tile stands.
    // B1982: a stop between them wherever the step has had its time.
    part(t,'Pikk Hermann',()=>hermann(t));if(late())yield
    part(t,'monument',()=>monument(t,solid));if(late())yield;part(t,'võidusammas',()=>victory(t,solid));if(late())yield;part(t,'vedur',()=>locomotive(t,solid)) // B1451
    yield* steps(t,'jõuluturg',market(t,solid))
    if(late())yield
    part(t,'jooksu kaar',()=>arch(t));if(late())yield;part(t,'toidupood',()=>grocery(t,solid));if(late())yield;part(t,'tunneli suud',()=>portals(t,solid));if(late())yield;part(t,'laulukaar',()=>songArch(t,solid));if(late())yield;part(t,'kai',()=>pier(t,solid))
    yield
    yield* steps(t,'Balti jaam',balta(t))
    yield* steps(t,'Jõgeva väljak',jogeva(t)) // B1431
    part(t,'Tartu jaam',()=>tartuJaam(t));if(late())yield // B1612
    part(t,'ERM',()=>erm(t)) // B1613
    yield* steps(t,'maamärgid',landmarks(t)) // B1414
    yield
    part(t,'teenindusmajad',()=>serviceBuildings(t,solid))
    yield
    if(byHills(t))yield* steps(t,'suusatõstukite mudelid',until(hillsReady)) // B1888: the lifts' models, asked for by a slope only
    part(t,'suusanõlvad',()=>pistes(t,solid))
    yield* steps(t,'suusamäed',hills(t,solid))
    part(t,'suusarajad',()=>trails(t)) // B1812
    for(const f of floors){const name='põrand '+(f.name||'?'),job=part(t,name,()=>f(t));if(job?.next)yield* steps(t,name,job);if(late())yield} // B1802: a large one comes in steps
    yield
    part(t,'raudteesillad',()=>railBridges(t,solid,fitted));if(late())yield
    part(t,'galerii',()=>skybridge(t))
    yield
    yield* steps(t,'sillatekid',roadDecks(t,fitted))
    yield
    const surfaceStreets=t.ways.filter(w=>w.passage===false)
    t.under=yield* planning((t.blocks||[]).filter(b=>!b.old),[...t.ways,...t.reach||[]]) // B1751
    yield
    const terraces=part(t,'majade astmed',()=>stepped(t,t.blocks||[],surfaceStreets))||new Map()
    yield
    t.house=housingTypes(t,(x,z)=>Math.min(60,...surfaceStreets.map(w=>distance(w.line,x,z,60)-w.width/2)))
    t.faces.grounds((x,z)=>terrain(t,x,z)) // B1284: the plinth's foot and the grime's follow the ground
    t.faces.streets(cachedNear((x,z)=>Math.min(60,...surfaceStreets.map(w=>distance(w.line,x,z,60)-w.width/2)))) // B1243: grime by the road
    // B1964: the carriageways a doorstep keeps off, to the centimetre, and the ground with its kerbs a pipe ends on.
    const carriageways=[...t.ways,...t.reach||[]].filter(w=>w.width>3&&!w.passage&&!w.tunnel&&!w.bridge)
    t.faces.pavements((x,z)=>Math.min(30,...carriageways.map(w=>distance(w.line,x,z,30)-w.width/2)),(x,z,y)=>footing(t,x,z,y))
    t.old.pavements((x,z,y)=>footing(t,x,z,y))
    for(const b of t.blocks||[]){yield;yield* steps(t,'maja',footprint(t,b,surfaceStreets,terraces.get(b)),{where:{x:b.line?.[0]?.[0],z:b.line?.[0]?.[1]}})}
    if(late())yield
    part(t,'Patkuli trepp',()=>patkuli(t));if(late())yield // B1467, B1468: after the houses, for the passage through one
    part(t,'väljak',()=>plaza(t)) // B1481
    yield
    yield* steps(t,'poefassaadid',storefronts(t,solid,inside)) // B909, after the footprints it may hang a front on
    // Each station is drawn by the tile that holds its centre, unless a tall building stands there.
    for(const f of t.fuel)if(Math.round(f[0]/300)*300===t.x&&Math.round(f[1]/300)*300===t.z&&!t.solids.some(b=>inside(b,f[0],f[1],2)))part(t,'tankla',()=>fuelStation(t,f,solid,burned,clock),{x:f[0],z:f[1]})
    yield
    if(t.atms?.length){part(t,'pangaautomaadid',()=>streetAtms(t));yield} // B1909: after what has walls, before the cars and the street's things, which make room
    const beside=part(t,'naaberruutude majad',()=>nextDoor(t,mergeBlocks,dropped))||[];yield // B2009: so that no car or post stands in a house of the next tile
    join(t,beside);yield* steps(t,'parklad',carParks(t));apart(t) // B959, B1443
    yield
    if(t.yards){part(t,'tanklate õued',()=>yards(t));yield} // B1774
    if(t.painting?.stone)yield* steps(t,'sillutis',until(()=>painted(t)),{keep:true}) // B1276: what grows by the streets keeps off the stone
    yield* steps(t,'majanumbrid',houseSigns(t));delete t.numbered;yield // B1763: before the posts, which stand where no house says the names
    join(t,beside);yield* steps(t,'tänavad',roads(t,heightAt,stolen,fallen,walls,watched),{keep:true});apart(t)
    yield* steps(t,'fassaadid',t.faces.meshes(t.g),{keep:true});yield
    yield* steps(t,'vanalinna majad',t.old.meshes(t.g),{keep:true});delete t.faces;delete t.old;yield
    {const spots=t.keep.filter(k=>k[3]!=='car');part(t,'poesildid',()=>t.kits.signs.finish(t.g,spots));yield;yield* steps(t,'fassaadide detailid',t.kits.meshes(t.g,spots),{keep:true})} // B1964: a car at the kerb takes no door off the house behind it
    delete t.kits;yield
    if(stony(t.x-150,t.z-150)){yield* steps(t,'rannajoon',until(()=>painted(t)),{keep:true});yield* steps(t,'rannakivid',stoneBank(t,(x,z)=>terrain(t,x,z),distance))} // B2006
    yield* steps(t,'ühendamine',batching(t.g,100,(x,z)=>terrain(t,x,z)),{keep:true});yield // B1243: the things' grime is measured from the ground
    yield* steps(t,'maapinna värv',until(()=>painted(t)),{keep:true}) // B1728: the sea comes in here, before the tile is frozen
    freeze(t.g) // B1703: what is built does not move; its matrices are made once (freeze.js)
    clearOut(t.g) // B1837: and the holders the merging left empty are not walked each frame
    // B1836: behind the loading screen a tile no longer waits for its programs: they are started all the same, the
    // screen hides the frame that finishes them, and it draws a few frames underneath before it lifts (loading.js). The
    // tiles were built one after another, each waiting up to 2 s, so the screen stayed up twice as long as on 18.12.
    let ready=warm(t.g,t.dynamic);if(ready.next)ready=yield* ready;while(!rushing&&!ready())yield 'wait'
    // The change happens between two frames. What was built asks the tile itself from here on.
    passing.move(tile0,t,true)
    if(tile0.entryGroup)t.dynamic.add(tile0.entryGroup) // B1737: its doors stand until new ones are made (places.js)
    if(tile0.g){dispose(tile0.g);dispose(tile0.dynamic)}
    for(const key of Object.keys(t)){tile0[key]=t[key];delete t[key]}
    tile0.g.visible=tile0.dynamic.visible=true
    if(tile0.img&&!tile0.ground.map)paintGround(tile0) // its photo came while it was being built
    tile0.built=performance.now();walls.changed(tile0);walls.raise(tile0)
  }
  // The tile under construction. Work on it goes on for a few milliseconds a frame. Only a tile the player could
  // step into before it is there, and the first ones of a game, are not allowed to take long.
  let building=null
  function drop(){
    if(building?.next)for(const g of [building.next.g,building.next.dynamic])g&&dispose(g)
    building=null
  }
  const WAITS=30000
  let idle,sharing=false,rushing=false,settled=false,vx=0,vz=0,air=false
  // B1837: the ms a frame takes here and a tile's build has taken, for a build that keeps up with a drive (allowance()).
  let pace=16,frameAt=0,usual=600
  let others=8,builtFor=0 // B1982: the ms of a frame's work without the build, and what the build took in this frame
  const lacks=t=>byMarket(t)||byHills(t)&&!hillsReady() // B1984
  const rest=()=>building?Math.max(usual*.15,usual-building.ms):0
  let owed=false // B1982: this frame's share of the building is still to come (build())
  function construct(x,z,slack,cap){
    const at=performance.now()
    const all=[...tiles.values()],s=air?Math.min(AHEAD,sky.aim/Math.hypot(vx,vz)):AHEAD,missing=air?[]:all.filter(t=>!t.built&&!t.failed).map(t=>({t,eta:arrival(t,x,z,vx,vz)})).filter(q=>q.eta>0&&q.eta<=REACH).sort((a,b)=>a.eta-b.eta)
    // What there is to do until the first missing tile on the way stands: the one in hand, then that one.
    const eta=missing[0]?.eta??Infinity,left=rest()+(missing[0]&&missing[0].t!==building?.t?usual:0)
    const {next,drop:giveUp}=choose(all.filter(t=>t===building?.t||t.built&&!t.dirty||begun(t,lacks,at)),building?.t,x,z,x+vx*s,z+vz*s,air,{vx,vz,done:building?building.ms/usual:1,late:left>eta*400})
    if(giveUp){const {t}=building;drop();t.dirty=true;t.spared=true}
    if(!building&&next)building={t:next,work:null,ms:0}
    if(!building)return
    building.work??=assemble(building.t)
    // B1493: behind the loading screen the frame is the builder's, 40 ms of it.
    const start=performance.now(),{t}=building,built=all.filter(t=>t.built).length
    settled=built>=4||settled&&built>0 // B1735: else a game or a warp has just begun
    const budget=slack??allowance({cap,spare:spareIn(others),edge:arrival(t,x,z,vx,vz,8),under:!t.built&&standing(t,x,z,40),on:!t.built&&standing(t,x,z,8),pace,left,eta,soon:!t.built&&(air?Math.hypot(t.x-x,t.z-z)<sky.view:standing(t,x+vx*4,z+vz*4,40)),rushing,first:!settled,built,doors:sharing,air})
    try{
      for(let step=0;;step++){
        // B1979: what a part waits for (a model, the ground's paint) may never come: past WAITS ms of it the part fails where
        // it waits (tile-guard.js leaves it out) instead of holding this tile and all after it for good.
        if(!building.waiting)building.waited=0
        else if(step===0){building.waited+=Math.min(100,start-(building.at??start))}
        building.at=start
        begin()
        const {done:over,value}=building.waited>WAITS?(building.waited=0,building.work.throw(new Error('ootas üle '+WAITS/1000+' s'))):building.work.next()
        if(over){const took=building.t.buildMs=building.ms+performance.now()-start;usual+=(Math.min(6000,Math.max(100,took))-usual)*.4;building=null;return}
        // B1356: an urgent tile may finish geometry in one frame, but GPU
        // compilation needs the browser back. Never spin on an unready program.
        building.waiting=value==='wait'
        if(building.waiting||performance.now()-start>budget)break
      }
      building.ms+=performance.now()-start
    }catch(e){const {t}=building;t.failed=fault(t,'kogu ruut',e);drop()} // B1979: nobody waits for it at the loading screen (loading-rules.js)
  }
  const preview=previewTiles(),moving=velocity()
  let leadKept=null
  function load(i,j,initial){
    const key=[i,j].join(','),x=i*300,z=j*300
    const kicks=kickersAt(x,z)
    const t={x,z,initial,requested:performance.now(),ways:[],rails:[],trams:[],stops:[],platforms:[],fuel:[],pumps:[],labels:[],names:[],places:[],sea:[],ponds:[],details:[],schools:[],traffic:[],cars:[],walkers:[],animals:[],solids:[],rides:[],sources:{},pending:{},controller:new AbortController(),height(X,Z,y,heading){
      const h=footing(t,X,Z,y,heading)
      return onLinnahall(X,Z,y,heading,kicks?h+raised(kicks,X,Z):h,!!t.grid) // B1887: a snow kicker is ground too; B2001
    }}
    tiles.set(key,t);walls.raise(t)
    streamTile(t,i,j,oldTile(i,j),paintGround,preview.take(i,j))
    model.request(t,i,j,G.quality)
  }
  function current(x,z){return tiles.get(tileKey(Math.round(x/300),Math.round(z/300)))}
  const passing=passingCars(root,watched)
  // Traffic cars taken by a player, by id, so they stay gone across tile rebuilds.
  const stolen=new Set()
  // Walkers shot down, by id, with the time they get back on the streets.
  const fallen=new Map()
  // Burned pump islands, by id, with the time they are back in service.
  const burned=new Map()
  let clock=0,forgot=NaN
  const traffic=turns((t,e)=>fault(t,'liikleja',e)),about={walkers:[],cars:[]},here=[about];let boxes=[] // B1674
  const pumps=id=>[...tiles.values()].flatMap(t=>t.pumps).filter(q=>q.id===id)
  // Whether a trolley wire runs within r metres of a point.
  const wires=(x,z,r)=>(current(x,z)?.details||[]).some(([kind,a,b,u,v])=>kind==='wire'&&distance([[a,b],[u,v]],x,z)<r)
  // B1438: trains on the rail top, a bridge's too.
  const railAt=(x,z)=>{const t=current(x,z);return t?.grid?railHeight(t,x,z)??terrain(t,x,z):heightAt(x,z)}
  // B1545: trams on the deck their track rides, so none drives under a viaduct it should cross.
  const tramAt=(x,z,y)=>{const t=current(x,z);return t?tramHeight(t,x,z,y)||0:0}
  const transit=fleet(root,heightAt,wires,railAt,tramAt,()=>walls.ground)
  const movers=[]
  const own={root,tiles,current,transit,movers,about,build(ms){if(owed){owed=false;construct(playerX,playerZ,undefined,ms)}},get ground(){return walls.ground},seen:watched,rush(on){rushing=!!on},sharing(on){sharing=on;return !!building&&!building.waiting},water:(x,z,least)=>swims(current(x,z),x,z,least),waterAt:(x,z)=>waterLevel(current(x,z),x,z),height:lately,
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
      // B1701: asked hundreds of times at once (escape.js, rides.js); a way whose box is further off is not measured.
      const t=current(x,z)
      if(onYard(t?.yards,x,z))return true // B1774
      return (t?.ways||[]).some(w=>{const r=w.width/2+3.5;return distance(w.line,x,z,r)<r})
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
    // tilesOnly (B1982): main.js has the traffic's part in a hook of its own, for its turns.
    update(x,z,time,players=[],horn,tilesOnly=false){
      tide.value=time%4096
      const i=Math.round(x/300),j=Math.round(z/300)
      const initial=!tiles.size
      clock=time;playerX=x;playerZ=z
      if(!(Math.abs(time-forgot)<.5)){forgot=time;lately.forget()} // what may change the ground without a word: the season's ice
      if(camera?.isPerspectiveCamera){
        camera.updateMatrixWorld()
        view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      }
      passing.release()
      for(const [id,until] of burned)if(time>=until){burned.delete(id);for(const q of pumps(id))show(q,false)}
      // B1669: the tiles round a point ahead too (tile-ahead.js leadPoint), so they are built before one gets there.
      ;[vx,vz]=moving(x,z,performance.now())
      const now=performance.now();if(frameAt)pace+=(Math.min(250,now-frameAt)-pace)*.1
      if(G.worked>0)others+=(Math.max(0,Math.min(100,G.worked)-builtFor)-others)*.1
      builtFor=0
      frameAt=now
      // B1879: high up and fast a longer way ahead, and nothing behind. The camera's height: it is over the plane, the drone
      // and the debug flight alike.
      air=airborne(Math.hypot(vx,vz),(camera?.position.y??0)-heightAt(x,z),air)
      const ahead=leadPoint(x,z,vx,vz,air)
      // A lead kept a few seconds after a stop or a slow corner, so the tiles just built ahead are not thrown away.
      if(ahead)leadKept={i:Math.round(ahead[0]/300),j:Math.round(ahead[1]/300),until:performance.now()+5000}
      else if(leadKept&&performance.now()>leadKept.until)leadKept=null
      const li=leadKept?leadKept.i:i,lj=leadKept?leadKept.j:j
      const near=(t,a,b)=>Math.abs(t.x-300*a)<=300&&Math.abs(t.z-300*b)<=300
      for(const [key,t] of tiles){
        if(!near(t,i,j)&&!near(t,li,lj)||air&&passed(t,x,z,vx,vz,sky.gone)){
          passing.move(t,current(x,z))
          t.controller.abort();t.g&&dispose(t.g);t.dynamic&&dispose(t.dynamic);tiles.delete(key);walls.raise(t)
        }
      }
      for(const [a,b] of li===i&&lj===j?[[i,j]]:[[i,j],[li,lj]])for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        if(!current((u+a)*300,(v+b)*300)&&!(air&&passed({x:(u+a)*300,z:(v+b)*300},x,z,vx,vz,sky.behind)))load(u+a,v+b,initial)
      }
      preview.follow(x,z,performance.now())
      // Coalesce responses and work on one tile at a time, nearest first.
      // Evicted tiles have already left the map, so stale work is never run.
      if(G.halved&&settled)owed=true;else{const at=performance.now();construct(x,z);builtFor=performance.now()-at}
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
      if(!tilesOnly)own.drive(x,z,time,players,horn)
    },
    // The traffic, the walkers, the buses and the lights at `time`. halves: it is asked in every second picture (B1982).
    drive(x,z,time,players=[],horn,halves=false){
      walls.left=performance.now()<calm?4:1
      trafficObstacles(obstacles,carPool,players,here) // B1982: who was on the map after the last frame's moves, not all of the tiles' again
      // Buses and trams first, so traffic makes room for where they are this frame (B1001).
      transit.update(x,z,time)
      for(const v of transit.live)v.g.visible=!!v.rider||!!current(v.x,v.z)?.built // B1879: no bus before its street
      transit.block(obstacles)
      for(const f of movers)obstacles.push(...f()) // B1391: what features want the traffic to wait for
      boxes=transit.boxes()
      throngs(tiles.values(),time,x,z) // B1475: which street walkers are out now
      jams(tiles,time,x,z,obstacles,watched,boxes,here) // B1192: the red lights' stop lines, and which cars are out now; B1190: a siren's claim in boxes
      traffic.next(halves?pace*2:pace,about,halves,time);for(const t of tiles.values())traffic.run(t,time,x,z,obstacles,horn,boxes,players,about)
      if(!halves)obstacles.length=0
    },
    // B1982: the picture between two drive()s: what moves goes on as it went, and who is near steps by what they knew then.
    carry(x,z,time,players=[],horn){
      transit.carry(x,z,time)
      about.walkers.length=about.cars.length=0
      for(const t of tiles.values())traffic.carry(t,time,x,z,obstacles,horn,boxes,players,about)
    }}
  return own
}
