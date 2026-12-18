import {group,box,cyl,orb,sign} from './art.js'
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
const noShop=row=>[...row.slice(0,5),...Array(Math.max(0,5-row.length)).fill(false),{...row[5]||{},shop:undefined,flags:(row[5]?.flags||0)|bit.noShop},...row.slice(6)]
export function site(row,ways){
  const [x,z,a,,,look]=row,c=Math.cos(a),s=Math.sin(a)
  if(look&&look.flags&bit.noShop)return row
  if(look?.shop){const o=look.shop;return onStreet(rect(o.x,o.z,o.a,o.l,o.w),ways)?noShop(row):row}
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
    box(g,main,0,1.62,v,.58,.32,.84)
    box(g,0x1e2a33,0,1.25,v,.6,.26,.5)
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
  box(g,0xeeeeea,0,5.62,0,width,.28,depth)
  box(g,main,0,5.25,0,width+.12,.52,depth+.12)
  box(g,trim,0,4.96,0,width+.16,.1,depth+.16)
  box(g,0xfff4cf,0,4.92,0,width-1.2,.03,depth-1.6)
  // The chain's name on both long fascias, and on the short ends of a deep canopy.
  const label=(w,h)=>Math.min(w,chain.name.length*h*.62+1)
  for(const side of [1,-1])sign(g,chain.name,0,5.25,side*(depth/2+.08),label(width-1,.46),.46,bg,fg).rotation.y=side>0?0:Math.PI
  if(depth>11)for(const side of [1,-1])sign(g,chain.name,side*(width/2+.08),5.25,0,label(depth-1,.46),.46,bg,fg).rotation.y=side*Math.PI/2
  for(let i=0;i<n;i++)cyl(g,0xd9dad5,(i-(n-1)/2)*step,2.6,0,.4,4.8,.4)
  ;(t.covers??=[]).push(solid(x,z,width+.16,depth+.16,y+5.76,a)) // B1465: no rain at the pumps
  if(shop){
    // The shop: a low box with a glass front towards the pumps.
    const s=group(t.g,shop.x,t.height(shop.x,shop.z),shop.z,shop.a),h=shop.l*shop.w>150?4.2:3.6,{l,w}=shop
    box(s,0xe9e4d8,0,h/2,0,l,h,w)
    box(s,main,0,h+.12,0,l+.3,.36,w+.3)
    box(s,trim,0,h-.1,0,l+.32,.1,w+.32)
    box(s,0x8fd4e6,-l*.08,1.5,w/2+.01,l*.62,2,.06)
    box(s,0x2b3a44,l*.33,1.15,w/2+.02,Math.min(1.6,l*.14),2.3,.06)
    sign(s,chain.name,-l*.08,h-.65,w/2+.06,label(l*.6,.6),.6,bg,fg)
    if(flags&bit.allDay)sign(s,'24/7',l*.33,h-.65,w/2+.06,1.3,.55,'#111820','#ffcf3a')
    sign(s,'PESULA',l*.33,2.55,w/2+.07,1.5,.34,'#1d5fa8','#ffffff') // B891: E at the pumps washes the car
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
  box(py,main,0,(2.35+top)/2+.1,0,1.9,top-2.35+.6,.3)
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
    box(o,0xeeeeea,0,7.1,0,6,.3,10);box(o,main,0,6.8,0,6.1,.5,10.1)
    ;(t.covers??=[]).push(solid(q.x,q.z,6.1,10.1,o.position.y+7.25,a))
    for(const v of [-4.5,4.5])cyl(o,0xd9dad5,0,3.4,v,.35,6.8,.35)
    island(o,false,main,trim)
    sign(o,'VEOKID',0,6.8,5.1,2.6,.42,bg,fg)
  }
  for(const q of pumps){
    const o=group(t.dynamic,q.x,t.height(q.x,q.z),q.z,a),fresh=group(o),burnt=group(o)
    island(fresh,false,main,trim);island(burnt,true)
    const pump={...q,y:o.position.y,fresh,burnt}
    show(pump,burned.get(q.id)>now)
    t.solids.push({...solid(q.x,q.z,1.2,4.4,o.position.y+1.9,a),pump:q.id})
    t.pumps.push(pump)
  }
}
export function show(pump,burnt){pump.fresh.visible=!burnt;pump.burnt.visible=burnt}
