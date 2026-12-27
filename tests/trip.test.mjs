import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {network,access,roadRoute,wayTo,walks,joined,follow,find,stepped,steps,stepScale} from '../public/trip-rules.js'
import {distanceText} from '../public/distance-rules.js'
import {graph} from '../public/taxi.js'

const data=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
const net=network(data),town=name=>{const [,x,z]=data.towns.find(t=>t[0]===name);return {x,z}},office={x:0,z:0}
const small=roads=>network({roads})

test('Tallinn to Tartu follows one unbroken road of the right length',()=>{
  const r=roadRoute(net,office,town('Tartu'))
  assert.ok(r.metres>178000&&r.metres<195000,r.metres);assert.equal(r.ferry,false)
  for(let i=1;i<r.points.length;i++)assert.ok(Math.hypot(r.points[i][0]-r.points[i-1][0],r.points[i][1]-r.points[i-1][1])<9000)
  // It passes Põltsamaa and ends in Tartu.
  const p=town('Põltsamaa'),t=town('Tartu');assert.ok(r.points.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<3500));assert.ok(Math.hypot(r.points.at(-1)[0]-t.x,r.points.at(-1)[1]-t.z)<700)
})
test('every town can be reached from the office and back, and only islands need a ferry',()=>{
  for(const [name,x,z] of data.towns){
    const a=roadRoute(net,office,{x,z}),b=roadRoute(net,{x,z},office),straight=Math.hypot(x,z)
    assert.ok(a&&b,name);assert.ok(a.metres<straight*1.75+2500,name+' '+a.metres);assert.ok(Math.abs(a.metres-b.metres)<6000+a.metres*.05,name)
    assert.equal(a.ferry,['Kuressaare','Kärdla'].includes(name),name)
  }
})
test('B1016: a way against a one-way street is only taken where there is no other road',()=>{
  // A one-way road 0 → 1 of 1 km, and a two-way detour 1 → 2 → 0 of 2.4 km.
  const roads=c=>[[c,1,0,1,0,0,1000,0],[c,0,1,2,1000,0,0,1000],[c,0,2,0,1000,1000,-1000,-1000]],n=small(roads(0))
  assert.equal(Math.round(roadRoute(n,{x:100,z:0},{x:900,z:0}).metres),800)
  assert.ok(roadRoute(n,{x:900,z:0},{x:100,z:0}).metres>2400,'a trunk road is never driven backwards')
  assert.ok(roadRoute(small(roads(2)),{x:900,z:0},{x:100,z:0}).metres>2400)
  assert.equal(Math.round(roadRoute(small(roads(2).slice(0,1)),{x:900,z:0},{x:100,z:0}).metres),800)
  assert.equal(access(n,500,-30)[0].d,30);assert.equal(roadRoute(small([]),office,office),null)
})
test('progress runs along the route, reports how far off it is and survives a jump',()=>{
  const f=follow([[0,0],[1000,0],[1000,1000]])
  const left=q=>Math.round(f.at(q).left);assert.equal(left({x:400,z:10}),1600);assert.equal(f.now.off,10);assert.equal(left({x:1000,z:700}),300)
  assert.equal(left({x:100,z:0}),1900);assert.ok(f.at({x:500,z:400}).off>300)
})
test('search finds towns without Estonian letters and puts the best match first',()=>{
  const list=data.towns.map(([name])=>({name}))
  assert.equal(find(list,'pold')[0],undefined);assert.equal(find(list,'polts')[0].name,'Põltsamaa');assert.equal(find([{name:'Rakvere jaam'},{name:'Rakvere'}],'rakv')[0].name,'Rakvere');assert.equal(find(list,'Tar')[0].name,'Tartu');assert.equal(find(list,'nuia')[0].name,'Karksi-Nuia');assert.deepEqual(find(list,'  '),[])
  assert.equal(distanceText(186400),'186 km');assert.equal(distanceText(5240),'5,2 km');assert.equal(distanceText(512),'510 m')
  assert.equal(stepped(0,-1),-1);assert.equal(stepped(-2,-1),-2);assert.equal(stepScale(0),2.55);assert.ok(stepScale(-2)>stepScale(-1)&&stepScale(-1)>stepScale(0));assert.equal(stepped(steps.length-1,1),steps.length-1)
})

test('B1016: on foot the way is the shortest one, over footpaths and against one-way streets',()=>{
  const all=()=>true,street=(line,more)=>({line,width:7,...more})
  const ways=[street([[0,0],[100,0]],{oneway:true}),street([[100,0],[100,100]],{oneway:true}),street([[0,0],[0,100]],{oneway:true}),street([[0,100],[100,100]],{oneway:true}),
    {line:[[0,0],[100,100]],width:2}]
  const cars=graph(ways),open=walks(ways),foot={streets:graph(open,.5),roads:graph(open),loaded:all,foot:true}
  // A car may only go round with the arrows; a walker takes the path across, either way.
  const there={x:100,z:100},back={x:0,z:0}
  assert.equal(Math.round(wayTo({streets:cars,loaded:all},back,there).metres),200)
  assert.equal(Math.round(wayTo(foot,back,there).metres),141);assert.equal(Math.round(wayTo(foot,there,back).metres),141)
  assert.deepEqual(wayTo(foot,{x:80,z:0},{x:20,z:0}).points,[[80,0],[20,0]])
  // A footpath that joins nothing does not send the walker along the main roads.
  const alone=[...walks([street([[0,0],[200,0]])]),{line:[[0,-6],[8,-6]],width:2}]
  assert.equal(Math.round(wayTo({streets:graph(alone,.5),roads:graph(alone),loaded:all,foot:true},{x:2,z:-5},{x:200,z:0}).metres),198)
  assert.equal(joined(graph(alone,.5)).segments.length,1)
  const n=network({roads:[[0,1,0,1,0,0,1000,0],[2,0,0,1,0,0,0,400,1000,0,0,-400]]})
  assert.equal(Math.round(roadRoute(n,{x:900,z:0},{x:100,z:0},true).metres),800)
  assert.ok(ways[0].oneway,'the streets themselves stay one-way')
})
test('B1982: the street graph made in steps is the one made at once, and the nearest street the first of the nearest',async()=>{
  const {graphing,nearest,plan}=await import('../public/taxi.js'),{joining,networking}=await import('../public/trip-rules.js'),{begin}=await import('../public/build-steps.js')
  const ways=[];let seed=7;const r=n=>(seed=seed*16807%2147483647)%n
  for(let i=0;i<900;i++){const x=r(40)*25,z=r(40)*25;ways.push({line:[[x,z],[x+25,z],[x+25,z+25*(r(3)-1)]],width:1+r(8),oneway:r(4)===0})}
  const steps=job=>{let n=0;for(;;){begin();const {done,value}=job.next();n++;if(done)return [value,n]}}
  const flat=g=>g.segments.map(s=>[s.a.x,s.a.z,s.b.x,s.b.z,s.oneway,s.len])
  const [g]=steps(graphing(ways,.5)),once=graph(ways,.5);assert.deepEqual(flat(g),flat(once));assert.ok(g.segments.length>500)
  assert.deepEqual(flat(steps(joining(g))[0]),flat(joined(once)))
  // No street twice between the same two corners, whichever way it was sent.
  const pairs=g.segments.map(s=>[[s.a.x,s.a.z].join(),[s.b.x,s.b.z].join()].sort().join('|'));assert.equal(new Set(pairs).size,pairs.length)
  for(let i=0;i<200;i++){
    const x=r(1000)+.3,z=r(1000)+.7,n=nearest(g,x,z);let least=Infinity,first=null
    for(const s of g.segments){const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,f=Math.max(0,Math.min(1,((x-s.a.x)*dx+(z-s.a.z)*dz)/(s.len*s.len))),d=Math.hypot(x-(s.a.x+dx*f),z-(s.a.z+dz*f));if(d<least){least=d;first=s}}
    assert.equal(n.s,first);assert.equal(n.d,least)
  }
  assert.deepEqual(plan(g,{x:10,z:10},{x:800,z:700})?.points,plan(once,{x:10,z:10},{x:800,z:700})?.points)
  assert.equal(steps(networking(data))[0].edges.length,net.edges.length)
})
test('B1982: a way looked for in steps is the one found at once',async()=>{
  const {plan,planning,graph}=await import('../public/taxi.js'),{waying}=await import('../public/trip-rules.js'),{begin}=await import('../public/build-steps.js')
  const ways=[];for(let i=0;i<60;i++)for(const turned of [0,1]){const line=[];for(let k=0;k<60;k++)line.push(turned?[i*90,k*90]:[k*90,i*90]);ways.push({line,width:6,oneway:i%3===1})}
  const g=graph(ways),bits=job=>{let steps=1;for(;;){begin();const r=job.next();if(r.done)return [r.value,steps];steps++}}
  let most=0
  for(const [a,b] of [[{x:10,z:4},{x:5000,z:5100}],[{x:3333,z:91},{x:88,z:2222}],[{x:700,z:700},{x:4000,z:93}]]){
    const [r,steps]=bits(planning(g,a,b));assert.deepEqual(r,plan(g,a,b));most=Math.max(most,steps)
    const o={streets:g,net:null,loaded:()=>true};assert.deepEqual(bits(waying(o,a,b))[0],wayTo(o,a,b))
  }
  assert.ok(most>1,'more than one step')
})
