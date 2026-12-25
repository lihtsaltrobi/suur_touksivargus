// B1578: the performance check, a command of its own (not in the deploy and not in npm test):
//   node tools/perf.mjs [--url URL] [--label NAME] [--seconds 8] [--strict]
//   node tools/perf.mjs --log FILE        (the server's 'perf' lines from `docker logs`: memory growth and loop delay)
// Without --url it starts the game server here on a free port. It opens one headless Chromium (on the shared
// machine at most two browsers at once, and not while the TTS voices are generated), joins, goes along the route of
// tools/perf-rules.mjs and keeps frame times, draw calls, triangles, JS memory and how long the tiles took to load,
// with the server's numbers (server/perf.mjs). The run goes to perf/history.jsonl and perf/report.html; warnings are
// printed, and with --strict they end the command with code 1. Playwright comes from PLAYWRIGHT (a path) or the
// playwright package.
import {createRequire} from 'node:module'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {route,frames,along,overBudget,slower,growth,report} from './perf-rules.mjs'

const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const root=fileURLToPath(new URL('..',import.meta.url)),dir=root+'perf/'

// --log: read saved server lines and say how the memory and the loop delay went.
if(arg('log')){
  const lines=readFileSync(arg('log'),'utf8').split('\n').map(l=>{try{return JSON.parse(l.slice(l.indexOf('{')))}catch{return null}}).filter(o=>o?.event==='perf')
  const samples=lines.map(o=>({t:Date.parse(o.ts),rss:o.rss}))
  console.log(lines.length+' mõõtmist · RSS '+(lines[0]?.rss??'?')+' → '+(lines.at(-1)?.rss??'?')+' MB · kasv '+(growth(samples)??'? (alla pool tundi)')+' MB tunnis · viivitus p95 kuni '+Math.max(0,...lines.map(o=>o.lag?.p95||0))+' ms')
  process.exit(0)
}

const seconds=Number(arg('seconds',8)),label=arg('label','local'),strict=process.argv.includes('--strict')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
let server=null,url=arg('url')
const samples=[]
if(!url){
  server=spawn(process.execPath,['server.mjs'],{cwd:root,windowsHide:true,env:{...process.env,PORT:'0',HOST:'127.0.0.1',OFFLINE:'1',GRAFFITI_DB:':memory:',PERF_EVERY:'5000'}})
  url=(await once(server.stdout,'data'))[0].toString().split('\n')[0].trim().replace(/.*localhost/,'http://127.0.0.1')
  let rest=''
  server.stdout.on('data',b=>{rest+=b;const ls=rest.split('\n');rest=ls.pop();for(const l of ls){try{const o=JSON.parse(l);if(o.event==='perf')samples.push({...o,t:Date.parse(o.ts)})}catch{}}})
  server.stderr.resume()
}
const gpu=process.platform==='win32'?['--use-angle=d3d11']:[]
const browser=await chromium.launch({args:[...gpu,'--enable-gpu','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit']})
const stops={}
try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720}})
  await ctx.addInitScript(()=>localStorage.setItem('season','summer'))
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(String(e.message).slice(0,200)))
  await page.goto(url+'/?test')
  await page.locator('#nickname').fill('Mõõdik');await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.test?.w.net.online,null,{timeout:90000})
  await page.evaluate(async src=>{window.along=new Function('return '+src)();window.M=await import('/game.js')},along.toString())
  for(const stop of route){
    const start=stop.kind==='drive'?{x:stop.line[0][0],z:stop.line[0][1],a:along(stop.line,0).a}:stop
    // Stand at the spot until the nine tiles round it are built (city.js t.built, at most 30 s): from the jump to the
    // last of them is the tiles' loading time. Then a second more to settle.
    const tiles=await page.evaluate(async({x,z,a})=>{
      clearInterval(window.hold);window.spot={x,z,a}
      window.hold=setInterval(()=>{const p=test.w.p,s=window.spot;p.x=s.x;p.z=s.z;p.y=test.town.height(s.x,s.z);p.a=s.a;M.G.pitch=.1;M.G.vy=0},16)
      const t0=performance.now(),i=Math.round(x/300),j=Math.round(z/300),around=[]
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)around.push((i+u)+','+(j+v))
      let all=false
      while(!all&&performance.now()-t0<30000){await new Promise(r=>setTimeout(r,200));all=around.every(k=>{const t=test.town.tiles.get(k);return t&&t.built&&!t.dirty})}
      const last=Math.max(t0,...around.map(k=>test.town.tiles.get(k)?.built||t0))
      await new Promise(r=>setTimeout(r,1000))
      return all?Math.round(last-t0):30000
    },start)
    // Then sample: frame times, and the renderer's draw calls and triangles each frame; a drive moves on meanwhile.
    const got=await page.evaluate(async({stop,seconds})=>{
      const deltas=[],calls=[],tris=[],t0=performance.now()
      if(stop.kind==='drive'){clearInterval(window.hold);window.hold=setInterval(()=>{const s=along(stop.line,stop.speed*(performance.now()-t0)/1000),p=test.w.p;p.x=s.x;p.z=s.z;p.y=test.town.height(s.x,s.z);p.a=s.a;M.G.pitch=.1;M.G.vy=0},16)}
      await new Promise(done=>{let last=performance.now();const step=now=>{deltas.push(now-last);last=now;const r=M.renderer.info.render;calls.push(r.calls);tris.push(r.triangles);if(now-t0<seconds*1000)requestAnimationFrame(step);else done()};requestAnimationFrame(step)})
      const mean=l=>l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length):0,m=M.renderer.info.memory
      return {deltas,calls:mean(calls),triangles:mean(tris),heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,geometries:m.geometries,textures:m.textures,tilesNow:test.town.tiles.size}
    },{stop,seconds:stop.kind==='drive'?seconds*2:seconds})
    stops[stop.id]={...frames(got.deltas),calls:got.calls,triangles:got.triangles,heap:got.heap,geometries:got.geometries,textures:got.textures,tiles:stop.kind==='drive'?undefined:tiles,tileCount:got.tilesNow}
    console.log(stop.name.padEnd(40)+' p50 '+stops[stop.id].p50+' · p95 '+stops[stop.id].p95+' · p99 '+stops[stop.id].p99+' ms · '+stops[stop.id].fps+' fps · '+got.calls+" draw call'i · "+got.triangles+' kolmnurka · JS '+got.heap+' MB'+(stop.kind==='drive'?'':' · ruudud '+tiles+' ms'))
  }
  if(errors.length)console.log('Lehe vead: '+errors.slice(0,3).join(' | '))
}finally{await browser.close()}
// The server's last line (it comes every 5 s here) and its growth over the run.
if(server){await new Promise(r=>setTimeout(r,5500));server.kill()}
const last=samples.at(-1)
let commit='?';try{commit=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root}).toString().trim()}catch{}
const run={date:new Date().toISOString(),commit,label,seconds,stops,...last&&{server:{rss:last.rss,heap:last.heap,lag:last.lag,conns:last.conns,growth:growth(samples)}}}
if(!existsSync(dir))mkdirSync(dir)
const file=dir+'history.jsonl',history=existsSync(file)?readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)):[]
history.push(run);appendFileSync(file,JSON.stringify(run)+'\n');writeFileSync(dir+'report.html',report(history))
if(last)console.log('Server · RSS '+last.rss+' MB · heap '+last.heap+' MB · viivitus p95 '+last.lag.p95+' ms · ühendusi '+last.conns)
const warnings=[...overBudget(run),...slower(run,history)]
for(const w of warnings)console.log('HOIATUS · '+w)
console.log('Kirjas: perf/history.jsonl ja perf/report.html ('+history.filter(h=>h.label===label).length+' mõõtmist sildiga '+label+')')
if(strict&&warnings.length)process.exit(1)
