// B2264, B2266: how many people, adverts, street things and zebras stand in the country, counted in the running game at places drawn by a
// fixed seed: ten villages (any settlement called küla, its tile with the most houses), ten gravel roads, ten stretches of the main highways
// (põhimaantee), five of the secondary ones, and four tiles each of Tallinn, Tartu and Pärnu, which must not change. It knows nothing of
// place-rules.js when it draws the places, so an older version can be counted at the same ones.
// node dev/country-check.mjs --places                    the places
// node dev/country-check.mjs --url http://127.0.0.1:9170 [--url http://127.0.0.1:9171 …] [--time 13:00] [--json file]     (DEBUG=1 servers, one browser)
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const argv=process.argv.slice(2),all=k=>argv.flatMap((a,i)=>a==='--'+k?[argv[i+1]]:[]),opt=(k,d)=>all(k)[0]??d
const SEED=2264
function random(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))))

export async function places(seed=SEED){
  process.env.OFFLINE='1'
  const {data}=await import('../server/geo.mjs'),{E,N}=await import('../public/projection.js'),{look}=await import('../public/road-surface.js')
  const {settlement}=await import('../server/areas.mjs')
  const draw=random(seed),whole=read('areas.json.gz'),areas=whole.filter(([n])=>n.length===2),{roads}=read('country.json.gz'),out=[]
  const tile=(i,j)=>data('tile',i,j).catch(()=>null),own=(t,i,j)=>(t?.blocks||[]).filter(b=>Math.round(b.line[0][0]/300)===i&&Math.round(b.line[0][1]/300)===j)
  const boxOf=rings=>{let a=1/0,b=-1/0,c=1/0,d=-1/0;for(const r of rings)for(let k=0;k<r.length;k+=2){const x=r[k]-Math.round(E),z=Math.round(N)-r[k+1];a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return [a,b,c,d]}
  // The point of a tile's carriageways nearest to its middle.
  const roadAt=(t,x,z,fits=()=>true)=>{let best=null,d=170;for(const w of t.ways)if(w.width>=4&&fits(w))for(const [u,v] of w.line){const m=Math.hypot(u-x,v-z);if(m<d){d=m;best=[Math.round(u),Math.round(v)]}}return best}
  const villages=areas.filter(([n])=>/küla/.test(n[1]))
  while(out.length<10){
    const [names,rings]=villages[Math.floor(draw()*villages.length)],[a,b,c,d]=boxOf(rings);let best=null,most=4
    for(let i=Math.round(a/300);i<=Math.round(b/300);i++)for(let j=Math.round(c/300);j<=Math.round(d/300);j++){
      if(settlement(i*300,j*300)?.[1]!==names[1])continue
      const t=await tile(i,j),n=own(t,i,j).length,at=t&&n>most&&roadAt(t,i*300,j*300);if(at){most=n;best=at}
    }
    if(best)out.push({group:'village',name:names[1],x:best[0],z:best[1]})
  }
  for(let n=0;n<10;){
    const [names,rings]=villages[Math.floor(draw()*villages.length)],[a,b,c,d]=boxOf(rings),i=Math.round((a+(b-a)*draw())/300),j=Math.round((c+(d-c)*draw())/300)
    const t=await tile(i,j),at=t&&roadAt(t,i*300,j*300,w=>!look(w).paved);if(!at)continue
    out.push({group:'gravel',name:names[1],x:at[0],z:at[1]});n++
  }
  const stretch=(cls,many,group)=>{
    const list=roads.filter(r=>cls.includes(r[0])).map(([,,,,...f])=>{let x=f[0],z=f[1],len=0;const p=[[x,z]];for(let k=2;k<f.length;k+=2){x+=f[k];z+=f[k+1];len+=Math.hypot(f[k],f[k+1]);p.push([x,z])}return {p,len}})
    const total=list.reduce((s,r)=>s+r.len,0)
    for(let n=0;n<many;n++){
      let s=draw()*total;const r=list.find(q=>(s-=q.len)<0)||list.at(-1);s+=r.len
      for(let k=1;k<r.p.length;k++){const [a,b]=r.p[k-1],[u,v]=r.p[k],l=Math.hypot(u-a,v-b);if(s<=l||k===r.p.length-1){const f=l?Math.min(1,s/l):0,x=Math.round(a+(u-a)*f),z=Math.round(b+(v-b)*f);out.push({group,name:settlement(x,z)?.[1]||'?',x,z});break}s-=l}
    }
  }
  stretch([0],10,'highway');stretch([1,2],5,'secondary')
  for(const city of ['Tallinn','Tartu','Pärnu'])for(let n=0;n<4;){
    const [a,b,c,d]=boxOf(whole.filter(([q])=>q.length<4&&q[1]?.replace(/ linn$/,'')===city).flatMap(([,r])=>r)),i=Math.round((a+(b-a)*draw())/300),j=Math.round((c+(d-c)*draw())/300)
    if(settlement(i*300,j*300)?.[1].replace(/ linn$/,'')!==city)continue
    const t=await tile(i,j);if(own(t,i,j).length<12)continue
    const at=roadAt(t,i*300,j*300,w=>w.width>=6);if(!at)continue
    out.push({group:city,name:city,x:at[0],z:at[1]});n++
  }
  return out
}

// In the page: what stands on the nine tiles about x, z.
const count=async([x,z])=>{
  const {spots,out}=await import('./chats-rules.js'),{walkerWays}=await import('./walker-ways-rules.js'),{at}=await import('./throng.js'),{kerbs}=await import('./streets.js'),{edges}=await import('./road-joins.js'),{look}=await import('./road-surface.js')
  const i0=Math.round(x/300),j0=Math.round(z/300),o={tiles:0,houses:0,walkers:0,built:0,pairs:0,yards:0,shoppers:0,adverts:0,lamps:0,benches:0,bins:0,scooters:0,zebras:0,mapped:0,pavement:0,onRoad:0,byGravel:0,fastZebras:0}
  const far=(line,u,v)=>{let d=1/0;for(let k=1;k<line.length;k++){const [a,b]=line[k-1],X=line[k][0]-a,Z=line[k][1]-b,f=Math.max(0,Math.min(1,((u-a)*X+(v-b)*Z)/(X*X+Z*Z||1)));d=Math.min(d,Math.hypot(a+X*f-u,b+Z*f-v))}return d}
  const things={lamp:'lamps',bench:'benches',bin:'bins'}
  for(const t of test.town.tiles.values()){
    if(Math.abs(t.x/300-i0)>1||Math.abs(t.z/300-j0)>1)continue
    o.tiles+=t.built?1:0;const own=(u,v)=>Math.round(u/300)*300===t.x&&Math.round(v/300)*300===t.z
    o.houses+=(t.blocks||[]).filter(b=>own(...b.line[0])).length
    o.built+=t.walkers.length;o.walkers+=t.walkers.filter(r=>r.need==null||r.on).length
    for(const q of t.things||[])if(things[q.kind])o[things[q.kind]]++
    // Pairs out now on the whole tile; chats.js draws the nearest eight within 95 m.
    for(const s of spots(t,edges,'summer',walkerWays(t)))if(out(s,at))o[s.yard?'yards':'pairs']++
    o.scooters+=(t.rides||[]).filter(r=>String(r.id).startsWith('s')).length
    const roads=[...t.ways,...t.reach||[]].filter(w=>w.width>=4)
    for(const a of t.ads||[]){
      o.adverts++
      if(!a.wall&&!['gable','blade'].includes(a.kind)){
        if(roads.some(w=>!w.bridge&&!w.tunnel&&far(w.line,a.x,a.z)<w.width/2))o.onRoad++
        if(roads.some(w=>!look(w).paved&&far(w.line,a.x,a.z)<w.width/2+8))o.byGravel++
      }
    }
    for(const q of kerbs(t).zebras){
      if(!own(...q.p))continue
      o.zebras++
      const real=(t.crossings||[]).some(c=>Math.hypot(c[0]-q.p[0],c[1]-q.p[1])<15);if(real)o.mapped++
      let s=0,best=1/0,at=0;const L=q.way.line;for(let k=1;k<L.length;k++){const d=far([L[k-1],L[k]],...q.p);if(d<best){best=d;at=s}s+=Math.hypot(L[k][0]-L[k-1][0],L[k][1]-L[k-1][1])}
      const limit=(q.way.limits||[]).find(([a,b])=>at>=a-20&&at<=b+20)?.[2]
      if(!real&&(limit>50))o.fastZebras++
    }
    for(const w of t.ways)if(w.width>=6&&look(w).paved)for(let k=1,s=0;k<w.line.length;k++){
      const [a,b]=w.line[k-1],[u,v]=w.line[k],l=Math.hypot(u-a,v-b);if(own((a+u)/2,(b+v)/2)){const e=edges(w,s+l/2);o.pavement+=l*((e&4?1:0)+(e&8?1:0))}s+=l
    }
  }
  o.pavement=Math.round(o.pavement)
  o.shoppers=(test.shoppers?.groups||[]).flat().length
  return o
}

if(argv.includes('--places')||all('url').length){
  const list=await places(+opt('seed',SEED)),group=opt('group'),spots=group?list.filter(q=>q.group===group):list
  if(!all('url').length){for(const q of spots)console.log(q.group.padEnd(10),q.name.padEnd(24),q.x+','+q.z);process.exit()}
  const {launch,open}=await import('./shots.mjs'),{browser}=await launch(),result={}
  const o={size:[960,600],time:opt('time','13:00'),season:'summer',weather:opt('weather','clear'),renderer:'webgl','no-freeze':true}
  for(const url of all('url')){
    const {page}=await open(browser,url,o,url),rows=result[url]=[]
    await page.evaluate(()=>{setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check')},200)}) // a story scene takes the camera
    for(const q of spots){
      await page.evaluate(([x,z])=>debug.teleport(x,z),[q.x,q.z])
      const ready=()=>page.waitForFunction(([x,z])=>{
        if(debug.landing)return false
        let n=0;for(const t of test.town.tiles.values())if(t.built&&Math.abs(t.x-Math.round(x/300)*300)<=300&&Math.abs(t.z-Math.round(z/300)*300)<=300)n++
        return n===9
      },[q.x,q.z],{timeout:60000,polling:250}).then(()=>true,()=>false)
      const ok=await ready();await page.waitForTimeout(3500)
      const row={...q,ready:ok,...await page.evaluate(count,[q.x,q.z])};rows.push(row)
      console.log(url.slice(-4),q.group.padEnd(9),q.name.padEnd(20).slice(0,20),ok?'':'NOT READY',Object.entries(row).filter(([k,v])=>typeof v==='number'&&!['x','z','tiles'].includes(k)).map(([k,v])=>k+' '+v).join(' '))
    }
    await page.close()
  }
  await browser.close()
  const keys=['houses','walkers','pairs','yards','shoppers','adverts','onRoad','byGravel','lamps','benches','bins','scooters','zebras','mapped','fastZebras','pavement']
  console.log('\nsums'.padEnd(20),keys.map(k=>k.padStart(9).slice(0,10)).join(' '))
  for(const g of new Set(spots.map(q=>q.group)))for(const url of all('url'))console.log(g.padEnd(10),url.slice(-4).padEnd(8),keys.map(k=>String(result[url].filter(r=>r.group===g).reduce((s,r)=>s+r[k],0)).padStart(9)).join(' '))
  if(opt('json'))writeFileSync(opt('json'),JSON.stringify(result))
  process.exit()
}
