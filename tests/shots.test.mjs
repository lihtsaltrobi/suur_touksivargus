import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {parseArgs,checkSpots,poseOf,targetOf,spotFrom,formatSpots,gridLayout,cropPixels,fileName} from '../dev/shots-rules.mjs'
import {isBaselineServer,plan,staleLock} from '../dev/baseline-rules.mjs'
import {frozenAt} from '../dev/debug-rules.js'
import {cityMinutes,cityEpoch,dayMs} from '../public/clock.js'

const spots=JSON.parse(readFileSync(new URL('../dev/spots.json',import.meta.url),'utf8'))

test('the committed spots are valid, uniquely named and cover the places agents ask for',()=>{
  assert.deepEqual(checkSpots(spots),[])
  assert.ok(spots.spots.length>=15)
  const names=spots.spots.map(s=>s.name)
  for(const n of ['panel-block','old-town-wall','parnu-zebra','junction-lights','give-way','car-park-rear','bus-stop','petrol-station','tram-line','bridge','evening-lamps'])assert.ok(names.includes(n),n)
  assert.ok(new Set(spots.spots.map(s=>s.town)).size>=3,'Tallinn and other towns')
  // One spot a line, round-tripping through the formatter.
  assert.deepEqual(JSON.parse(formatSpots(spots)),spots)
})
test('spot checks catch duplicates, bad poses and unknown fields',()=>{
  const ok={name:'a-b',look:[0,0,50,0,30],shows:'x'}
  assert.deepEqual(checkSpots({spots:[ok]}),[])
  assert.match(checkSpots({spots:[ok,ok]}).join(),/twice/)
  assert.match(checkSpots({spots:[{...ok,name:'A b'}]}).join(),/lower-case/)
  assert.match(checkSpots({spots:[{...ok,cam:[0,0,0,0,0]}]}).join(),/exactly one/)
  assert.match(checkSpots({spots:[{...ok,look:[0,0,-5,0,30]}]}).join(),/dist/)
  assert.match(checkSpots({spots:[{...ok,shows:''}]}).join(),/shows/)
  assert.match(checkSpots({spots:[{...ok,colour:1}]}).join(),/unknown field colour/)
  assert.match(checkSpots({spots:[{...ok,time:'25:00'}]}).join(),/HH:MM/)
  assert.match(checkSpots({spots:[{...ok,run:0}]}).join(),/run/)
  // B1641: where the player stands, for the lamps and buses that come round the player.
  assert.deepEqual(checkSpots({spots:[{...ok,player:[1,2]}]}),[])
  assert.match(checkSpots({spots:[{...ok,player:[1]}]}).join(),/player/)
  assert.match(checkSpots({spots:[{...ok,player:'1,2'}]}).join(),/player/)
  assert.match(checkSpots({spots:[{name:'c',cam:[0,0,0,0,0],ground:3,shows:'x'}]}).join(),/ground/)
  assert.deepEqual(checkSpots({}),['no "spots" list'])
})
test('B1674: WebGL unless WebGPU is asked for, and that only on the graphics card',()=>{
  assert.equal(parseArgs(['--spots','a','--after','u']).renderer,'webgl')
  assert.equal(parseArgs(['--spots','a','--after','u','--renderer','webgpu']).renderer,'webgpu')
  const two=parseArgs(['--spots','a','--after','u','--renderer','webgl,webgpu']);assert.deepEqual([two.rendererBefore,two.renderer],['webgl','webgpu'])
  assert.throws(()=>parseArgs(['--spots','a','--after','u','--renderer','vulkan']),/webgl\|webgpu/)
  assert.throws(()=>parseArgs(['--spots','a','--after','u','--renderer','webgpu','--swiftshader']),/graphics card/)
})
test('arguments: defaults, values, and mistakes that throw',()=>{
  const o=parseArgs(['--spots','a,b','--after','http://127.0.0.1:8252','--before','baseline','--size','1280x720','--name','b1234','--crop','.25,.25,.5,.5'])
  assert.deepEqual(o.spots,['a','b']);assert.equal(o.before,'baseline');assert.deepEqual(o.size,[1280,720])
  assert.equal(o.time,'13:00');assert.equal(o.season,'summer');assert.equal(o.weather,'clear');assert.deepEqual(o.crop,[.25,.25,.5,.5])
  assert.equal(parseArgs(['--time=07:30']).time,'07:30')
  assert.deepEqual(parseArgs(['--at','-691,1206,140']).at,[-691,1206,140])
  assert.equal(parseArgs(['--list']).list,true)
  for(const bad of [['--bogus'],['--time','25:00'],['--season','monsoon'],['--weather','snow'],['--size','big'],['--spots'],['loose'],['--name','a b'],['--at','1'],['--add','x'],['--add','x','--at','1,2','--cam','1,2,3,4,5']])
    assert.throws(()=>parseArgs(bad),String(bad))
  assert.equal(parseArgs(['--weather','snow','--season','winter']).weather,'snow')
  // --link takes the free camera of a debug link (dev/debug-rules.js formatAt).
  assert.deepEqual(parseArgs(['--add','new-one','--link','http://x/?test&at=1,2,0,10,20,30,0.5,0.25']).cam,[10,20,30,.5,.25])
  assert.throws(()=>parseArgs(['--add','new-one','--link','http://x/?at=1,2,0']),/free camera/)
})
test('a new spot from --add, and its pose',()=>{
  const s=spotFrom(parseArgs(['--add','my-spot','--at','100,200,40,90,20','--shows','the thing']))
  assert.deepEqual(s,{name:'my-spot',look:[100,200,40,90,20],shows:'the thing'})
  assert.deepEqual(checkSpots({spots:[s]}),[])
  // Looking east (90°) from 40 m west of the target, 20° down, at the ground height given.
  const p=poseOf(s,5)
  assert.ok(Math.abs(p.x-(100-40*Math.cos(20*Math.PI/180)))<1e-9&&Math.abs(p.z-200)<1e-9)
  assert.ok(Math.abs(p.y-(5+40*Math.sin(20*Math.PI/180)))<1e-9)
  assert.ok(Math.abs(p.yaw+Math.PI/2)<1e-9&&Math.abs(p.pitch-20*Math.PI/180)<1e-9)
  // A known ground height wins over the measured one, so the pose is the same on both servers.
  assert.equal(poseOf({...s,ground:7},0).y,poseOf(s,7).y)
  assert.equal(poseOf({...s,lift:1},5).y,poseOf(s,6).y)
  assert.deepEqual(poseOf({cam:[1,2,3,4,5]}),{x:1,y:2,z:3,yaw:4,pitch:5})
  assert.deepEqual(targetOf({cam:[1,2,3,4,5]}),{x:1,z:3})
  assert.equal(fileName('b1','bus-stop','after'),'b1-bus-stop-after.png')
  assert.equal(fileName('','bus-stop','before','-crop'),'bus-stop-before-crop.png')
})
test('grid sheets stay within 1800 px and split into sheets of at most perSheet rows',()=>{
  const g=gridLayout({rows:5,cols:2,w:960,h:600,perSheet:3})
  assert.ok(g.width<=1800);assert.equal(g.sheets.length,2)
  assert.equal(g.sheets[0].cells.length,6);assert.equal(g.sheets[1].cells.length,4)
  assert.ok(Math.abs(g.cw/g.ch-960/600)<.01)
  for(const s of g.sheets)for(const c of s.cells){assert.ok(c.x>=0&&c.x+c.w<=s.width);assert.ok(c.y>=c.labelY&&c.y+c.h<=s.height)}
  // No overlap between the two columns of a row.
  const [a,b]=g.sheets[0].cells;assert.ok(a.x+a.w<b.x)
  // Small pictures are not blown up; one column for an after-only run.
  const one=gridLayout({rows:1,cols:1,w:640,h:400})
  assert.equal(one.scale,1);assert.equal(one.cw,640)
  assert.ok(gridLayout({rows:1,cols:2,w:1920,h:1080,max:1200}).width<=1200)
})
test('crop boxes from fractions or pixels, clamped to the picture',()=>{
  assert.deepEqual(cropPixels([.25,.5,.5,.5],[960,600]),{x:240,y:300,width:480,height:300})
  assert.deepEqual(cropPixels([900,500,200,200],[960,600]),{x:900,y:500,width:60,height:100})
  assert.equal(cropPixels(null,[960,600]),null)
})
test('the frozen moment is the asked city time on a fixed day',()=>{
  for(const m of [0,1,720,780,1350,1439]){
    const ms=frozenAt(m,cityEpoch)
    assert.ok(Math.abs(cityMinutes(ms,cityEpoch)-m)<1e-6,String(m))
    assert.equal(Math.floor((ms-cityEpoch)/dayMs),1000)
  }
  assert.equal(frozenAt(780,cityEpoch),frozenAt(780+1440,cityEpoch))
})
test('the freeze exists only in the DEBUG tools: no public module can switch it on',()=>{
  const debug=readFileSync(new URL('../dev/debug.js',import.meta.url),'utf8')
  assert.match(debug,/function freeze\(/)
  assert.match(debug,/window\.debug=\{[^}]*freeze/)
  // dev/debug.js is loaded only when the server says debug (debug-gate.js), and served only by a DEBUG server.
  const gate=readFileSync(new URL('../public/debug-gate.js',import.meta.url),'utf8')
  assert.match(gate,/net\?\.debug&&!asked/)
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  assert.match(server,/const debug=process\.env\.DEBUG&&!process\.env\.REVISION\?/)
  assert.match(server,/\(debug&&\/\^\\\/debug\(-rules\)\?\\\.js\$\/\.test\(file\)\?'dev':'public'\)/)
  // Nothing in public/ touches the switch or the clocks it replaces.
  for(const f of readdirSync(new URL('../public/',import.meta.url)).filter(f=>f.endsWith('.js'))){
    const src=readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
    assert.doesNotMatch(src,/debug\.freeze|net\.now\s*=[^=]|net\.clock\s*=[^=]/,f)
  }
})
test('baseline: only node running the baseline worktree\'s server.mjs counts as ours',()=>{
  const dir='C:/Projects/Personal/stv-wt/_baseline'
  assert.ok(isBaselineServer('"C:\\nvm4w\\nodejs\\node.exe" C:/Projects/Personal/stv-wt/_baseline/server.mjs',dir))
  assert.ok(isBaselineServer('node "C:\\Projects\\Personal\\stv-wt\\_baseline\\server.mjs"',dir+'/'))
  assert.ok(isBaselineServer('/usr/bin/node /home/x/_baseline/server.mjs','/home/x/_baseline'))
  for(const cmd of ['node server.mjs','C:\\nvm4w\\nodejs\\node.exe server.mjs','node C:/Projects/Personal/stv-wt/_baseline2/server.mjs',
    'node C:/Projects/Personal/stv-wt/b1027/server.mjs','node C:/Projects/Personal/stv-wt/_baseline/server.mjs.bak',
    'notepad C:/Projects/Personal/stv-wt/_baseline/server.mjs','code C:/x/_baseline/server.mjs','',null])
    assert.equal(isBaselineServer(cmd,dir),false,String(cmd))
})
test('baseline: reuse, restart, start, or leave a stranger on the port alone',()=>{
  const s={pid:5,sha:'abc',offline:false},want={sha:'abc',offline:false}
  assert.equal(plan(s,want,{alive:true,healthy:true,portBusy:true}),'reuse')
  assert.equal(plan(s,{...want,sha:'def'},{alive:true,healthy:true,portBusy:true}),'restart')
  assert.equal(plan(s,{...want,offline:true},{alive:true,healthy:true,portBusy:true}),'restart')
  assert.equal(plan(s,want,{alive:true,healthy:false,portBusy:false}),'restart')
  assert.equal(plan(s,want,{alive:false,healthy:true,portBusy:true}),'blocked') // pid gone or not ours, yet someone answers
  assert.equal(plan(null,want,{alive:false,healthy:true,portBusy:true}),'blocked')
  assert.equal(plan(null,want,{alive:false,healthy:false,portBusy:false}),'start')
  assert.equal(plan(s,want,{alive:false,healthy:false,portBusy:false}),'start')
})
test('baseline: a lock is stale when old or its holder is gone',()=>{
  assert.equal(staleLock({pid:1,at:1000},2000,true),false)
  assert.equal(staleLock({pid:1,at:1000},2000,false),true)
  assert.equal(staleLock({pid:1,at:0},11*60*1000,true),true)
  assert.equal(staleLock(null,0,true),true)
  assert.equal(staleLock({pid:1},0,true),true)
})
