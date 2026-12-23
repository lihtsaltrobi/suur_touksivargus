// B1458: a street house drawn from its server/landmarks.json "house" plan instead of the generic block: its own
// storeys, plinth, wall material and colour, window size and rhythm, shop windows, attic band, flat or hipped roof
// with dormers, and doors at given points. A house may stand in several blocks of their own height and look (an
// office tower over a low hall, a corner house against its neighbour). Pure: landmark-rules.js parses it, the
// tests check it, public/townhouse.js draws it.
import {within} from './roadway.js'
const colour=/^#[0-9a-f]{6}$/i,num=v=>typeof v==='number'&&Number.isFinite(v)
export const materials=['plaster','stone','brick','panel','ribbon','glass','blank']
export const roofs=['flat','hipped']
const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
// What a block or the house may set; a block takes the house's value for anything it leaves out.
const keys=['floors','plinth','ground','attic','atticColour','shop','awning','material','window','bay','margin','frame','surround',
  'wall','groundWall','trim','plinthColour','roofColour','roof','rise','dormers','cornice',
  // B1779: arch: the upper floors' windows have round heads; upper: their own [width, height]; pilaster: a flat pier up the wall
  // every so many bays, in pilasterColour; eyes: the dormers are low round ones instead of boxes.
  'arch','upper','pilaster','pilasterColour','eyes']
const defaults={floors:3,plinth:.6,attic:0,shop:false,material:'plaster',window:[1.3,1.6],bay:3,margin:0,frame:'#f2efe8',surround:false,
  roof:'flat',rise:0,dormers:0,cornice:true,arch:false,pilaster:0,eyes:false}
// B1779: the shapes of a gable: a triangle or a shallow arc.
export const gableShapes=['pitch','arc']
// The top edge of a gable w wide and rise high as [along, up] points from its left end to its right one.
export const gableTop=(shape,w,rise,n=8)=>shape==='arc'?[...Array(n+1)].map((_,k)=>{const s=k/n*2-1;return [s*w/2,rise*(1-s*s)]}):[[-w/2,0],[0,rise],[w/2,0]]
// Where the piers of a wall stand, as metres along it: at both ends of its windows and every `every` bays between them.
export function piers(s0,s1,bays,every){
  if(!(every>0)||!bays)return []
  const step=(s1-s0)/bays,out=[]
  for(let k=0;k<bays;k+=every)out.push(s0+k*step)
  return [...out,s1]
}

// The ring moved inwards by d (closed, same winding), or null when an edge would turn over or two edges cross.
export function inset(line,d){
  const pts=line.slice(0,-1),n=pts.length,out=area(line)>0?-1:1
  if(n<3)return null
  const t=pts.map((p,i)=>{const q=pts[(i+1)%n],len=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/len,(q[1]-p[1])/len]})
  // The inward normal of each edge, and each corner moved along the mitre of its two edges.
  const inn=t.map(([tx,tz])=>[tz*out,-tx*out])
  const moved=[]
  for(let i=0;i<n;i++){
    const a=inn[(i+n-1)%n],b=inn[i],c=1+a[0]*b[0]+a[1]*b[1]
    if(c<.05)return null
    moved.push([pts[i][0]+(a[0]+b[0])/c*d,pts[i][1]+(a[1]+b[1])/c*d])
  }
  for(let i=0;i<n;i++){
    const p=moved[i],q=moved[(i+1)%n],dx=q[0]-p[0],dz=q[1]-p[1]
    if(Math.hypot(dx,dz)<.05||dx*t[i][0]+dz*t[i][1]<=0)return null
  }
  const cross=(a,b,c,e)=>{
    const s=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))
    return s(a,b,c)*s(a,b,e)<0&&s(c,e,a)*s(c,e,b)<0
  }
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
    if(!i&&j===n-1)continue
    if(cross(moved[i],moved[(i+1)%n],moved[j],moved[(j+1)%n]))return null
  }
  return [...moved,moved[0]]
}
// A hipped roof as slopes from the eaves up to a flat top: the ring moved in step by step up to rise/.85 (some 40°).
// An edge that runs out on the way is dropped and its two corners meet (a hip), so a narrow house ends in a ridge;
// the moving stops where two walls of a bent plan would cross. owner gives each outline corner its corner on top.
// Small steps and notches in the plan stop that early, so the roof may stand on the plan simplified by up to 3.6 m
// (ring); a flat roof at the eaves under it covers what it leaves open.
// B1444: tols and step (the inset per round) may be given: the many small houses of a tile (facades.js) try fewer
// simplifications in coarser steps.
export function hipped(line,rise,{tols=[0,.8,1.6,2.6,3.6],step=.1}={}){
  let best=null
  for(const tol of tols){
    const ring=tol?simplify(line,tol):line
    if(ring.length<4||Math.abs(area(ring))<1)continue
    const h=hipRing(ring,rise,step)
    if(h&&(!best||h.d>best.d+.2))best={...h,ring}
    if(best&&best.d>=rise/.85*.8)break
  }
  return best
}
// Douglas-Peucker on a closed ring, split at its first corner and the corner farthest from it.
function simplify(line,tol){
  const run=pts=>{
    if(pts.length<3)return pts
    const [a,b]=[pts[0],pts.at(-1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1
    let far=0,d=tol
    for(let k=1;k<pts.length-1;k++){const e=Math.abs((pts[k][0]-a[0])*dz-(pts[k][1]-a[1])*dx)/len;if(e>d){d=e;far=k}}
    return far?[...run(pts.slice(0,far+1)).slice(0,-1),...run(pts.slice(far))]:[a,b]
  }
  const pts=line.slice(0,-1)
  let far=0,best=0
  pts.forEach((p,k)=>{const e=Math.hypot(p[0]-pts[0][0],p[1]-pts[0][1]);if(e>best){best=e;far=k}})
  return [...run(line.slice(0,far+1)).slice(0,-1),...run(line.slice(far))]
}
function hipRing(line,rise,step=.1){
  const want=rise/.85,dir=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
  let ring=line.slice(0,-1).map((p,i)=>({p:[...p],own:[i]})),d=0
  while(d<want-1e-6){
    const s=Math.min(step,want-d),closed=[...ring.map(v=>v.p),ring[0].p],next=inset(closed,s)
    if(!next){
      // Some edge turned over: drop the edges whose corners would cross, the rest move on.
      const moved=mitre(closed,s)
      if(!moved)break
      const n=ring.length,bad=[]
      for(let i=0;i<n;i++){const [tx,tz]=dir(ring[i].p,ring[(i+1)%n].p),a=moved[i],b=moved[(i+1)%n];if((b[0]-a[0])*tx+(b[1]-a[1])*tz<.08)bad.push(i)}
      if(!bad.length||n-bad.length<3)break
      let out=ring.map((v,i)=>({p:moved[i],own:v.own}))
      for(const i of bad.sort((a,b)=>b-a)){
        const j=(i+1)%out.length,a=out[i],b=out[j],m={p:[(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2],own:[...a.own,...b.own]}
        if(j)out.splice(i,2,m);else{out.splice(i,1,m);out.shift()}
      }
      if(out.length<3||!simple([...out.map(v=>v.p),out[0].p]))break
      ring=out;d+=s;continue
    }
    ring=ring.map((v,i)=>({p:next[i],own:v.own}));d+=s
  }
  if(d<.3)return null
  const inner=[...ring.map(v=>v.p),ring[0].p],owner=[]
  ring.forEach((v,i)=>{for(const o of v.own)owner[o]=i})
  return {inner,owner,d,k:rise/want,top:d*rise/want}
}
// Each corner moved along its mitre by d, without checks; null where two edges fold back on each other.
function mitre(line,d){
  const pts=line.slice(0,-1),n=pts.length,out=area(line)>0?-1:1
  const inn=pts.map((p,i)=>{const q=pts[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l*out,-(q[0]-p[0])/l*out]})
  const moved=[]
  for(let i=0;i<n;i++){const a=inn[(i+n-1)%n],b=inn[i],c=1+a[0]*b[0]+a[1]*b[1];if(c<.05)return null;moved.push([pts[i][0]+(a[0]+b[0])/c*d,pts[i][1]+(a[1]+b[1])/c*d])}
  return moved
}
// True when no two edges of the closed ring cross.
function simple(l){
  const n=l.length-1,s=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
    if(!i&&j===n-1)continue
    const [a,b,c,e]=[l[i],l[i+1],l[j],l[j+1]]
    if(s(a,b,c)*s(a,b,e)<0&&s(c,e,a)*s(c,e,b)<0)return false
  }
  return true
}
// One storey's height from the eaves, the plinth, the attic band and an own ground floor.
function storeys(id,b,fail){
  const above=b.h-b.plinth-b.attic
  const ground=b.floors>1&&num(b.ground)?b.ground:null
  const storey=b.floors>1&&ground?(above-ground)/(b.floors-1):above/b.floors
  if(!(storey>=2.3&&storey<=6))fail(id,'a storey of '+storey.toFixed(2)+' m: check h, floors, plinth, ground and attic')
  return {storey,ground:ground??storey}
}
// The house plan of an entry: blocks with their look and roof, per-wall changes and doors on their walls.
export function house(id,e,outline,{ring,point,snap,fail}){
  const h=e.house
  if(!h||typeof h!=='object')fail(id,'house must be an object')
  const base={...defaults,wall:e.wall||'#d8d2c4',trim:e.trim||'#f1ede4',plinthColour:e.plinthColour||'#6f6a62',roofColour:e.roofColour||'#55595c'}
  for(const k of keys)if(h[k]!==undefined)base[k]=h[k]
  const blocks=(h.blocks||[{}]).map((o,k)=>{
    const b={...base}
    for(const key of keys)if(o[key]!==undefined)b[key]=o[key]
    b.line=(o.line?ring(id,o.line,'block '+k):outline).filter((p,i,l)=>!i||Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1])>.05)
    b.h=num(o.h)?o.h:e.h
    const what='block '+k+' '
    if(!(b.h>=2&&b.h<=200))fail(id,what+'h must be the eaves height in metres')
    if(!Number.isInteger(b.floors)||b.floors<1||b.floors>40)fail(id,what+'floors must be a whole number 1-40')
    for(const key of ['plinth','attic','margin','rise','dormers'])if(!num(b[key])||b[key]<0||b[key]>20)fail(id,what+key+' must be 0-20 m')
    if(!materials.includes(b.material))fail(id,what+'material must be one of '+materials.join(', '))
    if(!roofs.includes(b.roof))fail(id,what+'roof must be flat or hipped')
    if(!Array.isArray(b.window)||b.window.length!==2||!b.window.every(v=>num(v)&&v>0&&v<6))fail(id,what+'window needs [width, height] in metres')
    if(!num(b.bay)||b.bay<1||b.bay>12)fail(id,what+'bay must be 1-12 m')
    if(b.window[0]>b.bay)fail(id,what+'a window is wider than its bay')
    if(b.upper!==undefined&&!(Array.isArray(b.upper)&&b.upper.length===2&&b.upper.every(v=>num(v)&&v>0&&v<6)&&b.upper[0]<=b.bay))fail(id,what+'upper needs [width, height] in metres, no wider than a bay')
    if(!Number.isInteger(b.pilaster)||b.pilaster<0||b.pilaster>12)fail(id,what+'pilaster must be every 0-12 bays')
    for(const key of ['wall','groundWall','trim','plinthColour','roofColour','frame','atticColour','awning','pilasterColour'])if(b[key]!==undefined&&!colour.test(b[key]))fail(id,what+key+' is no #rrggbb colour')
    Object.assign(b,storeys(id,b,fail))
    b.shop=!!b.shop;b.surround=!!b.surround;b.cornice=b.cornice!==false
    b.atticColour??=b.roofColour
    b.hip=b.roof==='hipped'&&b.rise>0?hipped(b.line,b.rise):null
    b.walls=new Map()
    return b
  })
  // The block wall nearest a point, within 15 m.
  const near=(at,what)=>{
    let best=null
    blocks.forEach((b,i)=>{const s=snap(b.line,at);if(s&&(!best||s.e<best.e))best={...s,block:i}})
    if(!best||best.e>15)fail(id,what+' is not by a wall')
    return best
  }
  ;(h.walls||[]).forEach((w,k)=>{
    const s=near(point(id,w.at,'wall '+k),'wall '+k)
    if(w.material!==undefined&&!materials.includes(w.material))fail(id,'wall '+k+' material must be one of '+materials.join(', '))
    for(const key of ['wall','frame'])if(w[key]!==undefined&&!colour.test(w[key]))fail(id,'wall '+k+' '+key+' is no colour')
    blocks[s.block].walls.set(s.edge,{material:w.material,wall:w.wall,frame:w.frame,shop:w.shop,margin:num(w.margin)?w.margin:undefined})
  })
  const doors=(h.doors||[]).map((d,k)=>{
    const s=near(point(id,d.at,'door '+k),'door '+k)
    if(d.colour!==undefined&&!colour.test(d.colour))fail(id,'door '+k+' colour is no #rrggbb colour')
    const w=num(d.w)?d.w:1.5,dh=num(d.h)?d.h:2.5
    if(w<.6||w>8||dh<1.8||dh>6)fail(id,'door '+k+' is '+w+' x '+dh+' m')
    return {...s,w:Math.min(w,s.len-.4),h:dh,canopy:!!d.canopy,colour:d.colour||'#4b3a2e',gate:!!d.gate}
  })
  // B1779: gables standing on the eaves of a wall, their middle the wall point nearest at.
  const gables=(h.gables||[]).map((q,k)=>{
    const s=near(point(id,q.at,'gable '+k),'gable '+k),w=num(q.w)?q.w:s.len,rise=num(q.rise)?q.rise:w*.15,shape=q.shape||'pitch'
    if(!gableShapes.includes(shape))fail(id,'gable '+k+' shape must be one of '+gableShapes.join(', '))
    if(!(w>=2&&w<=s.len+.5&&rise>=.3&&rise<=8))fail(id,'gable '+k+' is '+w+' x '+rise+' m on a '+s.len.toFixed(1)+' m wall')
    return {...s,w,rise,shape}
  })
  // B1607: a clock tower standing out of the roof (Tartu raekoda): its middle inside the house, the side, the shaft's
  // top with the clock faces under it and the helm's tip, all over the ground.
  let tower=null
  if(h.tower){
    const t=h.tower,[x,z]=point(id,t.at,'tower'),side=num(t.side)?t.side:4
    if(!blocks.some(b=>within(b.line,x,z)))fail(id,'tower stands outside the house')
    const top=Math.max(...blocks.map(b=>b.h+(b.hip?b.hip.top:0)))
    if(!(side>=2&&side<=12))fail(id,'tower side must be 2-12 m')
    if(!(num(t.h)&&t.h>top+2&&num(t.tip)&&t.tip>t.h&&t.tip<120))fail(id,'tower h must rise 2 m over the roof and tip over h')
    for(const k of ['colour','helm'])if(t[k]!==undefined&&!colour.test(t[k]))fail(id,'tower '+k+' is no #rrggbb colour')
    // Turned square to the nearest wall.
    const w=near([x,z],'tower')
    tower={x,z,side,h:t.h,tip:t.tip,clock:t.clock!==false,colour:t.colour||base.wall,trim:blocks[w.block].trim,helm:t.helm||'#3d4a45',a:Math.atan2(w.nx,w.nz),eaves:blocks[w.block].h}
  }
  // B1607: a portico on a wall (the university's main building): columns standing out in front of it from the ground to
  // the eaves under an entablature and a pediment, its middle the wall point nearest at.
  let portico=null
  if(h.portico){
    const p=h.portico,s=near(point(id,p.at,'portico'),'portico'),b=blocks[s.block],columns=num(p.columns)?p.columns:6
    const w=num(p.w)?p.w:s.len,depth=num(p.depth)?p.depth:3
    if(!Number.isInteger(columns)||columns<2||columns>12)fail(id,'portico columns must be 2-12')
    if(!(w>=4&&w<=s.len+.5&&depth>=1&&depth<=8))fail(id,'portico is '+w+' m wide on a '+s.len.toFixed(1)+' m wall, '+depth+' m deep')
    if(p.colour!==undefined&&!colour.test(p.colour))fail(id,'portico colour is no #rrggbb colour')
    portico={...s,w,depth,columns,h:b.h,rise:num(p.rise)?p.rise:Math.min(w*.18,4),colour:p.colour||b.trim}
  }
  return {blocks,doors,tower,portico,gables}
}
// B1607: the columns of a portico as [x,z] in front of its wall, evenly from one end to the other.
export function columnsOf(p){
  const r=Math.min(.6,p.w/p.columns/4),out=p.depth-r-.2
  return [...Array(p.columns)].map((_,k)=>{const s=-p.w/2+r+.2+(p.w-2*r-.4)*k/(p.columns-1);return [p.x+p.tx*s+p.nx*out,p.z+p.tz*s+p.nz*out]})
}
// The height of a block's roof over (x,z) above its ground, given the distance to its walls: the hip rises from
// the eaves to the flat top.
export const roofRise=(b,edge)=>b.hip?Math.min(edge,b.hip.d)*b.hip.k:0

// B1763: what is on a wall of a block (its edge i), from the ground to the first floor's sills, as townhouse.js paints it:
// [u0, u1, y0, y1] over the house's foot, for the street name's place (house-signs.js).
export function wallParts(house,b,i){
  const a=b.line[i],c=b.line[i+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]),tx=(c[0]-a[0])/len,tz=(c[1]-a[1])/len,out=[]
  const o=b.walls.get(i)||{},shop=o.shop??b.shop,margin=o.margin??b.margin,material=o.material||b.material
  const from=margin,to=len-margin,bays=to-from<b.bay*.75||len<1.6?0:Math.max(1,Math.round((to-from)/b.bay)),step=(to-from)/(bays||1)
  const levels=[[b.plinth,b.plinth+b.ground,shop]]
  if(b.floors>1)levels.push([b.plinth+b.ground,b.plinth+b.ground+b.storey,false])
  if(material!=='blank')for(const [y0,y1,front] of levels)for(let k=0;k<bays;k++){
    const mid=from+(k+.5)*step,high=y1-y0,[w,h]=b.window
    if(front)out.push([mid-step*.42,mid+step*.42,y0,y1-.1]) // its awning too
    else if(material==='glass')out.push([mid-step/2,mid+step/2,y0,y1])
    else if(material==='ribbon'){const top=y1-Math.max(.15,(high-h)*.55);out.push([mid-step/2,mid+step/2,top-h-.1,top+.1])}
    else{
      const sill=Math.min(.85,Math.max(.25,high-h-.35)),edge=b.surround||b.arch?.34:.12
      out.push([mid-w/2-edge,mid+w/2+edge,y0+sill-.25,y0+sill+h+(b.surround||b.arch?.45:.12)])
    }
  }
  for(const d of house.doors){
    const u=(d.x-a[0])*tx+(d.z-a[1])*tz,off=Math.abs((d.x-a[0])*tz-(d.z-a[1])*tx)
    if(off<.3&&u>-1&&u<len+1){const w=d.w/2+(d.canopy?.5:.2);out.push([u-w,u+w,-1,d.h+(d.canopy?.5:.15)])}
  }
  if(b.pilaster)for(const s of piers(from,to,bays,b.pilaster))out.push([s-.3,s+.3,0,b.h])
  const p=house.portico
  if(p){const u=(p.x-a[0])*tx+(p.z-a[1])*tz,off=Math.abs((p.x-a[0])*tz-(p.z-a[1])*tx);if(off<1)out.push([u-p.w/2-.8,u+p.w/2+.8,-1,99])}
  return out
}
