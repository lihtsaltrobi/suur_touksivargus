// B1240: decals, the small details on the city's surfaces that nobody put there on purpose. On the ground: oil stains
// in car park bays, on petrol station forecourts and in front of garage boxes; flattened chewing gum on the pavements
// by bus stops, shops and kiosks; faded chalk drawings by schools and in the yards of blocks of flats (the map has no
// playgrounds, so these stand in for them); old paint splashes by garages and works. On walls: made-up graffiti tags
// where they really are, on garage boxes, works and warehouses, under viaducts and railway bridges, and lower and
// fewer on the houses of Kopli, Kalamaja and the rest of Põhja-Tallinn, Lasnamäe and so on, never in the Old Town;
// torn poster scraps and stickers on lamp posts. Where they are follows the tile's own data, so every player sees the
// same; each one's look, turn, size and strength comes from a hash of its place in the world. Pure rules for
// decals.js (which gathers the data and draws a tile's decals in one mesh for the ground and one for the walls),
// decal-art.js (the atlas) and tests/decal-rules.test.mjs.
import {tagsOf} from './ads-rules.js'
import {late} from './build-steps.js'
import {inOldTown} from './oldtown-rules.js'
export {tagsOf}

// --- numbers of a place -----------------------------------------------------------------------------------------
// A number in [0,1) of a point and a salt, the same on every machine (decimetres, so a few millimetres of float
// noise do not change it).
export function hash(x,z,salt=0){
  let h=Math.imul(Math.round(x*10)|0,0x27d4eb2d)^Math.imul(Math.round(z*10)|0,0x165667b1)^Math.imul(salt|0,0x9e3779b1)
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
const pick=(list,r)=>list[Math.min(list.length-1,Math.floor(r*list.length))]
const lerp=(a,b,f)=>a+(b-a)*f

// --- the atlas ----------------------------------------------------------------------------------------------------
// One 1024 px canvas cut into 8 × 8 cells of 128 px (decal-art.js paints it once at start). A tag is two cells wide.
// The made-up tags: nonsense letters, no crew, brand, name or word (tests check them against the real-names list and
// a list of slurs). style: bubble (a fat throw-up), block (straight capitals) or hand (a thin quick signature).
export const GRID=8,CELL=128,SIZE=GRID*CELL
export const TAGS=[
  ['ZEKO','bubble'],['VORX','hand'],['KRIBO','block'],['MULP','bubble'],['DROZ','hand'],['FENK','block'],['YRVA','hand'],
  ['QOMI','bubble'],['ZUNK','block'],['GLOM','hand'],['TAPX','bubble'],['PELO','hand'],['VIMZ','block'],['OKSU','bubble']
].map(([text,style])=>({text,style}))
// What the atlas holds: [kind, how many, cells wide, cells high].
export const KINDS={
  oil:{n:4,w:1,h:1,ground:true},
  gum:{n:3,w:1,h:1,ground:true},
  paint:{n:3,w:1,h:1,ground:true},
  chalk:{n:4,w:1,h:1,ground:true},
  hopscotch:{n:1,w:1,h:2,ground:true},
  tag:{n:TAGS.length,w:2,h:1,ground:false},
  scrap:{n:4,w:1,h:1,ground:false},
  sticker:{n:3,w:1,h:1,ground:false}
}
// Where each picture lies: the first free place, row by row, the big ones first. {kind,i,col,row,w,h}
export const layout=(()=>{
  const used=Array.from({length:GRID},()=>new Array(GRID).fill(false)),out=[]
  const order=Object.entries(KINDS).sort((a,b)=>b[1].w*b[1].h-a[1].w*a[1].h)
  for(const [kind,{n,w,h}] of order)for(let i=0;i<n;i++){
    let done=false
    for(let row=0;row+h<=GRID&&!done;row++)for(let col=0;col+w<=GRID&&!done;col++){
      let free=true
      for(let r=row;r<row+h;r++)for(let c=col;c<col+w;c++)if(used[r][c])free=false
      if(!free)continue
      for(let r=row;r<row+h;r++)for(let c=col;c<col+w;c++)used[r][c]=true
      out.push({kind,i,col,row,w,h});done=true
    }
    if(!done)throw Error('decal atlas full')
  }
  return out
})()
const byKind=new Map()
for(const c of layout){if(!byKind.has(c.kind))byKind.set(c.kind,[]);byKind.get(c.kind)[c.i]=c}
export const cellOf=(kind,i)=>byKind.get(kind)?.[i]
// The cell's texture rectangle [u0,v0,u1,v1] (v up, the canvas is flipped when uploaded), half a texel in.
export function uvOf(kind,i){
  const c=cellOf(kind,i),e=.5/SIZE
  return [c.col/GRID+e,1-(c.row+c.h)/GRID+e,(c.col+c.w)/GRID-e,1-c.row/GRID-e]
}

// --- how much of each, by place -----------------------------------------------------------------------------------
// The kinds of wall a tag can go on. garage: a row of garage boxes or a low shed; industrial: works and warehouses;
// underpass: the walls under viaducts and railway bridges; blank: a block's blank end; home: the plinth and piers of a
// house; new: glass offices and new developments, kept clean.
export const WALLS=['garage','industrial','underpass','blank','home','new']
// Tags a metre of wall by kind in a city (Tallinn, Tartu), a small town and the country.
const wallBase={
  garage:{city:.1,town:.06,country:.015},
  industrial:{city:.045,town:.025,country:.008},
  underpass:{city:.12,town:.06,country:.02},
  blank:{city:.02,town:.01,country:0},
  home:{city:.004,town:.002,country:0},
  new:{city:.001,town:0,country:0}
}
// How each district or quarter (ads-rules.js tags) changes it: Kopli, Kalamaja and the rest of Põhja-Tallinn the
// most, Lasnamäe after them, quiet Nõmme and Pirita the least; the Old Town none at all. A quarter's lean comes on
// top of its district's (Kopli and Kalamaja are in Põhja-Tallinn).
export const lean={
  kopli:{home:2.2,blank:1.4,industrial:1.3,garage:1.1,underpass:1.2},
  kalamaja:{home:2.2,blank:1.4,industrial:1.3,underpass:1.3},
  pohja:{home:3.5,blank:1.5,industrial:1.6,garage:1.2},
  lasnamae:{home:3,blank:1.6,industrial:1.3,garage:1.4,underpass:1.2},
  mustamae:{home:2,blank:1.3,garage:1.2},
  kristiine:{home:1.5},
  haabersti:{home:1},
  kesklinn:{home:1.6,blank:1.2,industrial:1.2},
  kadriorg:{home:.6,blank:.5},
  nomme:{home:.4,blank:.5,garage:.7},
  pirita:{home:.4,blank:.5},
  tartu:{home:2.2,blank:1.3,industrial:1.2},
  vanalinn:{home:0,blank:0,industrial:0,garage:0,underpass:0,new:0}
}
const scale=tags=>tags.includes('tallinn')||tags.includes('tartu')?'city':tags.includes('town')?'town':'country'
// Tags a metre of this kind of wall in a place with these tags (0 in the Old Town).
export function wallRate(kind,tags){
  if(tags.includes('vanalinn'))return 0
  let r=wallBase[kind]?.[scale(tags)]??0
  for(const t of tags)r*=lean[t]?.[kind]??1
  return r
}
// Whether a tag may stand at x,z: never in the walled Old Town or on Toompea, whatever the labels say.
export const tagsAllowed=(x,z,tags)=>!tags.includes('vanalinn')&&!inOldTown(x,z)
// Ground decals and lamp post scraps: chances per source by place. gum: a bus stop and a shop door; chalk: a school
// door and a yard; oil: a car park bay, a patch of forecourt, the front of a garage box; paint: by a garage or a works
// wall; scrap: a lamp post has torn posters and stickers.
const groundBase={gum:{stop:.9,shop:.5},chalk:{school:.75,yard:.3},oil:{bay:.22,forecourt:.6,garage:.4},paint:{garage:.12,works:.08,yard:.04},scrap:{lamp:.4}}
const groundLean={
  vanalinn:{gum:1.3,scrap:.7,paint:.3},kesklinn:{gum:1.1,scrap:1.3},kalamaja:{scrap:1.6,paint:1.5,chalk:1.2},kopli:{scrap:1.4,paint:1.8,oil:1.2},
  pohja:{scrap:1.3,paint:1.3},lasnamae:{scrap:1.1,chalk:1.4,oil:1.2},mustamae:{chalk:1.4},nomme:{scrap:.5,gum:.6},pirita:{scrap:.5,gum:.7},
  tartu:{scrap:1.3,gum:1.1},town:{scrap:.6,gum:.6,chalk:.9},country:{scrap:.15,gum:.3,chalk:.5,oil:.7,paint:.5}
}
export function chance(kind,source,tags){
  let r=groundBase[kind]?.[source]??0
  for(const t of tags)r*=groundLean[t]?.[kind]??1
  return Math.min(1,r)
}
// The most decals one tile draws of the ground and of the walls (scraps included).
export const MOST={ground:420,wall:320}
// Distance fade (decals.js): full to `near` metres, gone at `far`; past it a tile's decals are not drawn.
export const FADE={near:60,far:120}
export const fade=d=>d<=FADE.near?1:d>=FADE.far?0:1-(d-FADE.near)/(FADE.far-FADE.near)

// --- the look of one ----------------------------------------------------------------------------------------------
// Sizes in metres [smallest, largest] of the long side, and how strong (alpha) it is.
const sizes={oil:[.55,1.4],gum:[1.3,2.4],paint:[.5,1.3],chalk:[.8,1.5],hopscotch:[2.3,2.8],tag:[.6,2.5],scrap:[.1,.17],sticker:[.06,.09]}
const strength={oil:[.7,.95],gum:[.7,1],paint:[.5,.85],chalk:[.55,.85],hopscotch:[.5,.8],tag:[.6,.92],scrap:[.75,1],sticker:[.8,1]}
// Tints multiplied over the painted (pale) picture: aged spray paint, chalk pastels, splashes of house paint.
export const tints={
  tag:[[.86,.2,.22],[.18,.34,.78],[.12,.12,.13],[.92,.92,.88],[.2,.62,.38],[.95,.62,.15],[.62,.3,.72],[.3,.75,.85],[.85,.85,.3]],
  chalk:[[1,.95,.95],[.98,.75,.8],[.7,.85,1],[1,.95,.6],[.75,.95,.75]],
  paint:[[.92,.92,.9],[.25,.45,.75],[.8,.25,.2],[.95,.8,.3],[.35,.55,.35]],
  plain:[[1,1,1]]
}
// A decal's look at x,z: which picture of its kind, its turn, size and strength, its tint. salt: the source's
// own number, so that two of a kind at one place differ. limit: the largest long side the place has room for.
export function look(kind,x,z,salt=0,limit=Infinity){
  const r=k=>hash(x,z,salt*31+k)
  const n=KINDS[kind].n,i=Math.floor(r(1)*n)%n,[lo,hi]=sizes[kind],[a0,a1]=strength[kind]
  const long=Math.min(limit,lerp(lo,hi,r(2))),cell=cellOf(kind,i)
  // The picture's own shape: a tag is twice as wide as high, a hopscotch twice as long; a little squash either way.
  const aspect=cell.w/cell.h*lerp(.85,1.15,r(3))
  const w=aspect>=1?long:long*aspect,h=aspect>=1?long/aspect:long
  const set=kind==='tag'?tints.tag:kind==='chalk'||kind==='hopscotch'?tints.chalk:kind==='paint'?tints.paint:tints.plain
  // A ground decal turns any way; a tag leans a little; a scrap hangs about straight.
  const a=KINDS[kind].ground?r(4)*Math.PI*2:kind==='tag'?(r(4)-.5)*.16:(r(4)-.5)*.3
  return {kind,i,w,h,a,alpha:lerp(a0,a1,r(5)),tint:pick(set,r(6)),flip:kind!=='tag'&&kind!=='sticker'&&r(7)<.5}
}

// --- where on the ground -----------------------------------------------------------------------------------------
// The world a place is asked about (decals.js gives the tile's; tests give small fakes):
//   tags(x,z)       the place's tags (ads-rules.js tagsOf)
//   house(x,z,r)    in a house or within r of one
//   street(x,z,r)   on a carriageway (or within r of its edge)
//   zebra(x,z,r)    within r of a zebra crossing
//   water(x,z)      in water
//   deck(x,z)       under a viaduct
// A ground decal of radius r keeps off houses, carriageways (and their markings), zebras, water and decks. A bay or a
// forecourt is its own ground (its paint lines are kept clear by the place itself), so oil there asks only for
// houses, zebras, water and the marked streets (`onStreet: false`).
export function clear(world,x,z,r,{onStreet=false}={}){
  if(world.house(x,z,r*.6+.1)||world.zebra(x,z,r+2.5)||world.water?.(x,z)||world.deck?.(x,z))return false
  return onStreet?!world.marked(x,z,r):!world.street(x,z,r*.5+.25)
}
// Candidates round a source: count points within the ring [inner, outer] metres of x,z, each a hashed bearing and
// distance. Each is kept with chance p. salt tells the sources at one point apart.
export function around(x,z,{inner=0,outer=2,count=1,p=1,salt=0}={}){
  const out=[]
  for(let k=0;k<count;k++){
    if(hash(x,z,salt*97+k*13+1)>=p)continue
    const b=hash(x,z,salt*97+k*13+2)*Math.PI*2,d=lerp(inner,outer,Math.sqrt(hash(x,z,salt*97+k*13+3)))
    out.push({x:x+Math.sin(b)*d,z:z+Math.cos(b)*d,salt:salt*97+k})
  }
  return out
}
// Ground decals from the sources: {bays:[{x,z,a}] (a: the way the car points, game yaw), forecourts:[{x,z,a,l,w}],
// stops:[{x,z}], shops:[{x,z,kiosk}], schools:[{x,z}], yards:[{x,z}], garages:[{x,z,nx,nz}] (the front of a box),
// works:[{x,z,nx,nz}] (the foot of a works wall)}. winter: snow lies on the pavements, only the forecourts are clear.
// Returns [{kind,x,z,w,h,a,alpha,tint,i,flip}] at most MOST.ground, the same whatever order the sources come in.
export function groundSpots(...a){const job=groundSpotting(...a);for(;;){const {done,value}=job.next();if(done)return value}}
// B1982: a place at a time, for the tile build.
export function* groundSpotting(src,world,{winter=false,most=MOST.ground}={}){
  // from: the kind of source, kept on the decal for the debug inspector.
  const out=[],add=(kind,p,salt,opts,from)=>{
    if(!clear(world,p.x,p.z,(sizes[kind][1])/2,opts))return
    out.push({...look(kind,p.x,p.z,salt),x:p.x,z:p.z,from})
  }
  for(const f of src.forecourts||[]){
    if(late())yield
    // A patch every 40 square metres, where the cars stand at the pumps.
    const tags=world.tags(f.x,f.z),n=Math.max(1,Math.round(f.l*f.w/40)),c=Math.cos(f.a||0),s=Math.sin(f.a||0)
    for(let k=0;k<n;k++){
      if(hash(f.x,f.z,500+k)>=chance('oil','forecourt',tags))continue
      const u=(hash(f.x,f.z,600+k)-.5)*(f.l-1.5),v=(hash(f.x,f.z,700+k)-.5)*(f.w-1.5)
      add('oil',{x:f.x+u*c+v*s,z:f.z-u*s+v*c},k,{onStreet:true},'forecourt')
    }
  }
  if(winter)return finish(out,most)
  for(const b of src.bays||[]){
    if(late())yield
    // Under the engine: a metre in front of the middle of the place, a little to either side.
    if(hash(b.x,b.z,11)>=chance('oil','bay',world.tags(b.x,b.z)))continue
    const fx=-Math.sin(b.a),fz=-Math.cos(b.a),f=lerp(.6,1.3,hash(b.x,b.z,12)),side=(hash(b.x,b.z,13)-.5)*.6
    add('oil',{x:b.x+fx*f-fz*side,z:b.z+fz*f+fx*side},1,{onStreet:true},'bay')
  }
  for(const g of src.garages||[]){
    if(late())yield
    const tags=world.tags(g.x,g.z)
    for(const q of around(g.x+g.nx*1.6,g.z+g.nz*1.6,{outer:.8,p:chance('oil','garage',tags),salt:3}))add('oil',q,q.salt,{onStreet:true},'garage')
    for(const q of around(g.x+g.nx*1.2,g.z+g.nz*1.2,{outer:.6,p:chance('paint','garage',tags),salt:4}))add('paint',q,q.salt,{},'garage')
  }
  for(const w of src.works||[]){if(late())yield;for(const q of around(w.x+w.nx*1.3,w.z+w.nz*1.3,{outer:.7,p:chance('paint','works',world.tags(w.x,w.z)),salt:5}))add('paint',q,q.salt,{},'works')}
  for(const s of src.stops||[]){if(late())yield;for(const q of around(s.x,s.z,{outer:3,count:3,p:chance('gum','stop',world.tags(s.x,s.z)),salt:6}))add('gum',q,q.salt,{},'stop')}
  for(const s of src.shops||[]){if(late())yield;for(const q of around(s.x,s.z,{inner:2,outer:7,p:Math.min(1,chance('gum','shop',world.tags(s.x,s.z))*(s.kiosk?1.6:1)),salt:7}))add('gum',q,q.salt,{},'shop')}
  for(const s of src.schools||[]){
    if(late())yield
    const p=chance('chalk','school',world.tags(s.x,s.z))
    for(const q of around(s.x,s.z,{inner:3,outer:9,count:3,p,salt:8}))add(hash(q.x,q.z,9)<.3?'hopscotch':'chalk',q,q.salt,{},'school')
  }
  for(const y of src.yards||[]){
    if(late())yield
    const tags=world.tags(y.x,y.z)
    for(const q of around(y.x,y.z,{outer:3,count:2,p:chance('chalk','yard',tags),salt:10}))add(hash(q.x,q.z,9)<.3?'hopscotch':'chalk',q,q.salt,{},'yard')
    for(const q of around(y.x,y.z,{inner:2,outer:6,p:chance('paint','yard',tags),salt:11}))add('paint',q,q.salt,{},'yard')
  }
  return finish(out,most)
}
// No two closer than half their sizes (one patch of gum is enough on a spot), then the first `most` by a number of
// their place, so the same ones stay whatever order the data came in.
function finish(list,most){
  list.sort((p,q)=>hash(p.x,p.z,77)-hash(q.x,q.z,77))
  const out=[]
  for(const s of list){
    if(out.length>=most)break
    if(!onOther(out,s))out.push(s)
  }
  return out
}
function onOther(out,s){
  const most=Math.max(s.w,s.h)
  for(let i=0;i<out.length;i++){const o=out[i];if(Math.hypot(o.x-s.x,o.z-s.z)<(Math.max(o.w,o.h)+most)*.3)return true}
  return false
}

// --- where on the walls -------------------------------------------------------------------------------------------
// A wall: {x0,z0,x1,z1 (its ends), nx,nz (out of it), base (the ground's height), top (where the wall ends), kind
// (WALLS), windows: whether it has windows low down, sill: the height over base where a works' ribbon windows begin
// (tags stay under it), piers: [{at: metres from x0,z0, clear: width}] of the plain wall
// between two of them, or null}. Walls are cut into slots of 3.2 m; a slot gets a tag with chance rate × 3.2, so no two tags of a wall overlap.
// keep(x,z,w,y,h): false where something hangs on the wall already (a poster, a house number, a shop front; B1279: a
// pipe, a meter cabinet), for a tag w wide and h high with its middle y.
// Returns [{kind:'tag',x,y,z (the middle, on the wall),nx,nz,w,h,a,alpha,tint,i,wall}].
export const SLOT=3.2,OFF=.012
export function wallSpots(walls,world,{most=MOST.wall,keep=()=>true}={}){
  const out=[]
  for(const wall of walls){
    const {x0,z0,x1,z1,nx,nz,base,top,kind}=wall,len=Math.hypot(x1-x0,z1-z0)
    if(len<2||top-base<1.4)continue
    const dx=(x1-x0)/len,dz=(z1-z0)/len,mx=(x0+x1)/2,mz=(z0+z1)/2,tags=world.tags(mx,mz)
    if(!tagsAllowed(mx,mz,tags))continue
    const rate=wallRate(kind,tags)
    if(!rate)continue
    // On a wall with windows low down a tag goes on a pier between two of them, small; where the windows' places are
    // not known (a typed or wooden house, whose sills come down low) on none. Else in the slots.
    if(wall.windows&&!wall.piers)continue
    const n=Math.max(1,Math.floor(len/SLOT))
    const slots=wall.piers?wall.piers.map(p=>({at:p.at,room:p.clear*.9})):Array.from({length:n},(_,k)=>({at:(len-n*SLOT)/2+(k+.5)*SLOT,room:Math.min(len,SLOT)-.4}))
    slots.forEach(({at,room},k)=>{
      const px=x0+dx*at,pz=z0+dz*at
      if(hash(px,pz,21)>=rate*SLOT)return
      // A wall with windows takes the small tags of someone passing; a blank one big pieces up to a reach high.
      const low=!!wall.windows
      const spot=look('tag',px,pz,k,Math.min(room,low?.95:2.5))
      if(spot.w<.6)return
      // Between 0.4 m and a reach high (2.2 m for the middle), under the wall's top; a plinth tag under the windows.
      const lo=base+.4+spot.h/2,hi=Math.min(base+2.2,top-.15-spot.h/2,wall.sill?base+wall.sill-.05-spot.h/2:Infinity)
      if(hi<lo)return
      const along=(hash(px,pz,22)-.5)*Math.max(0,room-spot.w)
      const x=px+dx*along+nx*OFF,z=pz+dz*along+nz*OFF,y=lerp(lo,hi,hash(px,pz,23))
      if(!keep(x,z,spot.w,y,spot.h))return
      out.push({...spot,x,z,y,nx,nz,wall:kind})
    })
  }
  out.sort((p,q)=>hash(p.x,p.z,78)-hash(q.x,q.z,78))
  return out.slice(0,most)
}
// The walls of a plan (a house's outline) facing out, of one kind. inside(x,z): in this or another house.
export function wallsOf(line,{base,top,kind,inside,piers=null,windows=false,sill=0}){
  const n=line.length-(line.length>1&&line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]?1:0),out=[]
  for(let i=0;i<n;i++){
    const [x0,z0]=line[i],[x1,z1]=line[(i+1)%n],len=Math.hypot(x1-x0,z1-z0)
    if(len<2.4)continue
    const dx=(x1-x0)/len,dz=(z1-z0)/len,mx=(x0+x1)/2,mz=(z0+z1)/2
    let nx=dz,nz=-dx
    if(inside(mx+nx*.6,mz+nz*.6)){nx=-nx;nz=-nz}
    if(inside(mx+nx*.6,mz+nz*.6))continue // between two houses
    out.push({x0,z0,x1,z1,nx,nz,base,top,kind,windows,sill,piers:windows&&piers?piers(len):null})
  }
  return out
}
// The kind of a house's walls by its look (city.js building.face, facades.js styles) and its plan: a low long box
// with nothing mapped in it is a row of garage boxes or a shed; strip 12 is works, warehouses and garages; glass
// offices (4) and new developments (25, 26) stay clean; churches and shop fronts get none.
export function wallKind({style,shop,church},height,plan){
  if(church||shop)return null
  if(style===12)return height<=4.5?'garage':'industrial'
  if(height<=3.6&&plan.long>=9&&plan.short>=2.5&&plan.short<=9)return 'garage'
  if(style===4||style===25||style===26)return 'new'
  return 'home'
}
// Whether a house's walls have windows low down: every facade style but the works' and warehouses' strip (12), so a
// low box drawn with windows takes its tags as a house does, between and under them.
export const windowed=look=>look.style!==12
// The works' strip has its ribbon windows from about 1.5 m up.
export const SILL=1.5
// The long and short sides of a plan's box along its longest edge.
export function planOf(line){
  let best=0,ux=1,uz=0
  for(let i=1;i<line.length;i++){const dx=line[i][0]-line[i-1][0],dz=line[i][1]-line[i-1][1],l=Math.hypot(dx,dz);if(l>best){best=l;ux=dx/l;uz=dz/l}}
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [x,z] of line){const u=x*ux+z*uz,v=-x*uz+z*ux;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}
  const s=[b-a,d-c].sort((p,q)=>q-p)
  return {long:s[0],short:s[1]}
}

// --- lamp posts ---------------------------------------------------------------------------------------------------
// Torn poster scraps and stickers round a lamp post {x,z,y} of radius r (a third of them carry 2 or 3). Over the
// thick foot (0.74 m) and under the election posters (2.3 m). Returns [{kind,x,z,y (middle),b (bearing of its middle
// on the post),r,w,h,alpha,i}].
export function postSpots(posts,world,{r=.0575}={}){
  const out=[]
  for(const q of posts){
    const p=chance('scrap','lamp',world.tags(q.x,q.z))
    if(hash(q.x,q.z,31)>=p)continue
    const n=1+Math.floor(hash(q.x,q.z,32)*2.99*hash(q.x,q.z,33))
    for(let k=0;k<n;k++){
      const kind=hash(q.x,q.z,40+k)<.6?'scrap':'sticker',spot=look(kind,q.x,q.z,k+50)
      const h=kind==='scrap'?lerp(.16,.4,hash(q.x,q.z,41+k)):lerp(.14,.3,hash(q.x,q.z,41+k)),y=lerp(.95+h/2,2.15-h/2,hash(q.x,q.z,42+k))
      const R=q.r?.(y)??r,w=Math.min(spot.w,Math.PI*R*.95) // B1825: a mast that tapers: as thick as it is there
      out.push({...spot,w,h,x:q.x,z:q.z,y:q.y+y,b:hash(q.x,q.z,43+k)*Math.PI*2,r:R,thing:q.thing})
    }
  }
  return out
}

// --- the quads ----------------------------------------------------------------------------------------------------
// The corners of a decal, [[x,y,z]×4] in the order left-bottom, right-bottom, left-top, right-top of its picture,
// with its normal. ground(x,z): the height of the surface under a corner. A ground decal lies flat, its picture's
// top along its turn a; a wall decal stands on the wall facing nx,nz, leaning by a.
export function groundQuad(s,ground){
  // Seen from above the picture is not mirrored: its right is (c, -sn), its top (-sn, -c). A flipped look mirrors the
  // picture in its texture coordinates (decals.js), never here, so the quad always faces up.
  const c=Math.cos(s.a),sn=Math.sin(s.a),hw=s.w/2,hh=s.h/2
  return {normal:[0,1,0],corners:[[-hw,-hh],[hw,-hh],[-hw,hh],[hw,hh]].map(([u,v])=>{
    const x=s.x+u*c-v*sn,z=s.z-u*sn-v*c
    return [x,ground(x,z),z]
  })}
}
export function wallQuad(s){
  // The viewer's right as they face the wall, and up, leaning by a.
  const rx=s.nz,rz=-s.nx,c=Math.cos(s.a),sn=Math.sin(s.a),hw=s.w/2,hh=s.h/2
  return {normal:[s.nx,0,s.nz],corners:[[-hw,-hh],[hw,-hh],[-hw,hh],[hw,hh]].map(([u,v])=>{
    const across=u*c-v*sn,up=u*sn+v*c
    return [s.x+rx*across,s.y+up,s.z+rz*across]
  })}
}
// A scrap on a round post: two flat facets bent round it, each a quad with half the picture.
export function postQuads(s){
  const out=[],arc=s.w/(s.r+.004),R=s.r+.004
  for(let k=0;k<2;k++){
    const b0=s.b+(k-1)*arc/2,b1=b0+arc/2,p=b=>[s.x+Math.sin(b)*R,s.z+Math.cos(b)*R],mid=(b0+b1)/2
    const [x0,z0]=p(b0),[x1,z1]=p(b1)
    out.push({normal:[Math.sin(mid),0,Math.cos(mid)],half:k,corners:[[x0,s.y-s.h/2,z0],[x1,s.y-s.h/2,z1],[x0,s.y+s.h/2,z0],[x1,s.y+s.h/2,z1]]})
  }
  return out
}
