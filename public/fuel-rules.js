// Where the parts of a petrol station stand (fuel.js draws it): the pump islands under the canopy, the shop, the pylon,
// and what the station takes the place of on the map. Pure, for the client, the server (server/fuel-yards.mjs) and tests.
import {carriageway,gap as roadGap} from './roadway.js'

export const gap=4.6
// The flag bits of tools/pack-fuel.mjs.
export const bit={air:1,wash:2,hgv:4,lpg:8,allDay:16,noShop:32,cng:64}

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
// B1774: the way in and out laid to the station itself (fuel-yard-rules.js) is no street to keep off.
const onStreet=(line,ways)=>ways.some(w=>carriageway(w)&&!w.yard&&roadGap({line},w)<w.width/2+.5)
export const rect=(x,z,a,l,w)=>{const c=Math.cos(a),s=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>{const u=i*l/2,v=j*w/2;return [x+u*c+v*s,z-u*s+v*c]})}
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
