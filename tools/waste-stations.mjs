// B2323: where the waste stations of Estonia stand in the game (public/waste-station-data.js), from OpenStreetMap's amenity=recycling with
// recycling_type=centre (© OpenStreetMap contributors, ODbL 1.0). For each one the tool looks on its own ground for room for a yard, the
// largest that fits: off the houses and the streets, on even ground, the gate towards a street; and by the streets near it for places
// where somebody has left a pile of rubbish. What stands there is asked of the game's own tiles (tools/tile-world.mjs).
//   node tools/waste-stations.mjs OVERPASS.json --url http://127.0.0.1:PORT [--only Rahumäe,Paide]    writes the file; the rest stays
// A few hundred tiles fill the memory: with --log FILE each station found is kept there, and the tool ends with code 3 after thirty of them,
// to be run again until it ends with 0. --part 0/2 and --part 1/2 side by side do every other one each; the file is written once all are there.
import {readFileSync,writeFileSync,appendFileSync,existsSync} from 'node:fs'
import {build} from './tile-world.mjs'
import {inside,nearer} from '../public/shapes.js'
import {project} from '../public/projection.js'
import {toWorld} from '../public/props-rules.js'

const args=process.argv.slice(2),flag=n=>args.includes(n)?args[args.indexOf(n)+1]:null,from=flag('--url'),only=flag('--only')?.split(','),log=flag('--log'),[part,parts]=(flag('--part')||'0/1').split('/').map(Number)
const SIZES=[['L',46,28,.72,8],['M',34,22,.6,8],['S',26,18,.3,8],['S',26,18,0,70]],r1=v=>Math.round(v*10)/10,r3=v=>Math.round(v*1000)/1000
const kept=new Map()
async function tile(i,j){
  const k=i+','+j;if(!kept.has(k)){const r=await build(i,j,{from}).catch(e=>{console.error('ruut',k,e.message);return null});kept.set(k,r?.t||null);if(kept.size>16)kept.delete(kept.keys().next().value)}
  return kept.get(k)
}
const key=(x,z)=>Math.round(x/300)+','+Math.round(z/300)
// All the tiles of a square, so that the search itself waits for nothing.
async function ground(x,z,R){
  const m=new Map();for(let i=Math.round((x-R)/300);i<=Math.round((x+R)/300);i++)for(let j=Math.round((z-R)/300);j<=Math.round((z+R)/300);j++)m.set(i+','+j,await tile(i,j))
  const of=(x,z)=>m.get(key(x,z)),ways=[...new Set([...m.values()].filter(Boolean).flatMap(t=>t.ways))]
  return {of,ways,height:(x,z)=>of(x,z)?.height(x,z)??NaN,house:(x,z,r)=>{const t=of(x,z);return !t||t.solids.some(b=>Math.abs((b.x??(b.minX+b.maxX)/2)-x)<90&&inside(b,x,z,r))}}
}
const street=w=>w.width>=3&&!w.foot&&!w.bike&&!w.tunnel&&!w.bridge&&!w.deck
function toStreet(ways,x,z,most=80){let best=null,d=most;for(const w of ways)if(street(w))for(let i=1;i<w.line.length;i++){const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=(bx-ax)**2+(bz-az)**2||1,f=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/l)),X=ax+(bx-ax)*f,Z=az+(bz-az)*f,q=Math.hypot(X-x,Z-z)-w.width/2;if(q<d){d=q;best={d:q,x:X,z:Z,w,a:Math.atan2(bx-ax,bz-az)}}}return best}
const within=(g,x,z)=>{let o=false;for(let i=0,j=g.length-1;i<g.length;j=i++)if((g[i][1]>z)!==(g[j][1]>z)&&x<(g[j][0]-g[i][0])*(z-g[i][1])/(g[j][1]-g[i][1])+g[i][0])o=!o;return o}

function place(g,c,G){
  const xs=c.map(q=>q[0]),zs=c.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  let long=0,turn=0;for(let i=1;i<c.length;i++){const l=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(l>long){long=l;turn=Math.atan2(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1])}}
  for(const [size,w,d,share,out] of SIZES){
    const step=Math.max(2.5,Math.max(x1-x0,z1-z0)/26,out/14);let best=null
    for(let x=x0-out;x<=x1+out;x+=step)for(let z=z0-out;z<=z1+out;z+=step)for(let k=0;k<4;k++){
      const a=turn+k*Math.PI/2;let n=0,on=0,ok=true,lo=1e9,hi=-1e9
      for(let u=-w/2-1;ok&&u<=w/2+1.01;u+=(w+2)/8)for(let v=-d/2-1;v<=d/2+1.01;v+=(d+2)/6){
        const q=toWorld(x,z,a,u,v),h=G.height(q.x,q.z);if(!Number.isFinite(h)){ok=false;break}
        n++;if(within(c,q.x,q.z))on++;lo=Math.min(lo,h);hi=Math.max(hi,h)
      }
      if(!ok||on/n<share||hi-lo>2.2)continue
      // Nothing solid on it: every two metres.
      for(let u=-w/2;ok&&u<=w/2+.01;u+=2)for(let v=-d/2;v<=d/2+.01;v+=2){const q=toWorld(x,z,a,u,v);if(G.house(q.x,q.z,1.3)){ok=false;break}}
      if(!ok)continue
      let road=0;for(let u=-w/2;u<=w/2+.01;u+=w/6)for(let v=-d/2;v<=d/2+.01;v+=d/4){const q=toWorld(x,z,a,u,v),s=toStreet(G.ways,q.x,q.z,1);if(s&&s.d<.4)road+=s.w.width>5.5?4:1}
      const gate=toWorld(x,z,a,0,d/2+1),s=toStreet(G.ways,gate.x,gate.z,90);let blocked=0
      if(s)for(let f=0;f<=1;f+=.1)if(G.house(gate.x+(s.x-gate.x)*f,gate.z+(s.z-gate.z)*f,1.4))blocked=1
      const behind=s?((s.x-gate.x)*Math.sin(a)+(s.z-gate.z)*Math.cos(a))<-1:0
      const cost=(share?(1-on/n)*30:Math.hypot(x-(x0+x1)/2,z-(z0+z1)/2)*.4)+(hi-lo)*4+road*3+(s?s.d*.35:60)+blocked*25+(behind?22:0)
      if(road<=4&&(!best||cost<best.cost))best={cost,size,x,z,a,on:on/n,rise:hi-lo,road,gate:s?.d??-1,drive:s&&!blocked&&!behind&&s.d>1?[r1(s.x),r1(s.z)]:null}
    }
    if(best)return best
  }
  return null
}
// By a street 250 m – 1.7 km away, off the houses: a verge with trees or fields round it.
async function piles(x,z){
  const out=[]
  for(const [R,turn] of [[420,.4],[700,2.6],[1000,4.4],[600,5.6],[1300,1.5],[900,3.4]]){
    if(out.length>=3)break
    const cx=x+Math.sin(turn)*R,cz=z+Math.cos(turn)*R,G=await ground(cx,cz,120);let best=null
    for(const w of G.ways)if(street(w))for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az);if(l<6)continue
      for(let s=3;s<l;s+=9)for(const side of [-1,1]){
        const ux=(bx-ax)/l,uz=(bz-az)/l,off=w.width/2+4.2,X=ax+ux*s-uz*side*off,Z=az+uz*s+ux*side*off;if(Math.hypot(X-cx,Z-cz)>150)continue
        const t=G.of(X,Z);if(!t||G.house(X,Z,14))continue
        const q=toStreet(G.ways,X,Z,30);if(!q||q.d<3)continue
        const h=G.height(X,Z);if(!Number.isFinite(h)||Math.abs(h-G.height(q.x,q.z))>1.1)continue
        let lone=0;for(let k=0;k<8;k++)if(G.house(X+Math.sin(k*.785)*45,Z+Math.cos(k*.785)*45,3))lone++
        const trees=(t.trees||[]).filter?.(o=>Math.hypot((o.x??o[0])-X,(o.z??o[1])-Z)<18).length||0
        const cost=lone*6-Math.min(6,trees)*2+Math.hypot(X-cx,Z-cz)/60;if(!best||cost<best.cost)best={cost,x:X,z:Z,a:Math.atan2(-uz*side,ux*side)}
      }
    }
    if(best)out.push([r1(best.x),r1(best.z),r3(best.a)])
  }
  return out
}

const osm=JSON.parse(readFileSync(args[0],'utf8')).elements,rows=[],none=[],had=new Map(log&&existsSync(log)?readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)).map(r=>[r[0],r]):[]);let nth=0,made=0
const tidy=t=>t.replace(/^(.*? valla) /,'').replace(/jäätme(punkt|plats|kogumiskoht)|keskkonnajaam|jäätmejaam|Jäätmejaam|Jäätmekeskus|Jäätmekäitluskeskus|ringmajanduskeskus/g,'').replace(/Tallinna Jäätmete Taaskasutuskeskuse/,'Iru').replace(/aleviku /,'alevik ').replace(/\s+/g,' ').trim()||t.split(' ')[0]
for(const e of osm){
  const n=e.tags.name||'';if(!e.geometry||!/jäätme|keskkonnajaam|ringmajandus/i.test(n)||/elektroonika|ohtlike/i.test(n)||only&&!only.some(q=>n.includes(q)))continue
  if(had.has('w'+e.id)){const r=had.get('w'+e.id);r.length>2?rows.push(r):none.push(r[1]);nth++;continue}
  if(nth++%parts!==part)continue
  if(log&&made++>=30)process.exit(3)
  const c=e.geometry.map(q=>project([q.lon,q.lat])),x=c.reduce((s,q)=>s+q[0],0)/c.length,z=c.reduce((s,q)=>s+q[1],0)/c.length
  const R=Math.max(130,...c.map(q=>Math.hypot(q[0]-x,q[1]-z)))+30,G=await ground(x,z,R),p=place(e.id,c,G),name=tidy(n)
  if(!p){none.push(name);console.error('EI MAHU',name,Math.round(x),Math.round(z));if(log)appendFileSync(log,JSON.stringify(['w'+e.id,name])+'\n');continue}
  const list=await piles(p.x,p.z)
  rows.push(['w'+e.id,name,r1(p.x),r1(p.z),r3(Math.atan2(Math.sin(p.a),Math.cos(p.a))),p.size,list,...p.drive?[p.drive]:[]]);if(log)appendFileSync(log,JSON.stringify(rows.at(-1))+'\n');console.error(rows.length,name,p.size,Math.round(p.x),Math.round(p.z),'maal',p.on.toFixed(2),'kõrgus',p.rise.toFixed(1),'tee',p.road,'väravast',p.gate.toFixed(0),'hunnikuid',list.length)
}
if(rows.length+none.length<nth){console.log('veel',nth-rows.length-none.length);process.exit()}
if(only){const {stations}=await import('../public/waste-station-data.js');for(const r of stations)if(!rows.some(q=>q[0]===r[0]))rows.push(r)}
rows.sort((a,b)=>a[1].localeCompare(b[1],'et'))
writeFileSync(new URL('../public/waste-station-data.js',import.meta.url),`// Made by tools/waste-stations.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0), ${new Date().toISOString().slice(0,10)}.
// B2323: the waste stations: id, name, x, z, the way the gate looks, the size of the yard, piles left by the streets near it [x, z, turn],
// and where its drive meets the street.
export const stations=[
${rows.map(r=>'  '+JSON.stringify(r)).join(',\n')}
]
`)
console.log(rows.length,'jaama; ei mahtunud:',none.join(', '));process.exit()
