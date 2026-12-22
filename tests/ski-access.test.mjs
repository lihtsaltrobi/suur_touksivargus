// B1889: the ski slopes are reached by road or by the local ski bus, never by train.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
process.env.OFFLINE='1'
const {data,transit,country,nearLine}=await import('../server/geo.mjs')
const {areas,along,onSnow}=await import('../public/ski.js')
const {roads,lots,stops}=await import('../public/ski-access.js')
const {lines,point,start,trip,running,timetable}=await import('../public/transit.js')
const {network,roadRoute}=await import('../public/trip-rules.js')
const {graph,plan}=await import('../public/taxi.js')
const {stops:stations}=await import('../public/rail.js')
const {operator}=await import('../public/coach-rules.js')
const {spots}=await import('../public/spots.js')

const net=JSON.parse(gunzipSync(transit)),all=lines(net.routes),bus=all.filter(r=>r.ref==='SB'),bundled=JSON.parse(readFileSync(new URL('../server/ski-bus.json',import.meta.url)))
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
const towns={'Nõmme':'Linnahall','Viimsi':'Linnahall','Väike Munamägi':'Otepää','Kuutsemägi':'Otepää','Kütioru':'Võru'}
const waysAt=async(x,z)=>(await data('tile',Math.round(x/300),Math.round(z/300))).ways.filter(w=>w.width>=4)

test('the train goes to stations only: no slope in its dialog and no other jump to one',()=>{
  assert.doesNotMatch(read('hud.js'),/Suusamäed|skiAreas/)
  assert.doesNotMatch(read('controls-data.js'),/Rongiga[^']*suusam/)
  assert.doesNotMatch(read('slopes.js'),/travel/)
  for(const s of stations)for(const a of areas)assert.ok(Math.hypot(s.x-a.hut.x,s.z-a.hut.z)>400,s.name)
})
test('every slope has a free ski bus from its own town and back, every five minutes, along drawn streets',async()=>{
  assert.equal(bus.length,10)
  assert.deepEqual(net.routes.slice(-10),bundled.routes,'last in the list, so the ids of the other lines stay')
  for(const a of areas){
    const there=bus.find(r=>r.names[1]===a.name),back=bus.find(r=>r.names[0]===a.name)
    assert.equal(there.names[0],towns[a.name]);assert.equal(back.names[1],towns[a.name])
    for(const r of [there,back]){
      assert.ok(r.free&&!r.fare);assert.equal(r.headway,300);assert.equal(operator(r).company,r.company)
      assert.ok(r.length<20000,'local: '+r.length)
      assert.ok(nearLine(r.index,point(r,r.length).x,point(r,r.length).z,20))
      for(const d of [0,16,r.length/3,r.length/2,r.length-16,r.length]){
        const q=point(r,d),ways=await waysAt(q.x,q.z)
        assert.ok(ways.some(w=>along(w.line,q.x,q.z).d<6),a.name+' off the street at '+Math.round(d))
      }
    }
    const end=point(there,there.length),go=point(back,back.stops[0])
    assert.ok(Math.hypot(end.x-a.hut.x,end.z-a.hut.z)<65&&Math.hypot(go.x-a.hut.x,go.z-a.hut.z)<65,a.name)
    assert.ok(net.stops.some(s=>s[3]===8&&Math.hypot(s[0]-stops[a.name][0],s[1]-stops[a.name][1])<.1),'the pin is at the pole '+a.name)
  }
  // Otepää's two hills share one stop.
  const [p,q]=bus.filter(r=>r.names[0]==='Otepää').map(r=>point(r,16))
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1)
})
test('nobody waits long on a hill, and the bus that came is gone before the next one stands there',()=>{
  for(const a of areas){
    const there=bus.find(r=>r.names[1]===a.name),back=bus.find(r=>r.names[0]===a.name)
    for(let t=1.8e9;t<1.8e9+300;t+=2){
      const on=r=>running(r,t).map(k=>trip(r,t-start(r,k)))
      assert.ok(!(on(there).some(s=>s?.state==='end')&&on(back).some(s=>s?.state==='wait')),a.name+' two buses at the hut')
    }
    assert.ok(timetable(back).arrive[1]<25*60)
  }
})
test('two buses never stand in one place at the shared stops',()=>{
  for(const town of ['Linnahall','Otepää']){
    const rs=bus.filter(r=>r.names[0]===town)
    for(let t=1.8e9;t<1.8e9+300;t+=2)assert.ok(rs.flatMap(r=>running(r,t).map(k=>trip(r,t-start(r,k)))).filter(s=>s?.state==='wait').length<2,town)
  }
})
test('a car reaches every hut: the country map leads to it and streets go on from there',async()=>{
  const map=JSON.parse(gunzipSync(country)),net=network(map),town=n=>{const t=map.towns.find(q=>q[0]===n);return {x:t[1],z:t[2]}}
  for(const [name,from,km] of [['Nõmme','Tallinn',10],['Viimsi','Tallinn',14],['Väike Munamägi','Otepää',4],['Kuutsemägi','Otepää',15],['Kütioru','Võru',21],['Kütioru','Tartu',100],['Kuutsemägi','Tallinn',240]]){
    const a=areas.find(q=>q.name===name),goal=spots([]).find(s=>s.name===name+' suusanõlv'),r=roadRoute(net,town(from),goal),[x,z]=r.points.at(-1)
    assert.deepEqual([goal.x,goal.z],stops[name])
    assert.ok(!r.ferry&&r.metres<km*1000,name+' '+r.metres);assert.ok(Math.hypot(x-goal.x,z-goal.z)<45,name+' ends '+Math.hypot(x-goal.x,z-goal.z))
    // The last kilometre over the streets the tiles draw.
    const ways=JSON.parse(gunzipSync(await data('roads',Math.round(goal.x/300),Math.round(goal.z/300)))).map(([width,one,...f])=>({width,oneway:!!one,line:f.flatMap((v,k)=>k%2?[]:[[v,f[k+1]]])}))
    let k=r.points.length-1,run=0;for(;k>0&&run<700;k--)run+=Math.hypot(r.points[k][0]-r.points[k-1][0],r.points[k][1]-r.points[k-1][1])
    const p=plan(graph(ways),{x:r.points[k][0],z:r.points[k][1]},goal)
    assert.ok(p&&Math.hypot(p.end.x-goal.x,p.end.z-goal.z)<8&&Math.hypot(p.end.x-a.hut.x,p.end.z-a.hut.z)<65,name)
  }
})
test('the access roads and car parks keep off the pistes, the houses and other paths',async()=>{
  for(const r of roads){
    const a=areas.find(q=>q.name===r.area),i=Math.round(r.line.at(-1)[0]/300),j=Math.round(r.line.at(-1)[1]/300),tile=await data('tile',i,j)
    for(const [x,z] of r.line)for(const q of a.pistes)assert.ok(along(q.line,x,z).d>q.width/2+r.width/2,r.area)
    for(const b of tile.blocks||[])for(const [x,z] of b.line)assert.ok(along(r.line,x,z).d>r.width/2+1,r.area+' house')
    assert.ok(tile.ways.some(w=>w.surface==='gravel'&&w.width===r.width))
    for(const w of tile.ways)if(w.width<4)assert.ok(w.line.slice(1,-1).filter(p=>along(r.line,...p).d<1.2).length<2,'a path under the road')
  }
  for(const {area,l} of lots){
    const a=areas.find(q=>q.name===area),i=Math.round(l[0][0]/300),j=Math.round(l[0][1]/300)
    assert.ok((await data('tile',i,j)).parking.l.length)
    for(const [x,z] of l)assert.ok(!onSnow(a,x,z)&&Math.hypot(x-a.hut.x,z-a.hut.z)<85,area)
  }
})
