// B1277 (rob M220): more tree species and the density of the greenery by place. Pure, for grove.js (shapes and the
// season's look), verges.js (which tree stands where), leaves-rules.js (leaf colours) and the tests.
// Species: the four of before (broadleaf, birch, spruce, bush) and pine (tall bare trunk, flat crown), linden (egg-
// shaped crown), maple (round crown), oak (wide and stout), rowan (small, red berries) and willow (by water). A tree
// mapped with an OSM genus, species or leaf_type keeps that; else the place chooses: pine woods in Nõmme and Pirita,
// oaks and lindens in Kadriorg, linden or maple rows along a street, willows on a shore. Every species is still one
// instanced draw a tile quarter (grove.js), so a quarter keeps at most `most.quarter` of them and a tile `most.tile`.
import {unit} from './repeat-rules.js'

export const KINDS=['broadleaf','birch','spruce','bush','pine','linden','maple','oak','rowan','willow']
export const evergreen=kind=>kind==='spruce'||kind==='pine'
// Height and width of a species as factors on grove.js's tree of a size (about 6·size m tall).
export const form={
  broadleaf:{tall:1,wide:1},birch:{tall:1,wide:.78},spruce:{tall:1,wide:1},bush:{tall:1,wide:1},
  pine:{tall:1.25,wide:.92},linden:{tall:1.08,wide:1},maple:{tall:1,wide:1.06},oak:{tall:.95,wide:1.25},
  rowan:{tall:.72,wide:.72},willow:{tall:.86,wide:1.15}
}

// ---- OSM tags (genus, species, species:et, taxon, leaf_type) to a species; 'needle' or 'broad' when only the leaf
// type is known, null when nothing is.
const GENUS={pinus:'pine',larix:'pine',picea:'spruce',abies:'spruce',thuja:'spruce',juniperus:'spruce',
  betula:'birch',tilia:'linden',acer:'maple',quercus:'oak',sorbus:'rowan',salix:'willow',
  populus:'broadleaf',fraxinus:'broadleaf',ulmus:'broadleaf',aesculus:'broadleaf',alnus:'broadleaf',malus:'broadleaf',
  prunus:'broadleaf',fagus:'broadleaf',carpinus:'broadleaf',sambucus:'bush',syringa:'bush',corylus:'bush'}
const ESTONIAN={mänd:'pine',lehis:'pine',kuusk:'spruce',nulg:'spruce',elupuu:'spruce',kask:'birch',pärn:'linden',
  vaher:'maple',tamm:'oak',pihlakas:'rowan',paju:'willow',remmelgas:'willow',pappel:'broadleaf',saar:'broadleaf',
  jalakas:'broadleaf',kastan:'broadleaf',lepp:'broadleaf',õunapuu:'broadleaf',toomingas:'broadleaf'}
export function fromTags(tags={}){
  for(const key of ['genus','species','taxon','species:la']){
    const word=String(tags[key]||'').trim().split(/[\s;]/)[0].toLowerCase()
    if(GENUS[word])return GENUS[word]
  }
  for(const key of ['species:et','genus:et','taxon:et']){
    const text=String(tags[key]||'').toLowerCase()
    for(const [word,kind] of Object.entries(ESTONIAN))if(text.includes(word))return kind
  }
  const leaf=tags.leaf_type
  return leaf==='needleleaved'?'needle':leaf==='broadleaved'?'broad':null
}

// ---- The place: from the area labels' tags (ads-rules.js tagsOf: 'tallinn', 'nomme', 'pirita', 'kadriorg', …).
export function placeOf(tags=[]){
  if(tags.includes('kadriorg'))return 'kadriorg'
  if(tags.includes('nomme')||tags.includes('pirita'))return 'pinewood'
  return tags.includes('country')?'country':'city'
}

// ---- What a tree stands in: 'street' (by a carriageway), 'shore', 'forest', 'park', 'wet' or 'open'. cover: the land
// cover class (landcover-rules.js: 1 forest, 7 wetland, 8 park).
export function settingOf({cover=0,street=false,shore=false}={}){
  if(cover===1)return 'forest'
  if(street)return 'street'
  if(shore)return 'shore'
  return cover===7?'wet':cover===8?'park':'open'
}

// Weighted choices for the kind the land cover or position gave (base): [kind, share, …].
const mixes={
  pinewood:{
    // A pine wood stays a forest: about 55 % pine, 30 % spruce, 15 % birch, whatever the land cover planted.
    forest:{spruce:['pine',.55,'spruce',.3,'birch',.15],broadleaf:['pine',.55,'spruce',.3,'birch',.15],birch:['pine',.55,'spruce',.3,'birch',.15]},
    park:{spruce:['pine',.6,'spruce',.4],broadleaf:['pine',.45,'spruce',.15,'birch',.15,'maple',.1,'linden',.1,'rowan',.05],
      birch:['birch',.6,'pine',.25,'spruce',.15]}
  },
  kadriorg:{
    forest:{spruce:['spruce',.5,'oak',.25,'linden',.25],broadleaf:['oak',.4,'linden',.4,'maple',.2],birch:['birch',.5,'linden',.5]},
    park:{spruce:['spruce',.5,'oak',.25,'linden',.25],broadleaf:['oak',.4,'linden',.4,'maple',.2],birch:['birch',.5,'linden',.5]}
  },
  city:{
    forest:{spruce:['spruce',.65,'pine',.35],broadleaf:['broadleaf',.7,'oak',.1,'rowan',.1,'maple',.1],birch:['birch',1]},
    park:{spruce:['spruce',.7,'pine',.3],broadleaf:['linden',.35,'maple',.3,'oak',.15,'broadleaf',.1,'rowan',.1],birch:['birch',1]},
    open:{spruce:['spruce',.6,'pine',.4],broadleaf:['broadleaf',.4,'rowan',.2,'maple',.2,'linden',.2],birch:['birch',1]}
  },
  country:{
    forest:{spruce:['spruce',.55,'pine',.45],broadleaf:['broadleaf',.75,'rowan',.15,'oak',.1],birch:['birch',1]}
  },
  any:{
    wet:{spruce:['birch',.5,'willow',.5],broadleaf:['willow',.6,'birch',.4],birch:['birch',.6,'willow',.4]},
    shore:{spruce:['pine',.6,'willow',.4],broadleaf:['willow',.7,'birch',.15,'rowan',.15],birch:['birch',.5,'willow',.5]}
  }
}
const pickOf=(list,r)=>{
  let sum=0
  for(let i=0;i<list.length;i+=2){sum+=list[i+1];if(r<sum)return list[i]}
  return list[list.length-2]
}
// The street's own species, the same all along it so its trees stand in an even row. seed: 0..1 for the street.
export const rowKind=(place,seed)=>place==='kadriorg'?(seed<.6?'linden':'oak'):seed<.55?'linden':'maple'
// The species of a tree. base: the kind the land cover or grove.js species() gave; osm: fromTags(); row: the street's
// seed (setting 'street').
export function choose(base,{setting='open',place='city',osm=null,x=0,z=0,row=0}={}){
  if(base==='bush')return 'bush'
  if(osm&&osm!=='needle'&&osm!=='broad')return osm
  const r=unit(x,z,71)
  if(osm==='needle')return place==='pinewood'||setting==='shore'||r<.45?'pine':'spruce'
  if(setting==='street')return rowKind(place,row)
  const table=mixes.any[setting]||mixes[place]?.[setting]||mixes[place]?.park||mixes.city[setting]||mixes.city.open
  let kind=pickOf(table[base]||table.broadleaf,r)
  if(osm==='broad'&&evergreen(kind))kind=pickOf(table.broadleaf,r)
  return kind
}

// ---- A cap on the species of a tile and of each tile quarter (one draw each). A rare one takes the nearest kind kept.
export const most={quarter:5,tile:7}
const alike={pine:['spruce'],spruce:['pine'],linden:['maple','broadleaf','oak'],maple:['linden','broadleaf','oak'],
  oak:['linden','maple','broadleaf'],rowan:['birch','broadleaf','maple'],willow:['birch','broadleaf'],
  birch:['broadleaf','linden'],broadleaf:['linden','maple','oak','birch']}
// trees: [[x,z,kind,…]], changed in place. quarterOf(x,z) names the quarter (grove.js quarter). Bushes always stay.
export function limit(trees,quarterOf,{quarter=most.quarter,tile=most.tile}={}){
  const top=(list,n)=>{
    const count=new Map()
    for(const q of list)count.set(q[2],(count.get(q[2])||0)+1)
    const kinds=[...count.keys()].sort((a,b)=>(a==='bush')-(b==='bush')||count.get(b)-count.get(a)||KINDS.indexOf(a)-KINDS.indexOf(b))
    const keep=new Set(kinds.filter(k=>k!=='bush').slice(0,count.has('bush')?n-1:n))
    if(count.has('bush'))keep.add('bush')
    const tall=kinds.find(k=>k!=='bush'&&keep.has(k))
    for(const q of list)if(!keep.has(q[2]))q[2]=(alike[q[2]]||[]).find(k=>keep.has(k))||tall||q[2]
  }
  top(trees,tile)
  const quarters=new Map()
  for(const q of trees){const k=quarterOf(q[0],q[1]);if(!quarters.has(k))quarters.set(k,[]);quarters.get(k).push(q)}
  for(const list of quarters.values())top(list,quarter)
  return trees
}

// ---- Density. A park has groves and open clearings: a smooth field of 0..1 over some 50 m.
const smooth=v=>v*v*(3-2*v)
export function grove(x,z,scale=48){
  const u=x/scale,v=z/scale,i=Math.floor(u),j=Math.floor(v),fu=smooth(u-i),fv=smooth(v-j)
  const at=(a,b)=>unit(a*7,b*7,91)
  return (at(i,j)*(1-fu)+at(i+1,j)*fu)*(1-fv)+(at(i,j+1)*(1-fu)+at(i+1,j+1)*fu)*fv
}
// The park's trees: none where the field is low (a clearing), more where it is high (a grove).
export const CLEARING=.4
export const parkShare=(x,z)=>{const g=grove(x,z);return g<CLEARING?0:Math.min(2.4,(g-CLEARING)*6)}
// The understory of a forest cell (a = cell column, b = row in world cells): a young tree or a bush, or nothing.
// [kind, size, dx, dz] with dx, dz in 0..1 of the cell, or null. Mixed in under spruces, birches and broadleaves.
export function understory(a,b){
  const roll=unit(a,b,95)
  if(roll<.32){
    const k=unit(a,b,96)
    return [k<.3?'spruce':k<.6?'birch':'broadleaf',.38+.25*unit(a,b,97),unit(a,b,98),unit(a,b,99)]
  }
  if(roll<.6)return ['bush',.6+.5*unit(a,b,97),unit(a,b,98),unit(a,b,99)]
  return null
}
// In winter a bare young tree under the canopy reads as a stick lying about: half of them go, the rest are conifer
// saplings (a pine in a pine wood). kind: the species chosen; null when it goes.
export function sapling(kind,season,place,x,z){
  if(season!=='winter'||evergreen(kind)||kind==='bush')return kind
  return unit(x,z,94)<.5?null:place==='pinewood'?'pine':'spruce'
}
// The most of each layer a tile draws (verges.js): the canopy as many as before B1277, the under-storey on top.
export const CAP={canopy:1100,under:500}
// tools/greenery.mjs fill(): the trees filled into a mapped park, wood or cemetery stand on a world grid of these
// spacings, each nudged by its own hash. A tree that stands on such a spot (within .6 m) came from a fill, not a map.
const fillHash=(i,j,s)=>{const v=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return v-Math.floor(v)}
export const FILLS=[11,13,15]
export function isFill(x,z){
  for(const s of FILLS){
    const i=Math.floor(x/s),j=Math.floor(z/s)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const u=(a+.5+(fillHash(a,b,1)-.5)*.66)*s,v=(b+.5+(fillHash(a,b,2)-.5)*.66)*s
      if(Math.abs(u-x)<.6&&Math.abs(v-z)<.6)return true
    }
  }
  return false
}

// ---- Clearance (metres from the edge of a way or wall to the trunk). Roads, pavements, paths and the ground in front
// of a house stay clear. A mapped street tree on the carriageway's pavement moves out to its row just past the
// pavement (`ROW` past its edge); one within `REACH` of the pavement is a street tree.
export const CLEAR={mapped:{path:.6,house:1.6,rail:2.8},grown:{road:3.5,path:1.5,house:3,rail:2.8,street:7},
  bush:{road:2,path:.8,house:1.5,rail:1.4}}
export const ROW=.9,REACH=4
// A tree is on the shore when open water lies at one of these offsets (metres) from it.
export const SHORE=[[10,0],[-10,0],[0,10],[0,-10],[7,7],[-7,-7],[7,-7],[-7,7]]
// The kinds a car park's hedge tree may take, of those already in its quarter (verges.js, B1538).
export const LOT=['linden','maple','broadleaf','birch','oak','rowan']
// The nearest point of a line: its distance, the point and the unit way out from it towards x,z.
export function nearestOn(line,x,z){
  let best={d:Infinity,x:0,z:0,nx:0,nz:0}
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,l2=dx*dx+dz*dz||1
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2)),px=a+dx*f,pz=b+dz*f,d=Math.hypot(x-px,z-pz)
    if(d<best.d){
      // Exactly on the line: out to the left of its direction.
      const l=Math.sqrt(l2),nx=d>1e-6?(x-px)/d:-dz/l,nz=d>1e-6?(z-pz)/d:dx/l
      best={d,x:px,z:pz,nx,nz}
    }
  }
  return best
}
// A mapped tree by a carriageway of this half width and pavement: where it stands (moved off the pavement to the row)
// or null when it stands on the carriageway itself; street: whether it is the street's tree.
export function streetSpot(x,z,line,half,walk){
  const n=nearestOn(line,x,z),row=half+walk+ROW
  if(n.d<half-.3)return null
  if(n.d>row+REACH)return {x,z,street:false}
  if(n.d>=row)return {x,z,street:true}
  return {x:n.x+n.nx*row,z:n.z+n.nz*row,street:true}
}
// The street's seed: the same for every tree along a way, whichever tile asks.
export const rowSeed=line=>unit(Math.round(line[0][0]),Math.round(line[0][1]),77)*.5+unit(Math.round(line.at(-1)[0]),Math.round(line.at(-1)[1]),77)*.5

// ---- The season's look. Autumn: the broadleaf crowns turn yellow, orange and red, each tree its own of its species'
// colours (birch and linden yellow, maple orange and red, oak rust and brown, rowan red, willow yellow-green); winter:
// the broadleaf trees bare, snow on the branches, a little on the conifers; spring: a lighter, fresher green. Spruce
// and pine stay green.
export const autumn={
  broadleaf:[0xe8b820,0xd9921c,0xd8641a,0xc0461c,0xb7b23a],
  birch:[0xe8c020,0xf0cc3a,0xd9b42a,0xe2b62e,0xc8b032],
  linden:[0xe2bc2a,0xd8a826,0xc99a2c,0xe8c63e,0xbaa632],
  maple:[0xe07818,0xd8501a,0xc83a1c,0xe89a20,0xb83020],
  oak:[0xa8581e,0x9a4a1e,0x8a5a24,0xb87028,0x7a6a2a],
  rowan:[0xc8401c,0xd0601a,0xb8301e,0xe08020,0xa83a1e],
  willow:[0xb8b83a,0xc8b830,0xa8b040,0xd0c040,0x98a838],
  bush:[0xb85a20,0xa04a1e,0xc89a30,0x8a6a28,0xa8301c]
}
export const SNOW=0xeef2f8
export function look(kind,season){
  const green=evergreen(kind)
  return {
    bare:season==='winter'&&!green&&kind!=='bush',
    turned:season==='autumn'&&!green,
    fresh:season==='spring'&&!green,
    snow:season==='winter'?green?.45:.85:0
  }
}
// The colour of a tree's crown as its instance colour: in autumn its own of the species' colours (variant v, as
// repeat-rules.js apart() gives neighbours different ones), in winter none on bare wood and a bush (the snow stays
// white), else its tint.
export function crownColour(kind,season,v,tint){
  const {turned}=look(kind,season)
  if(turned){const list=autumn[kind]||autumn.broadleaf;return list[v%list.length]}
  return season==='winter'&&!evergreen(kind)?0xffffff:tint
}
// B1712: the crowns' colours (docs/art-direction.md palette): a broadleaf crown from low at its foot to top at its
// top, a conifer's spruce green; the species' colours only lighten or darken them, by least..most (grove.js).
export const CROWN={low:0x5d8c3c,top:0x94bd57,spruce:0x2f5a3e,least:.7,most:1.35}
// A spring crown: this share of the way to the crown's top tone, lighter and fresher, not lime.
export const SPRING={colour:CROWN.top,share:.15,birch:.25}
// A leaf off a tree of crown colour c: mostly c itself, now and then another of its species'.
export const leafColour=(kind,c,r1,r2)=>c!=null&&r1<.7?c:(autumn[kind]||autumn.broadleaf)[Math.floor(r2*5)%5]
// Fallen and lying a while it browns: the share of the way to a dead-leaf brown.
export const browned=(c,share=.28)=>{
  const mix=(s,d)=>Math.round(s+(d-s)*share)
  return mix(c>>16&255,0x6a)<<16|mix(c>>8&255,0x4a)<<8|mix(c&255,0x28)
}
// B2006: the mapped shrubs of a tile ([x,z] each) as bushes [x,z,'bush',size] of grove.js. Before, each was two balls, which in
// winter, brown with a white side, read as boulders. tools/pack-verges.mjs fills a scrub area with one point every 10 m in even
// rows, which looked like stones laid out on a field: there they now stand in thickets with open ground between, each
// off its row (scatter), two together in the middle of a thicket. A point without a neighbour at that step (a single
// shrub, the hedges of the city's register, every 5 m) stays where it is, a trimmed bush.
export const SCRUB={step:10,off:4.4,scale:26,open:.42,thick:.6,size:[.6,1.25],pair:2.6,trimmed:[.55,.75]}
export function shrubs(points){
  const key=(x,z)=>Math.round(x*10)+','+Math.round(z*10),at=new Set(points.map(([x,z])=>key(x,z))),out=[]
  const beside=(x,z,d)=>[-1,0,1].some(e=>at.has(key(x+d+e*.1,z))||at.has(key(x-d+e*.1,z)))
  const between=([a,b],r)=>a+(b-a)*r
  for(const [x,z] of points){
    if(!beside(x,z,SCRUB.step)||beside(x,z,SCRUB.step/2)){out.push([x,z,'bush',between(SCRUB.trimmed,unit(x,z,51))]);continue}
    const thick=grove(x,z,SCRUB.scale)
    if(thick<SCRUB.open)continue
    const u=x+(unit(x,z,52)*2-1)*SCRUB.off,v=z+(unit(x,z,53)*2-1)*SCRUB.off
    out.push([u,v,'bush',between(SCRUB.size,unit(x,z,54))])
    if(thick>SCRUB.thick){const a=unit(x,z,55)*Math.PI*2;out.push([u+Math.sin(a)*SCRUB.pair,v+Math.cos(a)*SCRUB.pair,'bush',between(SCRUB.size,unit(x,z,56))])}
  }
  return out
}
