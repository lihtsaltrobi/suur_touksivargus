// Processor time and garbage of whole frames with the GL draw calls stubbed out, so it needs no graphics card: frame
// percentiles, top self time, top allocators and what fills the slow frames, standing downtown and driving along a street.
//   node dev/frame-cpu.mjs [--root .] [--secs 15] [--top 28] [--slow 15] [--modes stand,move] [--clock 17:00] [--short] [--json file]
// Starts one headless browser and its own offline server from --root (another checkout works too, so one tool measures
// before and after). The server's clock starts at the same city time of the same city day every time: the traffic, the
// lights and the lamps follow it, and they are most of the work. Garbage is by function; a builtin (iterator next, push, hypot…) is named with the game or three.js
// function that called it. Slow frames (longer than --slow ms) are shown by hook and by function, with everything each
// called. Garbage is steady from run to run (a few per cent), times are not: take before and after alternately.
// Playwright is found as in shots.mjs.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {playwright} from './shots.mjs'
import {cityEpoch,dayMs} from '../public/clock.js'
import {place,byCaller,slowFrames} from './frame-cpu-rules.mjs'

const {values:o}=parseArgs({options:{root:{type:'string',default:fileURLToPath(new URL('..',import.meta.url))},secs:{type:'string',default:'15'},
  top:{type:'string',default:'28'},slow:{type:'string',default:'15'},modes:{type:'string',default:'stand,move'},clock:{type:'string',default:'17:00'},short:{type:'boolean'},json:{type:'string'}}})
const secs=+o.secs,top=+o.top,slow=+o.slow,report={}
const {chromium}=await playwright()
// The server's clock is everyone's (net.js), so moving it moves the whole game.
const [hour,minute]=o.clock.split(':').map(Number),at=cityEpoch+dayMs*(400+(hour*60+minute-720)/1440)
const clock=`data:text/javascript,const real=Date.now,by=${Math.round(at)}-real();Date.now=()=>real()+by`
const server=spawn(process.execPath,['--import',clock,'server.mjs'],{cwd:o.root,env:{...process.env,PORT:'0',OFFLINE:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
const url=(await once(server.stdout,'data'))[0].toString().split('\n')[0].trim().replace(/.*localhost/,'http://127.0.0.1');server.stdout.resume();server.stderr.resume()
const browser=await chromium.launch({args:['--mute-audio']})
const list=(m,n,row)=>{for(const [k,v] of [...m].sort((a,b)=>b[1]-a[1]).slice(0,n))console.log('  ',row(v),k)}
try{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  // A tile that fails to build or a hook that throws only says so in the console, and makes the frames look cheap.
  const said=new Set(),say=(kind,text)=>{const k=kind+': '+text.slice(0,200);if(!said.has(k)){said.add(k);console.log(k)}}
  page.on('pageerror',e=>say('page error',e.message));page.on('console',m=>/error|warning/.test(m.type())&&!/GL Driver|GPU stall|Failed to load resource/.test(m.text())&&say(m.type(),m.text()))
  await page.addInitScript(()=>{
    localStorage.setItem('graphics','high')
    const P=WebGL2RenderingContext.prototype
    for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','clear','blitFramebuffer','generateMipmap']){
      const f=P[k];P[k]=function(...a){if(!window.__nodraw)return f.apply(this,a);window.__calls=(window.__calls||0)+1}
    }
    const raf=window.requestAnimationFrame.bind(window);window.__f=[]
    window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now();cb(t);if(window.__rec)window.__f.push([t,s,performance.now()])})
    // Seen in the profile as itself, it ties the profile's clock to the page's.
    window.__clockMark=()=>{const s=performance.now();while(performance.now()-s<4);return s}
  })
  await page.goto(url+'/?test');await page.locator('#nickname').fill('Mõõdik');await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w.net.online,null,{timeout:120000})
  await page.evaluate(async()=>{
    window.__nodraw=true;const M=await import('/game.js');window.__pos=[1150,250]
    setInterval(()=>{const q=test.w.p;q.x=window.__pos[0];q.z=window.__pos[1];q.y=test.town.height(q.x,q.z);M.G.vy=0},16)
    const t0=performance.now()
    while(performance.now()-t0<90000){
      await new Promise(r=>setTimeout(r,500));const ks=[]
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)ks.push((4+u)+','+(1+v))
      if(ks.every(k=>test.town.tiles.get(k)?.built))break
    }
    await new Promise(r=>setTimeout(r,8000))
  })
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable');await cdp.send('HeapProfiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250})
  // One frame is every callback of one animation frame time: [start, ms].
  const record=async()=>{
    await page.evaluate(()=>{__f=[];__calls=0;__rec=true});await page.waitForTimeout(secs*1000)
    return page.evaluate(()=>{__rec=false;const by=new Map();for(const [t,s,e] of __f){const f=by.get(t);if(f){f[1]+=e-s;f[2]=e}else by.set(t,[s,e-s,e])}let cars=0,walkers=0;for(const t of test.town.tiles.values()){cars+=t.cars.length;walkers+=t.walkers.length}return {frames:[...by.values()],calls:__calls,cars,walkers}})
  }
  for(const mode of o.modes.split(',')){
    if(mode==='move')await page.evaluate(()=>{let t=performance.now();setInterval(()=>{const n=performance.now();window.__pos[0]+=(n-t)/1000*14;t=n},16)})
    const plain=await record(),s=plain.frames.map(f=>f[1]).sort((a,b)=>a-b),q=x=>s[Math.floor((s.length-1)*x)]
    await cdp.send('HeapProfiler.startSampling',{samplingInterval:8192,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
    const h=await record(),{profile:heap}=await cdp.send('HeapProfiler.stopSampling'),n=Math.max(1,h.frames.length)
    await cdp.send('Profiler.start');const mark=await page.evaluate(()=>__clockMark()),c=await record(),{profile:cpu}=await cdp.send('Profiler.stop')
    const garbage=byCaller(heap.head),sum=[...garbage.values()].reduce((a,b)=>a+b,0)/n/1024
    const over=plain.frames.filter(f=>f[1]>slow).length
    report[mode]={frames:s.length,p50:q(.5),p95:q(.95),p99:q(.99),max:s.at(-1),over,garbage:sum}
    console.log(`== ${mode}: ${s.length} frames in ${secs} s, cpu p50 ${q(.5).toFixed(2)} p95 ${q(.95).toFixed(2)} p99 ${q(.99).toFixed(2)} max ${s.at(-1).toFixed(1)} ms, ${over} over ${slow} ms, garbage ${sum.toFixed(0)} kB a frame, GL draws/frame ${(plain.calls/s.length).toFixed(0)}, ${plain.cars} cars and ${plain.walkers} walkers`)
    if(o.short)continue
    const self=new Map(),nodes=new Map(cpu.nodes.map(x=>[x.id,x]));let all=0
    cpu.samples.forEach((x,i)=>{const k=place(nodes.get(x).callFrame);self.set(k,(self.get(k)||0)+cpu.timeDeltas[i]);all+=cpu.timeDeltas[i]})
    console.log(' self time, % of the thread');list(self,top,v=>(v/all*100).toFixed(1).padStart(5))
    console.log(' garbage, kB a frame');list(garbage,top,v=>(v/n/1024).toFixed(1).padStart(7))
    const late=slowFrames(cpu,mark,c.frames,slow)
    console.log(` ${late.count} frames over ${slow} ms in the profiled run, ms a slow frame in each function and what it called`)
    list(late.slow,top*2,v=>v.toFixed(2).padStart(7));report[mode].late=[...late.slow];report[mode].worst=late.worst
    for(const w of late.worst)console.log(`  ${w.ms.toFixed(1)} ms: `+w.top.map(([k,v])=>`${k} ${v.toFixed(1)}`).join(', '))
    report[mode].garbageBy=Object.fromEntries([...garbage].map(([k,v])=>[k,v/n/1024]))
  }
  if(o.json)writeFileSync(o.json,JSON.stringify(report))
}finally{await browser.close();server.kill()}
process.exit(0)
