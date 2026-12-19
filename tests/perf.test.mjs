// B1578: the performance check's rules (tools/perf-rules.mjs) and the server's own numbers (server/perf.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {route,budget,percentile,frames,along,overBudget,slower,growth,chart,report} from '../tools/perf-rules.mjs'
import {serverPerf} from '../server/perf.mjs'

test('B1578 frame times become p50, p95, p99, fps and long frames',()=>{
  assert.equal(percentile([],50),0);assert.equal(percentile([5],99),5)
  const d=[...Array(95).fill(16),...Array(5).fill(60)]
  const f=frames([...d,0,-1,9999]);assert.equal(f.n,100);assert.equal(f.p50,16);assert.equal(f.p95,16);assert.equal(f.p99,60);assert.equal(f.long,5);assert.ok(f.fps>40&&f.fps<56)
})

test('B1578 the route has the four places and a drive at 60 km/h along a line',()=>{
  assert.deepEqual(route.map(s=>s.id),['kesklinn','rahvas','ylemiste','tartu','soit'])
  const drive=route.find(s=>s.kind==='drive');assert.ok(Math.abs(drive.speed*3.6-60)<1e-9)
  const a=along(drive.line,0),b=along(drive.line,100),far=along(drive.line,1e6)
  assert.deepEqual([a.x,a.z],drive.line[0]);assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-100)<1);assert.ok(far.end)
  assert.ok(Math.abs(a.a-Math.atan2(-(drive.line[1][0]-a.x),-(drive.line[1][1]-a.z)))<1e-9,'faces along the road')
})

const run=(over={})=>({label:'m',commit:'c',date:'d',stops:{kesklinn:{p95:20,p99:30,calls:300,triangles:3e5,heap:400,tiles:9000,...over}},server:{lag:{p95:5},rss:200}})
test('B1578 warnings: over the budget, or clearly slower than the last runs of the same machine',()=>{
  assert.deepEqual(overBudget(run()),[])
  const w=overBudget(run({p95:budget.p95+1,tiles:budget.tiles+1}));assert.equal(w.length,2);assert.match(w[0],/kesklinn: kaader p95/)
  const before=[run(),run({calls:320}),run()],now=run({calls:400});assert.deepEqual(slower(now,[...before,now]),["kesklinn: calls 400 (varem keskmiselt 300)"])
  assert.deepEqual(slower(now,[{...run({calls:100}),label:'other'},now]),[],'another machine is not compared')
})

test('B1578 the memory growth needs half an hour past the start-up',()=>{
  const at=(min,rss)=>({t:min*60000,rss})
  assert.equal(growth([at(0,900),at(5,250)]),null)
  assert.equal(growth([at(0,900),at(10,250),at(40,300)]),100)
})

test('B1578 the report draws each number per run and escapes what it shows',()=>{
  const svg=chart('a<b',[{v:10,commit:'x"y'},{v:20,commit:'z'}],15);assert.ok(svg.includes('a&lt;b')&&svg.includes('x&quot;y')&&svg.includes('stroke-dasharray'))
  const html=report([run(),run({p95:50})]);assert.ok(html.startsWith('<!DOCTYPE html>'));assert.ok(html.includes('kesklinn: kaader p95 50 ms &gt; 33 ms'))
})

test('B1578 the server logs memory, loop delay and connections, then stops',async()=>{
  const lines=[],p=serverPerf({conns:()=>3,log:(level,event,o)=>lines.push({level,event,...o}),every:30})
  await new Promise(r=>setTimeout(r,120));p.stop()
  const s=p.snap();assert.equal(s.conns,3);assert.ok(s.rss>0&&s.heap>0&&s.lag.p95>=0)
  assert.ok(lines.length>=1&&lines[0].level==='info'&&lines[0].event==='perf'&&Number.isFinite(lines[0].lag.max))
  const src=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');assert.ok(src.includes('serverPerf({conns:()=>peers.size,log})'))
})
