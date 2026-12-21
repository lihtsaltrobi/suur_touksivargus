// B1686: frame stalls in one run, for before/after numbers. One headless browser on the real graphics card joins a
// DEBUG=1 server and records:
//  - the load: from the join to the loading screen lifting, and the shader programs then and once steady;
//  - each switch the game makes at runtime (graphics tier down and up, night and day, rain and clear): new programs
//    and the worst frames in the seconds after it;
//  - a drive: the free camera low over the streets at 14 m/s with the player under it, frame times and new programs;
//  - the garbage over part of the drive: minor and major GC (a CDP trace) and the top allocating functions (the
//    sampling heap profiler, garbage included).
//   node dev/stalls.mjs --url http://127.0.0.1:8326 [--drive 60] [--gc 30] [--name before] [--out .debug/stalls]
//        [--season winter] [--size 1280x720] [--checks on|off]   (three.js's shader checks, renderer-rules.js shaderChecks)
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {parseArgs} from 'node:util'
import {launch} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8326'},drive:{type:'string',default:'60'},gc:{type:'string',default:'30'},
  name:{type:'string',default:'run'},out:{type:'string',default:'.debug/stalls'},season:{type:'string'},checks:{type:'string'},size:{type:'string',default:'1280x720'}}})
const t0=Date.now(),log=(...a)=>console.log(`[stalls ${((Date.now()-t0)/1000).toFixed(1)}s]`,...a)
const [width,height]=o.size.split('x').map(Number)

// Frame statistics from the page's samples: wall time between frames (dt), the frame's own processor time (cpu).
function stats(frames){
  const dt=frames.map(f=>f.dt).filter(x=>x>0).sort((a,b)=>a-b),cpu=frames.map(f=>f.cpu).sort((a,b)=>a-b)
  const q=(a,p)=>a.length?+a[Math.min(a.length-1,Math.floor(a.length*p))].toFixed(1):null
  const compiled=frames.filter(f=>f.added>0)
  return {frames:frames.length,dtP50:q(dt,.5),dtP95:q(dt,.95),dtP99:q(dt,.99),dtMax:q(dt,1),cpuP50:q(cpu,.5),cpuP95:q(cpu,.95),cpuMax:q(cpu,1),
    over50:dt.filter(x=>x>50).length,over100:dt.filter(x=>x>100).length,
    programs:frames.length?[frames[0].programs-frames[0].added,frames.at(-1).programs]:null,
    added:compiled.reduce((s,f)=>s+f.added,0),compileFrames:compiled.map(f=>[f.added,+f.dt.toFixed(0),+f.cpu.toFixed(0),...(f.names||[])]),
    names:[...new Set(compiled.flatMap(f=>f.names||[]))].slice(0,40)}
}

const {browser,renderer}=await launch()
const result={name:o.name,url:o.url,renderer,size:o.size,season:o.season||'(game)',checks:o.checks||'(default)',at:new Date().toISOString()}
try{
  const page=await browser.newPage({viewport:{width,height}})
  const logs=[]
  page.on('console',m=>{const t=m.text();if(/precompil|warm|B1686/i.test(t)){logs.push(t);log('page:',t)}})
  page.on('pageerror',e=>log('page error:',e.message.slice(0,200)))
  await page.addInitScript(([season,checks])=>{try{
    if(season)localStorage.setItem('season',season)
    if(checks)localStorage.setItem('shaderChecks',checks)
    localStorage.setItem('debug-clock','12:00');localStorage.setItem('debug-weather','clear');localStorage.setItem('debug-open','0')
    localStorage.setItem('graphics','high')
  }catch{}},[o.season||'',o.checks||''])
  await page.goto(o.url.replace(/\/$/,'')+'/?test')
  await page.locator('#nickname').fill('Stalls')
  const jacket=page.locator('#join fieldset label').nth(0);if(await jacket.isVisible())await jacket.click()
  const joined=Date.now()
  await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:60000})
  // The page side: every frame's wall time, processor time and the programs three.js holds.
  await page.evaluate(()=>{
    const s=window.__st={frames:[],on:false,last:0,programs:0}
    test.sample=(now,cpu,draw)=>{
      const programs=test.renderer.info.programs?.length||0,added=Math.max(0,programs-s.programs);s.programs=programs
      // The programs new this frame, by the name and the start of the key three.js gave them.
      const names=added?test.renderer.info.programs.slice(-added).map(q=>q.name+' '+String(q.cacheKey).split(",").slice(-1)[0].slice(0,40)):null
      if(s.on)s.frames.push({dt:s.last?now-s.last:0,cpu:cpu+draw,programs,added,names})
      s.last=now
    }
  })
  await page.waitForFunction(()=>window.test.loading&&!test.loading.active,null,{timeout:90000,polling:100})
  result.load={toPlayMs:Date.now()-joined,programs:await page.evaluate(()=>test.renderer.info.programs.length),screen:await page.evaluate(()=>test.loading.log)}
  log('load',JSON.stringify(result.load))
  // Steady: tiles in and programs unchanged for 60 frames.
  result.load.steady=await page.evaluate(async()=>{
    const t0=performance.now();let same=0,prev=''
    while(performance.now()-t0<60000){
      await new Promise(f=>requestAnimationFrame(f))
      const sig=[test.renderer.info.programs.length,debug.ready()].join()
      same=sig===prev&&debug.ready()?same+1:0;prev=sig
      if(same>=60)break
    }
    return {ms:Math.round(performance.now()-t0),programs:test.renderer.info.programs.length}
  })
  result.load.precompile=await page.evaluate(()=>test.precompile?JSON.parse(JSON.stringify(test.precompile.stats)):null)
  log("steady",JSON.stringify(result.load.steady),"precompile",JSON.stringify(result.load.precompile))
  await page.evaluate(()=>debug.freeze({clock:'12:00',weather:'clear'}))
  const record=(ms,fn)=>page.evaluate(async([ms,fn])=>{
    const s=window.__st;s.frames=[];s.on=true
    if(fn)await (0,eval)(fn)()
    await new Promise(r=>setTimeout(r,ms))
    s.on=false;return s.frames
  },[ms,fn?String(fn):null])
  result.idle=stats(await record(3000))
  log('idle',JSON.stringify(result.idle))
  // The switches, in the order a player meets them. The skylight's tier follows only after it held 4 s.
  const switches=[
    ['tier high→low',()=>test.quality.choose('low')],
    ['tier low→medium',()=>test.quality.choose('medium')],
    ['tier medium→high',()=>test.quality.choose('high')],
    ['night 23:00',()=>debug.freeze({clock:'23:00',weather:'clear'})],
    ['dusk 19:30',()=>debug.freeze({clock:'19:30',weather:'clear'})],
    ['day 12:00',()=>debug.freeze({clock:'12:00',weather:'clear'})],
    ['rain',()=>debug.freeze({clock:'12:00',weather:'rain'})],
    ['clear',()=>debug.freeze({clock:'12:00',weather:'clear'})],
    ['night rain low',()=>{debug.freeze({clock:'23:00',weather:'rain'});test.quality.choose('low')}],
    ['day clear high',()=>{debug.freeze({clock:'12:00',weather:'clear'});test.quality.choose('high')}],
  ]
  result.switches={}
  for(const [name,fn] of switches){
    const s=stats(await record(6000,fn))
    result.switches[name]=s
    log(name.padEnd(18),`+${s.added} programs (${s.programs?.join('→')}) dtMax ${s.dtMax} cpuMax ${s.cpuMax} >50ms ${s.over50} >100ms ${s.over100}`,s.compileFrames.length?'compile frames [added,dt,cpu] '+JSON.stringify(s.compileFrames.slice(0,6)):'')
    if(s.added&&s.added<8)log('   new:',s.names.join(' | '))
  }
  // The drive: the free camera 6 m over the ground at 14 m/s, the player held under it, the world running at real pace.
  const drive=Number(o.drive),gc=Math.min(drive,Number(o.gc))
  await page.evaluate(drive=>{
    const f=debug.fly,p=test.w.p
    debug.flyMode(true,{x:p.x,y:p.y+6,z:p.z,yaw:p.a+Math.PI,pitch:.22,speed:14})
    f.keys.add('KeyW')
    const ground=(x,z)=>test.town.current(x,z)?.height?.(x,z)??f.y-6
    const follow=()=>{if(!f.on)return;const fx=f.x+Math.sin(f.yaw)*8,fz=f.z+Math.cos(f.yaw)*8,y=ground(fx,fz);f.y+=(y+6-f.y)*.1;f.held={x:fx,y,z:fz,a:f.yaw+Math.PI};requestAnimationFrame(follow)}
    follow()
    debug.freeze({run:drive+20,pace:1})
  },drive)
  await page.waitForTimeout(2000)
  const cdp=await page.context().newCDPSession(page)
  const events=[]
  cdp.on('Tracing.dataCollected',e=>{for(const v of e.value)if(/GC|Scavenge|MarkCompact/i.test(v.name))events.push(v)})
  await cdp.send('HeapProfiler.enable')
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:8192,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
  await cdp.send('Tracing.start',{categories:'-*,v8,disabled-by-default-v8.gc,devtools.timeline',transferMode:'ReportEvents'})
  const driveFrames=page.evaluate(ms=>new Promise(r=>{const s=window.__st;s.frames=[];s.on=true;setTimeout(()=>{s.on=false;r(s.frames)},ms)}),drive*1000)
  await page.waitForTimeout(gc*1000)
  const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r))
  await cdp.send('Tracing.end');await done
  const {profile}=await cdp.send('HeapProfiler.stopSampling')
  result.drive=stats(await driveFrames)
  log('drive',JSON.stringify(result.drive).slice(0,600))
  // GC: the complete events with their durations, by kind.
  const kinds={}
  for(const e of events){
    if(e.ph!=='X'||!e.dur)continue
    const k=/^(MinorGC|MajorGC|V8\.GCScavenger|V8\.GCFinalizeMC|V8\.GCIncrementalMarking|V8\.GCMinorMS|BlinkGC\.AtomicPhase)$/.test(e.name)?e.name:null
    if(!k)continue
    const r=kinds[k]??={count:0,ms:0,maxMs:0};r.count++;r.ms+=e.dur/1000;r.maxMs=Math.max(r.maxMs,e.dur/1000)
  }
  for(const r of Object.values(kinds)){r.ms=+r.ms.toFixed(1);r.maxMs=+r.maxMs.toFixed(1)}
  // The allocators: each function's own bytes sampled over the window, garbage included.
  const by=new Map()
  const walk=n=>{
    const c=n.callFrame,key=`${c.functionName||'(anon)'} ${c.url.replace(/^.*\/public\//,'')}:${c.lineNumber+1}:${c.columnNumber+1}`
    by.set(key,(by.get(key)||0)+n.selfSize)
    for(const k of n.children)walk(k)
  }
  walk(profile.head)
  const total=[...by.values()].reduce((a,b)=>a+b,0)
  result.gc={seconds:gc,kinds,allocatedMB:+(total/1e6).toFixed(1),top:[...by].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>[k,+(v/1e6).toFixed(2)])}
  log('gc',JSON.stringify(kinds),'allocated',result.gc.allocatedMB,'MB in',gc,'s')
  for(const [k,v] of result.gc.top.slice(0,25))log('  ',String(v).padStart(6),'MB',k)
  result.precompileEnd=await page.evaluate(()=>test.precompile?JSON.parse(JSON.stringify(test.precompile.stats)):null)
  log("precompile at the end",JSON.stringify(result.precompileEnd))
  result.logs=logs
  mkdirSync(o.out,{recursive:true})
  const file=join(o.out,o.name+'.json')
  writeFileSync(file,JSON.stringify(result,null,1))
  log('wrote',file)
}finally{await browser.close()}
