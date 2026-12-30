import test from 'node:test'
import assert from 'node:assert/strict'
import {rank,parseAt,formatAt,withAt,nudge,aim,viewpoint,pick,orbit,clockMinutes,verdicts,weathers} from '../dev/debug-rules.js'
import {bridges,edges,chain,heading,stations,crossings,landmarkRows,liveHeaders,headersAt} from '../dev/debug-server.mjs'
import {readFileSync} from 'node:fs'
import {landmarks} from '../server/geo.mjs'

test('B1674: a DEBUG page is under the live page\'s Content-Security-Policy, read from the proxy\'s own file',()=>{
  const file=readFileSync(new URL('../deploy/Caddyfile',import.meta.url),'utf8'),live=liveHeaders(file),at=Object.fromEntries(headersAt(live,'127.0.0.1:8552'))
  const policy=at['Content-Security-Policy'],own=/Content-Security-Policy "([^"]*)"/.exec(file)[1]
  assert.equal(policy.replace(' ws://127.0.0.1:8552 wss://127.0.0.1:8552',' wss://'+live.site),own,'nothing but the address differs')
  assert.match(policy,/default-src 'self'/);assert.doesNotMatch(policy,/'unsafe-eval'/);assert.match(policy,/script-src 'self' 'wasm-unsafe-eval'/) // B2295: the core is WebAssembly
  assert.doesNotMatch(policy.replace(/style-src[^;]*/,''),/unsafe-inline/);assert.equal(at['Referrer-Policy'],'same-origin')
  // A made-up Host writes nothing into the header.
  assert.ok(!headersAt(live,"x; script-src *").some(([,v])=>v.includes('script-src *')))
  assert.throws(()=>liveHeaders('a.b {\n}'),/Content-Security-Policy/)
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');assert.match(server,/debug\?\.likeLive\(req,res\)/);assert.doesNotMatch(server,/default-src/)
})
test('search ranks whole name, then start, then word start, ignoring case and diacritics',()=>{
  const rows=[['Vana-Tallinn'],['Tallinna sild'],['Pärnu mnt'],['Kesk-Pärnu']].map(r=>[r[0],0,0,0])
  assert.deepEqual(rank(rows,'parnu').map(r=>r[0]),['Pärnu mnt','Kesk-Pärnu'])
  assert.deepEqual(rank(rows,'tallinn').map(r=>r[0]),['Tallinna sild','Vana-Tallinn'])
  assert.deepEqual(rank(rows,'sild tall').map(r=>r[0]),['Tallinna sild'])
  assert.equal(rank(rows,'').length,4)
})
test('?at= round-trips the player and the free camera and keeps other parameters',()=>{
  const p={x:12.34,z:-5.66,a:1.23456},cam={x:1,y:40.04,z:-2,yaw:.5,pitch:.25}
  assert.equal(formatAt(p),'12.3,-5.7,1.235')
  assert.deepEqual(parseAt('?at='+formatAt(p)),{x:12.3,z:-5.7,a:1.235})
  assert.deepEqual(parseAt('?x=1&at='+formatAt(p,cam)).cam,{x:1,y:40,z:-2,yaw:.5,pitch:.25})
  assert.equal(parseAt('?at=nope'),null);assert.equal(parseAt('?other=1'),null)
  assert.equal(withAt('http://h/?lang=et','1,2,0'),'http://h/?lang=et&at=1,2,0')
  assert.equal(withAt('http://h/?at=1,2,0&lang=et',null),'http://h/?lang=et')
})
test('nudge finds the nearest free point outside a blocked square',()=>{
  const blocked=(x,z)=>Math.abs(x)<5&&Math.abs(z)<5
  const q=nudge(0,0,blocked)
  assert.ok(!blocked(q.x,q.z)&&Math.hypot(q.x,q.z)<6)
  assert.deepEqual(nudge(9,9,blocked),{x:9,z:9})
})
test('camera aims and viewpoints look at the spot',()=>{
  const v=viewpoint({x:0,z:0,a:0},10)
  assert.ok(v.pitch>0&&Math.abs(v.x)<1e-9&&v.z>0)
  const back=aim(v,{x:0,y:10,z:0});assert.ok(Math.abs(back.yaw-v.yaw)<1e-9)
  // The heading along +x faces +x: forward is (-sin a, -cos a).
  const a=heading(1,0);assert.ok(Math.abs(-Math.sin(a)-1)<1e-9)
})
test('pick prefers the building under the point, else the nearest road edge',()=>{
  const ways=[{line:[[0,-50],[0,50]],width:8}],blocks=[{line:[[10,0],[20,0],[20,10],[10,10],[10,0]],h:12}]
  assert.equal(pick(ways,blocks,15,5).kind,'block')
  assert.equal(pick(ways,blocks,5,30).kind,'way')
  assert.equal(pick(ways,blocks,200,200),null)
})
test('bridge pieces cut at tile seams join into one bridge; road edges step along the road',()=>{
  const b=bridges([{line:[[0,0],[50,0]],width:7,name:'Sild'},{line:[[50,0],[100,0]],width:7,name:'Sild'},{line:[[0,90],[10,90]],width:2,name:'',near:'Rada'}])
  assert.equal(b.length,2);assert.match(b.find(r=>r[0].startsWith('Sild'))[0],/100 m/);assert.match(b.find(r=>r[0].startsWith('Rada'))[0],/kergsild/)
  const e=edges([['Tee',[{line:[[0,0],[1000,0]],width:8}]]])
  assert.equal(e.length,5);assert.ok(e.every(r=>Math.abs(r[2])===5.5))
  assert.deepEqual(e.map(r=>r[1]),[100,300,500,700,900].map(x=>e[0][1]<500?x:1000-x))
  assert.deepEqual(chain([['a',10,0],['b',1,0],['c',5,0]]).map(r=>r[0]),['b','c','a'])
})
test('Tanklad: each station is seen from the side away from its shop, with its made-up chain name',()=>{
  const look={chain:'olirex',flags:2|16,canopy:[20,10],shop:{x:0,z:-20,a:0,l:14,w:8}}
  const [[label,x,z,a]]=stations([[0,0,0,3,0,look]],()=>'Pärnu mnt')
  assert.equal(label,'Õlirex · Pärnu mnt · katus · pood · pesula · 24h')
  assert.ok(z>20&&Math.hypot(x,z)>30)
  // Facing back towards the canopy.
  assert.ok(Math.abs(heading(-x,-z)-a)<.02)
  assert.match(stations([[0,0,0,2,0,{chain:'',flags:0,canopy:null,shop:null}]])[0][0],/^TANKLA$/)
})
test('B1416: --look puts the camera dist metres out along the heading, aimed back at the target',()=>{
  const t={x:100,y:5,z:200},c=orbit(t,60,90,30)
  // Heading 90 looks east (+x), so the camera stands west of the target and above it.
  assert.ok(c.x<t.x&&Math.abs(c.z-t.z)<1e-9&&c.y>t.y)
  assert.ok(Math.abs(Math.hypot(c.x-t.x,c.y-t.y,c.z-t.z)-60)<1e-9)
  const back=aim(c,t);assert.ok(Math.abs(back.yaw-c.yaw)<1e-9&&Math.abs(back.pitch-c.pitch)<1e-9)
  assert.ok(orbit(t,10,0,0).z>t.z) // north is -z: the camera stands south
})
test('B1416: clock and weather pins',()=>{
  assert.equal(clockMinutes('06:30'),390);assert.equal(clockMinutes('7:05'),425)
  assert.equal(clockMinutes('24:00'),null);assert.equal(clockMinutes('noon'),null);assert.equal(clockMinutes(null),null)
  assert.ok(weathers.clear<60&&weathers.rain>120&&weathers.rain<180)
})
test('B1416: the inspector tells which source won and which gave way',()=>{
  const sq=(x,z,s=10)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]]
  const osm={line:sq(0,0),h:9},lod={line:sq(1,1,8),h:14},lone={line:sq(50,50),h:6},shelter={line:sq(0,0,12),h:3}
  const v=verdicts({tile:[osm,lone],live:[shelter],houses:[lod]},[lod,lone],5,5)
  assert.deepEqual(v.map(r=>[r.from,r.state,r.by??null]),[['tile','covered','houses'],['live','covered','houses'],['houses','used',null]])
  assert.deepEqual(verdicts({tile:[osm]},[],5,5).map(r=>r.state),['left'])
})
test('B1416: measured crossings and landmark ids are in the debug lists',()=>{
  const fixes=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url))).fixes,rows=crossings(fixes)
  assert.equal(rows.length,fixes.length)
  const endla=rows.find(r=>r[0].startsWith('endla-rail-bridge'))
  // grades.json places it at game x -505 z 1145.
  assert.ok(Math.hypot(endla[1]+505,endla[2]-1145)<40)
  assert.match(endla[0],/Endla tänav/)
  const lm=landmarkRows(landmarks)
  assert.equal(rank(lm,'26866303')[0]?.[0].split(' · ')[0],'Kristiine keskus')
})
