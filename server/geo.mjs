import {malls} from '../public/malls.js'
import {readFileSync,existsSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {inflateRawSync,gunzipSync,gzipSync} from 'node:zlib'
import {heights,houses} from './land.mjs'
import {useLod2Cache,closeLod2Cache} from './lod2.mjs'
import {patkuliGrades,patkuliGates} from './patkuli.mjs'
import {vabaduseGrades,vabadusePlaza,vabaduseStreets,vabaduseSquare,vabaduseStops} from './vabaduse.mjs'
import {viruGrades,viruStreets} from './viru-gate.mjs' // B2142
import {stairGrades,stairGround} from './stairs.mjs' // B2157
import {wallStreets} from './town-wall.mjs' // B2193
import {elevationCache} from './elevation.mjs'
import {areasAt} from './areas.mjs'
import {widen} from './widths.mjs'
import {noisy} from './noise.mjs'
import {parody} from './parody.mjs'
import {direct,traffic,bansAt,busRuns} from './oneway.mjs'
import {cycle} from './cycle.mjs'
import {light} from './lit.mjs'
import {throttle} from './log.mjs'
import {landcover,validCover} from './landcover.mjs'
import {plan} from './map-plan.mjs'
import {waterOf,validWater,ownWater,etakAround,gate} from './water.mjs'
import {approaches,bodiesOf,stillOf,flowOf,laid} from './water-level.mjs'
import {unpack as unpackLie,bodyAt,levelAt,flattened} from '../public/water-level-rules.js'
import {candidates,defaultTiles} from './rail-defaults.mjs'
import {underRails,roadDefaults} from './road-defaults.mjs'
import {platformTiles} from './platforms.mjs'
import {smoothTiles} from './road-smooth.mjs'
import {railBeds,unpack as unpackRails} from './rail-smooth.mjs'
import {highwayTiles,evenDecks,evenTops,unpack as unpackHighways} from './highway-profile.mjs' // B2263
import {bridgeLevels} from './bridge-levels.mjs'
import {farStreets,latest} from './far-streets.mjs'
import {newRuns,offTracks} from './driven-lines.mjs' // B2139
import {fuelYards} from './fuel-yards.mjs'
import {atms,atmsAt} from './atms.mjs' // B1909
import {banks,atmName} from '../public/bank-rules.js'
import {withAccess,accessLots,linked} from './ski-access.mjs'
import {withoutStations} from './ski-stations.mjs'
import {storeys,corners} from '../public/storeys.js'
import {kaarsildFix,parted} from './kaarsild.mjs'
import {surfaceClass} from '../public/road-surface.js'
import {decode} from './rural-tiles.mjs'
import {hideouts} from '../public/crew-rules.js'
import {offices as tookassaOffices} from '../public/tookassa-rules.js'
import {oldPlace as casinoPlace} from '../public/plugins/kasiino/front-rules.js'
import {parse as parseLandmarks,near as landmarksNear,replaces as landmarkReplaces} from '../public/landmark-rules.js'
import {churchesNear} from './churches.mjs'
import {crossingsAt} from './crossings.mjs'
import {signsAt,lay as layLimits} from './signs.mjs'
import {camerasAt} from './cameras.mjs' // B1695
import {curves} from './curves.mjs' // B2425
import {curve} from '../public/curve-rules.js'
import {thin} from '../public/lane-path.js'
import {spare,stretch} from './spare-road.mjs' // B2448
import {sections,apply as lay} from './road-sections.mjs' // B2448
import {settle,highwaysOf,kindsOf} from './settled.mjs' // B2264
import {greenTiles} from './green-bridges.mjs' // B2284
import {guessHouses} from './house-guess.mjs' // B2262

import {E,N,project,inverse} from '../public/projection.js'
import {route,nearest,lineOf} from '../public/transit.js'
import {isSpecial,lineAt} from '../public/special-tram.js' // B2014
import {nearStrips} from '../public/shore-rules.js'
export {E,N,project,inverse}
const seed=JSON.parse(readFileSync(new URL('./osm-tallinn.json',import.meta.url)))
const under=existsSync(new URL('./under.json.gz',import.meta.url))?JSON.parse(gunzipSync(readFileSync(new URL('./under.json.gz',import.meta.url)))):{} // B1751
import {seaAt,seas,drySide,noFords} from './shore.mjs' // B2198
// Ponds, lakes and river areas clipped to tiles (tools/fetch-water.mjs).
const water=JSON.parse(gunzipSync(readFileSync(new URL('./water.json.gz',import.meta.url)))).tiles
// B959, B1443: car parks and the places in them per tile (tools/pack-parking.mjs).
export const carParks={...JSON.parse(gunzipSync(readFileSync(new URL('./parking.json.gz',import.meta.url)))),...accessLots} // B1889: and the ski slopes'
// Mapped trees and filled parks and woods per tile as flat [dx,dz,...] from its centre (tools/fetch-greenery.mjs).
const greenery=JSON.parse(gunzipSync(readFileSync(new URL('./greenery.json.gz',import.meta.url)))).tiles
// B1549: the trees of small towns as the Land Board's nDSM sees them, [dx,dz,size,...] per tile, instead of the park
// fill above, and the heights of their bundled houses measured the same way (tools/fetch-canopy.mjs).
const canopy=JSON.parse(gunzipSync(readFileSync(new URL('./canopy.json.gz',import.meta.url))))
// B1012: the old town's houses with their real roofs (tools/pack-oldtown.mjs).
const oldTown=JSON.parse(gunzipSync(readFileSync(new URL('./oldtown.json.gz',import.meta.url)))).tiles
// B1444: storeys, roof shape, year built and wall material of the mapped houses per tile (tools/pack-housing.mjs).
const housing=JSON.parse(gunzipSync(readFileSync(new URL('./housing.json.gz',import.meta.url)))).tiles
// B1786, B1793: what the buildings that are no homes are, per tile (tools/pack-building-kinds.mjs).
// B1902: the shops, eating places and counters of the map, per tile, for the shop fronts of the houses (tools/pack-shop-fronts.mjs).
const shopFronts=JSON.parse(gunzipSync(readFileSync(new URL('./shop-fronts.json.gz',import.meta.url)))).tiles
const buildingKinds=JSON.parse(gunzipSync(readFileSync(new URL('./building-kinds.json.gz',import.meta.url)))).tiles
// Elevation grids around the ski slopes (tools/fetch-slopes.mjs), used when the WCS is out of reach.
const slopeGrids=JSON.parse(gunzipSync(readFileSync(new URL('./slopes.json.gz',import.meta.url)))).grids
export const venues=new Map()
const placeTiles=new Map()
for(const real of JSON.parse(gunzipSync(readFileSync(new URL('./places.json.gz',import.meta.url))))){
  if(real.id===casinoPlace)continue // B2084: the casino Kuldne Tamm is in that house now
  const place=parody(real,true)
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// B908: OSM platform length, station house and named POIs around each rail stop (tools/pack-stations.mjs).
const stationData=JSON.parse(gunzipSync(readFileSync(new URL('./stations.json.gz',import.meta.url))))
for(const real of stationData.places){
  const place=parody(real)
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// B1607: the shops, eateries and other places of a town centre from OSM (tools/pack-town-places.mjs), businesses
// under a made-up name.
for(const real of JSON.parse(gunzipSync(readFileSync(new URL('./town-places.json.gz',import.meta.url)))).places){
  const place=parody(real,'invent')
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// B1442: the shops of central Tallinn from OSM with made-up names and their doors on the street (tools/pack-shops.mjs).
// B2155: with them on the map's list of shops, the centres one can walk into (public/malls.js), each at its first door.
export const shopSource=JSON.parse(gunzipSync(readFileSync(new URL('./shops.json.gz',import.meta.url))))
for(const place of shopSource.shops){
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// B1698: the offices of the Töötukassa (public/tookassa-rules.js), each a place with a door, a room and an adviser.
for(const place of tookassaOffices){
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// B1740: the players' gangs' hideouts (public/crew-rules.js).
for(const place of hideouts){
  venues.set('place-'+place.id,place)
  const key=Math.round(place.x/300)+','+Math.round(place.z/300)
  if(!placeTiles.has(key))placeTiles.set(key,[])
  placeTiles.get(key).push(place)
}
// The map's list: [name, x, z] and a 1 for a shop or pharmacy, which the map (trip.js) lists under its shops.
const listed=q=>[q.name,Math.round(q.x),Math.round(q.z),...q.kind==='pood'||q.kind==='apteek'?[1]:[]]
// B1414: big buildings with a look of their own; a broken entry stops the server here, not a player's tile.
export const landmarkSource=JSON.parse(readFileSync(new URL('./landmarks.json',import.meta.url)))
export const landmarks=parseLandmarks(landmarkSource)
// B2004: the measured walls and roofs of those that have a model (tools/bake-landmark-shapes.mjs), sent with the tile that draws them.
const shapeFile=new URL('./landmark-shapes.json.gz',import.meta.url)
export const landmarkShapes=existsSync(shapeFile)?JSON.parse(gunzipSync(readFileSync(shapeFile))):{}
const stationTiles=new Map(Object.values(stationData.stations).map(s=>[s.tile,s]))
const stationBlocks=stationData.blocks||{}
// B1431: heights the bundled archive took from an OSM typo (tools/pack-stations.mjs, heightFixes).
const stationHeights=stationData.heights||{}
export function fixHeights(blocks=[],fixes){
  return blocks.map(b=>{
    const c=corners(b.line),f=fixes.find(([x,z])=>Math.abs(x-c[0])<1.5&&Math.abs(z-c[1])<1.5)
    return f?{...b,h:f[2]}:b
  })
}
const roads=seed.roads.map(r=>({line:r.line.map(project),width:7}))
// Bucket short runs by the cells their segments touch. Include a margin at
// seams. Clients clip each run to the terrain grid.
function bucket(cells,line,size=300,margin=2,wrap=run=>run){
  for(let k=0;k<line.length-1;k+=24){
    const run=line.slice(k,k+25),keys=new Set()
    for(let n=1;n<run.length;n++){
      const [x,z]=run[n-1],[u,v]=run[n]
      for(let i=Math.round((Math.min(x,u)-margin)/size);i<=Math.round((Math.max(x,u)+margin)/size);i++)
        for(let j=Math.round((Math.min(z,v)-margin)/size);j<=Math.round((Math.max(z,v)+margin)/size);j++)keys.add(i+','+j)
    }
    const value=wrap(run)
    for(const key of keys){
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(value)
    }
  }
}
// Petrol stations from OSM amenity=fuel, as [x,z,angle,islands,0,look] in every tile within reach of the
// forecourt, so footprints at a seam make way too. look carries the made-up chain, flags and the real
// canopy and shop outlines (B1405, tools/pack-fuel.mjs).
const pumps=new Map(),rad=deg=>Math.round(-deg*Math.PI/.18)/1000
export const fuelStations=JSON.parse(readFileSync(new URL('./fuel.json',import.meta.url))).stations.map(([lon,lat,deg,islands,chain,flags,canopy,shop])=>{
  const [x,z]=project([lon,lat])
  return [Math.round(x*10)/10,Math.round(z*10)/10,rad(deg),islands,0,{chain:chain||'',flags:flags||0,canopy:canopy||null,
    shop:shop?{x:Math.round((x+shop[0])*10)/10,z:Math.round((z+shop[1])*10)/10,l:shop[2],w:shop[3],a:rad(shop[4])}:null}]
})
for(const row of fuelStations){
  const [x,z]=row,r=Math.max(40,...row[5].shop?[Math.hypot(row[5].shop.x-x,row[5].shop.z-z)+row[5].shop.l/2]:[]),keys=new Set()
  for(const dx of [-r,r])for(const dz of [-r,r])keys.add(Math.round((x+dx)/300)+','+Math.round((z+dz)/300))
  for(const key of keys){
    if(!pumps.has(key))pumps.set(key,[])
    pumps.get(key).push(row)
  }
}
// Measured road and rail heights at crossings the elevation model gets wrong (server/grades.json), as game
// [x,z,H] lines in every tile within reach of their corridor and the ground they cut or raise.
export function gradeTiles(fixes,size=300,margin=30){
  const tiles=new Map(),xz=([e,n])=>[+(e-E).toFixed(1),+(N-n).toFixed(1)]
  const put=(keys,value)=>{for(const key of keys){if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(value)}}
  for(const {id,patch:p} of fixes)if(p){ // B1890: a patch of measured ground, by its north-west corner
    const [x,z]=xz(p.nw),keys=[]
    for(let i=Math.round(x/size);i<=Math.round((x+p.step*(p.cols-1))/size);i++)for(let j=Math.round(z/size);j<=Math.round((z+p.step*(p.rows-1))/size);j++)keys.push(i+','+j)
    put(keys,{kind:'patch',id,x,z,step:p.step,cols:p.cols,rows:p.rows,edge:p.edge,h:p.h})
  }
  for(const fix of fixes)for(const g of fix.lines){
    const line=g.line.map(p=>[...xz(p),p[2]]),value={...g,id:fix.id,line,bridge:g.bridge?.map(xz)||null},keys=new Set(),r=g.width/2+margin
    for(const [x,z] of line)for(let i=Math.round((x-r)/size);i<=Math.round((x+r)/size);i++)
      for(let j=Math.round((z-r)/size);j<=Math.round((z+r)/size);j++)keys.add(i+','+j)
    put(keys,value)
  }
  return tiles
}
// B1606: and the decks of the bridges over water past Tallinn (tools/fetch-bridge-decks.mjs).
export const bridgeDecks=JSON.parse(readFileSync(new URL('./bridge-decks.json',import.meta.url))).fixes
// B1927: and the banks of the road bridges the elevation model lays under their water (tools/bridge-banks.mjs).
const bridgeBanks=JSON.parse(readFileSync(new URL('./bridge-banks.json',import.meta.url))).fixes
// B2074: and the ground that is cut for the luxury homes (dev/house-ground.mjs).
const houseGround=JSON.parse(readFileSync(new URL('./house-ground.json',import.meta.url))).fixes
const grades=gradeTiles([...evenDecks(JSON.parse(readFileSync(new URL('./grades.json',import.meta.url))).fixes),...evenDecks(bridgeDecks,50,true).map(kaarsildFix),...bridgeBanks,...houseGround])
// B2284: the green bridges (tools/green-bridges.mjs): earth over a highway's tunnels, a deck across them that the forest track rides.
const greenDecks=greenTiles(JSON.parse(readFileSync(new URL('./green-bridges.json',import.meta.url))).bridges)
const tracks=new Map(),rails=JSON.parse(gunzipSync(readFileSync(new URL('./rails.json.gz',import.meta.url))))
// A tagged way is {line,bridge,tunnel,layer,under}. Rail tunnels stay out of the game, as before B1415.
for(const way of rails)if(way.tunnel!=='yes')bucket(tracks,(way.line||way).map(project))
// B1415: default decks over the roads under OSM rail bridges that grades.json does not measure.
const measured=[...new Set([...grades.values()].flat())].filter(g=>g.kind==='rail')
export const railDefaults=candidates(rails,measured,project)
const viaducts=JSON.parse(gunzipSync(readFileSync(new URL('./viaducts.json.gz',import.meta.url))))
const defaultsAt=defaultTiles(railDefaults,(i,j)=>data('terrain',i,j).catch(()=>null),300,30,async(c,ground)=>{ // B2060: with the streets under them
  const [i,j]=c.under[0].slice(0,2).map(v=>Math.round(v/300)),seen=new Map()
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const w of await roadWays(u,v))seen.set(w.line.length+'|'+w.line[0]+'|'+w.line.at(-1),w)
  return underRails(c.bridge,[...seen.values()],ground,viaducts.streets)
})
// B1425: default decks, ramps and cuts at OSM road bridges over roads and rails that grades.json does not measure.
export const tracksAt=(i,j)=>tracks.get(i+','+j)||[],measuredLines=[...new Set([...grades.values()].flat())].filter(g=>g.line&&!g.aside)
// B958: with the tiles' water, so a 4 m way under a bridge counts only where the bridge crosses no river.
const pondsAt=async(i,j)=>ownWater(i,j,index,water)?water[i+','+j]||[]:(await data('water',i,j).catch(()=>null))?.ponds??null
// B1927: drawn: the width the page gives a street (laidWays()), where that is more: its deck and its ramps are that wide.
const deckWays=async(i,j)=>{
  const ways=await roadWays(i,j)
  if(!ways.length)return ways
  const laid=await laidWays(i,j)
  return ways.map((w,k)=>w.width>=4&&laid[k].width>w.width?{...w,drawn:laid[k].width}:w)
}
// B2097: as high as the surface model has them, and the streets by them as low as the laser ground (tools/pack-viaducts.mjs).
const bridgesAt=roadDefaults({...viaducts,tops:evenTops(viaducts.tops),ways:deckWays,rails:tracksAt,grid:(i,j)=>data('terrain',i,j).catch(()=>null),measured:measuredLines,water:pondsAt})
// The grade lines of a tile before the smoothed road profiles (tools/smooth-roads.mjs fits those around them).
export const gradedAt=async(i,j)=>[...await roadCurves.bend(grades.get(i+','+j)||[],i,j),...await defaultsAt(i,j),...await bridgesAt(i,j),...patkuliGrades(i,j),...vabaduseGrades(i,j),...viruGrades(i,j),...stairGrades(i,j)]
// B1813: the railway platforms and the even ground and tracks beside them (server/platforms.mjs).
const platformsAt=platformTiles({grid:(i,j)=>data('terrain',i,j).catch(()=>null),rails:tracksAt,ways:(i,j)=>roadWays(i,j),graded:async(i,j)=>[...railBed.get(i+','+j)||[],...await gradedAt(i,j)],
  blocks:async(i,j)=>{const entry=archived(i,j);return [...entry?(await cityTile(...entry)).blocks||[]:[],...stationBlocks[i+','+j]||[]]},mapped:name=>stationData.stations[name]})
// B1505: smooth profiles along the out-of-town car roads the elevation model lays in steps, worked out once
// (tools/smooth-roads.mjs), so a tile only looks them up.
const smoothed=smoothTiles(JSON.parse(gunzipSync(readFileSync(new URL('./road-smooth.json.gz',import.meta.url)))))
// B2261: the smooth profile of every railway track, worked out once (tools/smooth-rails.mjs).
const railBed=railBeds(unpackRails(JSON.parse(gunzipSync(readFileSync(new URL('./rail-smooth.json.gz',import.meta.url))))))
export const bedsAt=(i,j)=>railBed.get(i+','+j)||[]
// B2263: and of every main and secondary highway (tools/smooth-highways.mjs).
const highwayFile=new URL('./highways.json.gz',import.meta.url)
// B2448: as wide as the roads on them (tools/pack-road-sections.mjs).
const widthFile=new URL('./highway-widths.json.gz',import.meta.url)
const highway=highwayTiles(existsSync(highwayFile)?broad(unpackHighways(JSON.parse(gunzipSync(readFileSync(highwayFile)))),existsSync(widthFile)?JSON.parse(gunzipSync(readFileSync(widthFile))):[]):[])
function broad(rows,widths){if(widths.length===rows.length)rows.forEach((r,k)=>{r.width=Math.max(r.width,widths[k]/10)});return rows}
// All the measured lines of a tile, as it goes out.
// B2425: those laid on the map's streets bend with them (curves.mjs).
const linesAt=async(i,j)=>[...greenDecks.get(i+','+j)||[],...railBed.get(i+','+j)||[],...await gradedAt(i,j),...await roadCurves.bend([...smoothed.get(i+','+j)||[],...highway.get(i+','+j)||[]],i,j),...(await platformsAt(i,j)).yards]
// The same lines of a tile as they lie on the map (was) and as they go out (now), for the tests.
export const roadHeights=async(i,j)=>{const was=[...smoothed.get(i+','+j)||[],...highway.get(i+','+j)||[]];return {was,now:await roadCurves.bend(was,i,j)}}
// B1890: the heights of the bridges one tile alone gets wrong (server/bridge-levels.mjs).
// B1906: with the paths as wide as the page draws them (cycle()): a ramp made for 2 m lay half as wide as its cycle path.
const drawnWays=async(i,j)=>{const ways=(await roadWays(i,j)).map(w=>({...w}));cycle(ways.filter(w=>w.width<=3));return ways}
const levelOf=bridgeLevels({ways:drawnWays,grid:(i,j)=>data('terrain',i,j).catch(()=>null),grades:linesAt,water:pondsAt,surface:surfaceAt})
// B1743: the water's surface in a tile as (x,z) → metres above sea or null, B1901 with the ground round it (bed); null
// where no water with a level is, undefined when that takes too long.
async function surfaceAt(i,j){
  const v=await soon(data('water',i,j),1500)
  if(!v?.wet)return process.env.OFFLINE||v&&!v.late?null:undefined
  const {wet,bed}=unpackLie(v)
  return Object.assign((x,z)=>{const b=bodyAt(wet,i*300,j*300,x,z);return b<0?null:levelAt(v.levels[b],i*300,j*300,x,z)},{bed})
}
// Bus, trolleybus and tram routes go to the client whole. Tram tracks and stops go out with their tiles.
// B2175: tram lines and tracks come in tenths of a metre: summed up without the crumbs of binary fractions, so equal points stay equal.
const cm=v=>Math.round(v*100)/100,unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x=cm(x+flat[i]),z=cm(z+flat[i+1])]);return line}
const network=JSON.parse(gunzipSync(readFileSync(new URL('./transit.json.gz',import.meta.url))))
// B1035: each city line's minute and waits at its stops, planned so no two vehicles meet (tools/plan-transit.mjs).
const planned=JSON.parse(readFileSync(new URL('./transit-plan.json',import.meta.url))).lines
network.routes=network.routes.map(x=>{const o=planned[x[0]+'|'+x[1]+'|'+x[2]];return o&&!x[5]&&o.waits.length===x[4].length?[...x.slice(0,5),o]:x})
// B1039: the Kiirtigu coach Tallinn–Tartu (tools/build-coach.mjs) rides after the city lines.
const coach=JSON.parse(readFileSync(new URL('./coach.json',import.meta.url)))
network.routes.push(...coach.routes);network.stops.push(...coach.stops)
// B1438: the Vikerrong trains between the stations (tools/build-trains.mjs), after the coaches so their ids stay.
network.routes.push(...JSON.parse(readFileSync(new URL('./trains.json',import.meta.url))).routes)
// B1889: the local ski bus (tools/build-ski-bus.mjs), last for the same reason.
const skiBus=JSON.parse(readFileSync(new URL('./ski-bus.json',import.meta.url)))
network.routes.push(...skiBus.routes);network.stops.push(...skiBus.stops)
const trams=new Map(),platforms=new Map()
for(const flat of network.tracks)bucket(trams,unpack(flat))
// B2139: the lines the timetable's trams and trains drive, for the places where they leave the mapped tracks (the city's own
// shapes run up to some metres beside them), and the tracks just past a tile's edge, where the lights of its junctions may stand:
// what stands by the street keeps off these too (public/track-way.js).
const RIM=30
const driving={trams:new Map(),rails:new Map()}
for(const [k,own] of [['trams',m=>m===4],['rails',m=>m===16||m===32]])for(const line of newRuns(network.routes.filter(r=>own(r[0])).map(r=>unpack(r[3]))))bucket(driving[k],line,300,RIM)
export const tramsAt=(i,j)=>trams.get(i+','+j)||[]
export const drivenAt=latest(600,async(i,j)=>{
  const out={},near=(l,r=150+RIM)=>l.some(([x,z],n)=>n&&Math.min(x,l[n-1][0])<i*300+r&&Math.max(x,l[n-1][0])>i*300-r&&Math.min(z,l[n-1][1])<j*300+r&&Math.max(z,l[n-1][1])>j*300-r)
  for(const [k,at] of [['trams',tramsAt],['rails',tracksAt]]){
    const own=at(i,j),past=new Set();for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const l of at(i+u,j+v))if(!own.includes(l)&&near(l))past.add(l)
    const lines=[...past,...offTracks(driving[k].get(i+','+j)||[],[...own,...past])];if(lines.length)out[k]=lines
  }
  return out.trams||out.rails?out:null
})
for(const stop of network.stops){
  const key=Math.round(stop[0]/300)+','+Math.round(stop[1]/300)
  if(!platforms.has(key))platforms.set(key,[])
  platforms.get(key).push(stop)
}
// B1362: each line by its index, for the cabin a standing rider is clamped to (state.mjs standOf).
export const transitLines=network.routes.map((r,index)=>({mode:r[0],ref:r[1],index}))
// B1369: whether (x,z) lies within reach of line i, where its rider may step off; unpacked on first use.
const lineCache=new Map()
// B2014: a tram outside the timetable (public/special-tram.js), cut from its line of the timetable.
let bases=null
export const specialLine=i=>lineAt(bases??=network.routes.filter(r=>r[0]===4).map(route),i)
// B2238: line i as the pages have it (transit.js lines), of the road or a tram's; null for the trains.
const driven=new Map()
export function drivenLine(i){
  const raw=network.routes[i];if(!raw||![1,2,4,8].includes(raw[0]))return null
  if(!driven.has(i))driven.set(i,lineOf(raw,i))
  return driven.get(i)
}
export function nearLine(i,x,z,reach){
  if(isSpecial(i)){const r=specialLine(i);return !!r&&nearest(r,x,z).off<=reach} // B2014
  const raw=network.routes[i]
  if(!raw)return false
  if(!lineCache.has(i))lineCache.set(i,route(raw))
  return nearest(lineCache.get(i),x,z).off<=reach
}
// B1418: where buses and trolleybuses keep to a bus lane, by route index.
const busLanes={}
network.routes.forEach((x,i)=>{if(x[0]===1||x[0]===2){const runs=busRuns(unpack(x[3]));if(runs.length)busLanes[i]=runs}})
export const transit=gzipSync(JSON.stringify({date:network.date,stops:network.stops,routes:network.routes,busLanes}))
// Main roads, towns and outline of the whole country for the map (tools/pack-country.mjs), with the named places.
const {query,...nation}=JSON.parse(gunzipSync(readFileSync(new URL('./country.json.gz',import.meta.url))))
export const country=gzipSync(JSON.stringify({...nation,roads:linked(nation.roads,skiBus.routes.filter((r,k)=>k%2===0).map(r=>unpack(r[3]))),places:[...[...venues.values()].map(listed),...malls.map(m=>[m.name,...m.doors[0].near.map(Math.round),1])],
  atms:atms.map(q=>[Math.round(q.x),Math.round(q.z),banks.findIndex(b=>b.id===q.bank)])})) // B1909: the big map's cash machines
// Rural fallback when there is no detailed tile. Index short stretches of
// the national map in 3 km cells. Keep ferries out of the street network.
const highways=new Map()
for(const road of nation.roads){
  if(road[0]===4)continue
  bucket(highways,unpack(road.slice(4)),3000,160,line=>({line,width:7,oneway:!!road[1]}))
}
const highwayAt=highwaysOf(nation.roads) // B2264
// The stretches of a national road in and just past the tile at (x,z) that no mapped way lies along within 12 m, each SPARE metres or longer.
// B2448: it was the whole line, kilometres of it, wherever most of it inside one tile had no street of that tile beside it: so in a tile that
// the road only brushes, for its street lies in the next one. ways: of the tiles round it as well.
const SPARE=60
export const uncovered=(way,ways,x,z)=>spare(way.line,ways,{off:12,along:0,least:SPARE,inside:(a,b)=>Math.abs(a-x)<170&&Math.abs(b-z)<170,beyond:true}).filter(([a,b])=>b-a>=SPARE).map(([a,b])=>stretch(way,a,b))
// B1460: the taxi's address search (public/address-search.js), loaded at the first search: towns, the
// street index of tools/pack-street-index.mjs, and the named places.
let streetIndex=null
export function streetSearch(){
  streetIndex??={towns:nation.towns,streets:JSON.parse(gunzipSync(readFileSync(new URL('./street-index.json.gz',import.meta.url)))).streets,
    places:[...[...venues.values()].map(q=>[q.name,Math.round(q.x),Math.round(q.z)]),...atms.map(q=>[atmName(q.bank),Math.round(q.x),Math.round(q.z)])]}
  return streetIndex
}
// Only the index stays in memory. Inflate one 300 m tile on demand.
const {index}=JSON.parse(readFileSync(new URL('./cities.json',import.meta.url)))
const cities=await open(new URL('./cities.bin',import.meta.url))
const {index:beltIndex}=JSON.parse(readFileSync(new URL('./belt.json',import.meta.url)))
const belt=await open(new URL('./belt.bin',import.meta.url))
const vergeIndex=JSON.parse(readFileSync(new URL('./verges.json',import.meta.url)))
const verges=await open(new URL('./verges.bin',import.meta.url))
const addressIndex=JSON.parse(readFileSync(new URL('./addresses.json',import.meta.url)))
const addresses=await open(new URL('./addresses.bin',import.meta.url))
async function readAt(file,offset,size){
  const buffer=Buffer.alloc(size)
  let pos=0
  while(pos<size){
    const {bytesRead}=await file.read(buffer,pos,size-pos,offset+pos)
    if(!bytesRead)throw Error('Incomplete city tile')
    pos+=bytesRead
  }
  return buffer
}
// B1400: the rest of Estonia (tools/pack-cities.mjs --rural), ~258k tiles. Its index (i,j,size from the head of
// the file) lives in typed arrays sorted by key, a few MB, and each tile is read and inflated when asked for.
const {names:ruralNames}=JSON.parse(readFileSync(new URL('./rural.json',import.meta.url)))
const rural=await open(new URL('./rural.bin',import.meta.url))
const ruralKey=(i,j)=>(i+2048)*4096+j+2048
const ruralIndex=await (async()=>{
  const n=(await readAt(rural,0,4)).readUInt32LE(0),head=await readAt(rural,4,n*8)
  const keys=new Int32Array(n),at=new Float64Array(n),size=new Uint32Array(n),order=new Uint32Array(n).map((_,k)=>k)
  let offset=4+n*8
  for(let k=0;k<n;k++){keys[k]=ruralKey(head.readInt16LE(k*8),head.readInt16LE(k*8+2));size[k]=head.readUInt32LE(k*8+4);at[k]=offset;offset+=size[k]}
  order.sort((a,b)=>keys[a]-keys[b])
  return {keys:keys.map((_,k)=>keys[order[k]]),at:at.map((_,k)=>at[order[k]]),size:size.map((_,k)=>size[order[k]])}
})()
function ruralAt(i,j){
  const {keys,at,size}=ruralIndex,key=ruralKey(i,j)
  let lo=0,hi=keys.length-1
  while(lo<=hi){const m=(lo+hi)>>1;if(keys[m]===key)return [at[m],size[m]];if(keys[m]<key)lo=m+1;else hi=m-1}
  return null
}
// Where a tile lies: a single archive in the overlap, halfway through the 10–11 km band. A rural tile at the
// ragged edge of the city or belt archive is there because it holds more (tools/pack-cities.mjs), so it wins.
function archived(i,j){
  const r=ruralAt(i,j)
  if(r)return [r,rural,i,j]
  const key=i+','+j,extra=beltIndex[key]&&(!index[key]||Math.hypot(i,j)*300>=10500)
  return extra?[beltIndex[key],belt,i,j]:index[key]&&[index[key],cities,i,j]
}
// B2004: the houses mapped as multipolygons (tools/fetch-building-relations.mjs), which no archive holds.
const relationFile=new URL('./building-relations.json.gz',import.meta.url)
const relationHouses=existsSync(relationFile)?JSON.parse(gunzipSync(readFileSync(relationFile))).tiles:{}
// The houses an archive itself holds in a tile (tools/fetch-building-relations.mjs).
export async function archiveBlocks(i,j){
  const entry=archived(i,j),own=entry&&(await cityTile(...entry)).blocks||[],more=relationHouses[i+','+j]
  return more?own.filter(b=>!more.includes(b)):own
}
async function cityTile([offset,size],file=cities,i,j){
  const tile=JSON.parse(inflateRawSync(await readAt(file,offset,size)))
  const out=file===rural?decode(i,j,tile,ruralNames):tile
  if(i!==undefined){
    // B1751: the mapped passages the archives do not record (under), and which roads are not at street level (off; tools/pack-under.mjs).
    const marks=under[i+','+j]
    if(marks)for(const w of out.ways||[]){const code=marks[w.line[0]+';'+w.line.at(-1)];if(code)w[code===2?'off':'under']=true}
  }
  if(i!==undefined)out.ways=noFords(i,j,out.ways) // B2198
  out.ways=parted(out.ways) // B1782: Kaarsild's two walkways
  if(i!==undefined)out.ways=withAccess(i,j,out.ways) // B1889: the access roads of the ski slopes
  if(relationHouses[i+','+j])out.blocks=[...out.blocks||[],...relationHouses[i+','+j]] // B2004
  if(i!==undefined)out.blocks=withoutStations(i,j,out.blocks) // B1888: the map's lift houses, where the game's stations stand
  return out
}
// Debug tools (dev/debug-server.mjs): every archived street tile once, for the bridge and road lists.
export async function* archiveTiles(rest=[]){
  for(const key of new Set([...Object.keys(index),...Object.keys(beltIndex),...rest])){
    const [i,j]=key.split(',').map(Number),entry=archived(i,j)
    if(entry)yield [i,j,await cityTile(...entry)]
  }
}
// B1751: the keys of the country archive's tiles, for archiveTiles(rest).
export const ruralTiles=()=>Array.from(ruralIndex.keys,k=>(Math.floor(k/4096)-2048)+','+(k%4096-2048))
// B1425: the archived ways of a tile, each cut at the tile's edge as packed, or [] (road-defaults.mjs).
export async function archiveWays(i,j){
  const entry=archived(i,j)
  return entry?(await cityTile(...entry)).ways:[]
}
// B2425: and the same ways as they are drawn: the roads smooth curves through their nodes, not straight pieces with corners (curves.mjs).
// For reading only, as all of these are kept.
const roadCurves=curves(latest(600,archiveWays),latest,{houses:async(i,j)=>[...(await archiveBlocks(i,j)).filter(b=>b.h>0&&b.line.length>3).map(b=>b.line),...stairGround(i,j)]})
export const roadWays=roadCurves.drawn
// B2448: a tile's streets as they go out, on the map's own lines: for the count over all of Estonia (dev/road-census.mjs).
export const mapWays=async(i,j,own)=>waysOf(i,j,own??await archiveWays(i,j),undefined,await around(i,j))
// B2012: the bundled water of a tile, for the ways of the missions' characters (mind-ground.mjs): the sea's strips
// [x0,x1 from the tile's middle, z0,z1 in the world] and the ponds' rings.
export const bundledWater=(i,j)=>({sea:seaAt(i,j),ponds:water[i+','+j]||[]})
// Which bundled dataset a /tile comes from (debug inspector).
export function tileOrigin(i,j){
  const e=archived(i,j)
  return e?(e[1]===rural?'rural.bin (OSM Geofabrik, kogu Eesti)':e[1]===belt?'belt.bin (OSM, 10–11 km vöönd)':'cities.bin (OSM Geofabrik)'):'country.json.gz (riigiteed, varuvariant)'
}
const cache=new Map()
let elevation,cover,wet,bodies,levels
const wetCache=path=>elevationCache(path,{table:'water_v1',valid:validWater,what:'water'})
// B1743: the bodies of water round a tile with their levels, and each body's level by its number in ETAK. In tables of
// their own, so the rows of water_v1 from before stay good.
const bodyCache=path=>elevationCache(path,{table:'water_bodies_v1',valid:Array.isArray,what:'water bodies'})
const levelCache=path=>elevationCache(path,{table:'water_level_v1',valid:v=>Array.isArray(v)&&(v.length<2||v.every(Array.isArray)),what:'water level'})
export function useElevationCache(path,{keep}={}){elevation=elevationCache(path,{keep});useLod2Cache(path);cover=elevationCache(path,{table:'cover_v1',valid:validCover,what:'land cover'});wet=wetCache(path);bodies=bodyCache(path);levels=levelCache(path)}
export function closeCaches(){elevation?.close();closeLod2Cache();cover?.close();wet?.close();bodies?.close();levels?.close()} // B1374: on shutdown
function once(key,fn){
  if(!cache.has(key)){
    if(cache.size>160)cache.delete(cache.keys().next().value)
    const result=Promise.resolve().then(fn).catch(()=>null)
    cache.set(key,result)
    result.then(v=>{if(!v)setTimeout(()=>cache.delete(key),60000).unref()})
  }
  return cache.get(key)
}
export async function get(url,timeout=9000){
  if(process.env.OFFLINE)throw Error('offline')
  const response=await fetch(url,{headers:{'User-Agent':'SuurTouksivargus/1.0 Tallinn map game'},signal:AbortSignal.timeout(timeout)})
  if(!response.ok)throw Error('upstream '+response.status)
  return response
}
const no=v=>!v||v==='no'
// B1412: a parking aisle on level 2 is on the roof (Rocca al Mare), not a street through the house.
export const passage=t=>!no(t.tunnel)||!no(t.covered)||!no(t.indoor)||+t.layer<0||+t.level>0||t.location==='underground'
// B1751: whether a road lies under or over the ground (a tunnel, a car park's floor or roof) and not on it: it is no
// street that runs under a house. A building passage is at street level whatever its layer says.
export const offGround=t=>t.tunnel!=='building_passage'&&(!!+t.layer||!!+t.level||/^(underground|indoor|roof)/.test(t.location||'')||!no(t.indoor))
// A car park's roof (layer 1, no bridge): the house under it stays, too.
const offRoof=t=>offGround(t)&&no(t.bridge)
// B1399: overpass-api.de refuses some hosts, so try mirrors in order; the last one that answered goes first.
// kumi.systems is a name for private.coffee's server, so the third is a separate one (openstreetmap.fr).
export const overpassHosts=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.openstreetmap.fr/api/interpreter']
let lastGood=0
const quietOverpass=throttle(60000)
export async function overpass(q,tile,timeout=20000){
  const order=[lastGood,...overpassHosts.keys()].filter((k,n,a)=>a.indexOf(k)===n),failed=[]
  for(const k of order){
    try{
      const text=await (await get(overpassHosts[k]+'?data='+encodeURIComponent(q),timeout)).text()
      // A broken mirror answers 200 with an XML page whose <strong>Error</strong> line says why.
      let json;try{json=JSON.parse(text)}catch{throw Error(text.match(/Error<\/strong>:\s*([^<]*)/)?.[1].trim()||'not json')}
      // A 200 with a remark and no elements is Overpass giving up (timeout, load), not an empty village.
      if(!Array.isArray(json?.elements)||json.remark&&!json.elements.length)throw Error(json?.remark||'no elements')
      if(failed.length)quietOverpass.hit('warn','overpass-fallback',{tile,endpoint:new URL(overpassHosts[k]).host,failed},'fallback '+failed.map(f=>f.endpoint))
      lastGood=k
      return json
    }catch(e){
      if(e?.message==='offline')throw e
      failed.push({endpoint:new URL(overpassHosts[k]).host,reason:String(e?.cause?.code||e?.name==='TimeoutError'&&'timeout'||e?.message||e).slice(0,120)})
    }
  }
  // One line for the whole miss, at most once a minute: a dead mirror must not flood the log.
  quietOverpass.hit('warn','overpass-failed',{tile,failed})
  return null
}
let queue=Promise.resolve(),pending=0
function streets(i,j){
  const X=i*900,Z=j*900
  return once('osm'+[i,j],()=>{
    if(pending>=5)return null
    pending++
    queue=queue.catch(()=>{}).then(async()=>{
      const corners=[-480,480].flatMap(x=>[-480,480].map(z=>inverse(X+x,Z+z)))
      const lon=corners.map(p=>p[0]),lat=corners.map(p=>p[1])
      const box=[Math.min(...lat),Math.min(...lon),Math.max(...lat),Math.max(...lon)].join(',')
      const q='[out:json][timeout:18];(way[highway]('+box+');way[building]('+box+'););out geom;'
      const json=await overpass(q,i+','+j)
      if(!json)return null
      const ways=[],blocks=[]
      for(const {tags,geometry} of json.elements){
        if(!geometry?.length||!tags)continue
        const line=geometry.map(p=>project([p.lon,p.lat])),{oneway,lanes}=traffic(tags)
        if(oneway<0)line.reverse()
        // B951: a passage, tunnel or covered way may run under a house; any other street makes it give way.
        // B1411: surface only when it is not asphalt, as in the archives (tools/pack-cities.mjs).
        const surface=tags.highway&&surfaceClass(tags)
        if(tags.highway)ways.push({line,oneway:!!oneway,lanes,name:tags.name,bridge:!!tags.bridge&&tags.bridge!=='no',passage:passage(tags)||offRoof(tags),...(offGround(tags)&&!tags.bridge)&&{off:true},width:/foot|path|cycle|steps|pedestrian/.test(tags.highway)?2:/^(service|living_street|track)$/.test(tags.highway)?4:tags.highway==='residential'?5.5:7,...surface!=='asphalt'&&{surface}})
        else blocks.push({line,h:storeys(tags,10)})
      }
      return {ways:widen(ways),blocks}
    })
    return queue.finally(()=>{pending--})
  })
}
// Whether a line comes into the tile around x,z.
const within=(x,z)=>({line,width})=>line.some(([u,v],k)=>{
  const [s,t]=line[k+1]||[u,v],r=width?152+width/2:150
  return Math.max(u,s)>=x-r&&Math.min(u,s)<=x+r&&Math.max(v,t)>=z-r&&Math.min(v,t)<=z+r
})
// The streets of one tile: the archived ones (mapped), else those of the first bundled map.
// around: the archived ways of the tiles round it, where a national road comes near.
const passing=(i,j)=>(highways.get(Math.round(i/10)+','+Math.round(j/10))||[]).filter(within(i*300,j*300))
async function around(i,j){
  if(!passing(i,j).length)return []
  return (await Promise.all([-1,0,1].flatMap(u=>[-1,0,1].map(v=>u||v?archiveWays(i+u,j+v):[])))).flat()
}
function waysOf(i,j,mapped,bent=[],beside=[]){
  const x=i*300,z=j*300,near=within(x,z),ways=mapped??roads.filter(near).map(r=>({...r}))
  // B1039: the national roads fill an empty tile, and where the archives stop short (the edge of
  // the belt past Jüri on Tallinn–Tartu mnt) the stretches no mapped street runs along.
  const all=[...ways,...beside],free=passing(i,j).flatMap(w=>uncovered(w,all,x,z))
  const from=ways.map(w=>w.line[0]),whole=mapped?.length?sections(i,j,ways):null // B2448: as wide as the whole road is, asked before anything is changed
  if(ways.length)lay(light(cycle(direct(widen(ways)))),whole) // B1447, B1736
  // B2425: bent once the map's own tables have found them where they are mapped; direct() may have turned one round.
  bent.forEach((c,k)=>{if(c)ways[k].line=ways[k].line[0]===from[k]?c.line.map(p=>p.slice()):c.line.map(p=>p.slice()).reverse()})
  return settle(layLimits(noisy([...ways,...free.map(w=>({...w,line:curve(w.line,{fixed:()=>true}).line.slice()}))])),highwayAt) // B1445, B977: the mapped limits and parking bans; B2264: town or country
}
// B1939: worked out once for all that ask (the tile, the traffic past it, the decks, the water's shores and the petrol
// stations): it was half of a tile's time. The archived ways come first, in their order. For reading only; ownWays() gives
// copies that may be changed.
const laidWays=latest(600,async(i,j)=>{
  const entry=archived(i,j)
  return waysOf(i,j,entry?(await cityTile(...entry)).ways:undefined,entry?await roadCurves.at(i,j):undefined,await around(i,j))
})
const ownWays=async(i,j)=>(await laidWays(i,j)).map(w=>({...w,line:w.line.map(p=>p.slice())}))
const farther=farStreets(laidWays)
const had=(kept,key)=>kept.get(key,()=>null).catch(()=>null)
const plan10=latest(80,async(i,j)=>[Date.now(),gzipSync(JSON.stringify(await plan(i,j,{
  tile:async(u,v)=>{const entry=archived(u,v);return entry?cityTile(...entry):null},
  ponds:async(u,v)=>ownWater(u,v,index,water)?water[u+','+v]:(await had(wet??=wetCache(':memory:'),u+','+v))?.ponds||water[u+','+v],
  cover:async(u,v)=>(await had(cover??=elevationCache(':memory:',{table:'cover_v1',valid:validCover,what:'land cover'}),u+','+v))?.grid,
  trees:(u,v)=>greenery[u+','+v],sea:seaAt,rails:(u,v)=>tracks.get(u+','+v)
})))])
// Kept for ten minutes: by then the woods of another tile may have come.
const plans=async(i,j)=>{let q=await plan10(i,j);if(Date.now()-q[0]>6e5){plan10.forget(i,j);q=await plan10(i,j)}return q[1]}
// B1774: the petrol stations' paved yards and drives, from the bundled map alone.
const stationYards=fuelYards(fuelStations,async(i,j)=>{
  const entry=archived(i,j),tile=entry?await cityTile(...entry):{},key=i+','+j
  return {ways:await ownWays(i,j),blocks:tile.blocks,parking:carParks[key],crossings:crossingsAt(i,j),ponds:water[key],rails:tracks.get(key),trams:trams.get(key)}
})
// B1790: the homes of the police, the fire brigade and the ambulances with their vehicles' places (tools/pack-depots.mjs):
// all of them go out whole (/depots), and each with every tile its row stands in.
export const depots=JSON.parse(readFileSync(new URL('./depots.json',import.meta.url))).homes
const depotTiles=new Map()
for(const row of depots)for(const key of new Set((row[4]||[]).map(([x,z])=>Math.round(x/300)+','+Math.round(z/300))))depotTiles.set(key,[...depotTiles.get(key)||[],row])
export const fuelYard=n=>stationYards.plan(n)
// B1523: whether a tile comes from the bundled archives (tests).
export const bundled=(i,j)=>!!archived(i,j)
// B1665: the start map's other base maps, as 1.5 km images like the atlas: Maa- ja Ruumiamet's Eesti kaart and
// põhikaart, and the hybrid layer (roads, streets and names, transparent) to lay over the photos.
export const basemaps={alus:{wms:'alus',layer:'MA-ALUS',format:'jpeg'},pohi:{wms:'alus',layer:'pohi_vr2',format:'jpeg'},hybrid:{wms:'fotokaart',layer:'HYBRID',format:'png'}}
// A level digit after the name (alus2): tiles four times as wide per level, 1.5 km to 384 km, so a map seen from far
// out shows the base map's own scale (names readable) and not a 1.5 km tile shrunk to a few pixels.
export const baseOf=type=>{const m=/^(alus|pohi|hybrid)([0-4]?)$/.exec(type);return m&&{...basemaps[m[1]],span:1500*4**(+m[2]||0)}}
const isJpeg=b=>b[0]===255&&b[1]===216,isPng=b=>b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71
const aroundOf=latest(60,(i,j)=>etakAround(i,j,{E,N,get}))
function wetAt(i,j){
  const key=i+','+j
  return (wet??=wetCache(':memory:')).get(key,()=>waterOf(i,j,{E,N,get,inverse,project,overpass,near:process.env.OFFLINE?undefined:aroundOf})).catch(()=>water[key]?{ponds:water[key],src:'fallback'}:null)
}
// B1743: the bodies of water in and round a tile with their levels (server/water-level.mjs). A tile with bundled water
// keeps its outlines, with the pieces of the tiles round it: the cuts between them, 2 m past each seam, are no shore.
function lying(i,j){
  const near=[]
  if(ownWater(i,j,index,water))for(const [u,v] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
    const [x,z]=[(i+u)*300,(j+v)*300],cutAt=(p,m)=>Math.abs(Math.abs(p-m)-152)<.06
    for(const rings of water[(i+u)+','+(j+v)]||[])near.push({rings,skip:(ax,az,bx,bz)=>cutAt(ax,x)&&Math.abs(ax-bx)<.06||cutAt(az,z)&&Math.abs(az-bz)<.06})
  }
  const own=ownWater(i,j,index,water)
  if(own&&!near.length)return Promise.resolve([])
  const from={E,N,get},of=(id,make)=>(levels??=levelCache(':memory:')).get(String(id),make)
  return (bodies??=bodyCache(':memory:')).get(i+','+j,()=>levelling(async()=>{
    const list=await bodiesOf(i,j,await aroundOf(i,j),own?near:null,{
      still:async(id,rings)=>(await of(id,async()=>{const h=await stillOf(rings,from);return h==null?[]:[h]}))[0]??null,
      flow:async(id,line)=>{const s=await of('r'+id,async()=>await flowOf(line,from)||[]);return s.length?s:null}})
    return list.map(({skip,near:_,...b})=>({...b,...b.rings&&skip&&{cuts:b.rings.map(r=>r.map((v,k)=>k%2?0:+skip(r[(k-2+r.length)%r.length],r[(k-1+r.length)%r.length],r[k],r[k+1])).filter((v,k)=>k%2===0))}}))
  }))
}
const levelling=gate()
// What comes within ms, else null; the work goes on for the next one who asks.
async function soon(work,ms){
  let timer
  try{return await Promise.race([work,new Promise(r=>{timer=setTimeout(r,ms,null);timer.unref?.()})])}catch{return null}finally{clearTimeout(timer)}
}
// What keeps its ground by the water: the streets and paths, tracks and houses of the tile and those past its seams.
const mappedAt=latest(300,async(i,j)=>{
  const entry=archived(i,j),tile=entry?await cityTile(...entry):{},key=i+','+j
  const roads=approaches(await ownWays(i,j))
  return {roads:[...roads,...tracksAt(i,j).filter(l=>!(l.bridge&&l.bridge!=='no')).map(l=>[l.line||l,2.2]),...(trams.get(key)||[]).map(l=>[l.line||l,1.6])],houses:(tile.blocks||[]).map(b=>b.line)}
})
// B2009: the bundled houses of the eight tiles round a tile that reach into it (a house is in the tile of its first corner),
// for the cars and street things of this one to keep out of (public/next-door.js).
const housesAt=latest(300,async(i,j)=>{
  const entry=archived(i,j),key=i+','+j;let blocks=entry&&(await cityTile(...entry)).blocks||[]
  if(stationBlocks[key])blocks=[...blocks,...stationBlocks[key]]
  if(stationHeights[key])blocks=fixHeights(blocks,stationHeights[key])
  if(canopy.heights[key])blocks=fixHeights(blocks,canopy.heights[key])
  return blocks.map(b=>{let [a,c,d,e]=[Infinity,Infinity,-Infinity,-Infinity];for(const [x,z] of b.line){a=Math.min(a,x);c=Math.min(c,z);d=Math.max(d,x);e=Math.max(e,z)}return {b,a,c,d,e}})
})
const REACH=2 // metres past the seam: a car by it is that wide
async function reachingIn(i,j){
  const x=i*300,z=j*300,out=[]
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)if(u||v)for(const {b,a,c,d,e} of await housesAt(i+u,j+v))
    if(a<x+150+REACH&&d>x-150-REACH&&c<z+150+REACH&&e>z-150-REACH)out.push({line:b.line,h:b.h,...b.holes&&{holes:b.holes}})
  return out
}
async function keptGround(i,j){
  const list=(await Promise.all([-1,0,1].flatMap(u=>[-1,0,1].map(v=>mappedAt(i+u,j+v))))).filter(Boolean),x=i*300,z=j*300
  const by=(line,r)=>{let [a,b,c,d]=[Infinity,Infinity,-Infinity,-Infinity];for(const [u,v] of line){a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u);d=Math.max(d,v)}return a<x+150+r&&c>x-150-r&&b<z+150+r&&d>z-150-r}
  return {roads:list.flatMap(t=>t.roads.filter(([l,h])=>by(l,h+26))),houses:list.flatMap(t=>t.houses.filter(l=>by(l,26))),sea:seaAt(i,j)}
}
export async function data(type,i,j){
  const span=baseOf(type)?.span||(type==='atlas'?1500:300)
  const x=i*span,z=j*span
  if(x < -220000 || x>210000 || z< -40000 || z>220000)return null
  const bbox=[E+x-span/2,N-z-span/2,E+x+span/2,N-z+span/2]
  if(type==='photo'||type==='atlas')return once(type+[i,j],async()=>{
    const r=await get('https://kaart.maaamet.ee/wms/fotokaart?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=EESTIFOTO&STYLES=&SRS=EPSG:3301&FORMAT=image/jpeg&WIDTH=512&HEIGHT=512&BBOX='+bbox)
    const buf=Buffer.from(await r.arrayBuffer())
    return buf[0]===255&&buf[1]===216?buf:null
  })
  if(baseOf(type))return once(type+[i,j],async()=>{
    const m=baseOf(type),png=m.format==='png'
    const r=await get('https://kaart.maaamet.ee/wms/'+m.wms+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS='+m.layer+'&STYLES=&SRS=EPSG:3301&FORMAT=image/'+m.format+(png?'&TRANSPARENT=TRUE':'')+'&WIDTH=512&HEIGHT=512&BBOX='+bbox)
    const buf=Buffer.from(await r.arrayBuffer())
    return (png?isPng(buf):isJpeg(buf))?buf:null
  })
  if(type==='houses')return houses(i,j,E,N,get)
  if(type==='oldtown')return once('oldtown'+[i,j],()=>gzipSync(JSON.stringify(oldTown[i+','+j]||[])))
  const near=within(x,z)
  if(type==='tile'){
    const entry=archived(i,j)
    const tile=entry?await cityTile(...entry):{}
    // Car streets of the tiles around that come within 60 m, for the traffic network only: where a junction
    // straddles the seam, cars planned on this tile then find the way on instead of a dead end.
    // B1441: and those past them, so that a car can drive a round.
    tile.ways=await ownWays(i,j)
    tile.reach=await farther.reach(i,j,tile.ways)
    const {yards,ways:drives}=await stationYards.at(i,j)
    tile.beyond=await farther.beyond(i,j,[...tile.ways,...tile.reach])
    const bans=bansAt(i,j,undefined,600);if(bans.length)tile.bans=bans // B1418
    const crossings=crossingsAt(i,j);if(crossings.length)tile.crossings=crossings // B978: the mapped pedestrian crossings
    const cameras=camerasAt(i,j);if(cameras.length)tile.cameras=cameras // B1695: the speed cameras, with those whose warning sign may stand here
    const signs=signsAt(i,j);if(signs.length)tile.signs=signs // B977: the mapped traffic signs
    tile.places=placeTiles.get(i+','+j)||[]
    if(housing[i+','+j])tile.housing=housing[i+','+j]
    if(buildingKinds[i+','+j])tile.kinds=buildingKinds[i+','+j]
    if(shopFronts[i+','+j])tile.fronts=shopFronts[i+','+j] // B1902
    tile.areas=areasAt(i,j)
    const station=stationTiles.get(i+','+j)
    if(station)tile.station=station
    if(stationBlocks[i+','+j])tile.blocks=[...tile.blocks||[],...stationBlocks[i+','+j]]
    if(stationHeights[i+','+j])tile.blocks=fixHeights(tile.blocks,stationHeights[i+','+j])
    if(canopy.heights[i+','+j])tile.blocks=fixHeights(tile.blocks,canopy.heights[i+','+j])
    if(carParks[i+','+j])tile.parking=carParks[i+','+j]
    const settled=kindsOf(i,j)
    if(settled)tile.settled=settled // B2262
    const over=await reachingIn(i,j);if(over.length)tile.over=over // B2009
    const marks=landmarksNear(landmarkSource,landmarks,x,z)
    // B1548: the mapped churches as landmarks too, where no hand-made one stands.
    const churches=churchesNear(i,j,c=>!!landmarkSource[c.id]||landmarkReplaces(landmarks,c.line))
    if(marks||Object.keys(churches).length)tile.landmarks={...churches,...marks}
    const own=landmarks.filter(e=>marks?.[e.id]&&landmarkShapes[e.id]&&Math.round(e.middle[0]/300)===i&&Math.round(e.middle[1]/300)===j)
    if(own.length)tile.shapes=Object.fromEntries(own.map(e=>[e.id,landmarkShapes[e.id]]))
    tile.sea=seaAt(i,j)
    // B1728: the neighbours' strips near the seam, so both tiles draw one smooth shore across it (shore-rules.js).
    tile.seaNear=nearStrips(seas,i,j)
    tile.ponds=ownWater(i,j,index,water)?water[i+','+j]||[]:[] // B1606: elsewhere /water brings them
    const details=vergeIndex[i+','+j]
    tile.details=details?await cityTile(details,verges):[]
    const crowns=canopy.tiles[i+','+j]
    if(crowns){
      // A street tree mapped in OSM stands where it is; the crown measured over it goes.
      const mapped=tile.details.filter(d=>d[0]==='tree')
      for(let k=0;k<crowns.length;k+=3){
        const u=x+crowns[k],v=z+crowns[k+1]
        if(!mapped.some(d=>Math.hypot(d[1]-u,d[2]-v)<3.5))tile.details.push(['tree',u,v,crowns[k+2]])
      }
    }else{
      const green=greenery[i+','+j]||[]
      for(let k=0;k<green.length;k+=2)tile.details.push(['tree',x+green[k],z+green[k+1]])
    }
    const labels=addressIndex[i+','+j]
    if(labels)tile.labels=await cityTile(labels,addresses)
    if(settled&&tile.blocks?.length)tile.blocks=guessHouses(tile.blocks,tile.labels,(x,z)=>settled[Math.max(0,Math.min(2,Math.round((z-j*300)/100)+1))*3+Math.max(0,Math.min(2,Math.round((x-i*300)/100)+1))]!=='-') // B2262
    tile.rails=tracks.get(i+','+j)||[]
    const {decks}=await platformsAt(i,j)
    if(decks.length)tile.decks=decks
    const graded=[...await linesAt(i,j),...await levelOf.ramps(i,j)] // B1892: and the paths down from the footbridges
    if(graded.length)tile.grades=graded
    const gates=patkuliGates(i,j);if(gates.length)tile.gates=gates // B1468
    tile.ways=wallStreets(viruStreets(i,j,tile.ways)) // B2142, B2193
    const plaza=vabadusePlaza(i,j);if(plaza)Object.assign(tile,vabaduseSquare(plaza,vabaduseStreets(i,j,tile.ways))) // B1481, B2067, B2078
    await Promise.all(tile.ways.map(async w=>{const level=w.bridge&&await levelOf(w);if(level)w.level=level})) // B1890
    tile.fuel=pumps.get(i+','+j)||[]
    if(yards.length)tile.yards=yards // B1774
    if(atmsAt(i,j).length)tile.atms=atmsAt(i,j) // B1909
    if(depotTiles.has(i+','+j))tile.depots=depotTiles.get(i+','+j) // B1790
    tile.ways.push(...drives)
    tile.trams=trams.get(i+','+j)||[]
    const driven=await drivenAt(i,j);if(driven)tile.driven=driven // B2139
    tile.stops=vabaduseStops(i,j,platforms.get(i+','+j)||[])
    return tile
  }
  // B1016: the car streets of the 7×7 tiles around, for planning a way that keeps to one-way streets.
  // walks has the footpaths too, for someone on foot.
  // B2162: the big map's drawing of the same 7 × 7 tiles. The woods and lakes that came from a service are in it when a tile's own
  // request has fetched them already: the map itself asks no service for anything.
  if(type==='plan')return plans(i,j)
  if(type==='roads'||type==='walks')return once(type+[i,j],async()=>{
    const found=new Map()
    for(let u=i-3;u<=i+3;u++)for(let v=j-3;v<=j+3;v++){
      // B2425: direct() goes by where a street is mapped, a hand's breadth on either side; only then does it take its curve.
      const all=archived(u,v)?await archiveWays(u,v):[],from=new Map(all.map(w=>[w,w.line[0]])),bent=all.length?await roadCurves.at(u,v):[]
      const list=direct(all.filter(w=>w.width>=(type==='roads'?4:.5)))
      // Within a hand's breadth of it, for a way is looked for over all of this.
      all.forEach((w,k)=>{const c=bent[k];if(!c)return;const nodes=new Set(c.at.map(m=>c.line[m])),line=thin(c.line,p=>nodes.has(p));w.line=w.line[0]===from.get(w)?line:line.reverse()})
      for(const w of list)found.set(w.line.length+'|'+w.line[0]+'|'+w.line.at(-1),[w.width,w.oneway?1:0,...w.line.flat()])
    }
    return gzipSync(JSON.stringify([...found.values()]))
  })
  const key=i+','+j
  const gridAt=()=>(elevation??=elevationCache()).get(key,()=>heights(bbox,get))
    .catch(()=>slopeGrids[key]||null)
  if(type==='terrain')return gridAt()
  // B1401: forest, field, meadow… per 10 m cell (server/landcover.mjs), kept on disk like the elevation.
  if(type==='cover')return (cover??=elevationCache(':memory:',{table:'cover_v1',valid:validCover,what:'land cover'}))
    .get(key,()=>landcover(i,j,{E,N,get,inverse,project,overpass})).catch(()=>null)
  // B1491: lakes and rivers past Tallinn, whose tiles keep their own water from water.json.gz. B1606: the other
  // towns' too (the bundled file lacks Emajõgi and most rivers); their bundled ponds only when the WFS and Overpass fail.
  if(type==='water'){
    const own=ownWater(i,j,index,water),[raw,lie]=await Promise.all([own?{ponds:[],src:'bundled'}:wetAt(i,j),soon(lying(i,j),4000)])
    const found=raw&&{...raw,ponds:drySide(raw.ponds,i,j)} // B2198: no cove twice
    if(!lie&&found&&!process.env.OFFLINE)return {...found,late:true} // the page asks again (tile-stream.js)
    if(!lie?.length||!found&&!own)return found
    const grid=await gridAt(),ground=grid&&laid(i,j,lie,own?water[key]||[]:found.ponds,i||j?grid:flattened(grid,14.8),await keptGround(i,j)) // B1743
    return ground?{...found,...ground}:found
  }
  // B1523: a tile the bundled archives hold has its streets and houses in /tile already: no Overpass round (up to
  // 20 s per mirror) for a fresher copy that only held the loading screen and rebuilt the tile late.
  if(type==='streets'&&archived(i,j))return null
  // Keep the combined /live response for clients running an older build.
  const [osm,grid]=await Promise.all([streets(Math.round(i/3),Math.round(j/3)),type==='live'?gridAt():null])
  return osm||grid?{ways:osm?.ways.filter(near),blocks:osm?.blocks.filter(near),grid}:null
}
