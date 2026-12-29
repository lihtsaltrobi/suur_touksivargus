// B2142: node tools/viru-gate-far.mjs — the Viru Gate far off and in the packed old town. Takes what public/viru-gate-rules.js
// stands in for (the gatehouse and the row of kiosks as the 3D data had them; the towers it lacked) out of server/oldtown.json.gz
// and public/oldtown-far.bin and puts plain shapes with the right sizes in, made from the same numbers. Near by neither is
// drawn (city.js), the gate itself is; the first still tells the server where the houses are, and the far town is what one
// sees from other quarters and from the air. Everything else in both files stays as it is. Run it again after
// tools/pack-oldtown.mjs or tools/tidy-oldtown.mjs; a second run changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {packFar} from '../public/oldtown-far-rules.js'
import {covers,kinds} from '../public/oldtown-rules.js'
import * as R from '../public/viru-gate-rules.js'

const HEAD=23,STONE=0xb8ab8e,TILES=0xb8523a
const round=(x,z,r,n=8)=>Array.from({length:n},(_,k)=>{const a=(k+.5)/n*Math.PI*2;return [x+Math.cos(a)*r,z+Math.sin(a)*r]})
// Every part: a plan, its eaves, and where a corner of it goes on the roof ([x, height, z]); flat: a level roof.
export function parts(){
  const out=[],near=p=>{const [a,b]=[R.house.from,R.house.to],d=[b[0]-a[0],b[1]-a[1]],f=Math.min(1,Math.max(0,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]**2+d[1]**2)));return [a[0]+d[0]*f,R.house.ridge,a[1]+d[1]*f]}
  for(const t of R.towers)out.push({x:t.x,z:t.z,plan:round(t.x,t.z,t.r+.15),eaves:t.eaves,peak:()=>[t.x,t.tip,t.z]})
  out.push({x:908.3,z:217.7,plan:R.house.ring.filter((_,i)=>i%2===0),eaves:R.house.eaves,peak:near})
  for(const w of R.wings){const q=[[0,-w.half],[w.len,-w.half],[w.len,w.half],[0,w.half]];const [x,z]=R.on(w,w.at,0);out.push({x,z,way:w===R.wings[0]?2:1,plan:q.map(p=>R.on(w,...p)),eaves:w.eaves,peak:(p,i)=>{const [a,b]=R.on(w,q[i][0],0);return [a,w.ridge,b]}})}
  const K=R.K,D=1.7 // as deep as the stalls: behind them one walks on their roof
  out.push({x:945.7,z:212.7,plan:[R.kiosk(0,0),R.kiosk(K.len,0),R.kiosk(K.len,D),R.kiosk(0,D)],eaves:10.4,flat:true})
  return out
}
// Its triangles, outward: walls and roofs, metres from its middle and over the street.
export function shell(p,from=p){
  const S=R.STREET,n=p.plan.length,at=([x,h,z])=>[x-from.x,h-S,z-from.z],m=[p.plan.reduce((s,q)=>s+q[0],0)/n,p.plan.reduce((s,q)=>s+q[1],0)/n],walls=[],roofs=[]
  const put=(list,t,out)=>{
    const [a,b,c]=t.map(at),e=b.map((v,k)=>v-a[k]),f=c.map((v,k)=>v-a[k]),x=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
    if(Math.hypot(...x)<.02)return
    list.push(x[0]*out[0]+x[1]*out[1]+x[2]*out[2]>0?[a,b,c]:[a,c,b])
  }
  for(let i=0;i<n;i++){
    const a=p.plan[i],b=p.plan[(i+1)%n],out=[(a[0]+b[0])/2-m[0],0,(a[1]+b[1])/2-m[1]],lo=v=>[v[0],S-.5,v[1]],hi=v=>[v[0],p.eaves,v[1]]
    put(walls,[lo(a),lo(b),hi(b)],out);put(walls,[lo(a),hi(b),hi(a)],out)
    if(p.flat){if(i&&i<n-1)put(roofs,[hi(p.plan[0]),hi(a),hi(b)],[0,1,0]);continue}
    const c=p.peak(a,i),d=p.peak(b,(i+1)%n),up=[out[0],2,out[2]]
    // The gable of a wing is a wall.
    if(p.way&&Math.hypot(c[0]-d[0],c[2]-d[2])<.01)put(walls,[hi(a),hi(b),c],out)
    else{put(roofs,[hi(a),hi(b),d],up);if(Math.hypot(c[0]-d[0],c[2]-d[2])>.01)put(roofs,[hi(a),d,c],up)}
  }
  return {walls,roofs}
}
// One house of the packed old town: as oldtown-rules.js unpack() reads it. The wings are not among them, for people go through.
export function packed(p){
  const {walls:_,roofs}=shell(p),d=v=>Math.round(v*100)/10,ring=p.plan.map(([x,z])=>[x-p.x,z-p.z]),n=ring.length
  return [kinds.fort,-1,p.x,R.STREET,p.z,[ring.flatMap(q=>q.map(v=>Math.round(v*10)))],[[]],
    ring.flatMap((a,i)=>{const b=ring[(i+1)%n];return [d(a[0]),d(a[1]),d(b[0]),d(b[1]),0,d(p.eaves-R.STREET),1]}),[],
    roofs.flatMap(t=>[p.flat?covers.flat:covers.tiles,...t.flat().map(d)])]
}
export function town(data){
  const list=data.tiles['3,1'];data.tiles['3,1']=[...list.filter(h=>h[3]===null||!R.replaces({x:h[2],z:h[4]})),...parts().filter(p=>!p.way).map(packed)]
  return data
}
export function farTown(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),keep=[];let o=8
  for(let k=v.getUint32(4,true);k>0;k--){const size=HEAD+(v.getUint16(o+17,true)+v.getUint16(o+19,true))*18;if(!R.replaces({x:v.getInt32(o,true)/10,z:v.getInt32(o+4,true)/10}))keep.push(bytes.subarray(o,o+size));o+=size}
  // A wing goes with what stands beside it: the gatehouse (2) or the northern tower (1).
  const all=parts(),mine=all.filter(p=>!p.way),{bytes:more}=packFar(mine.map((p,i)=>{const {walls,roofs}=shell(p);for(const w of all)if(w.way===i){const q=shell(w,p);walls.push(...q.walls);roofs.push(...q.roofs)}return {x:p.x,z:p.z,y:R.STREET-R.datum,wall:STONE,roof:TILES,kind:kinds.fort,walls,roofs:roofs.map(t=>[t,!!p.flat])}}))
  const out=new Uint8Array(8+keep.reduce((s,b)=>s+b.length,0)+more.length-8);out.set(bytes.subarray(0,4));new DataView(out.buffer).setUint32(4,keep.length+mine.length,true)
  let at=8;for(const b of [...keep,more.subarray(8)]){out.set(b,at);at+=b.length}
  return out
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=n=>new URL('../'+n,import.meta.url),read=n=>gunzipSync(readFileSync(file(n))),write=(n,b)=>{const z=gzipSync(b,{level:9});writeFileSync(file(n),z);console.log(n,z.length,'bytes')}
  write('server/oldtown.json.gz',JSON.stringify(town(JSON.parse(read('server/oldtown.json.gz')))));write('public/oldtown-far.bin',farTown(new Uint8Array(read('public/oldtown-far.bin'))))
}
