// B1414: big buildings with a look of their own, from server/landmarks.json. Each entry is keyed by the building's
// id (osm:way/…, osm:relation/… or ehr:…) and holds its outline and height from OSM and the LoD2 steps, the
// raised parts, colours, the share of glass on chosen facades, entrances, sign bands, loading docks, rooftop
// units and car parks. Things on a wall are given as a point near that wall and snap to it here. Pure: the
// server, the tests and public/landmark.js share it. B1458: an entry with a house plan is a street house
// (townhouse-rules.js).
import {late,finish} from './build-steps.js'
import {within} from './roadway.js'
import {house} from './townhouse-rules.js'

// B2001, B2004: buildings with a model of their own; `linnahall` is linnahall.js, `jaani` (B2201) jaani-kirik-art.js, `angaar` (B2278) hangar-art.js, the others landmark-models.js.
export const models=['linnahall','lennusadam','estonia','kumu','airport','viru','viruhotell','solaris','t1','ulemiste','rocca','jaani','angaar']
const colour=/^#[0-9a-f]{6}$/i,num=v=>typeof v==='number'&&Number.isFinite(v)
const fail=(id,what)=>{throw Error('landmarks.json '+id+': '+what)}
const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
export const boxOf=line=>({minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
const middle=line=>{const b=boxOf(line);return [(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2]}
export const owner=([x,z])=>[Math.round(x/300)*300,Math.round(z/300)*300]
// A ring of at least three corners, closed, in metres.
function ring(id,line,what){
  if(!Array.isArray(line)||line.length<3||!line.every(p=>Array.isArray(p)&&num(p[0])&&num(p[1])))fail(id,what+' is no ring')
  const l=line.map(p=>[p[0],p[1]]),[a,b]=[l[0],l.at(-1)]
  if(a[0]!==b[0]||a[1]!==b[1])l.push([...a])
  if(l.length<4||Math.abs(area(l))<1)fail(id,what+' has no area')
  return l
}
const point=(id,p,what)=>Array.isArray(p)&&num(p[0])&&num(p[1])?[p[0],p[1]]:fail(id,what+' needs at:[x,z]')
// Distance from (x,z) to a line.
export function distance(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b
    const f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),u=x-a-dx*f,v=z-b-dz*f,d=u*u+v*v
    if(d<best)best=d
  }
  return Math.sqrt(best)
}
// The wall nearest to a point (3 m or longer): where along it, its direction and its outward normal.
export function snap(line,[x,z]){
  const out=area(line)>0?-1:1
  let best=null
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],len=Math.hypot(c-a,d-b)
    if(len<3)continue
    const tx=(c-a)/len,tz=(d-b)/len,s=Math.min(len,Math.max(0,(x-a)*tx+(z-b)*tz)),px=a+tx*s,pz=b+tz*s,e=Math.hypot(x-px,z-pz)
    // The polygon's area is positive when it winds one way: the outward side is to the right or the left.
    if(!best||e<best.e)best={e,edge:i-1,len,s,x:px,z:pz,tx,tz,nx:-tz*out,nz:tx*out}
  }
  return best
}
// One entry as the game uses it; throws on anything it could not draw.
export function entry(id,e){
  if(!/^(osm:(way|relation)\/\d+|ehr:\d+)$/.test(id))fail(id,'the key is no osm:way/…, osm:relation/… or ehr:… id')
  if(!e||typeof e!=='object')fail(id,'no entry')
  if(!num(e.h)||e.h<2||e.h>200)fail(id,'h must be the roof height in metres')
  const outline=ring(id,e.outline,'outline')
  for(const k of ['wall','panel','trim','glass','roofColour'])if(e[k]!==undefined&&!colour.test(e[k]))fail(id,k+' is no #rrggbb colour')
  const parts=(e.parts||[]).map((p,k)=>{
    if(!num(p.h)||p.h<=e.h)fail(id,'part '+k+' must rise above h')
    if(p.wall!==undefined&&!colour.test(p.wall))fail(id,'part '+k+' wall is no colour')
    return {h:p.h,line:ring(id,p.line,'part '+k),roof:p.roof==='parking'?'parking':'flat',wall:p.wall||e.panel||e.wall||'#d3d6d6'}
  })
  const onWall=(list,what,more)=>(list||[]).map((f,k)=>{
    const at=point(id,f.at,what+' '+k),s=snap(outline,at)
    if(!s||s.e>15)fail(id,what+' '+k+' is not by a wall')
    return {...s,...more(f,s,k)}
  })
  const text=(t,what)=>t===undefined||typeof t==='string'&&t.length&&t.length<=40?t:fail(id,what+' text must be 1-40 letters')
  const signColour=(f,what)=>{for(const k of ['bg','fg'])if(f[k]!==undefined&&!colour.test(f[k]))fail(id,what+' '+k+' is no colour')}
  return {
    id,name:String(e.name||id),kind:String(e.kind||'building'),address:e.address||'',ehr:e.ehr||null,
    h:e.h,outline,parts,box:boxOf(outline),middle:middle(outline),
    wall:e.wall||'#d3d6d6',panel:e.panel||e.wall||'#d3d6d6',trim:e.trim||'#555c61',glass:e.glass||'#34505e',roofColour:e.roofColour||'#8b8f92',
    // Glass from the plinth up to this share of the wall, over span metres of the wall (all of it if no span).
    facades:onWall(e.facades,'facade',(f,s)=>{
      if(!num(f.glass)||f.glass<0||f.glass>1)fail(id,'facade glass must be a share 0-1')
      const span=num(f.span)?f.span:s.len
      return {glass:f.glass,from:Math.max(0,s.s-span/2),to:Math.min(s.len,s.s+span/2)}
    }),
    entrances:onWall(e.entrances,'entrance',(f,s,k)=>{signColour(f,'entrance '+k);return {main:!!f.main,sign:text(f.sign,'entrance '+k),w:num(f.w)?Math.min(f.w,s.len-1):Math.min(12,s.len-1),bg:f.bg,fg:f.fg}}),
    signs:onWall(e.signs,'sign',(f,s,k)=>{
      signColour(f,'sign '+k)
      if(typeof f.text!=='string')fail(id,'sign '+k+' needs a text')
      const h=num(f.size)?f.size:1.8
      return {text:text(f.text,'sign '+k),size:h,w:Math.min(s.len-1,num(f.w)?f.w:h*.75*f.text.length+2),y:num(f.y)?f.y:null,bg:f.bg||'#ffffff',fg:f.fg||'#1d2a36',top:!!f.top}
    }),
    docks:onWall(e.docks,'dock',(f,s,k)=>({doors:Math.max(1,Math.min(8,f.doors|0||2)),truck:!!f.truck})),
    units:Math.max(0,Math.min(60,e.roof?.units|0)),
    parking:(e.parking||[]).map((p,k)=>({line:ring(id,p.line,'parking '+k),aisles:(p.aisles||[]).filter(a=>a.length>1),roof:p.roof===true,share:num(p.share)?p.share:.55})),
    model:e.model===undefined||models.includes(e.model)?e.model||null:fail(id,'model is no model of ours'), // B2001: drawn by a file of its own (linnahall.js), B2004: landmark-models.js
    view:e.view?point(id,e.view,'view'):null,
    church:e.church?church(id,e.church):null,
    fountain:e.fountain?fountain(id,e.fountain,outline):null, // B1607
    house:e.house?house(id,e,outline,{ring,point,snap,fail}):null // B1458
  }
}
// B1456: a church is drawn from its plan instead of panel walls: front is the west front's two corners (the
// towers stand on them, the nave runs away from it along (dz,-dx) of front[0]→front[1]), nave [length, eaves, ridge],
// transept [from, to, left, right] in metres along and across the nave, apse depth, towers [side, shaft, tip].
function church(id,c){
  const nums=(v,n,what)=>Array.isArray(v)&&v.length===n&&v.every(num)?v:fail(id,'church '+what+' needs '+n+' numbers')
  const [a,b]=[point(id,c.front?.[0],'church front'),point(id,c.front?.[1],'church front')],w=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(w<5)fail(id,'church front is too narrow')
  const t=[(b[0]-a[0])/w,(b[1]-a[1])/w],[length,eaves,ridge]=nums(c.nave,3,'nave'),towers=nums(c.towers,3,'towers')
  // B1607: spire false, towers cut off flat at the shaft's top (a ruin); then the tip may equal the shaft.
  const spire=c.spire!==false
  if(!(ridge>eaves&&towers[1]>eaves&&(towers[2]>towers[1]||!spire&&towers[2]===towers[1])))fail(id,'church heights must rise from eaves to ridge and tower to tip')
  // B1607: ruin, the nave stands roofless from the front to this many metres along it, its windows open.
  if(c.ruin!==undefined&&!(num(c.ruin)&&c.ruin>0&&c.ruin<length))fail(id,'church ruin must be metres along the nave, inside it')
  const one=(k,list)=>c[k]===undefined?list[0]:list.includes(c[k])?c[k]:fail(id,'church '+k+' is none of '+list.join(', '))
  const tint=k=>c[k]===undefined?null:colour.test(c[k])?c[k]:fail(id,'church '+k+' is no #rrggbb colour')
  // B1548: single, one tower in the middle of the front, standing porch metres out of it (church-plan.js).
  const single=c.single===true,porch=single&&num(c.porch)?Math.max(0,Math.min(towers[0],c.porch)):0
  if(single&&towers[0]>w)fail(id,'church tower is wider than the front')
  return {a,t,axis:[t[1],-t[0]],width:w,length,eaves,ridge,transept:c.transept?nums(c.transept,4,'transept'):null,apse:num(c.apse)?c.apse:0,towers,single,porch,
    gothic:c.gothic===true,spire,ruin:num(c.ruin)?c.ruin:0, // B1607: gothic, pointed windows
    // B2217: the kind of church, what its walls are of, and the shape and colour of its helm (church-plan.js churchForm).
    form:one('form',['town','country','orthodox','hall']),skin:one('skin',['stone','plaster','brick','wood']),helm:one('helm',['pyramid','needle','gables','baroque','onion']),
    spireColour:tint('spireColour'),door:tint('door')}
}
// B1607: a fountain on the square in front of the building (Tartu's kissing students): its middle, basin radius and
// the way the figures face, kept off the building.
function fountain(id,f,outline){
  const [x,z]=point(id,f.at,'fountain'),r=num(f.r)?f.r:3.5
  if(!(r>=1&&r<=10))fail(id,'fountain r must be 1-10 m')
  if(within(outline,x,z)||distance(outline,x,z)<r+1)fail(id,'fountain stands in the building')
  return {x,z,r,a:num(f.a)?f.a:0,line:[...Array(13)].map((_,k)=>[x+Math.cos(k*Math.PI/6)*r,z+Math.sin(k*Math.PI/6)*r])}
}
// The church's pieces in game metres: (u,v) along the nave and across it from front[0] to x,z.
export function churchAt(c,u,v){return [c.a[0]+c.axis[0]*u+c.t[0]*v,c.a[1]+c.axis[1]*u+c.t[1]*v]}
export function churchPlan(c){
  const [side,shaft,tip]=c.towers,W=c.width
  return {
    towers:c.form==='hall'?[]:(c.single?[[-c.porch,(W-side)/2]]:[[0,0],[0,W-side]]).map(([u,v])=>({u,v,line:[[u,v],[u+side,v],[u+side,v+side],[u,v+side],[u,v]].map(p=>churchAt(c,...p)),shaft,tip,middle:churchAt(c,u+side/2,v+side/2)})),
    nave:[[0,0],[c.length,0],[c.length,W],[0,W],[0,0]].map(p=>churchAt(c,...p))
  }
}
// Every entry of the file (or of the subset a tile carries), in file order.
export const parse=json=>finish(parsing(json))
export function* parsing(json){ // B1982: a building at a time, for the tile build
  if(!json||typeof json!=='object')return []
  const out=[]
  for(const [k,e] of Object.entries(json))if(!k.startsWith('_')){if(late())yield;out.push(entry(k,e))}
  return out
}
// The raw entries whose outline or car parks come near a tile, for the tile's data (server/geo.mjs).
export function near(json,list,x,z,margin=30){
  const out={}
  for(const e of list){
    const b=[e.box,...e.parking.map(p=>boxOf(p.line))]
    if(b.some(o=>o.maxX>x-150-margin&&o.minX<x+150+margin&&o.maxZ>z-150-margin&&o.minZ<z+150+margin))out[e.id]=json[e.id]
  }
  return Object.keys(out).length?out:null
}
// A mapped block gives way when its middle is inside a landmark: the OSM way, a LoD2 step or a live house. B1779: or when
// nearly all its corners are, for a bent house whose middle is in its yard.
export function replaces(list,line){
  const [x,z]=middle(line)
  const on=(e,x,z)=>within(e.outline,x,z)||distance(e.outline,x,z)<2
  return list.some(e=>x>=e.box.minX-2&&x<=e.box.maxX+2&&z>=e.box.minZ-2&&z<=e.box.maxZ+2&&(on(e,x,z)||line.filter(p=>on(e,...p)).length>=line.length*.9))
}
// Ground a landmark takes: its footprint and its car parks on the ground keep trees, benches and stand-in houses off.
export function covers(list,x,z){
  for(let i=0;i<list.length;i++){
    const e=list[i],f=e.fountain
    // B1982: only one whose box is within reach is measured.
    const b=e.box;if(!(b&&(x<b.minX-3||x>b.maxX+3||z<b.minZ-3||z>b.maxZ+3))&&(within(e.outline,x,z)||distance(e.outline,x,z)<3))return true
    for(let k=0;k<e.parking.length;k++)if(!e.parking[k].roof&&within(e.parking[k].line,x,z))return true
    if(f&&Math.hypot(x-f.x,z-f.z)<f.r+1.5)return true
  }
  return false
}
// Parked cars along both sides of each aisle, every 2.7 m, square to it, kept inside the lot and off the other
// aisles; a fixed share of the bays is taken, the same in every game.
export function bays(lot,seed=1){
  const out=[]
  let r=seed>>>0||1
  const rand=()=>(r=Math.imul(r^r>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296
  for(const a of lot.aisles)for(let i=1;i<a.length;i++){
    const [x0,z0]=a[i-1],[x1,z1]=a[i],len=Math.hypot(x1-x0,z1-z0),tx=(x1-x0)/len,tz=(z1-z0)/len
    for(let s=3;s<len-2.5;s+=2.7)for(const side of [-1,1]){
      const x=x0+tx*s-tz*side*5.3,z=z0+tz*s+tx*side*5.3
      if(rand()>lot.share||!within(lot.line,x,z)||distance(lot.line,x,z)<2.4)continue
      if(lot.aisles.some(b=>distance(b,x,z)<4.6)||out.some(c=>Math.hypot(c.x-x,c.z-z)<2.5))continue
      out.push({x,z,a:Math.atan2(-tz*side,tx*side),paint:Math.floor(rand()*8)})
    }
  }
  return out
}
// The debug list (dev/debug-server.mjs): a viewpoint 45 m out from the first main entrance, looking at it.
export function spots(list){
  return list.map(e=>{
    const d=e.entrances.find(d=>d.main)||e.entrances[0]
    if(e.view){const [x,z]=e.view;return [e.name+' · '+e.kind,x,z,Math.atan2(-(e.middle[0]-x),-(e.middle[1]-z))]}
    if(!d)return [e.name+' · '+e.kind,e.middle[0],e.middle[1]+e.box.maxZ-e.box.minZ,0]
    const x=d.x+d.nx*45+d.tx*12,z=d.z+d.nz*45+d.tz*12
    return [e.name+' · '+e.kind,Math.round(x*10)/10,Math.round(z*10)/10,Math.round(Math.atan2(-(d.x-x),-(d.z-z))*100)/100]
  })
}
