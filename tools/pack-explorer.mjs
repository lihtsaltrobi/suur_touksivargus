// B2102: the streets that count for the explorer (server/explorer.mjs), server/explorer.json.gz: by settlement every named street with
// at least 40 m in it (or most of it there), its length and its line, thinned to 5 m
// (for the map). Each has been found once the way the server finds it
// where a player goes: on the street, on dry land, out of any house. Those that cannot be are left out and counted.
// node tools/pack-explorer.mjs, then node dev/explorer-reach.mjs --drop (OFFLINE=1; some minutes each; again after the archives change).
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {archiveTiles,ruralTiles,bundledWater} from '../server/geo.mjs'
import {settlement} from '../server/areas.mjs'
import {named,streetOf,idOf} from '../server/explorer-find.mjs'

const file=new URL('../server/explorer.json.gz',import.meta.url),STEP=20
// Douglas and Peucker, to eps metres.
function thin(line,eps=5){
  if(line.length<3)return line
  const [a,b]=line[0],u=line.at(-1)[0]-a,v=line.at(-1)[1]-b,l=Math.hypot(u,v);let far=eps,at=0
  for(let k=1;k<line.length-1;k++){const x=line[k][0]-a,z=line[k][1]-b,f=l?Math.max(0,Math.min(1,(x*u+z*v)/(l*l))):0,d=Math.hypot(x-u*f,z-v*f);if(d>far){far=d;at=k}}
  return at?[...thin(line.slice(0,at+1),eps).slice(0,-1),...thin(line.slice(at),eps)]:[line[0],line.at(-1)]
}
// Pieces that go on where another ends become one.
function chain(pieces){
  const list=pieces.map(q=>q.slice());let any=true
  const same=(p,q)=>Math.abs(p[0]-q[0])<1.5&&Math.abs(p[1]-q[1])<1.5
  while(any){
    any=false
    for(let i=0;i<list.length;i++)for(let j=list.length-1;j>i;j--){
      const a=list[i],b=list[j]
      const c=same(a.at(-1),b[0])?[...a,...b.slice(1)]:same(a.at(-1),b.at(-1))?[...a,...b.slice().reverse().slice(1)]:same(a[0],b.at(-1))?[...b,...a.slice(1)]:same(a[0],b[0])?[...b.slice().reverse(),...a.slice(1)]:null
      if(c){list[i]=c;list.splice(j,1);any=true}
    }
  }
  return list
}
// [x,z,dx,dz…] in metres, each point as the step from the one before.
const flat=line=>line.flatMap(([x,z],k)=>k?[Math.round(x)-Math.round(line[k-1][0]),Math.round(z)-Math.round(line[k-1][1])]:[Math.round(x),Math.round(z)])
const inside=(ring,x,z)=>{let odd=false;for(let k=1;k<ring.length;k++){const [a,b]=ring[k-1],[c,d]=ring[k];if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))odd=!odd}return odd}
const wet=(i,j,x,z)=>{const {sea,ponds}=bundledWater(i,j);return sea.some(([a,b,c,d])=>x-i*300>=a&&x-i*300<=b&&z>=c&&z<=d)||ponds.some(r=>Array.isArray(r?.[0])&&inside(r,x,z))}
const streets=new Map();let tiles=0
for await(const [i,j,tile] of archiveTiles(ruralTiles())){
  if(++tiles%40000===0)console.log(tiles+' tiles, '+streets.size+' streets')
  const ways=(tile.ways||[]).filter(named)
  if(!ways.length)continue
  for(const w of ways){let run=null,runId=0;const cut=()=>{if(run?.length>1)streets.get(runId).lines.push(run);run=null};for(let k=1;k<w.line.length;k++){
    const [a,b]=w.line[k-1],dx=w.line[k][0]-a,dz=w.line[k][1]-b,l=Math.hypot(dx,dz),n=Math.ceil(l/STEP)
    for(let q=0;q<n;q++){
      const x=a+dx*(q+.5)/n,z=b+dz*(q+.5)/n,at=settlement(x,z)
      if(!at){cut();continue}
      const id=idOf(at[0],at[1],w.name),s=streets.get(id)||{id,at,name:w.name,m:0,good:0,lines:[]}
      streets.set(id,s);s.m+=l/n
      if(run&&runId!==id)cut()
      if(!run){run=[[a+dx*q/n,b+dz*q/n]];runId=id}
      if(q===n-1)run.push([a+dx,b+dz]);else if(settlement(a+dx*(q+1.5)/n,b+dz*(q+1.5)/n)?.join()!==at.join())run.push([a+dx*(q+1)/n,b+dz*(q+1)/n])
      if(streetOf(ways,x,z)===w.name&&!wet(i,j,x,z)&&!(tile.blocks||[]).some(o=>inside(o.line,x,z)))s.good+=l/n
    }
  }cut()}
}
const whole=new Map();for(const s of streets.values())whole.set(s.name+'|'+s.at[0],(whole.get(s.name+'|'+s.at[0])||0)+s.m)
const out=[];let short=0,lost=0
for(const s of streets.values()){
  if(s.m<40&&s.m<.6*whole.get(s.name+'|'+s.at[0])){short++;continue}
  if(s.good<20){lost++;continue} // too short a piece to be told from a crossing (explorer-rules.js ON)
  out.push(s)
}
const byTown=new Map();for(const s of out){const k=s.at.join('|');if(!byTown.has(k))byTown.set(k,[]);byTown.get(k).push(s)}
const towns=[...byTown].map(([k,list])=>[...k.split('|'),list.sort((a,b)=>a.name.localeCompare(b.name,'et')).map(s=>[s.name,Math.round(s.m),chain(s.lines).map(l=>flat(thin(l)))])]).sort((a,b)=>b[2].length-a[2].length||a[1].localeCompare(b[1],'et'))
console.log(tiles+' tiles; '+out.length+' streets in '+towns.length+' settlements; left out: '+short+' with a scrap only, '+lost+' that are too short or not to be reached')
console.log(towns.slice(0,25).map(t=>t[1]+' '+t[2].length).join(', '))
if(new Set(out.map(s=>s.id)).size!==out.length)throw Error('two streets share a number')
const text=JSON.stringify({source:'Street names © OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0; settlements © Maa- ja Ruumiamet',towns})
const z=gzipSync(text,{level:9});writeFileSync(file,z);console.log(z.length+' bytes')
process.exit()
