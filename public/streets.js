// B1982: pure since then: a tile worker lays a tile's streets with it (street-job-rules.js); their mesh is made in road-mesh.js.
import {clamp,smoothstep,shade} from './plain-math.js'
import {bankSections,bankMesh,BANK} from './snow-bank-rules.js'
import {junctionSteps,around} from './junctions.js'
import {fillet,gaps as cornersOf} from './corner-rules.js'
import {surface,byRoad,byHighway,overHighway,shape,graded,carrier,abutment,common,decks,nearest,walks,deckAlong,yards,beds} from './grades.js'
import {stairsIn,stairAt} from './stairs-rules.js'
import {deckHeight} from './platform-rules.js'
import {look,pattern} from './road-surface.js'
import {kinds as cyclePaths,lanes,lane as cycleLane,laneAt,lineAt,fits,marks,bicycle,red,grey,white} from './cycle-ways-rules.js'
import {lanesOf} from './traffic.js'
import {pointAt,edges as edgesAt} from './road-joins.js'
import {flareAt,flared,filledAt,ISLAND} from './street-edge-rules.js' // B1746
import {vertexList} from './vertex-list.js'
import {pathJoins,clipTo} from './path-joins-rules.js' // B1745
import {rank,lift as layer} from './road-layers.js'
import {zebrasAt,stripes,stopLine,zebra,defaultTurns,arrowSpots} from './markings-rules.js'
import {wild} from './place-rules.js' // B2264
import {sectionOf,EDGE,BROKEN} from './road-section-rules.js' // B2448
import {roadBoxes,placeOne,merge as crossingsOf} from './crossings-rules.js'
import {now as season} from './season.js'
import {bridgeLift,liftAt,rampOf,wet,flooded,rise} from './water-rules.js'
import {bodyAt,levelAt as lieAt,wade} from './water-level-rules.js'
import {wear as wearOf,code as streetCode,kerbsOf,EDGE_LINE,DROP} from './asphalt-rules.js'
import {labelsAt} from './areas.js'
import {gaps} from './pavement-gap-rules.js'
import {pairing,priority,sides as edgeRuns,inside,clip as clipLine,MARGIN} from './overlap-rules.js'
import {onDeck} from './deck-ribbon.js'
import {fielding as kerbField,walkWidth,KERB,frontage,wallAhead} from './kerb-rules.js'
import {prewar,tallinnWood} from './housing-rules.js'
import {onCanal} from './anne-beach-rules.js'
import {bogAt} from './hike-rules.js' // B2321
import {oldTownAt,cobbled,pavementKind,footwayKind,pavementCode,bikeWidth,COBBLES,PAVING} from './ground-detail-rules.js'
import {slab} from './props-rules.js'
import {openingAhead} from './vabaduse-rules.js' // B2067
import {Cells,Pile} from './cells.js'
import {late,finish} from './build-steps.js'
import {normalsOf} from './vertex-normals-rules.js'
import {under as hidden} from './floor-slabs.js' // B2049
import {OnKey} from './on-key.js'

const step=300/16,coarse=step
export const datum=14.8 // Toompuiestee DTM at the office, in metres above sea level.
const fine=300/96,humped=300/288 // B1500: a bridge humped over water is laid a metre at a time
export function terrain(tile,x,z){
  if(!fineGround(tile))return model(tile,x,z)
  // A tile with a measured crossing or water (B1743): its finer ground mesh (city.js), shaped at each vertex, so what
  // is laid on the ground meets the mesh between vertices too.
  if(tile.fineOf!==tile.grid||tile.fineFor!==tile.grades||tile.fineBy!==tile.lie)Object.assign(tile,{fine:new Float32Array(97*97).fill(NaN),fineOf:tile.grid,fineFor:tile.grades,fineBy:tile.lie})
  const u=clamp((x-tile.x+150)/fine,0,96),v=clamp((z-tile.z+150)/fine,0,96)
  const i=Math.min(95,Math.floor(u)),j=Math.min(95,Math.floor(v)),a=u-i,b=v-j
  return a+b<=1 ? shaped(tile,i,j)*(1-a-b)+shaped(tile,i+1,j)*a+shaped(tile,i,j+1)*b
    : shaped(tile,i+1,j+1)*(a+b-1)+shaped(tile,i+1,j)*(1-b)+shaped(tile,i,j+1)*(1-a)
}
function shaped(tile,i,j){
  const k=j*97+i
  if(Number.isNaN(tile.fine[k])){const X=tile.x-150+i*fine,Z=tile.z-150+j*fine;const bed=tile.lie?tile.lie.bed[k]:NaN,h=bed===bed?bed-datum:model(tile,X,Z);tile.fine[k]=tile.grades?.length?shape(tile.grades,X,Z,h):h}
  return tile.fine[k]
}
// Whether a tile's ground is the finer mesh.
export const fineGround=tile=>!!(tile.grid&&(tile.grades?.length||tile.lie))
// B1743: the height of the water's surface at a point of a lake, pond or river, or null: off the water, or where its
// level is not known (tile.lie, from /water; server/water-level.mjs). It is above the ground only where there is water.
export function waterLevel(tile,x,z){
  const lie=tile?.grid&&tile.lie
  if(!lie?.wet)return null
  const b=bodyAt(lie.wet,tile.x,tile.z,x,z)
  return b<0?null:lieAt(lie.levels[b],tile.x,tile.z,x,z)-datum
}
// The surface over a point known to be under water: its level, or as before B1743 the ground and a little.
export const surfaceOf=(tile,x,z)=>waterLevel(tile,x,z)??terrain(tile,x,z)+rise
// Šnelli tiik and the Anne canal in Tartu (B1785) are ice in winter (sea.js frozen): it carries. Elsewhere one floats, the feet `wade` under the surface.
export const snelli=[5,-80,310,240]
export const freezes=(x,z)=>x>snelli[0]&&x<snelli[2]&&z>snelli[1]&&z<snelli[3]||onCanal(x,z)||bogAt(x,z) // B2321: and the pools of a bog with a trail
export const iced=(x,z)=>season.season==='winter'&&freezes(x,z)
function afloat(tile,x,z,ground){
  const level=waterLevel(tile,x,z)
  return level===null?ground:Math.max(ground,iced(x,z)?level:level-wade)
}
// Whether the ground was changed for water within a box: what is laid there follows the finer mesh.
function gaveWay(tile,x0,x1,z0,z1){
  const bed=tile.grid&&tile.lie?.bed
  if(!bed)return false
  const i1=Math.min(96,Math.ceil((x1-tile.x+150)/fine)),j1=Math.min(96,Math.ceil((z1-tile.z+150)/fine))
  for(let j=Math.max(0,Math.floor((z0-tile.z+150)/fine));j<=j1;j++)for(let i=Math.max(0,Math.floor((x0-tile.x+150)/fine));i<=i1;i++)if(bed[j*97+i]===bed[j*97+i])return true
  return false
}
// Measured road surface or rail bed at a crossing (grades.js), or null off them.
// B1982: laidAt(): the same, or else the ground, as road(tile,x,z)??terrain(tile,x,z), which worked the ground out twice and the model
// as well wherever no road's profile is near: for every foot, wheel and thing on a tile with a crossing.
export function laidAt(tile,x,z){
  const ground=terrain(tile,x,z),grades=tile.grades
  if(!tile.grid||!grades?.length||!byRoad(grades,x,z))return ground
  return surface(grades,'road',x,z,model(tile,x,z),ground)??ground
}
export const road=(tile,x,z)=>tile.grid&&tile.grades?.length?surface(tile.grades,'road',x,z,model(tile,x,z),terrain(tile,x,z)):null
export const railHeight=(tile,x,z)=>{
  if(!tile.grid||!tile.grades?.length)return null
  const bare=model(tile,x,z),base=beds(tile.grades,x,z,bare),h=surface(tile.grades,'rail',x,z,base) // B2261: its smooth profile, where no bridge has a height of its own
  // B2277: where a measured line ends on the open ground the bed beside it lies a hand higher: the rails stay on top of it.
  if(h===null&&base===bare)return null
  const top=yards(tile.grades,x,z,h===null?base:base!==bare&&base>h&&base<h+.3?base:h),ground=terrain(tile,x,z) // B1813: even beside a platform
  return ground>top&&ground<top+.3?ground:top // and nor does a hand of grass by the edge of a measured bank cover them
}
// The elevation model alone.
function model(tile,x,z){
  if(!tile.grid)return 0
  const u=clamp((x-tile.x+150)/step,0,16),v=clamp((z-tile.z+150)/step,0,16)
  const i=Math.min(15,Math.floor(u)),j=Math.min(15,Math.floor(v)),a=u-i,b=v-j
  // Match PlaneGeometry's diagonal exactly, including slopes at the plaza.
  return a+b<=1 ? level(tile,i,j)*(1-a-b)+level(tile,i+1,j)*a+level(tile,i,j+1)*b
    : level(tile,i+1,j+1)*(a+b-1)+level(tile,i+1,j)*(1-b)+level(tile,i,j+1)*(1-a)
}
// The model's height at a node of its grid, flat round the plaza.
function level(tile,i,j){
  const x=tile.x-150+i*step,z=tile.z-150+j*step,h=tile.grid[j*17+i]-datum
  return x>=90||x<=-90||z>=90||z<=-90?h:h*smoothstep(Math.hypot(x,z),32,90)
}

// The height of a bridge deck at a point, or null off every bridge. A deck
// runs level from one end of its OpenStreetMap way to the other, so a road
// over a railway cutting or a river stays up where the ground model dips.
const spans=new WeakMap(),runs=new WeakMap()
const bridges=ways=>{let list=spans.get(ways);if(!list)spans.set(ways,list=ways.filter(w=>w.bridge));return list}
// The metres along a bridge at each of its points.
const cumOf=line=>{let c=runs.get(line);if(!c){c=[0];for(let i=1;i<line.length;i++)c.push(c[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));runs.set(line,c)}return c}
// Its height part f of the way along, without the hump over water: even from end to end. B1890: a bridge over a tile's
// seam or in several pieces brings its heights (way.level, server/bridge-levels.mjs): this tile does not know the ground
// at an end past its edge, and its two halves stood at two heights.
function levelAt(tile,way,f){
  const at=tile.grid&&way.level?.at
  if(at){
    let i=2;while(i<at.length-2&&at[i]<f)i+=2
    const p=at[i-2],q=at[i]
    return at[i-1]+(at[i+1]-at[i-1])*(q>p?Math.min(1,Math.max(0,(f-p)/(q-p))):0)-datum
  }
  // B1927: a road bridge ends at the street as it is laid: over a smoothed profile the ground lies 15 cm lower.
  const end=p=>(way.width<4?null:road(tile,...p))??terrain(tile,...p),start=end(way.line[0])
  return start+(end(way.line.at(-1))-start)*f
}
// B1982: whether x,z may lie within reach of a bridge, by the box round it: most heights asked for are far from all of them.
const boxes=new WeakMap()
function close(line,x,z,reach){
  let b=boxes.get(line)
  if(!b){
    b=Float64Array.of(Infinity,-Infinity,Infinity,-Infinity)
    for(const [u,v] of line){b[0]=Math.min(b[0],u);b[1]=Math.max(b[1],u);b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v)}
    boxes.set(line,b)
  }
  const r=reach+.01
  return x>=b[0]-r&&x<=b[1]+r&&z>=b[2]-r&&z<=b[3]+r
}
function span(way,tile,x,z,reach=way.width/2+.8){
  const {line}=way
  if(!close(line,x,z,reach))return null
  const cum=cumOf(line)
  // The closest piece: the first within reach held its end's height some metres into the next one, and then a step.
  let best=reach,s=-1
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],ax=p[0],az=p[1],dx=q[0]-ax,dz=q[1]-az,len2=dx*dx+dz*dz
    if(len2<.01)continue
    const f=clamp(((x-ax)*dx+(z-az)*dz)/len2,0,1),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(d<best||d===best&&s<0){best=d;s=cum[i-1]+(cum[i]-cum[i-1])*f}
  }
  if(s<0)return null
  if(way.width>=5&&tile.grid&&tile.grades?.length){const h=overHighway(tile.grades,x,z);if(h!==undefined)return h} // B2263
  const lift=overWater(tile,way),h=levelAt(tile,way,s/cum.at(-1))+(lift.lift?liftAt(lift,s):0)
  // B1939: nor does it run into the ground: where the ground between its ends stands higher (the server's arch over it has the middle, bridge-levels.mjs) it lies on it, as a street does.
  // A tile knows the ground only inside itself.
  return tile.grid&&Math.abs(x-tile.x)<150.01&&Math.abs(z-tile.z)<150.01?Math.max(h,road(tile,x,z)??-Infinity,terrain(tile,x,z)):h
}
// B1500: how far an OSM bridge rises over the tile's water (water-rules.js), once per way, water and ground.
const lifts=new WeakMap(),dry={over:false,lift:0}
export function overWater(tile,way){
  const own=tile.grid&&way.level?.over!==undefined?way.level:null // B1890: over the water of the next tile too
  if(!way.bridge||!(own?.over||tile.ponds?.length||tile.lie)||tile.grades?.length&&carrier(tile.grades,way))return dry
  const known=lifts.get(way)
  if(known?.ponds===tile.ponds&&known.grid===tile.grid&&known.grades===tile.grades&&known.lie===tile.lie)return known.value
  const {line}=way,cum=cumOf(line),length=cum.at(-1)
  const value=own?{over:own.over,lift:own.lift,length,cum,ramp:rampOf(length,own.lift,way.width<4)}
    :bridgeLift(line,s=>levelAt(tile,way,length?s/length:0),(x,z)=>surfaceOf(tile,x,z)-rise,(x,z)=>wet(tile.ponds,x,z)||flooded(waterLevel(tile,x,z),terrain(tile,x,z))&&2,way.width<4)
  lifts.set(way,{lie:tile.lie,ponds:tile.ponds,grid:tile.grid,grades:tile.grades,value})
  return value
}
// B1500: a bridge's own strips reach its pavements, 2 m past the carriageway, so they ride its deck too.
const sides=w=>w.width/2+2.6
// B1421: a way along a measured deck (grades.js) takes its height, bridge or ramp alike.
const measured=(tile,way,x,z)=>{
  const g=tile.grid&&tile.grades?.length?carrier(tile.grades,way)??(way.level?.beside?null:abutment(tile.grades,way,x,z)):null // B1892: one beside a deck has its heights
  return g?deckAt(tile,g,x,z):undefined // its kerbs and pavements too
}
// B1777: a measured deck's height at a point on it or beside it, shared with the decks it parts from (grades.js common()).
export const deckAt=(tile,g,x,z)=>common(tile.grades,g,x,z,under(tile,x,z),Infinity)
// B1927: what a deck eases into at its ends: the elevation model, but a street's or a path's own ramp (server/street-ramps.mjs,
// foot-ramps.mjs) the ground as it is drawn there, over its whole width.
// B2263: and where a highway's own profile comes up to it that.
const under=(tile,x,z)=>g=>g.ramp||g.foot||byHighway(tile.grades,x,z)?laidAt(tile,x,z):model(tile,x,z)
// An OSM bridge's own level deck, unless it rides a measured deck: overhead() has that one, within its corridor.
// B958: a bridge heading along a deck's end (abutment(), a pavement bridge beside a viaduct) stands on that deck, as
// its strip is drawn (deck() with the way), not on the line between its own ends down in the cut.
// B1892: past the end of a footbridge the path going down from there (server/foot-ramps.mjs) is the way: the bridge's height,
// held on a step's length past its end, stood over it.
const past=({line,width},tile,x,z)=>{
  if(width>=4)return false
  const off=([a,b],[c,d])=>Math.hypot(x-a,z-b)<width+1&&((x-a)*(a-c)+(z-b)*(b-d))/(Math.hypot(a-c,b-d)||1)>.05
  return (off(line[0],line[1])||off(line.at(-1),line.at(-2)))&&tile.grades.some(g=>g.foot&&nearest(g.line,x,z)?.d<=g.half)
}
const own=(w,tile,x,z)=>{
  if(!close(w.line,x,z,w.width/2+.8))return null
  if(!tile.grades?.length)return span(w,tile,x,z)
  if(carrier(tile.grades,w)||past(w,tile,x,z))return null
  const h=span(w,tile,x,z),g=h!=null&&tile.grid&&!w.level?.beside?abutment(tile.grades,w,x,z):null
  return g?deckAt(tile,g,x,z):h
}
// B2302: whether there is a deck among them, once for a tile's list (city.js puts a new one in its place, and adds to none): the shadows
// under the things of three tiles went through theirs 178 000 times.
const noDecks=Object.freeze([]),decked=new OnKey()
const hasDeck=grades=>{let d=decked.get(grades);if(d===undefined)decked.set(grades,d=grades.some(g=>g.kind==='deck'));return d}
const overhead=(tile,x,z)=>tile.grid&&tile.grades&&hasDeck(tile.grades)?decks(tile.grades,x,z,under(tile,x,z),(g,u,v)=>onDeck(tile,g,u,v)):noDecks
// A spot on the road or pavement of a way that rides a measured deck: only there does a fixed spot
// stand on it, everything else under the deck keeps to the ground.
// B1732: its line as nearest() takes it is kept; a copy of every such line was made for every height asked for there.
const flats=new WeakMap()
const flatOf=line=>{let l=flats.get(line);if(!l)flats.set(line,l=line.map(([u,v])=>[u,v,0,0]));return l}
const onDeckRoad=(tile,x,z)=>(tile.ways||[]).some(w=>carrier(tile.grades,w)&&nearest(flatOf(w.line),x,z)?.d<=w.width/2+3)
// With a way: B1419, only that way's own deck, so a road passing under a bridge keeps to the ground.
export function deck(tile,x,z,way){
  if(way!==undefined){if(!way)return null;const h=measured(tile,way,x,z);return h!==undefined?h:way.bridge?span(way,tile,x,z,sides(way)):null}
  const m=overhead(tile,x,z)[0]
  if(m!=null)return onDeckRoad(tile,x,z)?m:null
  const list=bridges(tile.ways)
  for(let i=0;i<list.length;i++){const h=own(list[i],tile,x,z);if(h!=null)return h}
  return null
}
// The surface under something standing at y: the highest deck no more than a step above it, else the
// ground, so whoever walks on a deck stays up and whoever passes under it stays down (B1419).
// Without y (a fixed spot placed once) the first deck, as before; a measured deck only on its own road (B1421).
// B958: an OSM bridge narrower than a car (a footbridge, a pavement or cycle bridge) is taken only within a kerb: its
// level deck meets the ground at its ends, so whoever comes up more than a kerb onto it came from under or beside it,
// as a car does on the road passing under it.
// With a heading (a car or walker starting out, y unknown or -Infinity): start(), so one starting under a viaduct or
// beside it stays on its own road (B958).
export const climb=1.2,kerb=.5
export function footing(tile,x,z,y,heading){
  const dry=laidAt(tile,x,z)+kerbs(tile).raise(x,z) // B1618: up on the kerb and pavement
  const ground=afloat(tile,x,z,dry) // B1743
  if((y==null||y===-Infinity)&&Number.isFinite(heading))return start(tile,x,z,heading,ground)
  // B1813: on a railway platform, its ramps and stairs. Whoever comes beside it a step lower gets up on it too; the player
  // has to use the ramp or the stairs or jump, its edge being a solid (rail.js).
  const deckTop=tile.decks?.length?deckHeight(tile.decks,x,z):null
  if(y==null)return deckTop??deck(tile,x,z)??ground
  let best=deckTop!=null&&deckTop<=y+climb&&deckTop>ground?deckTop:ground
  if(tile.grades?.length){
    for(const h of overhead(tile,x,z))if(h!=null&&h<=y+climb&&h>best)best=h
    for(const h of walks(tile.grades,x,z))if(h!=null&&h<=y+climb&&h>best)best=h // B1467
  }
  const list=bridges(tile.ways)
  for(let i=0;i<list.length;i++){const w=list[i],h=own(w,tile,x,z);if(h!=null&&h<=y+(w.width<4?kerb:climb)&&h>best)best=h}
  return best
}
// B1618: whether x,z lies in a ring of points, and its distance from a line.
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],a=p[0],b=p[1],u=q[0],v=q[1];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const lineGap=(line,x,z)=>{let best=Infinity;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))}return best}
// B1618: what the streets of a tile share: their junctions, their asphalt (asphalt()), every crossing round the tile
// with its middle and heading (markings-rules.js, crossings-rules.js merge) and the kerb's lift (kerb-rules.js field),
// made once for a tile's ways and asked by the road surface and by footing().
const tileStreets=new OnKey(),none=[]
export function kerbs(t){
  const ways=t.ways||none,known=tileStreets.get(ways)
  if(known&&known.reach===t.reach&&known.mapped===t.crossings&&known.grades===t.grades&&known.areas===t.areas)return known
  return finish(madeKerbs(t,ways))
}
// B2432: how far past a way's own width it is paved there: where the street widens, and its pavement (walk()); for road-surface.js hardAt.
const besides=new WeakMap()
export function beside(t){
  const shared=kerbs(t);let f=besides.get(shared)
  if(!f)besides.set(shared,f=(w,s,side)=>(w.flare?flareAt(w,s,side):0)+(w.width>=6&&!w.passage&&look(w).paved&&edgesAt(w,s)&(side>0?8:4)?shared.width(w):0))
  return f
}
// B1734: the same a step at a time, before a build hands the tile its new streets (city.js): whoever asks for a height
// on it from then on finds them ready.
export function* prepareKerbs(t){yield* madeKerbs(t,t.ways)}
function* madeKerbs(t,ways){
  const all=[...ways,...t.reach||[]],under=yield* asphalting(all)
  if(late())yield
  const list=yield* junctionSteps(ways,(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<170)
  if(late())yield
  // B1982: a junction and a mapped crossing at a time: all of a dense tile's took up to 17 ms in one go.
  const derived=[]
  for(const j of list){if(late())yield;zebrasAt(j,under,derived)}
  const placed=[],boxes=t.crossings?.length?roadBoxes(all):null
  for(const q of t.crossings||[]){if(late())yield;placeOne(q,boxes,under,placed)}
  if(late())yield
  const met=crossingsOf(derived,placed,list);if(late())yield
  const zebras=met.map(z=>({...z,...pointAt(z.way.line,(z.near+z.far)/2)}))
  const widths=new WeakMap()
  const width=w=>{
    if(!widths.has(w)){const m=w.line?.[w.line.length>>1];widths.set(w,walkWidth(w,m&&t.areas?.length?labelsAt(t.areas,m[0],m[1]):[]))}
    return widths.get(w)
  }
  const deckWays=t.grid&&t.grades?.length?t.grades:null
  if(late())yield
  const raise=yield* kerbField({ways:all,edges:edgesAt,width,tips:t.medians?.islands?.tips,level:w=>!!deckWays&&!!carrier(deckWays,w),
    crossings:zebras.filter(z=>z.way.width>=6&&look(z.way).paved).map(z=>({x:z.p[0],z:z.p[1],dx:z.dir[0],dz:z.dir[1],half:Math.abs(z.far-z.near)/2+DROP.margin,reach:z.way.width/2+(z.way.flare?Math.max(flareAt(z.way,(z.near+z.far)/2,1),flareAt(z.way,(z.near+z.far)/2,-1)):0)+width(z.way)+.5}))})
  const made={reach:t.reach,mapped:t.crossings,grades:t.grades,areas:t.areas,under,junctions:list,zebras,raise,width}
  tileStreets.set(ways,made)
  return made
}
// B958: the closest piece of a line to x,z: its distance and how straight along it heading (hx,hz) runs (|cosine|).
const across=(line,x,z,hx,hz)=>{
  let best=null
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    if(len2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(!best||d<best.d)best={d,c:Math.abs(dx*hx+dz*hz)/Math.sqrt(len2)}
  }
  return best
}
// B958: the surface under one starting out at x,z heading along `heading` (the game's yaw: x += sin, z += cos): the
// highest measured deck or bridge it heads along there (within 45 degrees), else the ground.
export function start(tile,x,z,heading,ground=laidAt(tile,x,z)){
  const hx=Math.sin(heading),hz=Math.cos(heading)
  let best=ground
  if(tile.grid&&tile.grades?.length)for(const g of tile.grades){
    if(g.kind!=='deck')continue
    const p=across(g.line,x,z,hx,hz)
    if(!p||p.d>g.half||p.c<.7)continue
    const h=common(tile.grades,g,x,z,under(tile,x,z))
    if(h!=null&&h>best)best=h
  }
  for(const w of bridges(tile.ways)){
    // A footbridge only on its own path: a car on a road beside it keeps to the road.
    const p=across(w.line,x,z,hx,hz)
    if(!p||p.d>(w.width<4?w.width/2:w.width/2+.8)||p.c<.7)continue
    const h=own(w,tile,x,z)
    if(h!=null&&h>best)best=h
  }
  return best
}
// B1545: the measured deck a tram track rides at a point (grades.js deckAlong), or null: the B1420 deck of the
// whole track, else of the piece there, so the rails climb a viaduct's ramps though the track runs on past them.
const tracks=new WeakMap(),track=line=>{let w=tracks.get(line);if(!w)tracks.set(line,w={line,points:line.map(([x,z])=>[x,z,0,0])});return w}
function tramDeck(tile,line,x,z){
  const g=carrier(tile.grades,track(line))??deckAlong(tile.grades,line,x,z)
  return g?deckAt(tile,g,x,z):null
}
// B1545: where a tram stands: on the deck its nearest track (within 4 m) rides, wherever it came from, so it
// climbs onto a viaduct even when it was placed or its tile built on the ramp; elsewhere footing() at y, so one
// passing under a deck stays down.
export function tramHeight(tile,x,z,y){
  if(tile.grid&&tile.grades?.some(g=>g.kind==='deck')){
    let near=null,best=4
    for(const line of tile.trams||[]){const d=nearest(track(line).points,x,z)?.d;if(d<best){best=d;near=line}}
    const h=near&&tramDeck(tile,near,x,z)
    if(h!=null)return h
  }
  return footing(tile,x,z,y)
}

// B978: every crossing round the tile (crossings-rules.js merge), by way, with its middle and heading, for the lights, the
// signs, the walkers and the traffic that gives way (road-art.js); and the carriageways' asphalt (asphalt()).
export function crossingsAt(t){
  const {under,zebras}=kerbs(t)
  return {zebras(){const by=new Map();for(const z of zebras){const l=by.get(z.way);if(l)l.push(z);else by.set(z.way,[z])}return [...by.values()].flat()},under:(x,z,self,margin,skip)=>under(x,z,self,margin,skip)}
}

// Cut a strip at the same grid edges as the terrain. No flat highway slabs
// floating above steep streets or disappearing inside a hill.
function clip(poly,distance){
  const out=[]
  let prev=poly[poly.length-1],d=distance(prev)
  for(let k=0;k<poly.length;k++){
    const p=poly[k],e=distance(p)
    if(d*e<0)out.push(cut(prev,p,d,e))
    if(e>=0)out.push(p)
    prev=p;d=e
  }
  return out
}
// B1671: the point where an edge from a to b crosses a cut, d and e their distances from it (the sum as clip had it).
function cut(a,b,d,e){const q=[];for(let i=0;i<a.length;i++)q.push(a[i]+(b[i]-a[i])*d/(d-e));return q}
// B1671: clip at a grid line of axis 0 (x) or 1 (z): keep what lies at or beyond c (up) or at or before it (!up). The
// distances as the plane functions of area() measured them: p[axis]-c, or c-p[axis].
function clipAxis(poly,axis,c,up){
  const out=[]
  let prev=poly[poly.length-1],d=up?prev[axis]-c:c-prev[axis]
  for(let k=0;k<poly.length;k++){
    const p=poly[k],e=up?p[axis]-c:c-p[axis]
    if(d*e<0)out.push(cut(prev,p,d,e))
    if(e>=0)out.push(p)
    prev=p;d=e
  }
  return out
}
// B1671: clip at the line through a along (dx,dz), keeping the side where s*(cross product) is not negative: subtract()'s
// cut, the same distances as its side function had (negating them is exact).
function clipSide(poly,a,dx,dz,s){
  const out=[],ax=a[0],az=a[1]
  let prev=poly[poly.length-1],d=s*(dx*(prev[1]-az)-dz*(prev[0]-ax))
  for(let k=0;k<poly.length;k++){
    const p=poly[k],e=s*(dx*(p[1]-az)-dz*(p[0]-ax))
    if(d*e<0)out.push(cut(prev,p,d,e))
    if(e>=0)out.push(p)
    prev=p;d=e
  }
  return out
}
// B1671: the bounds of a polygon, without spreading its points into Math.min and Math.max.
function bounds(poly){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(let k=0;k<poly.length;k++){const p=poly[k],x=p[0],z=p[1];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  return [x0,x1,z0,z1]
}
// B1461: keep the convex pieces of a road outside a higher-priority
// road. Separate draw order or millimetres of height alone cannot keep
// two overlapping surfaces stable at a shallow viewing angle.
// B1734: into `outside`, the caller's list, measuring each corner once: laying a street asks it for every pair of pieces.
function subtract(poly,mask,outside){
  // B1745: most pairs only share a box: wholly past one edge of the mask, nothing is cut and nothing made.
  const edges=mask.poly,sign=mask.sign
  let a=edges[edges.length-1]
  for(let k=0;k<edges.length;k++){
    const b=edges[k],dx=b[0]-a[0],dz=b[1]-a[1]
    if(dx!==0||dz!==0){
      let i=0
      while(i<poly.length&&sign*(dx*(poly[i][1]-a[1])-dz*(poly[i][0]-a[0]))<=1e-8)i++
      if(i===poly.length){outside.push(poly);return}
    }
    a=b
  }
  const first=outside.length
  let rest=poly
  a=edges[edges.length-1]
  for(const b of edges){
    const dx=b[0]-a[0],dz=b[1]-a[1]
    if(dx===0&&dz===0)continue
    let least=Infinity,most=-Infinity
    for(let i=0;i<rest.length;i++){const p=rest[i],d=mask.sign*(dx*(p[1]-a[1])-dz*(p[0]-a[0]));if(d<least)least=d;if(d>most)most=d}
    if(most<=1e-8){outside.length=first;outside.push(poly);return}
    if(least<-1e-8){
      const piece=clipSide(rest,a,dx,dz,-mask.sign)
      if(piece.length>2)outside.push(piece)
      rest=clipSide(rest,a,dx,dz,mask.sign)
      if(rest.length<3){outside.length=first;outside.push(poly);return}
    }
    a=b
  }
}
function winding(poly){
  const [x,z]=poly[0]
  let sum=0
  for(let i=2;i<poly.length;i++){
    const [u,v]=poly[i-1],[a,b]=poly[i]
    sum+=(u-x)*(b-z)-(v-z)*(a-x)
  }
  return Math.abs(sum)<1e-8?0:Math.sign(sum)
}
// The convex pieces that close the gap on the outer side of a bend at
// `at`, from direction `from` into `to` (unit vectors), between offsets
// r1 and r2 from the centre line. Mitred, but never more than twice r2 out.
export function mitre([x,z],from,to,r1,r2){
  const normal=([u,v])=>[v,-u],n1=normal(from),n2=normal(to)
  const turn=n1[0]*to[0]+n1[1]*to[1]
  if(Math.abs(turn)<1e-3||from[0]*to[0]+from[1]*to[1]<-.5)return []
  const s=turn>0?-1:1,len=Math.hypot(n1[0]+n2[0],n1[1]+n2[1]),nb=[(n1[0]+n2[0])/len,(n1[1]+n2[1])/len]
  const m=Math.min(2,1/(nb[0]*n1[0]+nb[1]*n1[1]))
  const at=(n,r)=>[x+s*n[0]*r,z+s*n[1]*r]
  if(!r1)return [[[x,z],at(n1,r2),at(nb,r2*m),at(n2,r2)]]
  return [[at(n1,r1),at(n1,r2),at(nb,r2*m),at(nb,r1*m)],[at(nb,r1*m),at(nb,r2*m),at(n2,r2),at(n2,r1)]]
}
// B891: what winter does to each vertex: -1..1 across a carriageway (wheel tracks, kerb banks),
// 3 a marking under slush, 5 a pavement under light snow, 9 untouched (rails, pistes).
// 3.5 is paint that covers the surface under it and 7 a swept cycle path (B1447).
const [lane,marking,walkway,bare,coat,swept]=[0,3,5,9,3.5,7]
// B1446: 4.05..4.55 a kerb: 30 cm of granite at the road, then a course of dark pavers; just over the pavement.
const kerbstone=4.3,granite=0x9d9c99
// B964: a street's pavement knows how far from the carriageway each corner lies: 5.3 at the road, a tenth more a metre
// (5.3..5.5 over its 2 m), so winter can bank the plough's snow along the kerb and grit the rest; a path stays 5.
// B1645: out to 6.5 m (5.95), so the slabs and pavers of a wide pavement and its paving to the houses keep their rows.
const sidewalk=5.4,pave=0xcabeb8,walkAt=m=>5.3+.1*Math.min(6.5,Math.max(0,m))
// B1539: crisp white paint, as fresh as the car parks' bays (B1538): edge and lane lines, arrows and crossings.
const paint=0xf6f3ea
// The surface of a path: a cycle path is asphalt, grey or red; one with a footway beside it starts as the footway.
// B1729: a footway or path lies over the sleepers of a track it crosses (.053), as its rank says (road-layers.js):
// at .052 they were a millimetre apart the other way round and flickered through each other some 12 m off.
const pathLift=.056
const GRAVEL={surface:'gravel'},SHOULDER={highway:1.5,road:.7} // B2264
const pathOf=way=>way?.bike&&way.bike[0]!==cyclePaths.split&&look(way).paved?[way.bike[1]?red:grey,swept]:[look(way).path,walkway]
// B1411: asphalt lies a few millimetres over other surfaces, so where a cobbled or gravel street meets it
// the main road wins instead of the two flickering in one plane.
const lift=way=>way?.surface&&way.surface!=='asphalt'?.068:.074
// B1418: the carriageways of a tile on a 10 m grid, so a kerb line or lane dash that would run across
// another carriageway's asphalt in a junction is left out and the junction keeps one clean outline.
// B1746: its pieces, in short ones where it widens (street-edge-rules.js): put(from x, z, to x, z, half its width).
function pieces(w,put){
  let s=0
  for(let k=1;k<w.line.length;k++){
    const x=w.line[k-1][0],z=w.line[k-1][1],u=w.line[k][0],v=w.line[k][1],len=w.flare?Math.hypot(u-x,v-z):0
    if(!len||!flared(w,s,s+len)){put(x,z,u,v,w.width/2);s+=len;continue}
    const n=Math.max(1,Math.round(len/2)),dx=(u-x)/len,dz=(v-z)/len
    for(let i=0;i<n;i++){
      const a=len*i/n,b=len*(i+1)/n,r=flareAt(w,s+(a+b)/2,-1),l=flareAt(w,s+(a+b)/2,1),o=(l-r)/2
      put(x+dx*a+dz*o,z+dz*a-dx*o,x+dx*b+dz*o,z+dz*b-dx*o,w.width/2+(l+r)/2)
    }
    s+=len
  }
}
export const asphalt=ways=>finish(asphalting(ways))
// B1982: a way at a time, for the tile build (madeKerbs()). The pieces in one list of numbers, five each, and whose they are (cells.js).
function* asphalting(ways){
  const grid=new Cells(),pile=new Pile(),whose=[],C=10
  let way=null
  const put=(x,z,u,v,r)=>{
    const seg=whose.length,k=pile.room(5),{list}=pile
    whose.push(way);list[k]=x;list[k+1]=z;list[k+2]=u;list[k+3]=v;list[k+4]=r
    for(let i=Math.floor((Math.min(x,u)-r)/C);i<=Math.floor((Math.max(x,u)+r)/C);i++)
      for(let j=Math.floor((Math.min(z,v)-r)/C);j<=Math.floor((Math.max(z,v)+r)/C);j++)grid.put(i*8192+j,seg)
  }
  for(const w of ways)if(w.width>=5&&w.line?.length>1){if(late())yield;way=w;pieces(w,put)}
  grid.seal();way=null
  const at=pile.done()
  const other=(w,self)=>!(w===self||w.passage||self&&(self.passage||!!w.bridge!==!!self.bridge))
  // A way other than self (and not across a bridge or tunnel from it) whose asphalt covers x,z by margin.
  // skip: ways that do not count (B1747).
  const covers=(x,z,self,margin=.35,skip)=>{
    for(let n=grid.first(Math.floor(x/C)*8192+Math.floor(z/C));n>=0;n=grid.next(n)){
      const seg=grid.of(n),w=whose[seg],k=5*seg
      if(!other(w,self)||skip?.has(w))continue
      const a=at[k],b=at[k+1],dx=at[k+2]-a,dz=at[k+3]-b,l2=dx*dx+dz*dz,f=l2?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2)):0
      if(Math.hypot(x-a-dx*f,z-b-dz*f)<at[k+4]-margin)return w
    }
    return null
  }
  // B981: the pieces of those ways near a box, as capsules {way, a, b, r} for overlap-rules.js clip().
  covers.near=(x0,z0,x1,z1,self)=>{
    const out=new Set()
    for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++)
      for(let n=grid.first(i*8192+j);n>=0;n=grid.next(n)){const seg=grid.of(n);if(other(whose[seg],self))out.add(seg)}
    return [...out].map(seg=>({way:whose[seg],a:[at[5*seg],at[5*seg+1]],b:[at[5*seg+2],at[5*seg+3]],r:at[5*seg+4]}))
  }
  return covers
}
// B1418: turn arrows as convex pieces in a lane's frame (metres along, metres right), from turn:lanes letters
// (server/oneway.mjs): a shared shaft, a head straight on and an arm with a head to each side it turns.
export function arrowShape(letters){
  const out=[],bar=(p,q,w=.16)=>{
    const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2
    out.push([[p[0]+nx,p[1]+nz],[q[0]+nx,q[1]+nz],[q[0]-nx,q[1]-nz],[p[0]-nx,p[1]-nz]])
  }
  const head=(p,d)=>{const l=Math.hypot(...d),u=d[0]/l,v=d[1]/l;out.push([[p[0]+u*.9,p[1]+v*.9],[p[0]-v*.4,p[1]+u*.4],[p[0]+v*.4,p[1]-u*.4]])}
  if(!letters)return out
  bar([-2.4,0],[letters.includes('T')?1:0,0])
  if(letters.includes('T'))head([1,0],[1,0])
  for(const [c,s] of [['L',-1],['R',1],['l',-1],['r',1],['U',-1]])if(letters.includes(c)){
    if(c==='l'||c==='r'){bar([-.1,0],[.8,.55*s]);head([.8,.55*s],[1,.6*s])}
    else if(c==='U'){bar([0,0],[.6,-.3]);bar([.6,-.3],[0,-.75]);head([-.1,-.75],[-1,0])}
    else{bar([-.1,0],[.5,.45*s]);bar([.5,.45*s],[.5,.75*s]);head([.5,.75*s],[0,s])}
  }
  return out
}
// B1618: whether a way's pavements and kerbs stand on the kerb's lift: not a bridge's, nor a measured deck's (B958).
const raisedOn=t=>{const onGrades=t.grid&&t.grades?.length?t.grades:null;return way=>!!way&&!way.bridge&&!(onGrades&&carrier(onGrades,way))}
// B1964: whether arm a of junction j has a pavement on the side of arm b, a few metres past b's edge.
const pavedSide=(a,b,j)=>{
  const way=a.way
  if(way.width<6||!look(way).paved)return false
  let s=0,best=Infinity,at=0,sign=1
  for(let k=1;k<way.line.length;k++){
    const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z)
    if(len<.1){s+=len;continue}
    const dx=(u-x)/len,dz=(v-z)/len,f=Math.max(0,Math.min(len,(j.x-x)*dx+(j.z-z)*dz)),run=dx*a.dx+dz*a.dz,d=Math.hypot(x+dx*f-j.x,z+dz*f-j.z)+(1-Math.abs(run))
    if(d<best){best=d;at=s+f;sign=run<0?-1:1}
    s+=len
  }
  const side=(b.dx*a.dz-b.dz*a.dx)*sign>0?8:4
  return (edgesAt(way,Math.max(0,Math.min(s,at+sign*(b.width/2+3))))&side)!==0
}
// B1964: the corners of the junctions this tile owns that are rounded with asphalt, neither road having a pavement there
// (corner-rules.js): {j, a, b, f: the fillet, at: the middle of its arc}. Not on a bridge or a deck, or in a fork's entry.
export function* cornerFans(t){
  const raised=raisedOn(t),out=[]
  for(const j of kerbs(t).junctions){
    if(Math.round(j.x/300)*300!==t.x||Math.round(j.z/300)*300!==t.z)continue
    if(late())yield
    for(const [a,b] of cornersOf(j.arms||none)){
      if(!raised(a.way)||!raised(b.way)||pavedSide(a,b,j)||pavedSide(b,a,j))continue
      const f=fillet([j.x,j.z],a,b)
      if(f)out.push({j,a,b,f,at:f.arc[f.arc.length>>1]})
    }
  }
  return out
}
// How high over the ground a ramp's side is taken for a wall, not an open span, metres.
const RAMP=4.5
// The part of a convex polygon that lies inside, cut along the edge itself: [polygons]. Halved first where the edge runs
// through it more than once.
export function within(poly,inside,least=.5){
  const on=poly.map(([x,z])=>inside(x,z)),n=on.filter(Boolean).length,[x0,x1,z0,z1]=bounds(poly),size=Math.max(x1-x0,z1-z0)
  const turns=on.filter((v,i)=>v!==on[(i+1)%on.length]).length
  if(size>4.01||turns>2&&size>least){
    const axis=x1-x0>=z1-z0?0:1,at=axis?(z0+z1)/2:(x0+x1)/2
    return [false,true].flatMap(more=>{const half=clipAxis(poly,axis,at,more);return half.length<3?[]:within(half,inside,least)})
  }
  if(!n||n===poly.length)return n?[poly]:[]
  const out=[]
  poly.forEach((p,i)=>{
    const q=poly[(i+1)%poly.length]
    if(on[i])out.push(p)
    if(on[i]===on[(i+1)%poly.length])return
    let a=0,b=1
    for(let k=0;k<8;k++){const m=(a+b)/2;if(inside(p[0]+(q[0]-p[0])*m,p[1]+(q[1]-p[1])*m)===on[i])a=m;else b=m}
    const f=on[i]?a:b;out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])
  })
  return out.length<3?[]:[out]
}
// B957: the centres and radii of up to two junction patches a piece of road lies in (radius 0: none).
const away=[0,0,0,0,0,0],patches=hits=>[...hits[0]||[0,0,0],...hits[1]||[0,0,0]]
// B1668: snow: whether the plough's banks are laid along the kerbs (winter; the season is set once at load, season.js).
// triangulate(ring): the triangles of a ring as its corners' numbers, for whoever lays a lot or a field (road-mesh.js).
export function streetSurface(t,{snow=false,triangulate}={}){
  // Each vertex: position 3, colour 3, slush, meet 4, reach 2, kind, run, rank. row: one of them, filled again and again.
  const faces=[],mesh=vertexList([3,3,1,4,2,1,1,1]),row=new Float64Array(16)
  const layers=new Map(),grids=new Map()
  // B1241: a carriageway's corners carry its street's code (asphalt-rules.js) where other pieces have their pattern.
  // B1618: a lifted piece (a pavement, its kerb, a dropped kerb) stands on the kerb's lift (kerb-rules.js) as well.
  function emit(tri,h,paint,ground,cover,touch,kind,code=0,lifted=false){
    const base=mesh.count,order=rank(h,cover===marking?'paint':cover===bare?'bare':'surface') // B1610
    const r=paint.r,g=paint.g,b=paint.b,foot=typeof ground==='function'?ground:ground?(u,v)=>terrain(t,u,v):(u,v)=>t.height(u,v),shade=typeof cover==='function'
    const along=cover?.along
    row[3]=r;row[4]=g;row[5]=b;row[7]=touch[0];row[8]=touch[1];row[9]=touch[3];row[10]=touch[4];row[11]=touch[2];row[12]=touch[5];row[13]=code||kind;row[15]=order
    for(let k=0;k<tri.length;k++){
      const u=tri[k][0],v=tri[k][1]
      row[0]=u;row[1]=foot(u,v)+h+(lifted?raiseAt(u,v):0);row[2]=v
      // B1446: a cover may also say how far along its strip each corner lies, for stones and drains along it.
      row[6]=shade?cover(u,v):cover;row[14]=along?cover.along(u,v):0
      mesh.put(row)
    }
    for(let i=2;i<tri.length;i++)faces.push(base,base+i-1,base+i)
  }
  // B981: two carriageways in a fork (overlap-rules.js) are one surface: the one with the higher priority keeps its
  // asphalt where both lie, the other is cut away there, though their colour is the same.
  // B1768: and so are any two carriageways that cross or lie side by side: each has its own wheel tracks, patches and
  // edges, so outside the round junction patch (B957) the two still flickered through each other.
  // So are a road's own pieces, which overlap on the inside of every bend, and the plain patches of a junction or an entry,
  // and an asphalt footway that runs on under a carriageway a hand's breadth lower.
  const merged=(p,q)=>p.carriage||q.carriage
  // B2049: the floors built by hand here, with the height of their tops.
  const slabs=(t.floors||none).map(f=>({...f,y:f.top+(f.at?terrain(t,...f.at):0)}))
  function* lay(cell){
    // B1729: of two footways or pavements in one layer, the one with the lower code is laid first and kept whole: a
    // named pedestrian street's pavers (pavementCode, below 0) over an unnamed asphalt footway (0) that joins it.
    // B1745: of two footpaths the paved and the wider one (rankOf) goes on through the other.
    cell.sort((a,b)=>b.h-a.h||(a.carriage||b.carriage?0:b.prio-a.prio)||a.kind-b.kind||b.prio-a.prio||(a.carriage||b.carriage?0:a.code-b.code))
    for(let i=0;i<cell.length;i++){
      if(late())yield
      const p=cell[i]
      let parts=[p.poly]
      if(!p.carriage)for(const f of slabs){
        if(p.left>=f.right||p.right<=f.left||p.top>=f.bottom||p.bottom<=f.top0)continue
        const x=(Math.max(p.left,f.left)+Math.min(p.right,f.right))/2,z=(Math.max(p.top,f.top0)+Math.min(p.bottom,f.bottom))/2
        if(!hidden(p.ground(x,z)+p.h,f.y))continue
        const next=[]
        for(const piece of parts)subtract(piece,f,next)
        parts=next
      }
      for(let j=0;j<i&&parts.length;j++){
        const q=cell[j]
        if(p.left>=q.right||p.right<=q.left||p.top>=q.bottom||p.bottom<=q.top)continue
        // B1729: one colour at one height is one surface only where both are carriageway asphalt (crossing in a junction,
        // B957) or both look alike. A named footway's herringbone pavers and an unnamed footway's asphalt share the path
        // colour and the lift: they were never cut, lay in one plane and fought at any distance (the asphalt patch on a
        // square's pavers, its overlap speckled); so were two streets' pavements laid in their own frames at a corner.
        // Pieces of one colour at different heights stay uncut: the step between them would open on the ground.
        const one=p.color===q.color&&(p.h!==q.h||p.carriage&&q.carriage||p.kind===q.kind&&p.code===q.code)
        if(one&&!merged(p,q))continue
        const next=[]
        for(const piece of parts)subtract(piece,q,next)
        // Most only share a box: nothing is cut, and their heights need not be asked for.
        if(next.length===parts.length&&next.every((v,k)=>v===parts[k]))continue
        // A bridge and the street under it must both survive.
        const x=(Math.max(p.left,q.left)+Math.min(p.right,q.right))/2
        const z=(Math.max(p.top,q.top)+Math.min(p.bottom,q.bottom))/2
        if(Math.abs(p.ground(x,z)-q.ground(x,z))>.1)continue
        parts=next
      }
      for(const tri of parts)emit(tri,p.h,p.paint,p.ground,p.cover,p.touch,p.kind,p.code,p.lifted)
    }
  }
  // B1411: the pattern of what is laid now (road-surface.js), 0 for asphalt, pavements and markings.
  let paving=0
  // B1241, B1278: the code of the asphalt carriageway laid now (asphalt-rules.js): its wear and which kerbs it has.
  // B981: and which of its edges meet a fork partner's asphalt (no kerb, bank or dark edge there).
  let street=0
  // B1646: and the old town it lies in (ground-detail-rules.js oldTownAt), by its middle.
  const worn=new Map()
  const known=way=>{
    if(!worn.has(way)){
      const m=way?.line?.[way.line.length>>1],labels=m&&t.areas?.length?labelsAt(t.areas,m[0],m[1]):[]
      worn.set(way,{wear:wearOf(way,labels),old:m?oldTownAt(labels,m[0],m[1]):null})
    }
    return worn.get(way)
  }
  // B1646: an old town's setts and paving stones, and its narrow streets the map says nothing of, are cobbles.
  const cobblesOf=way=>!!way&&cobbled(way,known(way).old)
  const patternOf=way=>cobblesOf(way)?COBBLES:pattern(way)
  const lookOf=way=>cobblesOf(way)&&look(way).lined?{...look(way),lined:false}:look(way)
  const codeOf=(way,kerbs=0,meets=0)=>{
    if(patternOf(way))return 0
    return streetCode(known(way).wear,kerbs&~meets,meets,!!way&&!raised(way)||wild(way)) // B1750: no covers on a bridge, B2264: nor in the country
  }
  // B1646: a street's pavement W metres wide (side: -1 right, 1 left, 0 either): asphalt, split for bikes where it is
  // wide and the street has no cycle lanes and no cycle path beside it, cobbles by an old town's cobbled street.
  const walkCode=(way,W,beside=false)=>{
    if(!way)return pavementCode('asphalt')
    const kind=pavementKind(way,{old:known(way).old,W,cycle:!!way.cycle?.some(c=>c>0),beside})
    return pavementCode(kind,known(way).wear,kind==='split'?bikeWidth(W):0)
  }
  // B1646: a footway's pattern and code: cobbles in an old town, pavers on a pedestrian street, else asphalt or the
  // map's own surface. A cycle path keeps its own (B1447).
  const footway=(way,film)=>{
    if(film===swept)return [0,0]
    const kind=way?.bike?(way.surface?null:'asphalt'):footwayKind(way,way?known(way).old:null)
    return kind==='cobbles'?[COBBLES,0]:kind==='pavers'?[0,pavementCode('pavers')]:kind==='asphalt'?[0,0]:[pattern(way),0]
  }
  // B1745: which of two footpaths goes on where they meet: the paved one, the wider one; and how the ends are cut there.
  const rankOf=way=>{const [film]=[pathOf(way)[1]],[kind,code]=footway(way,film);return (look(way).paved?10:1)+way.width-(kind+code)*.001-pattern(way)*.0001}
  let joined=null
  const joins=()=>joined??=pathJoins([...t.ways||[],...t.reach||[]],rankOf)
  // The streets with a raised pavement by 20 m cell, and whether a footpath w metres wide at x,z lies on one's pavement:
  // 2 along the street, 1 across it, 0 not.
  let walks=null
  // A plain footway stays under a pavement divided for bikes and walkers (B1646): that one shows both, and the footway
  // would cut its red half in two.
  const wayside=(x,z,dx,dz,w,plain)=>{
    if(!walks){
      walks=new Map()
      for(const way of [...t.ways||[],...t.reach||[]])if(way.width>=6&&!way.passage&&way.line?.length>1&&look(way).paved&&raised(way)){
        const r=way.width/2+shared.width(way)+2
        for(let k=1,s=0;k<way.line.length;k++){
          const [a,b]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-a,v-b)
          if(len<.1){s+=len;continue}
          const W=shared.width(way),e={way,a,b,dx:(u-a)/len,dz:(v-b)/len,len,s,W,split:pavementKind(way,{old:known(way).old,W,cycle:!!way.cycle?.some(c=>c>0),beside:false})==='split'}
          for(let i=Math.floor((Math.min(a,u)-r)/20);i<=Math.floor((Math.max(a,u)+r)/20);i++)
            for(let j=Math.floor((Math.min(b,v)-r)/20);j<=Math.floor((Math.max(b,v)+r)/20);j++){const c=i*65536+j,l=walks.get(c);if(l)l.push(e);else walks.set(c,[e])}
          s+=len
        }
      }
    }
    const l=walks.get(Math.floor(x/20)*65536+Math.floor(z/20))
    let on=0
    if(l)for(const e of l){
      if(plain&&e.split)continue
      const f=(x-e.a)*e.dx+(z-e.b)*e.dz,lat=(x-e.a)*e.dz-(z-e.b)*e.dx
      if(f<0||f>e.len)continue
      const side=lat>0?1:-1,out=Math.abs(lat)-e.way.width/2-flareAt(e.way,e.s+f,side)
      if(out-w/2<e.W-.1&&out+w/2>KERB.stone+.1&&out>0&&edgesAt(e.way,e.s+f)&(side>0?8:4)&&!filledAt(e.way,e.s+f,side)){if(Math.abs(e.dx*dx+e.dz*dz)>.85)return 2;on=1}
    }
    return on
  }
  // Where along it a footpath is laid over a pavement and on the kerb's lift: [from, to, …] in metres. Only one that runs
  // along the street for a while, then to where it leaves the pavement; one that just crosses it ends at its edge.
  const over=new Map()
  const overs=way=>{
    let out=over.get(way)
    if(out)return out
    over.set(way,out=[])
    if(!raised(way))return out
    let s=0,from=-1,along=0,last=0
    const close=(to,end)=>{if(from>=0&&along>=(end||from===0?3:5))out.push(from,to);from=-1;along=0}
    for(let k=1;k<way.line.length;k++){
      const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z)
      if(len<.1){s+=len;continue}
      const n=Math.max(1,Math.round(len/1.5)),dx=(u-x)/len,dz=(v-z)/len
      for(let i=0;i<n;i++){
        const f=(i+.5)/n,on=wayside(x+(u-x)*f,z+(v-z)*f,dx,dz,way.width,!way.bike),a=s+len*i/n
        if(on){if(from<0)from=a;if(on>1)along+=len/n}else close(a,false)
      }
      s+=len
    }
    close(s+9,true)
    return out
  }
  const above=(way,s)=>{const l=overs(way);for(let i=0;i<l.length;i+=2)if(s>=l[i]&&s<=l[i+1])return true;return false}
  // B1745: a piece of a footpath: its ends cut where it meets another (path-joins-rules.js), and over the pavement beside
  // a street. half: only a part of its width (a split cycle path's), which stops short of the other path.
  const OVER=.0055
  function footpath(point,d,len,offset,w,h,color,ground,film,way,run,half=false){
    const cut=run==null?null:joins().get(way),s0=run+d-len/2,s1=run+d+len/2
    let a=d-len/2-.03,b=d+len/2+.03
    const stops=[],first=cut?.start,last=cut?.end
    if(first&&s0<first.within){if(s0<.15)a-=first.extend;stops.push(first.within-run)}
    if(last&&cut.total-s1<last.within){if(cut.total-s1<.15)b+=last.extend;stops.push(cut.total-last.within-run)}
    const high=run==null?[]:overs(way)
    for(const s of high)stops.push(s-run)
    // B2157: none under the steps of a mapped stair: it lay a hand below them and showed through.
    const stairs=stairsIn(t.grades).length?s=>{const p=point(s,offset);const g=stairAt(t.grades,p[0],p[1],-.4),q=g&&nearest(g.line,p[0],p[1]);return !!q&&q.s>.05&&q.s<g.length-.05}:null
    if(stairs){let was=stairs(a);for(let s=a+.4;s<b;s+=.4)if(stairs(s)!==was){was=!was;stops.push(s-.2)}}
    prio=way?rankOf(way):0
    const lay=(p,q,planes,up,o0=offset-w/2,o1=offset+w/2)=>{
      const m=(p+q)/2,l=q-p
      if(!planes&&!up)return strip(point,m,l,offset,w,h,color,ground,film,away)
      const poly=[[p,o0],[p,o1],[q,o1],[q,o0]].map(([s,o])=>point(s,o)),kept=planes?clipTo(poly,planes):poly
      if(kept.length>2)area(kept,up?h+OVER:h,color,ground,film,away,up)
    }
    const at=[a,...stops.filter(s=>s>a+.05&&s<b-.05).sort((p,q)=>p-q),b]
    for(let i=1;i<at.length;i++){
      const p=at[i-1],q=at[i],s=run+(p+q)/2;if(stairs?.((p+q)/2))continue
      const up=high.length>0&&above(way,Math.max(0,s))
      let planes=null
      for(const e of [first&&s<first.within&&first,last&&s>cut.total-last.within&&last])if(e)planes=[...planes||[],...half?e.near:e.planes]
      // On the lift it is cut lengthwise too, where the lift ends within its width: over that the path hung centimetres
      // above the pavement's slope, and hid its own bicycles.
      if(up)for(const [e,f] of steps(point,p,q,offset)){
        const n=8,l=[],rise=k=>{const [x,z]=point((e+f)/2,offset+w*(k/n-.5));return raiseAt(x,z)}
        // Level at its edges and quarters (most of it, up on the pavement): in one piece.
        const r0=rise(0),r2=rise(2),r4=rise(4),r6=rise(6),r8=rise(8)
        if(Math.max(r0,r2,r4,r6,r8)-Math.min(r0,r2,r4,r6,r8)<.002){lay(e,f,planes,true);continue}
        l.push(r0,rise(1),r2,rise(3),r4,rise(5),r6,rise(7),r8)
        const cut=(a,b)=>{
          let far=.01,at=-1
          for(let k=a+1;k<b;k++){const d=Math.abs(l[k]-l[a]-(l[b]-l[a])*(k-a)/(b-a));if(d>far){far=d;at=k}}
          if(at<0)lay(e,f,planes,true,offset+w*(a/n-.5),offset+w*(b/n-.5))
          else{cut(a,at);cut(at,b)}
        }
        cut(0,n)
      }
      else lay(p,q,planes,false)
    }
    prio=0
  }
  // B1646: the cycle paths round the tile by 20 m cell, and whether one runs along a pavement's middle (from a to b)
  // within reach metres: then the pavement is not split, so the bike way is not laid twice.
  let bikes=null
  const bikeAlong=(a,b,reach)=>{
    if(!bikes){
      bikes=new Map()
      for(const w of [...t.ways||[],...t.reach||[]])if(w.bike&&w.width<=3.5&&w.line?.length>1)for(let k=1;k<w.line.length;k++){
        const p=w.line[k-1],q=w.line[k]
        for(let i=Math.floor((Math.min(p[0],q[0])-8)/20);i<=Math.floor((Math.max(p[0],q[0])+8)/20);i++)
          for(let j=Math.floor((Math.min(p[1],q[1])-8)/20);j<=Math.floor((Math.max(p[1],q[1])+8)/20);j++){const c=i*65536+j;if(!bikes.has(c))bikes.set(c,[]);bikes.get(c).push([p,q])}
      }
    }
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
    for(const f of [.2,.5,.8]){
      const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
      for(const [p,q] of bikes.get(Math.floor(x/20)*65536+Math.floor(z/20))||[]){
        const ux=q[0]-p[0],uz=q[1]-p[1],l=Math.hypot(ux,uz)
        if(l<.5||Math.abs((ux*dx+uz*dz)/l)<.85)continue
        const g=Math.max(0,Math.min(1,((x-p[0])*ux+(z-p[1])*uz)/(l*l)))
        if(Math.hypot(x-p[0]-ux*g,z-p[1]-uz*g)<reach)return true
      }
    }
    return false
  }
  // B981: the carriageway laid now and its priority (overlap-rules.js), for lay(); null for everything else.
  let roadway=null,prio=0
  // B1729: a fork's entry patch is carriageway asphalt too, though it belongs to no one way.
  let entryPatch=false
  // The tile's forks: each carriageway with the others whose strip runs into its own at a sharp angle.
  let pairs
  const pairAll=()=>pairing([...t.ways||[],...t.reach||[]],undefined,[t.x-200,t.z-200,t.x+200,t.z+200])
  const partnersOf=way=>way?(pairs??=finish(pairAll())).get(way):undefined
  // B2448: whether the lines between the lanes end at this one's asphalt, as where two streets fork. At a drive or a track (under 5 m), which
  // may run along under a highway's edge for tens of metres before it leaves it, the highway's middle line goes on.
  const parts=(way,w)=>w.width>=5||way.width<5
  // B1618: the junctions, asphalt and crossings round the tile and the kerb's lift, shared with footing() (kerbs()).
  const shared=kerbs(t),raiseAt=shared.raise
  const near=()=>shared.junctions
  const under=(x,z,self,margin,skip)=>shared.under(x,z,self,margin,skip)
  // B1747: the ways that carry this one on, past its ends and nearly straight. Their strips are measured with round ends
  // (asphalt()), so half a street's width of the next way lay over this one's end, and its cycle lane broke off there as at
  // the mouth of a side street, its lane lines too.
  const nodeOf=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
  let endings=null
  const nexts=new Map()
  const onward=way=>{
    if(!way?.line)return undefined
    let list=nexts.get(way)
    if(list)return list
    if(!endings){
      endings=new Map()
      for(const w of [...t.ways||[],...t.reach||[]])if(w.width>=5&&w.line?.length>1)for(const [p,q] of [[w.line[0],w.line[1]],[w.line.at(-1),w.line.at(-2)]]){
        const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,k=nodeOf(p)
        if(!endings.has(k))endings.set(k,[])
        endings.get(k).push({w,dx:(q[0]-p[0])/l,dz:(q[1]-p[1])/l})
      }
    }
    nexts.set(way,list=new Set())
    for(const p of [way.line[0],way.line.at(-1)]){
      const ends=endings.get(nodeOf(p))||[]
      for(const a of ends)if(a.w===way)for(const b of ends)if(b.w!==way&&a.dx*b.dx+a.dz*b.dz<-KERB.parallel)list.add(b.w)
    }
    return list
  }
  const capsNear=(x0,z0,x1,z1,self)=>shared.under.near(x0,z0,x1,z1,self)
  // B1768: the pieces of other carriageways that reach the box round these points (and a hand past it), as short ways for
  // overlap-rules.js sides() and inside().
  const beside=(points,self)=>{
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),x0=Math.min(...xs)-.4,x1=Math.max(...xs)+.4,z0=Math.min(...zs)-.4,z1=Math.max(...zs)+.4
    return capsNear(x0,z0,x1,z1,self).filter(({a,b,r})=>Math.min(a[0],b[0])-r<x1&&Math.max(a[0],b[0])+r>x0&&Math.min(a[1],b[1])-r<z1&&Math.max(a[1],b[1])+r>z0)
      .map(({a,b,r})=>({line:[a,b],width:2*r}))
  }
  // B1539: the zebra crossings of the junctions round the tile (markings-rules.js), by way, each with its middle and
  // heading, so the lane lines leave them and their stop lines clear.
  // B978: and the crossings OpenStreetMap maps (tile.crossings), which replace the derived ones where they meet
  // (crossings-rules.js merge); unmarked ones and lights over plain asphalt carry no stripes.
  let crossed
  const zebrasOf=way=>{
    if(!crossed){
      crossed=new Map()
      for(const z of shared.zebras){
        if(!crossed.has(z.way))crossed.set(z.way,[])
        crossed.get(z.way).push(z)
      }
    }
    return crossed.get(way)||[]
  }
  // Whether x,z on a way lies within reach (metres along it) of its crossings' paint.
  const onZebra=(way,x,z,reach=0)=>zebrasOf(way).some(({p,dir,near,far,paint})=>paint&&Math.abs((x-p[0])*dir[0]+(z-p[1])*dir[1])<Math.abs(far-near)/2+zebra.gap+zebra.stop+.4+reach)
  // A way's own deck, else the measured road or the ground (B1419): never the deck of a bridge above it.
  // B1500: a bridge humped over water (overWater) is laid in pieces of a metre, so its strips follow the hump.
  const on=way=>Object.assign((u,v)=>deck(t,u,v,way)??laidAt(t,u,v),{fine:!!way?.bridge&&overWater(t,way).lift>0,high:!!way&&!raised(way)})
  // B1618: a pavement strip's inner edge, metres from its carriageway (its slush counts from there).
  let walkFrom=0
  const raised=raisedOn(t)
  // B1618: the granite face of a raised kerb from a to b (points on the carriageway's edge), from under the asphalt's
  // edge up to the kerb's top; run: metres along the kerb at each end, for its stones. Triangles of the same mesh.
  const face=shade(granite)
  function wall(a,b,runA,runB,ground){
    const ra=raiseAt(...a),rb=raiseAt(...b)
    if(ra<.004&&rb<.004)return
    const ga=ground(...a),gb=ground(...b),base=mesh.count,order=rank(.067,'surface')
    for(const [[u,v],y,run] of [[a,ga+.055,runA],[b,gb+.055,runB],[b,gb+.067+rb,runB],[a,ga+.067+ra,runA]]){
      mesh.add(u,y,v,face.r,face.g,face.b,4.12,0,0,0,0,0,0,0,run,order)
    }
    faces.push(base,base+1,base+2,base,base+2,base+3)
  }
  // B1618: where along a piece (from a to b metres, at offset o) the kerb's lift changes: runs of one lift, and half
  // metre steps where it eases, so the pieces' corners follow it.
  function steps(point,a,b,o){
    const n=Math.max(1,Math.ceil((b-a)/.5)),at=i=>a+(b-a)*i/n,r=[],out=[]
    for(let i=0;i<=n;i++)r.push(raiseAt(...point(at(i),o)))
    let start=0
    for(let i=1;i<=n;i++){
      if(Math.abs(r[i]-r[i-1])<.001&&Math.abs(r[i]-r[start])<.001)continue
      if(i-1>start)out.push([at(start),at(i-1)])
      out.push([at(i-1),at(i)]);start=i
    }
    if(start<n)out.push([at(start),at(n)])
    return out
  }
  // B1618: the houses of the tile by 20 m cell, for the walls a pavement meets (kerb-rules.js wallAhead).
  let homes=null
  const housesNear=(x0,z0,x1,z1)=>{
    if(!homes){
      homes=new Map()
      for(const b of t.solids||[])if(b.line?.length>2&&b.minX!=null&&!b.beyond&&!b.parkHouse)for(let i=Math.floor(b.minX/20);i<=Math.floor(b.maxX/20);i++)for(let j=Math.floor(b.minZ/20);j<=Math.floor(b.maxZ/20);j++){const k=i*65536+j;if(!homes.has(k))homes.set(k,[]);homes.get(k).push(b)}
    }
    const out=new Set()
    for(let i=Math.floor(x0/20);i<=Math.floor(x1/20);i++)for(let j=Math.floor(z0/20);j<=Math.floor(z1/20);j++)for(const b of homes.get(i*65536+j)||[])out.add(b)
    return out
  }
  const ownTile=([x,z])=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const lotAt=(x,z)=>(t.lots||[]).some(l=>l.ring&&inRing(l.ring,x,z))
  const trackNear=(x,z,r)=>[...t.rails||[],...t.trams||[]].some(l=>lineGap(l,x,z)<r)
  // B2434: a drive to a yard (country-yard-job.js) goes through a front garden's fence.
  const driveNear=(x,z,r)=>!!t.drives?.some(([a,b,c,d])=>{const u=c-a,v=d-b,s=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return Math.hypot(a+u*s-x,b+v*s-z)<r})
  const wayNear=(x,z,r)=>[...t.ways||[]].some(w=>w.line&&lineGap(w.line,x,z)<w.width/2+r)
  // B1618: a street's pavement on one side of a piece (from-to metres along it): as wide as its class (kerb-rules.js
  // walkWidth) but never into a house, with its kerb and the kerb's face; and what lies between it and a house's wall
  // close by (frontage): paving to the wall, or a front garden behind a low edge and a hedge or fence.
  function walk(point,d,len,width,side,way,ground){
    const W=way?shared.width(way):2,lifted=raised(way),half=width/2,from=d-len/2-.02,to=d+len/2+.02,reachOut=W+12
    const probes=[0,1/3,2/3,1].map(f=>{const s=from+(to-from)*f,[x,z]=point(s,side*half),[u,v]=point(s,side*(half+1));const hit=wallAhead(housesNear,x,z,u-x,v-z,reachOut),d=hit?openingAhead(x,z,u-x,v-z,hit.d):Infinity;return {s,hit:d<Infinity?{...hit,d}:hit}}) // B2067: or an opening in the ground
    const room=Math.min(...probes.map(p=>p.hit?p.hit.d:Infinity)),Wp=Math.max(KERB.stone,Math.min(W,room-.03))
    // B1646: what the pavement is made of; the kerb keeps the street's wear alone.
    const kerbCode=street,walkCoded=walkCode(way,Wp,bikeWidth(Wp)>0&&bikeAlong(point(from,side*(half+Wp/2)),point(to,side*(half+Wp/2)),Wp/2+3))
    // B1668: the walkers' outer edge, where winter's snow lies thicker: the house's wall a few metres off (the paving to
    // it laid below), else the pavement's own edge; the same for the pavement and its paving, so they meet unseen.
    const outer=room-.03<=Wp+8?room-.03:Wp
    for(const [s0,s1] of lifted?steps(point,from,to,side*(half+.25)):[[from,to]]){
      const m=(s0+s1)/2,l=s1-s0
      street=walkCoded;strip(point,m,l,side*(half+Wp/2),Wp,.061,pave,ground,sidewalk,edged(outer),lifted);street=kerbCode
      strip(point,m,l,side*(half+.25),.5,.067,granite,ground,kerbstone,away,lifted)
      if(lifted)wall(point(s0,side*half),point(s1,side*half),s0,s1,ground)
    }
    if(snow)bank(point,from,to,side,half,Wp,way,ground,lifted)
    if(!ownTile(point(d)))return
    const m=point(d,0),labels=t.areas?.length?labelsAt(t.areas,m[0],m[1]):[],town=prewar.has(labels[3])||tallinnWood.has(labels[3])
    for(let i=0;i<3;i++){
      const p=probes[i],q=probes[i+1]
      if(!p.hit||!q.hit)continue
      const near=p.hit.d<=q.hit.d?p.hit:q.hit,outer=near.d-.03,gap=outer-Wp,rule=frontage(near.house.kind||'',gap,{town})
      if(!rule.fill)continue
      const mid=point((p.s+q.s)/2,side*(half+Wp+gap/2))
      if(lotAt(...mid)||trackNear(...mid,gap/2+2))continue
      if(rule.fill==='paving'){street=walkCoded;walkFrom=Wp;strip(point,(p.s+q.s)/2,q.s-p.s,side*(half+Wp+gap/2),gap,.061,pave,ground,sidewalk,edged(outer),lifted);walkFrom=0;street=kerbCode;continue}
      garden(point,p.s,q.s,side,half+Wp,rule.edge,near.house)
    }
  }
  // B2264: the gravel beside a road in the country (road-joins.js edges), wider along a highway. It is no footpath: slits() leaves it be.
  function shoulder(point,d,len,width,side,way,ground){
    const w=sectionOf(way)?.shoulder||(way.road!==undefined?SHOULDER.highway:SHOULDER.road),kept=walked // B2448: by its kind
    walked=null;paving=pattern(GRAVEL);prio=-1
    strip(point,d,len+.04,side*(width/2+w/2-.05),w+.1,.05,look(GRAVEL).path,ground,walkway,away)
    walked=kept;paving=prio=0
  }
  // B1668: a pavement's outer edge, metres from the kerb's face, rides in its touch as a negative reach (no junction
  // patch reads it: their radius must be over .1), for winter's thicker snow along a wall.
  function edged(o){return [0,0,0,0,0,-o]}
  // B1668: the other ways round the tile by 20 m cell, for where a bank is cut: a side street, a driveway or a path that
  // comes across the kerb.
  let across=null
  const crosses=(way,x,z,dx,dz)=>{
    if(!across){
      across=new Map()
      for(const w of [...t.ways||[],...t.reach||[]])if(w.line?.length>1)for(let k=1;k<w.line.length;k++){
        const p=w.line[k-1],q=w.line[k],r=(w.width||2)/2+BANK.clear.way
        for(let i=Math.floor((Math.min(p[0],q[0])-r)/20);i<=Math.floor((Math.max(p[0],q[0])+r)/20);i++)
          for(let j=Math.floor((Math.min(p[1],q[1])-r)/20);j<=Math.floor((Math.max(p[1],q[1])+r)/20);j++){const c=i*65536+j;if(!across.has(c))across.set(c,[]);across.get(c).push([w,p,q])}
      }
    }
    for(const [w,p,q] of across.get(Math.floor(x/20)*65536+Math.floor(z/20))||[]){
      if(w===way)continue
      const ux=q[0]-p[0],uz=q[1]-p[1],l=Math.hypot(ux,uz)
      if(l<.3||Math.abs((ux*dx+uz*dz)/l)>.85)continue // one running along the street (its other half, a parallel path)
      const g=Math.max(0,Math.min(1,((x-p[0])*ux+(z-p[1])*uz)/(l*l)))
      if(Math.hypot(x-p[0]-ux*g,z-p[1]-uz*g)<(w.width||2)/2+BANK.clear.way)return true
    }
    return false
  }
  // B1668: the plough's snow bank along the kerb of a street's piece from a to b on one side (snow-bank-rules.js), its
  // heap laid into this mesh like the blocks (no draw call of its own), each face by the tile its middle lies in. Cut
  // at crossings (painted or not), where another way comes across, by bus and tram stops; narrower on a narrow pavement.
  // Its vertices: slush 10 + the share across the heap (0 the road's foot), meet.x the share of the crest's height.
  const snowPaint=shade(0xeef1f4)
  function bank(point,a,b,side,half,room,way,ground,lifted){
    const [x0,z0]=point(a,0),[x1,z1]=point(a+1,0),dx=x1-x0,dz=z1-z0
    const stops=t.stops||[],zebras=zebrasOf(way)
    const cut=s=>{
      const [x,z]=point(s,side*(half+.3))
      return zebras.some(({p,dir,near,far})=>Math.abs((x-p[0])*dir[0]+(z-p[1])*dir[1])<Math.abs(far-near)/2+BANK.clear.zebra)||
        stops.some(([u,v])=>Math.hypot(u-x,v-z)<BANK.clear.stop)||crosses(way,x,z,dx,dz)
    }
    const sections=bankSections(a,b,s=>point(s,side*half),cut,room)
    if(!sections.length)return
    const {points:ps,faces:fs}=bankMesh(sections),at=[]
    for(const [s,o,y,c,k] of ps){
      const [u,v]=point(s,side*(half+o)),g=typeof ground==='function'?ground(u,v):terrain(t,u,v)
      at.push([u,g+(o<0?lift(way):.067+(lifted?raiseAt(u,v):0))+y,v,c,k,s])
    }
    // Counter-clockwise from above, whichever side of the street it lies on.
    const up=([a,b,c])=>{const p=at[a],q=at[b],r=at[c];return (q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])}
    const flip=fs.reduce((sum,f)=>sum+up(f),0)<0
    const base=mesh.count,used=new Map()
    for(const f of fs){
      const cx=(at[f[0]][0]+at[f[1]][0]+at[f[2]][0])/3,cz=(at[f[0]][2]+at[f[1]][2]+at[f[2]][2])/3
      if(!ownTile([cx,cz]))continue
      const ids=f.map(i=>{
        if(!used.has(i)){
          const [u,y,v,c,k,s]=at[i]
          used.set(i,base+used.size)
          mesh.add(u,y,v,snowPaint.r,snowPaint.g,snowPaint.b,10+c,k,0,0,0,0,0,0,s,0)
        }
        return used.get(i)
      })
      faces.push(...(flip?[ids[0],ids[2],ids[1]]:ids))
    }
  }
  // B1618: a front garden's edge along a pavement from s0 to s1 at offset o: a low concrete edging and a hedge or a low
  // fence of posts and rails, as blocks of the surface (no draw call), with gaps where a path or drive comes through.
  function garden(point,s0,s1,side,o,edge,house){
    const [ax,az]=point(0,0),[bx,bz]=point(1,0),a=Math.atan2(bx-ax,bz-az)
    const seed=Math.abs(Math.round((house.minX||0)*7+(house.minZ||0)*3))
    const wood=[0xe9e4d6,0x6b4a32,0x5b7a5a,0xd9cfb8][seed%4]
    const n=Math.max(1,Math.round((s1-s0)/1.8)),step=(s1-s0)/n
    for(let i=0;i<n;i++){
      const c=s0+step*(i+.5),[x,z]=point(c,side*(o+.06)),[hx,hz]=point(c,side*(o+.45))
      if(wayNear(x,z,.9)||wayNear(hx,hz,.9)||driveNear(hx,hz,2.3))continue
      const y=terrain(t,x,z)
      block(x,z,y-.02,.08,.12,step+.01,a,0xa8a7a2)
      if(edge==='hedge'){block(hx,hz,y-.02,.6,.78,step+.02,a,0x3b7031,.88);t.props?.push(slab(hx,hz,.6,step,y+.8,a))}
      else{
        const [px,pz]=point(c-step/2+.05,side*(o+.25))
        block(px,pz,y-.02,.07,.95,.07,a,wood)
        const [rx,rz]=point(c,side*(o+.25))
        for(const h of [.35,.8])block(rx,rz,y+h,.035,.07,step,a,wood)
        t.props?.push(slab(rx,rz,.1,step,y+.95,a))
      }
    }
  }
  function strip(point,d,length,offset,width,h,color,ground=false,cover=bare,touch=away,lifted=false){
    // A carriageway knows how far across it each corner lies.
    // B1446: a kerb knows how far from the road each corner lies: 4.05 at the road, 4.55 at the pavement.
    if(cover===lane||cover===kerbstone||cover===sidewalk){
      // B1652: walkFrom as it is now: the pieces' corners are counted when the tile's layers are laid, after it is 0 again,
      // so the paving to a house counted from 0 and drew the kerb's snow bank down the middle of a wide pavement.
      const [x,z]=point(d,offset),[u,v]=point(d,offset+1),[f,g]=point(d+1,offset),s=Math.sign(offset),c=cover,inner=walkFrom
      // B1746: by an edge that moves (point slants it) from that edge, not square to the middle line.
      const ax=u-x,az=v-z,fx=f-x,fz=g-z,slant=Math.abs(ax*fx+az*fz)>1e-6?ax*fz-az*fx:0
      const off=slant?(X,Z)=>((X-x)*fz-(Z-z)*fx)/slant:(X,Z)=>(X-x)*ax+(Z-z)*az
      cover=c===lane?(X,Z)=>off(X,Z)/(width/2):c===kerbstone?(X,Z)=>4.3+s*off(X,Z):(X,Z)=>walkAt(inner+width/2+s*off(X,Z))
      cover.along=slant?(X,Z)=>d+(ax*(Z-z)-az*(X-x))/slant:(X,Z)=>d+(X-x)*fx+(Z-z)*fz
    }
    area([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>point(d+i*length/2,offset+j*width/2)),h,color,ground,cover,touch,lifted)
  }
  // Any convex polygon, cut along the terrain grid like the strips.
  // B1925: the pavements and footpaths laid, for what is left between them (slits()).
  let walked=[],whole=false
  function area(poly,h,color,ground=false,cover=bare,touch=away,lifted=false){
    const paint=shade(color),[x0,x1,z0,z1]=bounds(poly)
    if(walked&&cover!==bare&&cover!==marking&&!roadway&&x1>t.x-151&&x0<t.x+151&&z1>t.z-151&&z0<t.z+151){
      const v=typeof cover==='function'?cover(...poly[0]):cover
      if(v>=walkway&&v<6)walked.push({poly,h,color,ground,cover,touch,lifted,paving,street,y:typeof ground==='function'?ground:null,high:ground.high})
    }
    // Near a measured crossing the ground mesh is finer (city.js), and so is everything on it.
    const step=ground?.fine?humped:t.grades?.length&&graded(t.grades,(x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2)||gaveWay(t,x0,x1,z0,z1)?fine:coarse
    const start=v=>Math.floor((v+150)/step)*step-150
    for(let x=Math.max(t.x-150,start(x0));x<Math.min(t.x+150,x1);x+=step){
      for(let z=Math.max(t.z-150,start(z0));z<Math.min(t.z+150,z1);z+=step){
        // B1745: cut only by the sides it crosses; most pieces lie within one square and one of its triangles.
        let cell=poly
        if(x0<x)cell=clipAxis(cell,0,x,true)
        if(z0<z&&cell.length>=3)cell=clipAxis(cell,1,z,true)
        if(x1>x+step&&cell.length>=3)cell=clipAxis(cell,0,x+step,false)
        if(z1>z+step&&cell.length>=3)cell=clipAxis(cell,1,z+step,false)
        if(cell.length<3)continue
        let low=Infinity,high=-Infinity
        for(let k=0;k<cell.length;k++){const e=cell[k][0]+cell[k][1]-x-z-step;if(e<low)low=e;if(e>high)high=e}
        for(let side=-1;side<2;side+=2){
          if(side<0?low>0:high<0)continue
          const tri=(side<0?high<=0:low>=0)?cell:clip(cell,p=>side*(p[0]+p[1]-x-z-step))
          if(tri.length<3)continue
          if(cover===bare||cover===marking){emit(tri,h,paint,ground,cover,touch,paving,0,lifted);continue}
          // B1964: a corner's fan stays whole under the roads: cut along their edges it would leave hairlines of lawn.
          if(whole){emit(tri,h,paint,ground,cover,touch,paving,street,lifted);continue}
          const sign=winding(tri)
          if(!sign)continue
          // Only compare surfaces within the same triangle of terrain.
          const col=Math.round((x-t.x+150)/step),row=Math.round((z-t.z+150)/step)
          const key=step===humped?1e7+(col*289+row)*2+(side>0?1:0):(col*96+row)*4+(step===fine?2:0)+(side>0?1:0)
          let group=layers.get(key)
          if(!group)layers.set(key,group=[])
          // B1729: and which grids the pieces of each coarse cell are cut on (finer near a measured crossing, by the
          // middle of the whole piece), so a cell with both is laid as one (build()).
          if(step!==humped){
            const cell=Math.floor((x+step/2-t.x+150)/coarse)*16+Math.floor((z+step/2-t.z+150)/coarse)
            let m=grids.get(cell);if(!m)grids.set(cell,m={steps:0,keys:new Set()})
            m.steps|=step===fine?2:1;m.keys.add(key)
          }
          // B1729: the bounds of the piece itself, not of the whole polygon, so lay() compares the two grounds where the
          // pieces overlap, not between the middles of two whole polygons metres off (a bridge's test, .1 m apart).
          const [left,right,top,bottom]=bounds(tri)
          group.push({poly:tri,h,color,paint,ground,cover,touch,kind:paving,code:street,road:roadway,carriage:!!roadway||entryPatch,prio,sign,
            left,right,top,bottom,lifted})
        }
      }
    }
  }
  // The kerb line from a to b along a piece, left out wherever another carriageway's asphalt covers it (B1418):
  // where branches fan out, each one's kerb would cut across its neighbours.
  // B1539: white, a little wider; and the same for a solid line along the middle (crossings left clear, in 2 m steps).
  // B981: cut exactly where it enters the other asphalt (overlap-rules.js clip), at once where that is a fork partner's,
  // so the lines of a fork end at the outline of its two carriageways together.
  // B2448: an edge's line from a to b, whole or broken by the road's kind; the breaks are counted along the way.
  function edging(point,a,b,side,way,ground,touch,sect,run){
    if(sect?.line!==BROKEN){kerb(point,a,b,side,way,ground,touch,sect?EDGE.width:.13);return}
    for(let s=Math.floor((a+run)/EDGE.every)*EDGE.every-run;s<b;s+=EDGE.every){const f=Math.max(a,s),t=Math.min(b,s+EDGE.long);if(t-f>.05)kerb(point,f,t,side,way,ground,touch,EDGE.width)}
  }
  function kerb(point,a,b,side,way,ground,touch,width=.13,h=layer.paint,clear=false){
    if(b<=a)return
    const p=point(a,side),q=point(b,side),partners=partnersOf(way),next=onward(way)
    const caps=capsNear(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),way).filter(c=>!next?.has(c.way))
      .map(c=>({...c,r:c.r-(partners?.has(c.way)?MARGIN.partner:MARGIN.other)}))
    for(const [t0,t1] of clipLine(p,q,caps,.3/(b-a))){
      const s0=a+(b-a)*t0,s1=a+(b-a)*t1
      if(!(clear&&way)){strip(point,(s0+s1)/2,s1-s0+.04,side,width,h,paint,ground,marking,touch);continue}
      const n=Math.max(1,Math.ceil((s1-s0)/2)),step=(s1-s0)/n
      for(let i=0,start=null;i<=n;i++){
        const free=i<n&&!onZebra(way,...point(s0+step*(i+.5),side))
        if(free&&start===null)start=s0+step*i
        if(!free&&start!==null){const e=s0+step*i;strip(point,(start+e)/2,e-start+.04,side,width,h,paint,ground,marking,touch);start=null}
      }
    }
  }
  // B1278: where a zebra crossing meets a pavement the kerb drops flush, with studded warning tiles behind it: a surface
  // piece over the kerb and the pavement there, under the asphalt (asphalt-rules.js DROP). Its slush says how far from
  // the road each corner lies (DROP.code + DROP.scale a metre), its along how far along the street.
  function drop(z,ground){
    const {way,p,dir}=z,w=way.width
    if(w<6||!look(way).paved)return
    const bits=edgesAt(way,(z.near+z.far)/2),half=Math.abs(z.far-z.near)/2+DROP.margin,[nx,nz]=[dir[1],-dir[0]]
    for(const s of [-1,1]){
      if(!(bits&(s<0?4:8)))continue
      const at=(d,o)=>[p[0]+dir[0]*d+nx*s*o,p[1]+dir[1]*d+nz*s*o]
      const edge=d=>w/2+flareAt(way,(z.near+z.far)/2+d,s),e0=edge(-half),e1=edge(half),o1=(e0+e1)/2,wide=DROP.flush+DROP.tactile // B1746: along an edge that moves
      const cover=(X,Z)=>DROP.code+DROP.scale*Math.max(0,s*((X-p[0])*nx+(Z-p[1])*nz)-o1)
      cover.along=(X,Z)=>(X-p[0])*dir[0]+(Z-p[1])*dir[1]+half
      area([at(-half,e0),at(half,e1),at(half,e1+wide),at(-half,e0+wide)],DROP.h,DROP.color,ground,cover,away,raised(way)) // B1618: flush, by the kerb's lift
    }
  }
  function block(x,z,y,w,h,d,a,color,taper=1){
    const paint=shade(color),c=Math.cos(a),s=Math.sin(a)
    const p=(i,j,k)=>{const f=j?taper:1;return [x+(c*i*w+s*k*d)*f/2,y+j*h,z+(c*k*d-s*i*w)*f/2]}
    // Each face turned out (counter-clockwise seen from outside), so the flat shading lights it from its side.
    const face=(q,out)=>{
      const [u,v]=[1,2].map(n=>q[n].map((e,i)=>e-q[0][i])),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
      if(cross[0]*out[0]+cross[1]*out[1]+cross[2]*out[2]<0)q.reverse()
      const base=mesh.count
      for(const e of q)mesh.add(e[0],e[1],e[2],paint.r,paint.g,paint.b,bare,0,0,0,0,0,0,0,0,0)
      faces.push(base,base+1,base+2,base,base+2,base+3)
    }
    face([p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1)],[0,1,0])
    for(const i of [-1,1])face([p(i,0,-1),p(i,0,1),p(i,1,1),p(i,1,-1)],[i*c,0,-i*s])
    for(const k of [-1,1])face([p(-1,0,k),p(1,0,k),p(1,1,k),p(-1,1,k)],[k*s,0,k*c])
  }
  // B1925: narrow ground between them is paved as the piece beside it, below all of them in rank.
  function* slits(){
    const pieces=walked,found=yield* gaps(pieces,{own:(x,z)=>ownTile([x,z]),late})
    walked=null
    for(const {i,j,poly} of found){
      // A path's look is the same everywhere, a pavement's is counted from its kerb.
      const p=typeof pieces[i].cover==='function'&&typeof pieces[j]?.cover==='number'?pieces[j]:pieces[i];paving=p.paving;street=p.street;prio=-1
      area(poly,p.h,p.color,p.ground,p.cover,p.touch,p.lifted)
      if(late())yield
    }
    paving=street=prio=0
  }
  return {
    // B1732: rail() and tram() as steps of the tile build, a piece of track or a sleeper at a time: a long line took 14 ms.
    *rail(line){
      // On the ground, or on a measured embankment and bridge.
      const bed=t.grades?.length?(u,v)=>railHeight(t,u,v)??terrain(t,u,v):true
      for(let i=1;i<line.length;i++){
        if(late())yield
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        const point=(d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side]
        // Restrict work to the part of the track close to this tile.
        const mid=(t.x-x)*dx+(t.z-z)*dz
        const a=Math.max(0,mid-216),b=Math.min(len,mid+216)
        if(a>=b||Math.abs((t.x-x)*dz-(t.z-z)*dx)>216)continue
        strip(point,(a+b)/2,b-a,0,3.3,.033,0x776f71,bed)
        for(let d=Math.ceil((a-.6)/1.5)*1.5+.6;d<b;d+=1.5){
          if(late())yield
          strip(point,d,.28,0,2.52,.053,0x493e40,bed)
        }
        for(const side of [-.76,.76]){
          if(late())yield
          strip(point,(a+b)/2,b-a,side,.16,.069,0xd3d9db,bed)
        }
      }
    },
    // A street tram track: a darker paved band with two rails, 1067 mm gauge as in Tallinn.
    *tram(line){
      // B1420: a track along a measured deck rides it like the carriageways beside it, not the ground under it.
      // B1545: so does the piece of a track that runs on past the deck's ends, up its ramps.
      const bed=t.grid&&t.grades?.some(g=>g.kind==='deck')?(u,v)=>tramDeck(t,line,u,v)??t.height(u,v):false
      for(let i=1;i<line.length;i++){
        if(late())yield
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        const point=(d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side]
        if(Math.max(Math.abs((x+u)/2-t.x),Math.abs((z+v)/2-t.z))>150+len/2)continue
        // B1712: the bed worn asphalt, the rails the pavement's grey (docs/art-direction.md), not a white pair of lines.
        strip(point,len/2,len+.05,0,1.9,.079,0x62605b,bed)
        for(const side of [-.56,.56])strip(point,len/2,len+.02,side,.08,.091,0xaaa59b,bed)
      }
    },
    // A wide band on the bare terrain, such as a ski piste, with its bends closed.
    band(line,width,h,color){
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1||Math.max(Math.abs((x+u)/2-t.x),Math.abs((z+v)/2-t.z))>150+len/2+width)continue
        const dx=(u-x)/len,dz=(v-z)/len
        strip((d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side],len/2,len+.05,0,width,h,color,true)
        const next=line[i+1]
        if(!next)continue
        const n=Math.hypot(next[0]-u,next[1]-v)
        if(n>.1)for(const p of mitre([u,v],[dx,dz],[(next[0]-u)/n,(next[1]-v)/n],0,width/2))area(p,h,color,true)
      }
    },
    // B959: the asphalt of a car park, just under the lanes that run through it, and the lines between the cars.
    lot(ring,triangles=triangulate(ring)){
      const {color}=look()
      for(const tri of triangles)area(tri.map(i=>ring[i]),.045,color,(u,v)=>terrain(t,u,v),.5)
    },
    // B1538: clear white, as fresh paint is in a shopping centre's car park.
    bays(lines,[dx,dz]){
      const point=at=>(d,side)=>[at[0]+dx*d+dz*side,at[1]+dz*d-dx*side]
      for(const at of lines)strip(point(at),0,4.7,0,.12,layer.paint,0xf4f2ea,true,marking) // B1610: paint's lift
    },
    // Any polygon on the bare terrain, such as an apron (B1395).
    // B2078: kind: what it is laid of (road-surface.js classes), for the pattern of its stones.
    field(ring,h,color,kind,triangles){finish(this.fielding(ring,h,color,kind,triangles))},
    // B1982: the same a triangle at a time, for the tile build: a whole square's paving took 50 ms of one picture on a console.
    *fielding(ring,h,color,kind,triangles=triangulate(ring)){
      paving=kind?pattern({surface:kind}):0
      for(const tri of triangles){area(tri.map(i=>ring[i]),h,color,true);if(late())yield}
      paving=0
    },
    // Lane markings only run between `from` and `to`, so a side street's
    // lines stop at the edge of the road it joins.
    // marks: where the dashed lines between lanes go, metres from the centre.
    // edges (road-joins.js): which kerb lines (bits 1 right, 2 left), pavements (4, 8) and lane dashes (16) to draw,
    // so where carriageways fork the island and the entry patch take over.
    // run: how far along its way the piece's line starts (null: none), for what changes within a piece: the edges' lines
    // and, B1746, the edges themselves where the street widens (street-edge-rules.js), in steps of about 2 m.
    add(point,d,len,width,from=-Infinity,to=Infinity,way=null,marks=[0],edges=31,run=null){
      // Carriageways crossing share one plane, so in a junction both fade to the same plain slush.
      const touch=width>3?patches(around(near(),way,...point(d),len/2+width/2)):away,ground=on(way),made=lookOf(way),top=lift(way)
      const [path,film]=pathOf(way),foot=width>3?null:footway(way,film)
      paving=foot?foot[0]:film===swept?0:patternOf(way)
      const kerbs=width>=6&&made.paved?kerbsOf(edges):0,partners=width>3&&partnersOf(way)
      const others=width>3&&way?beside([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>point(d+i*len/2,j*width/2)),way):[]
      const moves=run!=null&&width>3&&flared(way,run+d-len/2,run+d+len/2),steps=moves?Math.max(1,Math.round(len/2)):1,step=len/steps
      if(width>3){roadway=way;prio=priority(way)}
      if(moves)for(let i=0;i<steps;i++){
        const s0=d-len/2+step*i-(i?0:.03),s1=d-len/2+step*(i+1)+(i<steps-1?0:.03),at=s=>[-width/2-flareAt(way,run+s,-1),width/2+flareAt(way,run+s,1)]
        const [r0,l0]=at(s0),[r1,l1]=at(s1),mid=(r0+l0+r1+l1)/4,half=(l0+l1-r0-r1)/4,[x,z]=point(s0,mid),[u,v]=point(s0,mid+1),[f,g]=point(s0+1,mid)
        const across=(X,Z)=>Math.max(-1,Math.min(1,((X-x)*(u-x)+(Z-z)*(v-z))/half));across.along=(X,Z)=>s0+(X-x)*(f-x)+(Z-z)*(g-z)
        street=codeOf(way,kerbs,others.length?edgeRuns((a,b)=>point(a,b+mid),s0,s1,2*half,others,9)[0].meets:0)
        area([point(s0,r0),point(s0,l0),point(s1,l1),point(s1,r1)],top,made.color,ground,across,touch)
      }
      // B981: in a fork the piece goes in runs of about 2 m, each knowing which of its edges meet the partner's asphalt;
      // B1768: and wherever another carriageway lies over or beside it, as in a crossing;
      // the ends keep their few centimetres over the next piece.
      else if(others.length)for(const run of edgeRuns(point,d-len/2,d+len/2,width,others)){
        const s0=run.from-(run.from<=d-len/2+1e-6?.03:0),s1=run.to+(run.to>=d+len/2-1e-6?.03:0)
        street=codeOf(way,kerbs,run.meets)
        strip(point,(s0+s1)/2,s1-s0,0,width,top,made.color,ground,lane,touch)
      }else{
        street=width>3?codeOf(way,kerbs):foot[1] // B1646: a pedestrian street's code
        if(width>3)strip(point,d,len+.06,0,width,top,made.color,ground,lane,touch)
        else footpath(point,d,len,0,width,pathLift,path,ground,film,way,run)
      }
      paving=street=0;roadway=null;prio=0
      // B1411: cobbles, pavers and gravel carry no paint; a gravel road has no kerbs or pavements either.
      const sect=sectionOf(way||{},made.paved) // B2448: a narrow road in the country has its gravel beside it too
      if(!made.paved||width<6&&!(sect&&edges&96))return
      if(!made.lined||sect&&!sect.line)edges&=sect?.line===0&&made.lined?~3:~19
      const line=sect?width/2-sect.edge:EDGE_LINE
      // B1539: longer and wider dashes; between two lanes each way a solid double line instead, and none on a crossing.
      const next=onward(way),dash=Math.min(4,len*.6),a=Math.max(d-len/2,from),b=Math.min(d+len/2,to),double=!!way&&!way.oneway&&lanesOf(way)>1
      if(edges&16&&b>a&&double)for(const m of [-.11,.11])kerb(point,a,b,m,way,ground,touch,.1,layer.line,true)
      // B981: a dash that would reach into a fork partner's asphalt is left out, so the lanes end before the overlap.
      const clear=m=>!partners||[-.5,-.25,0,.25,.5].every(f=>{const [x,z]=point(d+f*dash,m);return ![...partners].some(w=>parts(way,w)&&inside(w,x,z))})
      if(edges&16&&d-dash/2>=from&&d+dash/2<=to)for(const m of marks)if(!(double&&m===0)&&!under(...point(d,m),way,.3,next)&&clear(m)&&!onZebra(way,...point(d,m),dash/2))strip(point,d,dash,m,.15,layer.line,paint,ground,marking,touch)
      const n=run!=null&&(way.beside||way.joins)?Math.max(1,Math.round(way.beside?.open?len:len/2)):1
      for(const side of [-1,1]){
        const bit=side<0?1:2
        // B1746: along an edge that moves, step by step, each measured from the edge as it runs there.
        for(let i=0;i<steps;i++){
          const s0=d-len/2+step*i,s1=s0+step,f=moves?flareAt(way,run+s0,side):0,g=moves?flareAt(way,run+s1,side):0
          const edge=moves?(s,o=0)=>point(s,o+side*(f+(g-f)*(s-s0)/step)):point
          // B1618: raised kerb, width by class, to the houses. B1645: laid by the street's wear (ground-detail-rules.js).
          // None where the ground beside it is filled.
          if(edges&bit<<2){
            street=codeOf(way)
            const m=run!=null&&way.beside?.open?Math.max(1,Math.round(step)):1,shut=[]
            for(let k=0;k<m;k++)shut.push(m>1&&filledAt(way,run+s0+step/m*(k+.5),side))
            for(let k=0;k<m;){let e=k+1;while(e<m&&shut[e]===shut[k])e++;if(!shut[k])walk(edge,s0+step/m*(k+e)/2,step/m*(e-k),width,side,way,ground);k=e}
            street=0
          }
          else if(edges&bit<<5&&raised(way))shoulder(edge,(s0+s1)/2,s1-s0,width,side,way,ground)
          if(moves&&made.lined&&sect?.line!==0&&edgesAt(way,run+(s0+s1)/2)&bit)edging(edge,Math.max(a,s0),Math.min(b,s1),side*(width/2-line),way,ground,touch,sect,run)
        }
        if(moves)continue
        // B1752: the edge's line starts and ends where the edge does, not at the end of a piece of 10 m.
        const at=i=>d-len/2+len/n*i,bits=i=>n>1&&made.lined&&sect?.line!==0?edgesAt(way,run+at(i+.5)):edges
        for(let i=0;i<n;){
          if(!(bits(i)&bit)){i++;continue}
          let j=i+1;while(j<n&&bits(j)&bit)j++
          edging(point,Math.max(a,at(i)),Math.min(b,at(j)),side*(width/2-line),way,ground,touch,sect,run??0) // B1278: clear of the gutter
          i=j
        }
      }
    },
    // B2425: a dash of each of the lanes' lines on pieces that are cut to one another: pieces [point, from, to] of it; point and d: its middle.
    dash(pieces,point,d,half,way,marks,edges){
      const made=lookOf(way),{width}=way
      if(width<6||!made.paved||!made.lined||!(edges&16))return
      const next=onward(way),partners=partnersOf(way),double=!way.oneway&&lanesOf(way)>1,ground=on(way),touch=patches(around(near(),way,...point(d),half+width/2))
      for(const m of marks){
        if(double&&m===0||under(...point(d,m),way,.3,next)||onZebra(way,...point(d,m),half))continue
        if(partners&&pieces.some(([at,a,b])=>[a,(a+b)/2,b].some(s=>{const [x,z]=at(s,m);return [...partners].some(w=>parts(way,w)&&inside(w,x,z))})))continue
        for(const [at,a,b] of pieces)strip(at,(a+b)/2,b-a+(pieces.length>1?.01:0),m,.15,layer.line,paint,ground,marking,touch)
      }
    },
    // B1837: the forks found ahead, in steps; else the first street laid finds them in one go.
    *forks(){pairs??=yield* pairAll()},
    // B1746: the islands between the tile's carriageways (street-edge-rules.js islands): their kerbs, and the asphalt over
    // what is too narrow for one: under any other asphalt, and under the kerbs and pavements too in a street's corner (lay()).
    *islands(list){
      const box=[t.x-152,t.x+152,t.z-152,t.z+152],out=poly=>{const [x0,x1,z0,z1]=bounds(poly);return x0>box[1]||x1<box[0]||z0>box[3]||z1<box[2]}
      for(const {way,inner,outer} of list?.rings||[]){
        const ground=on(way)
        street=codeOf(way)
        for(let i=1,run=0;i<inner.length;i++){
          const [x,z]=outer[i-1],[u,v]=outer[i],len=Math.hypot(u-x,v-z),from=run,poly=[outer[i-1],inner[i-1],inner[i],outer[i]]
          run+=len
          if(len<.005||out(poly))continue
          if(late())yield
          const dx=(u-x)/len,dz=(v-z)/len // the ground on its left
          const cover=(X,Z)=>4.05+Math.min(.5,Math.max(0,(Z-z)*dx-(X-x)*dz-ISLAND.under));cover.along=(X,Z)=>from+(X-x)*dx+(Z-z)*dz
          area(poly,.067,granite,ground,cover,away,raised(way))
        }
        street=0
      }
      const ramps=t.grid&&t.grades?t.grades.filter(g=>g.kind==='deck'):[],high=(g,x,z)=>deckAt(t,g,x,z)-terrain(t,x,z)
      for(const {way,polys,top} of list?.fill||[])for(let i=0;i<polys.length;i+=1+2*polys[i]){
        const poly=[]
        for(let k=0;k<polys[i];k++)poly.push([polys[i+1+2*k],polys[i+2+2*k]])
        if(out(poly))continue
        if(late())yield
        const [x,z]=poly[0]
        paving=patternOf(way);street=codeOf(way,0,3)
        const h=top?.0705:.06,color=lookOf(way).color,touch=patches(around(near(),way,x,z,4))
        // Between a ramp and the street beside it at the ground: up on the ramp to its own edge, and on the ground from there.
        const [x0,x1,z0,z1]=bounds(poly),g=ramps.length?carrier(t.grades,way):null
        const by=ramps.filter(r=>r.box[0]-9<x1&&r.box[2]+9>x0&&r.box[1]-9<z1&&r.box[3]+9>z0&&high(r,x,z)>.25)
        if(by.length){
          const low=(u,v)=>!by.some(r=>onDeck(t,r,u,v))
          if(by.includes(g))for(const part of within(poly,(u,v)=>onDeck(t,g,u,v)))area(part,h,color,on(way),.5,touch)
          if(!by.includes(g)||high(g,x,z)<RAMP&&capsNear(x0-2,z0-2,x1+2,z1+2,way).some(c=>c.way.width>=5&&!c.way.bridge&&!carrier(t.grades,c.way)))
            for(const part of within(poly,low))area(part,h,color,on(by.includes(g)?null:way),.5,touch)
        }
        else area(poly,h,color,on(way),.5,touch)
        paving=street=0
      }
    },
    // B1964: the rounded corners (cornerFans()), a drive's own surface where the two differ. free(x,z,k): whether the k-th
    // may lie there: not over water or into a house.
    *corners(free=()=>true){
      const fans=yield* cornerFans(t)
      for(let k=0;k<fans.length;k++){
        if(late())yield
        const {a,b,f,at:[x,z]}=fans[k]
        if(!free(x,z,k))continue
        const way=lookOf(a.way).color===lookOf(b.way).color?(a.width>=b.width?a.way:b.way):a.width<b.width||lookOf(b.way).lined?a.way:b.way
        paving=patternOf(way);street=codeOf(way,0,3);whole=true
        for(const piece of f.fan)area(piece,.056,lookOf(way).color,on(way),.5,patches(around(near(),null,x,z,4)))
        paving=street=0;whole=false
      }
    },
    // B1447: what makes a piece of a path or a street one for cyclists: the red or grey half of a divided path, the
    // lanes along the kerbs with their white line, and painted bicycles. from, to and edges as in add(), along: how
    // far the middle of the piece is from the start of the way.
    cycle(point,d,len,way,along,from=-Infinity,to=Infinity,edges=31){
      const {bike,cycle,width}=way,made=look(way)
      if(!bike&&!cycle||!made.paved)return
      const ground=on(way),a=Math.max(d-len/2,from),b=Math.min(d+len/2,to)
      const sign=(at,side,back=false,h=.093,lifted=false)=>{const k=back?-1:1;for(const poly of bicycle())area(poly.map(([u,v])=>point(at+u*k,side-v*k)),h,white,ground,marking,away,lifted)}
      const signs=()=>marks(along-len/2,along+len/2).map(s=>d+s-along).filter(s=>s>a+1&&s<b-1)
      if(bike){
        const [kind,tint]=bike
        // B1729: the path's line and signs are paint, ranked over every surface (road-layers.js), but lie lower than a
        // carriageway's asphalt: where the path crosses one they showed through its asphalt far off. So they stop
        // there, as the path's own asphalt is cut away under the carriageway's (lay()), in runs of half a metre.
        // B1745: and at another path's edge; beside a street they lie on the lift as the path does.
        const ends=joins().get(way),near=ends&&[...ends.start?.near||[],...ends.end?.near||[]],past=2*width+3
        const clear=s=>{const [x,z]=point(s,0),r=along-d+s;return !under(x,z,way,0)&&!(near?.length&&(r<past||r>ends.total-past)&&near.some(([a,b,c])=>a*x+b*z+c<0))}
        const up=s=>above(way,along-d+s)
        if(kind===cyclePaths.split){
          footpath(point,d,len,-width/4,width/2,.06,tint?red:grey,ground,swept,way,along-d,true)
          const s0=d-len/2-.02,n=Math.max(1,Math.round((len+.04)/.5)),e=(len+.04)/n
          for(let i=0,from=null,high=false;i<=n;i++){
            const open=i<n&&clear(s0+e*(i+.5)),now=open&&up(s0+e*(i+.5))
            if(from!=null&&(!open||now!==high)){const to=s0+e*i;strip(point,(from+to)/2,to-from,0,.1,.072,white,ground,marking,away,high);from=null}
            if(open&&from==null){from=s0+e*i;high=now}
          }
        }
        for(const s of signs())if(clear(s))sign(s,kind===cyclePaths.split?-width/4:0,false,.072,up(s))
        return
      }
      if(width<6||!fits(width,cycle)||b<=a)return
      for(const [code,side] of [[cycle[0],1],[cycle[1],-1]]){
        if(!code||!(edges&(side>0?1:2)))continue
        const next=onward(way),back=side<0&&!way.oneway
        if(code===lanes.symbols){for(const s of signs())sign(s,-side*width/4,back);continue}
        const mid=-laneAt(width,side),edge=-lineAt(width,side),n=Math.max(1,Math.round((b-a)/2)),step=(b-a)/n
        for(let i=0;i<n;i++){
          // Across the mouth of a side street the lane goes on in blocks; a wider street breaks it off.
          const c=a+step*(i+.5),over=under(...point(c,mid),way,undefined,next)
          if(over&&(over.width>width||code===lanes.plain))continue
          if(code===lanes.red)strip(point,c,over?step*.5:step+.02,mid,cycleLane.width,.081,red,ground,coat)
          if(!over)strip(point,c,step+.02,edge,cycleLane.line,.092,white,ground,marking)
        }
        for(const s of signs())if(!under(...point(s,mid),way,undefined,next))sign(s,mid,back)
      }
    },
    // B1418: the turn arrows of a way with turn:lanes, a few metres before the stop line at each end it is driven
    // to (from/to as in add(): where its kerb lines stop). Left to right as OSM lists them, as the lanes lie.
    // B1539: before a zebra crossing's stop line where there is one, and where OSM has no turn lanes, arrows for the
    // turns the junction at that end opens, on streets with two lanes or more each way (markings-rules.js).
    arrows(way,from,to){
      if(way.width<6)return
      const ground=on(way),list=zebrasOf(way),ends=[way.line.at(-1),way.line[0]]
      const plan=[0,1].map(back=>{
        const z=list.find(z=>z.stop!=null&&z.j&&z.sign===(back?1:-1)&&Math.hypot(z.j.x-ends[back][0],z.j.z-ends[back][1])<z.j.r+2)
        const j=z?.j??near().find(j=>Math.hypot(j.x-ends[back][0],j.z-ends[back][1])<1&&j.ways.has(way))
        return {stop:z?.stop,turns:way.turns?null:defaultTurns(way,back,j)}
      })
      for(const {p,f,side,letters} of arrowSpots(way,from,to,plan)){
        const r=[-f[1],f[0]]
        for(const poly of arrowShape(letters))
          area(poly.map(([a,s])=>[p[0]+f[0]*a+r[0]*(side+s),p[1]+f[1]*a+r[1]*(side+s)]),layer.symbol,paint,ground,marking)
      }
    },
    // B1539: the zebra crossings and their stop lines, all of them round the tile; each tile lays its own part.
    crossings(){finish(this.crossingSteps())},
    *crossingSteps(){
      zebrasOf(null)
      for(const list of crossed.values())for(const z of list){
        if(late())yield
        const ground=on(z.way)
        if(z.paint)for(const poly of stripes(z))area(poly,layer.symbol,paint,ground,marking)
        for(const {sign,at} of z.stops){const stop=stopLine({...z,sign,stop:at});if(stop)area(stop,layer.symbol,paint,ground,marking)}
        drop(z,ground)
      }
    },
    ...crossingsAt(t),
    // A fork's entry (road-joins.js): the asphalt from the stem's end out to both branches, kerb lines and
    // pavement along its outer sides, and the line between the branches, solid between opposite traffic.
    fork({patch,kerbs,centre,solid,a,b}){
      const ground=on(a?.way?.bridge?a.way:b?.way??null)
      const touch=patches(around(near(),null,...centre[0],8)),stem=a?.way??b?.way
      paving=patternOf(stem);street=codeOf(stem);entryPatch=true;area(patch,lift(stem),look(stem).color,ground,0,touch);entryPatch=false;paving=street=0
      const mid=[patch.reduce((s,p)=>s+p[0],0)/4,patch.reduce((s,p)=>s+p[1],0)/4],W=stem?shared.width(stem):2,up=raised(stem)
      const along=(line,fn)=>{for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        fn((d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],len,dx,dz,x,z)
      }}
      street=codeOf(stem) // B1645: the stem's pavement, laid as the stem's
      for(const k of kerbs)along(k,(point,len,dx,dz,x,z)=>{
        // Outwards: the side away from the middle of the patch.
        const out=(dz*(mid[0]-x)-dx*(mid[1]-z))>0?-1:1
        kerb(point,0,len,out*-EDGE_LINE,null,ground,touch) // B1418: not where a third branch's asphalt covers it
        // B1618: as wide as the stem's pavement, on the kerb's lift, with the kerb's face.
        for(const [s0,s1] of up?steps(point,-.02,len+.02,out*.25):[[-.02,len+.02]]){
          street=walkCode(stem,W) // B1646
          strip(point,(s0+s1)/2,s1-s0,out*W/2,W,.061,pave,ground,sidewalk,edged(W),up) // B1668
          street=codeOf(stem)
          strip(point,(s0+s1)/2,s1-s0,out*.25,.5,.067,granite,ground,kerbstone,away,up)
          if(up)wall(point(s0),point(s1),s0,s1,ground)
        }
        // B1746: and round its corners, where the pavement lies on their outer side.
        const i=k.findIndex(p=>p[0]===x&&p[1]===z)
        if(i<1)return
        const l=Math.hypot(x-k[i-1][0],z-k[i-1][1]),before=[(x-k[i-1][0])/l,(z-k[i-1][1])/l]
        if(l<.1||(before[0]*dz-before[1]*dx)*out<=0)return
        for(const [o0,o1,h,color,cover,code] of [[0,W,.061,pave,sidewalk,walkCode(stem,W)],[0,.5,.067,granite,kerbstone,codeOf(stem)]]){
          street=code
          for(const p of mitre([x,z],before,[dx,dz],o0,o1))area(p,h,color,ground,cover===sidewalk?(u,v)=>walkAt(Math.hypot(u-x,v-z)):(u,v)=>4.05+Math.min(.5,Math.hypot(u-x,v-z)),cover===sidewalk?edged(W):away,up)
        }
        street=codeOf(stem)
      })
      street=0
      along(centre,(point,len)=>{
        if(solid)strip(point,len/2,len+.02,0,.13,layer.line,paint,ground,marking,touch)
        else for(let d=1.5;d<len;d+=6)strip(point,d,Math.min(3,len-d+1.5),0,.15,layer.line,paint,ground,marking,touch)
      })
    },
    // B1538: a block standing on the ground, such as a kerbstone or a piece of hedge of a car park: x,z its middle, y
    // its foot, w across, h up and d along, turned by a as a three.js object is; its top `taper` times its foot. Laid
    // with the surface, so it costs no draw of its own, and untouched by winter.
    block,
    // Fill the wedge a bend leaves open on its outer side between the
    // rectangles of two straight pieces, for the carriageway and pavement.
    // edges (road-joins.js), of the way as it runs from `from` into `to`: B1746: a pavement, a kerb and an edge line only
    // where the pieces on both sides have them. Every bend had them, so along a median or between two carriageways side
    // by side, where the pieces have no pavement, lone wedges of pavement and kerb lay in the grass and on the asphalt.
    // flare: what the way adds on the right and left there (street-edge-rules.js flareAt), as the bend runs. run: how far
    // along the way it lies.
    bend(at,from,to,width,way=null,edges=31,flare=null,run=null){
      const lanesWide=width
      if(flare)width+=2*flare[from[0]*to[1]-from[1]*to[0]>0?1:0] // the outer side
      // The wedge of a bend fans out from the centre line, so its slush is measured radially;
      // capped at the kerb, or the mitre tip drew a snow-bank spike into the road.
      const across=(u,v)=>Math.min(1,Math.hypot(u-at[0],v-at[1])/(width/2))
      const touch=width>3?patches(around(near(),null,...at,width)):away,ground=on(way),made=lookOf(way)
      const [path,film]=pathOf(way),foot=width>3?null:footway(way,film)
      paving=foot?foot[0]:film===swept?0:patternOf(way)
      // B1278: the wedge's slush runs out to its kerb, side +1. B981: unless a fork partner's asphalt lies past its rim.
      const fan=mitre(at,from,to,0,width/2),rim=fan[0]?.[2],outer=rim&&(rim[0]-at[0])*from[1]-(rim[1]-at[1])*from[0]>0?1:-1
      const line=(edges&(outer<0?1:2))!==0,walked=(edges&(outer<0?4:8))!==0
      const out=rim&&Math.hypot(rim[0]-at[0],rim[1]-at[1]),past=out&&[at[0]+(rim[0]-at[0])*(out+.3)/out,at[1]+(rim[1]-at[1])*(out+.3)/out]
      const meets=width>3&&way&&past&&beside([past],way).some(w=>inside(w,...past))?2:0
      street=width>3?codeOf(way,width>=6&&made.paved?3:0,meets):foot[1]
      if(width>3){roadway=way;prio=priority(way)}
      const high=width<=3&&way&&run!=null&&above(way,run) // B1745
      if(width<=3&&way)prio=rankOf(way)
      for(const p of fan)area(p,width>3?lift(way):high?pathLift+OVER:pathLift,width>3?made.color:path,ground,width>3?across:film,touch,high)
      paving=street=0;roadway=null;prio=0
      if(width<6||!made.paved||!rim)return
      // B1747: the cycle lane, its line and the edge line close on the outer side of a bend like the asphalt under them.
      if(line&&way&&!under(...rim,way,.35,onward(way))){
        const arc=(o,w,h,color,cover)=>{for(const p of mitre(at,from,to,o-w/2,o+w/2))area(p,h,color,ground,cover,touch)}
        if(made.lined)arc(width/2-EDGE_LINE,.13,layer.paint,paint,marking)
        const code=way.cycle&&fits(lanesWide,way.cycle)?way.cycle[outer<0?0:1]:0
        if(code&&code!==lanes.symbols){
          if(code===lanes.red)arc(Math.abs(laneAt(lanesWide,1)),cycleLane.width,.081,red,coat)
          arc(Math.abs(lineAt(lanesWide,1)),cycleLane.line,.092,white,marking)
        }
      }
      if(walked){
        // B1618: as wide as the way's pavement, on the kerb's lift, with the kerb's face round the outer corner.
        const W=way?shared.width(way):2,up=raised(way)
        const kerbside=(u,v)=>4.05+Math.min(.5,Math.max(0,Math.hypot(u-at[0],v-at[1])-width/2)),wedge=mitre(at,from,to,width/2,width/2+.5)
        // Along the kerb: the angle from the wedge's first edge, as metres at the middle of the kerb.
        const [rx,rz]=wedge[0]?.[0]||[0,0],ref=Math.atan2(rz-at[1],rx-at[0])
        const turned=(u,v)=>{const d=Math.atan2(v-at[1],u-at[0])-ref;return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))}
        kerbside.along=(u,v)=>turned(u,v)*(width/2+.25)
        // B1645: the pavement's rows fan round the bend, its stones metres along the middle of the pavement.
        const walkside=Object.assign((u,v)=>walkAt(Math.hypot(u-at[0],v-at[1])-width/2),{along:(u,v)=>turned(u,v)*(width/2+W/2)})
        street=walkCode(way,W) // B1646: as the street's pavement, its kerb with the street's wear
        for(const p of mitre(at,from,to,width/2,width/2+W))area(p,.061,pave,ground,walkside,edged(W),up) // B1668
        street=codeOf(way)
        for(const p of wedge)area(p,.067,granite,ground,kerbside,away,up)
        street=0
        if(up)for(const p of wedge)wall(p[0],p[3],kerbside.along(...p[0]),kerbside.along(...p[3]),ground)
      }
    },
    // What was laid as plain arrays: {attributes: [name, numbers a vertex, array], index, normals}, or null for nothing.
    *build(){
      yield* slits()
      // B1729: a coarse cell with pieces cut on both grids is laid as one group, so they are cut against each other:
      // a car park's asphalt, cut finer for a measured crossing near its middle, and a footway across it on the coarse
      // grid were never compared, both stayed, and they fought in depth (one rank, millimetres apart). Elsewhere
      // each triangle of terrain stays its own group, as small as before.
      for(const [cell,{steps,keys}] of grids)if(steps===3){
        const all=[]
        for(const k of keys){all.push(...layers.get(k));layers.delete(k)}
        layers.set('mixed'+cell,all)
      }
      grids.clear()
      for(const cell of layers.values())yield* lay(cell)
      layers.clear()
      if(!faces.length)return null
      yield // B1734: the arrays, then the normals
      const attributes=[]
      for(const [k,[name,size]] of [['position',3],['color',3],['slush',1],['meet',4],['reach',2],['paving',1],['along',1],['rank',1]].entries()){ // B1610: rank: road-layers.js
        if(k===3||k===6)yield
        attributes.push([name,size,mesh.take(k)])
      }
      yield
      // As three.js picks them: 16 bits where they do.
      const index=mesh.count>65535?Uint32Array.from(faces):Uint16Array.from(faces)
      faces.length=0;mesh.drop()
      return {attributes,index,normals:yield* normalsOf(attributes[0][2],index)}
    }
  }
}
