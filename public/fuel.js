import {T,group,box,cyl,orb,sign,lit} from './art.js'
import {SIGN,ROOM,LAMP} from './lit-rules.js'
import {carriageway,gap as roadGap} from './roadway.js'
import {fuelChains} from './parody-names.js'

// Petrol stations from OSM amenity=fuel: a canopy over the pump islands, a shop and a price pylon. B1405: the
// canopy and shop follow the mapped outlines where there are some, and each chain wears its made-up name
// and colours (parody-names.js). The look is row[5]: {chain,flags,canopy:[long,short],shop:{x,z,a,l,w}}.
export const gap=4.6,reach=8,ramSpeed=8,burnSeconds=90
// The flag bits of tools/pack-fuel.mjs.
export const bit={air:1,wash:2,hgv:4,lpg:8,allDay:16,noShop:32,cng:64}
export const chainOf=look=>fuelChains[look?.chain]||fuelChains['']
const hex=c=>parseInt(c.slice(1),16)

// Where everything of one station stands. Rotation a turns local x, the row
// of islands, the way group() does; local +z faces out of the shop.
export function layout(x,z,a,islands,flipped=false,look=null){
  const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x+u*c+v*s,z:z-u*s+v*c})
  const real=look?.canopy,n=real?Math.max(1,Math.min(6,islands|0)):Math.max(2,Math.min(4,islands|0))
  const width=real?real[0]:n*gap+2.4,depth=real?real[1]:9,step=real?Math.min(gap,(width-1)/n):gap
  const pumps=[]
  for(let i=0;i<n;i++){
    const q=at((i-(n-1)/2)*step,0)
    pumps.push({...q,a,id:Math.round(q.x)+','+Math.round(q.z)})
  }
  let shop=null
  if(look?.shop){
    // The mapped shop turned so its glass front, local +z, faces the pumps.
    const o=look.shop,dx=x-o.x,dz=z-o.z
    const k=[0,1,2,3].reduce((b,k)=>{const q=o.a+k*Math.PI/2;return Math.sin(q)*dx+Math.cos(q)*dz>b[1]?[k,Math.sin(q)*dx+Math.cos(q)*dz]:b},[0,-Infinity])[0]
    shop={x:o.x,z:o.z,a:o.a+k*Math.PI/2,l:k%2?o.w:o.l,w:k%2?o.l:o.w}
  }else if(!(look&&look.flags&bit.noShop))shop={...at(0,(flipped?1:-1)*(depth/2+5.5)),a:flipped?a+Math.PI:a,l:11,w:6}
  return {n,pumps,width,depth,shop,pylon:at(width/2+2.5,depth/2+1),at,step}
}
// The OSM axis has no front or back. Face the shop towards the same
// pumps from the opposite side if the usual site blocks a street (B1023).
// B1547: a shop that would stand on a carriageway either way, or a mapped one that does, is left out.
const onStreet=(line,ways)=>ways.some(w=>carriageway(w)&&roadGap({line},w)<w.width/2+.5)
const rect=(x,z,a,l,w)=>{const c=Math.cos(a),s=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>{const u=i*l/2,v=j*w/2;return [x+u*c+v*s,z-u*s+v*c]})}
const noShop=(row,plot)=>[...row.slice(0,5),...Array(Math.max(0,5-row.length)).fill(false),{...row[5]||{},shop:undefined,flags:(row[5]?.flags||0)|bit.noShop,...plot&&{plot}},...row.slice(6)]
// Whether two turned rectangles {x,z,a,l,w} overlap (separating axes); l runs along local x as in group().
export function overlaps(p,q){
  const corners=({x,z,a,l,w})=>{const c=Math.cos(a),s=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*l/2*c+j*w/2*s,z-i*l/2*s+j*w/2*c])}
  const A=corners(p),B=corners(q)
  for(const a of [p.a,q.a])for(const [ax,az] of [[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]]){
    const pa=A.map(([x,z])=>x*ax+z*az),pb=B.map(([x,z])=>x*ax+z*az)
    if(Math.max(...pa)<=Math.min(...pb)||Math.max(...pb)<=Math.min(...pa))return false
  }
  return true
}
// The kerb of one pump island, a little wider, as a rectangle.
export const islandOf=q=>({x:q.x,z:q.z,a:q.a,l:1.2+1,w:4.4+1})
// B1542: the station's point or its mapped canopy may lie on the mapped shop, which drew the pumps inside the
// kiosk. The forecourt then moves out in front of the shop, to the side of the point unless that one is a
// street; with no room on either side the pumps stay and the shop is left out (its plot stays clear, look.plot).
function clear(row,ways){
  const [x,z,a,islands,flipped,look]=row,{shop,pumps,width,depth}=layout(...row)
  if(!pumps.some(q=>overlaps(shop,islandOf(q))))return row
  const c=Math.cos(a),s=Math.sin(a),o=look.shop,half=Math.max(2.6,depth/2)
  // The shop's reach along the forecourt's depth (local z is (s, c) in the world) and its centre there.
  const e=o.l/2*Math.abs(Math.cos(o.a)*s-Math.sin(o.a)*c)+o.w/2*Math.abs(Math.sin(o.a)*s+Math.cos(o.a)*c)
  const v0=(o.x-x)*s+(o.z-z)*c,sides=v0>0?[-1,1]:[1,-1]
  for(const side of sides){
    const v=v0+side*(e+half+1.5),nx=x+v*s,nz=z+v*c
    if(!onStreet(rect(nx,nz,a,width+2,2*half),ways))return [nx,nz,a,islands,flipped,{...look,was:[x,z]},...row.slice(6)]
  }
  return noShop(row,o)
}
export function site(row,ways){
  const [x,z,a,,,look]=row,c=Math.cos(a),s=Math.sin(a)
  if(look&&look.flags&bit.noShop)return row
  if(look?.shop){const o=look.shop;return onStreet(rect(o.x,o.z,o.a,o.l,o.w),ways)?noShop(row):clear(row,ways)}
  const d=(look?.canopy?.[1]??9)/2+5.5
  const blocked=side=>{
    const line=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>{
      const u=i*5.65,v=d*side+j*3.15
      return [x+u*c+v*s,z-u*s+v*c]
    })
    return onStreet(line,ways)
  }
  if(!blocked(-1))return row
  return blocked(1)?noShop(row):[x,z,a,row[3],true,...row.slice(5)]
}
// True when (u,v) lies on the forecourt or the shop plot, so a mapped canopy
// or kiosk footprint makes way for the drawn station.
export function covers([x,z,a,islands,flipped,look],u,v){
  // B1542: where a moved forecourt stood and a shop left out stood stay clear too.
  if(look?.was&&covers([...look.was,a,islands,flipped,{...look,was:undefined}],u,v))return true
  if(look?.plot){const o=look.plot,oc=Math.cos(o.a),os=Math.sin(o.a),ex=u-o.x,ez=v-o.z;if(Math.abs(ex*oc-ez*os)<o.l/2+2&&Math.abs(ex*os+ez*oc)<o.w/2+2)return true}
  const {width,depth,shop}=layout(x,z,a,islands,flipped,look),c=Math.cos(a),s=Math.sin(a),dx=u-x,dz=v-z
  const lu=dx*c-dz*s,lv=(dx*s+dz*c)*(flipped?-1:1)
  if(look?.canopy){
    if(Math.abs(lu)<width/2+3&&Math.abs(lv)<depth/2+3)return true
  }else if(Math.abs(lu)<width/2+3&&lv>-14&&lv<7)return true
  if(!shop)return false
  const sc=Math.cos(shop.a),ss=Math.sin(shop.a),ex=u-shop.x,ez=v-shop.z
  return Math.abs(ex*sc-ez*ss)<shop.l/2+2&&Math.abs(ex*ss+ez*sc)<shop.w/2+2
}
// The pump island a vehicle just crashed into at speed, or null: the nearest
// unburned island whose kerb lies within reach of the vehicle's centre.
export function rammed(p,pumps,impact,burned=new Map(),now=0){
  if(!p.ride||impact<ramSpeed)return null
  let best=null,range=3.4
  for(const q of pumps){
    const c=Math.cos(q.a),s=Math.sin(q.a),dx=p.x-q.x,dz=p.z-q.z
    const d=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-.6),Math.max(0,Math.abs(dx*s+dz*c)-2.2))
    if(d<range&&!(burned.get(q.id)>now)){best=q;range=d}
  }
  return best
}
// Explosion damage at d metres: heavy up close, none beyond reach.
export const harm=d=>Number.isFinite(d)&&d<reach?Math.round(25+45*(1-Math.max(0,d)/reach)):0

function island(g,burnt,main=0x17725c,trim=0xffc21a){
  if(burnt){
    box(g,0x3a3330,0,.11,0,1.2,.22,4.4)
    for(const v of [-1.35,1.35]){
      const d=box(g,0x1d1a18,v>0?.12:-.1,.6,v,.55,1.1,.8);d.rotation.z=v>0?.25:-.18
      orb(g,0xff6a1f,.1,.3,v+.35,.25,.18,.25)
    }
    orb(g,0x2a2624,-.2,.3,0,.9,.35,1.4)
    return
  }
  box(g,0xb8b6ae,0,.11,0,1.2,.22,4.4)
  for(const v of [-1.35,1.35]){
    box(g,0xf2f2ee,0,1,v,.55,1.6,.8)
    // B1542: the head in the chain's colour and the price display glow after dark.
    lit(g,main,SIGN,0,1.62,v,.58,.32,.84)
    lit(g,0x8fd8e8,SIGN,0,1.25,v,.6,.24,.5)
    for(const side of [-.31,.31])box(g,0x15181b,side,.75,v+.28,.05,.75,.05)
  }
  for(const v of [-2.05,2.05])cyl(g,trim,0,.55,v,.2,.7,.2)
}
// A chain's prices differ by a cent or two, so the pylons are worth comparing.
const price=(chain,base)=>{let h=0;for(const ch of chain)h=(h*31+ch.charCodeAt(0))%97;return (base+(h%7-3)/100).toFixed(2).replace('.',',')}
// Draw one station into tile t and register its solids and pump islands.
export function station(t,row,solid,burned,now){
  const [x,z,a,,flipped,look]=row,y=t.height(x,z),flags=look?.flags||0
  const {n,pumps,width,depth,shop,pylon,at,step}=layout(...row)
  const chain=chainOf(look),[bg,stripe,fg]=chain.look,main=hex(bg),trim=hex(stripe)
  const g=group(t.g,x,y,z,a)
  // B1542: the canopy as in the picture: a white roof over a deep fascia band in the chain's colour, both lit after
  // dark, a bright underside and rows of downlights over the islands, on white pillars with a coloured foot.
  box(g,0xf4f4f0,0,5.95,0,width,.3,depth)
  box(g,0xffffff,0,5.83,0,width+.2,.08,depth+.2)
  lit(g,main,SIGN,0,5.4,0,width+.14,.8,depth+.14)
  lit(g,trim,SIGN,0,4.97,0,width+.18,.1,depth+.18)
  lit(g,0xfff4dc,SIGN,0,4.9,0,width-.6,.04,depth-.6)
  const cols=Math.max(1,Math.round((width-2)/3.2)),lines=Math.max(1,Math.round((depth-2)/3))
  for(let i=0;i<cols;i++)for(let j=0;j<lines;j++)lit(g,0xfffbea,LAMP,((i+.5)/cols-.5)*(width-2),4.86,((j+.5)/lines-.5)*(depth-2),.6,.04,.6)
  // The chain's name on both long fascias, and on the short ends of a deep canopy.
  const label=(w,h)=>Math.min(w,chain.name.length*h*.62+1)
  for(const side of [1,-1])sign(g,chain.name,0,5.4,side*(depth/2+.09),label(width-1,.52),.52,bg,fg).rotation.y=side>0?0:Math.PI
  if(depth>11)for(const side of [1,-1])sign(g,chain.name,side*(width/2+.09),5.4,0,label(depth-1,.52),.52,bg,fg).rotation.y=side*Math.PI/2
  for(let i=0;i<n;i++){const u=(i-(n-1)/2)*step;box(g,0xf2f2ee,u,2.5,0,.42,5,.42);box(g,main,u,.45,0,.5,.9,.5)}
  ;(t.covers??=[]).push(solid(x,z,width+.2,depth+.2,y+6.1,a)) // B1465: no rain at the pumps
  // A pool of light on the forecourt after dark (night.js).
  t.forecourts?.push({x,z,y,a,l:width+7,w:depth+7,roof:[width,depth]})
  if(shop){
    // The shop: a low box with a glass front towards the pumps.
    const sy=t.height(shop.x,shop.z),s=group(t.g,shop.x,sy,shop.z,shop.a),h=shop.l*shop.w>150?4.2:3.6,{l,w}=shop
    box(s,0xe9e4d8,0,h/2,0,l,h,w)
    lit(s,main,SIGN,0,h+.1,0,l+.3,.7,w+.3)
    lit(s,trim,SIGN,0,h-.3,0,l+.32,.1,w+.32)
    // B1542: a glass front from the corner to the door and round the corner, with dark mullions; the shop's warm
    // light shines through it after dark.
    const door=Math.min(1.6,l*.14),dx=l*.33,from=-l/2+.25,to=dx-door/2-.3,gh=Math.min(2.7,h-.8),mid=.2+gh/2,side=Math.min(w*.6,4)
    lit(s,0x9cc9d4,ROOM,(from+to)/2,mid,w/2+.02,to-from,gh,.06)
    const panes=Math.max(1,Math.round((to-from)/1.8))
    for(let i=0;i<=panes;i++)box(s,0x3a444c,from+(to-from)*i/panes,mid,w/2+.06,.09,gh,.05)
    for(const v of [.2,.2+gh])box(s,0x3a444c,(from+to)/2,v,w/2+.06,to-from+.09,.09,.05)
    lit(s,0x9cc9d4,ROOM,-l/2-.02,mid,w/2-.25-side/2,.06,gh,side)
    box(s,0x3a444c,-l/2-.06,mid,w/2-.25-side,.05,gh,.09)
    lit(s,0x86b3bf,ROOM,dx,1.15,w/2+.02,door,2.3,.06)
    for(const u of [-1,1])box(s,0x3a444c,dx+u*door/2,1.15,w/2+.06,.09,2.3,.05)
    sign(s,chain.name,-l*.08,h+.1,w/2+.17,label(l*.6,.5),.5,bg,fg)
    if(flags&bit.allDay)sign(s,'24/7',l*.36,h+.1,w/2+.17,1.3,.5,'#111820','#ffcf3a')
    sign(s,'PESULA',dx,2.55,w/2+.07,1.5,.34,'#1d5fa8','#ffffff') // B891: E at the pumps washes the car
    // Light falls out of the windows onto the forecourt.
    const c0=Math.cos(shop.a),s0=Math.sin(shop.a),fu=(from+to)/2,fv=w/2+2.4
    t.forecourts?.push({x:shop.x+fu*c0+fv*s0,z:shop.z-fu*s0+fv*c0,y:sy,a:shop.a,l:to-from+3,w:4.5})
    t.solids.push(solid(shop.x,shop.z,l,w,s.position.y+h+.3,shop.a))
    // B1405: a mapped car wash gets a drive-through box beside the shop.
    if(flags&bit.wash){
      const c=Math.cos(shop.a),sn=Math.sin(shop.a),u=l/2+3.8,wx=shop.x+u*c,wz=shop.z-u*sn
      const b=group(t.g,wx,t.height(wx,wz),wz,shop.a)
      box(b,0xdfe4ea,0,2.1,0,6,4.2,Math.max(9,w))
      box(b,0x1d5fa8,0,4.3,0,6.2,.3,Math.max(9,w)+.2)
      box(b,0x1a2128,0,1.6,Math.max(9,w)/2+.01,3.6,3.2,.06)
      sign(b,'AUTOPESU',0,3.65,Math.max(9,w)/2+.06,3.6,.5,'#1d5fa8','#ffffff')
      t.solids.push(solid(wx,wz,6,Math.max(9,w),b.position.y+4.5,shop.a))
    }
  }else{
    // An unstaffed station: a payment pillar at the end of the islands.
    const q=at(width/2+1.2,0),k=group(t.g,q.x,t.height(q.x,q.z),q.z,a)
    box(k,0x2b3a44,0,1,0,.6,2,.5);box(k,main,0,2.1,0,.66,.3,.56)
    sign(k,'AUTOMAAT',0,1.6,.26,.56,.16,bg,fg)
  }
  // The pylon: name panel, prices and the 24h badge, readable from both directions.
  const rows=[[chain.name,bg,fg],['95  '+price(chain.name,1.69),'#111820','#ffcf3a'],['D  '+price(chain.name,1.59),'#111820','#ffcf3a']]
  if(flags&bit.lpg)rows.push(['LPG  '+price(chain.name,.89),'#111820','#7fe0ff'])
  if(flags&bit.cng)rows.push(['CNG  '+price(chain.name,1.39),'#111820','#9bd34f'])
  if(flags&bit.allDay)rows.push(['24h','#ffffff','#111820'])
  const py=group(t.g,pylon.x,t.height(pylon.x,pylon.z),pylon.z,a),top=2.35+rows.length*.85
  for(const u of [-.7,.7])box(py,0x5b6670,u,1.2,0,.22,2.4,.22)
  lit(py,main,SIGN,0,(2.35+top)/2+.1,0,1.9,top-2.35+.6,.3)
  for(const side of [1,-1])rows.forEach(([text,b,f],i)=>{
    sign(py,text,0,top-.35-i*.85,side*.17,1.7,.62,b,f).rotation.y=side>0?0:Math.PI
  })
  t.solids.push(solid(pylon.x,pylon.z,1.9,.4,py.position.y+top+.5,a))
  // Air for the tyres at the front corner, an LPG dispenser past the last island, a high truck lane.
  if(flags&bit.air){
    const q=at(-width/2-1.2,depth/2+.6),o=group(t.g,q.x,t.height(q.x,q.z),q.z,a)
    box(o,0x2c6fd1,0,.7,0,.4,1.4,.3);cyl(o,0x15181b,.28,.6,0,.08,.5,.08)
    sign(o,'ÕHK',0,1.2,.16,.36,.18,'#2c6fd1','#ffffff')
  }
  if(flags&bit.lpg){
    const q=at(-width/2-2.4,0),o=group(t.g,q.x,t.height(q.x,q.z),q.z,a)
    box(o,0xb8b6ae,0,.11,0,1.2,.22,3);box(o,0xf2f2ee,0,1,0,.55,1.6,.8);box(o,0xe03a3e,0,1.62,0,.58,.32,.84)
    sign(o,'GAAS',0,2.05,0,.9,.3,'#e03a3e','#ffffff')
    t.solids.push(solid(q.x,q.z,1.2,3,o.position.y+1.9,a))
  }
  if(flags&bit.hgv){
    const q=at(width/2+6,0),o=group(t.g,q.x,t.height(q.x,q.z),q.z,a)
    box(o,0xeeeeea,0,7.1,0,6,.3,10);lit(o,main,SIGN,0,6.8,0,6.1,.5,10.1)
    ;(t.covers??=[]).push(solid(q.x,q.z,6.1,10.1,o.position.y+7.25,a))
    for(const v of [-4.5,4.5])cyl(o,0xd9dad5,0,3.4,v,.35,6.8,.35)
    island(o,false,main,trim)
    sign(o,'VEOKID',0,6.8,5.1,2.6,.42,bg,fg)
  }
  // B1542: a working island is part of the tile's batched meshes: batch() notes its instances in pump.parts, so
  // show() can take them out. The burnt one waits hidden in the dynamic group, and so does an island that is
  // already burnt when the tile is built, which comes back by itself.
  for(const q of pumps){
    const qy=t.height(q.x,q.z),down=burned.get(q.id)>now,pump={...q,y:qy,parts:[]}
    pump.fresh=group(group(down?t.dynamic:t.g,q.x,qy,q.z,a));island(pump.fresh,false,main,trim)
    pump.burnt=group(group(t.dynamic,q.x,qy,q.z,a));island(pump.burnt,true)
    pump.fresh.traverse(m=>{if(m.isMesh)m.userData.thing=pump})
    show(pump,down)
    t.solids.push({...solid(q.x,q.z,1.2,4.4,qy+1.9,a),pump:q.id})
    t.pumps.push(pump)
  }
}
const gone=new T.Matrix4().makeScale(0,0,0)
export function show(pump,burnt){
  pump.fresh.visible=!burnt;pump.burnt.visible=burnt
  for(const part of pump.parts||[]){
    const {mesh,i}=part
    if(!part.m){part.m=new T.Matrix4();mesh.getMatrixAt(i,part.m)}
    mesh.setMatrixAt(i,burnt?gone:part.m);mesh.instanceMatrix.needsUpdate=true
  }
}
