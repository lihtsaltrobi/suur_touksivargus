// B977: the traffic signs OpenStreetMap maps and the speed limits and parking bans of its streets (tools/fetch-signs.mjs),
// per 300 m tile. A /tile carries the sign nodes within 190 m of its middle as tile.signs [[x, z, kind]...]
// (public/signs-rules.js SIGN), and its ways get limits [[from, to, km/h]...] and park [[from, to, code]...] along their
// lines (lay), so the signs (public/signs-rules.js) and the fines (public/speeding-rules.js) read the one limit.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {SIGN} from '../public/signs-rules.js'

// The signs in a node's tags: highway=stop or give_way, and traffic_sign by Estonian code (EE:221) or OSM name.
// Speed limit signs are left to the ways' maxspeed, so a sign never says another number than the fine.
const CODES={221:SIGN.give,222:SIGN.stop,311:SIGN.noEntry,371:SIGN.noStop,372:SIGN.noPark,550:SIGN.oneway,551:SIGN.onewayEnd}
const NAMES={give_way:SIGN.give,giveway:SIGN.give,stop:SIGN.stop,no_entry:SIGN.noEntry,no_stopping:SIGN.noStop,'no stopping':SIGN.noStop,
  no_parking:SIGN.noPark,'no parking':SIGN.noPark,oneway:SIGN.oneway,one_way:SIGN.oneway}
export function kindsOf(t={}){
  const out=new Set()
  if(t.highway==='stop')out.add(SIGN.stop)
  if(t.highway==='give_way')out.add(SIGN.give)
  for(const raw of String(t.traffic_sign||'').split(/[;,]/)){
    const v=raw.trim(),code=/^EE:(\d{3})/.exec(v)
    const k=code?CODES[code[1]]:NAMES[v.toLowerCase()]
    if(k!=null)out.add(k)
  }
  if(out.has(SIGN.stop))out.delete(SIGN.give) // a stop sign is a give way sign and more
  return [...out].sort((a,b)=>a-b)
}
// A maxspeed tag in km/h: a number, or Estonia's urban and rural defaults; null for none, mph, signals or walk.
export function maxspeedOf(v){
  if(v==null)return null
  const s=String(v).trim()
  if(/^EE:urban$/i.test(s))return 50
  if(/^EE:rural$/i.test(s))return 90
  if(/^EE:motorway$/i.test(s))return 110
  if(/^EE:living_street$/i.test(s))return 20
  const n=/^(\d{1,3})$/.exec(s)
  return n&&+n[1]>=5&&+n[1]<=130?+n[1]:null
}
// A parking ban of a way: 2 no stopping, 1 no parking, 0 none, for the right (forward) and the left side.
export function parkOf(t={}){
  const val=side=>{
    const v=[t['parking:'+side+':restriction'],t['parking:lane:'+side],t['parking:condition:'+side],t['parking:'+side]].join(' ')
    return /no_stopping/.test(v)?2:/no_parking/.test(v)?1:0
  }
  const both=val('both')
  return [Math.max(both,val('right')),Math.max(both,val('left'))]
}
// Points [x, z, kind] by tile as [x*10, z*10, kind, ...] flat, sorted, so the file comes out the same from the same map.
export function packPoints(points){
  const tiles={},seen=new Set()
  for(const [px,pz,kind] of points){
    const x=Math.round(px*10),z=Math.round(pz*10),k=Math.round(px/300)+','+Math.round(pz/300),id=x+','+z+','+kind
    if(seen.has(id))continue
    seen.add(id);(tiles[k]??=[]).push([x,z,kind])
  }
  for(const k of Object.keys(tiles))tiles[k]=tiles[k].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]).flat()
  return tiles
}

const file=new URL('./signs.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{tiles:{},roads:[],at:{}}
export const source=bundle._about||''
// The sign nodes within reach metres of tile i,j's square (190 m from its middle).
export function signsAt(i,j,tiles=bundle.tiles,reach=40){
  const out=[],x=i*300,z=j*300,r=150+reach
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const list=tiles[u+','+v]
    if(list)for(let n=0;n<list.length;n+=3){
      const X=list[n]/10,Z=list[n+1]/10
      if(Math.abs(X-x)<=r&&Math.abs(Z-z)<=r)out.push([X,Z,list[n+2]])
    }
  }
  return out
}
// The mapped roads with a limit or a ban, as {kmh, park: [right, left], line} along the road's own direction.
const roads=bundle.roads.map(([kmh,right,left,...flat])=>{
  const line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10])
  return {kmh,park:[right,left],line}
})
const roadsNear=key=>(bundle.at[key]||[]).map(i=>roads[i])

// Runs [from, to, value] along a line from samples [s, value] every STEP m: equal neighbours joined, runs shorter
// than SHORT m given to the run before (a mapped way that ends a few metres past a junction).
const STEP=4,SHORT=12
function runsOf(samples,len){
  const out=[]
  for(const [s,v] of samples){
    const last=out.at(-1)
    if(last&&last[2]===v)last[1]=Math.min(len,s+STEP/2)
    else out.push([Math.max(0,s-STEP/2),Math.min(len,s+STEP/2),v])
  }
  for(let k=out.length-1;k>=0;k--)if(out[k][1]-out[k][0]<SHORT&&out.length>1){
    const r=out[k],n=k?out[k-1]:out[k+1]
    n[0]=Math.min(n[0],r[0]);n[1]=Math.max(n[1],r[1]);out.splice(k,1)
  }
  // Joined again where a short run went.
  for(let k=out.length-1;k>0;k--)if(out[k][2]===out[k-1][2]){out[k-1][1]=out[k][1];out.splice(k,1)}
  return out.filter(r=>r[2]!=null&&r[2]!==0).map(([a,b,v])=>[Math.round(a),Math.round(b),v])
}
// The mapped road that runs along a street at x, z with heading dx, dz (the same OSM line within 1.6 m), and whether it
// runs the same way (+1) or back (-1).
function match(x,z,dx,dz,list){
  let best=1.6,found=null
  for(const road of list)for(let k=1;k<road.line.length;k++){
    const [a,b]=road.line[k-1],ux=road.line[k][0]-a,uz=road.line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len)continue
    const cos=(ux*dx+uz*dz)/len,t=((x-a)*ux+(z-b)*uz)/len/len
    if(Math.abs(cos)<.94||t<-.02||t>1.02)continue
    const d=Math.abs((x-a)*uz-(z-b)*ux)/len
    if(d<best){best=d;found={road,along:Math.sign(cos)}}
  }
  return found
}
// Lays the mapped limits and parking bans onto a tile's car streets (5 m and wider): way.limits [[from, to, km/h]...]
// and way.park [[from, to, code]...] in metres along the way's line, code 1 no parking, 2 no stopping on the right
// side of the line (as it runs), +4 for 1, +8 for 2 on its left.
export function lay(ways,near=roadsNear){
  for(const way of ways){
    if(way.width<5||way.line?.length<2)continue
    const speeds=[],parks=[];let s=0
    for(let k=1;k<way.line.length;k++){
      const [a,b]=way.line[k-1],[c,d]=way.line[k],len=Math.hypot(c-a,d-b)
      if(len<.1)continue
      for(let f=Math.min(STEP/2,len/2);f<len;f+=STEP){
        const x=a+(c-a)*f/len,z=b+(d-b)*f/len,hit=match(x,z,(c-a)/len,(d-b)/len,near(Math.round(x/300)+','+Math.round(z/300)))
        speeds.push([s+f,hit?.road.kmh||null])
        const [r,l]=hit?(hit.along>0?hit.road.park:[hit.road.park[1],hit.road.park[0]]):[0,0]
        parks.push([s+f,r|l<<2])
      }
      s+=len
    }
    const limits=runsOf(speeds,s),park=runsOf(parks,s)
    if(limits.length)way.limits=limits
    if(park.length)way.park=park
  }
  return ways
}
