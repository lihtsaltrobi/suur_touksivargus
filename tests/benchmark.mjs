// Offline, constant-resolution route. Measures wall time, not GPU timestamps.
import {mkdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
const browser=await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader']})
const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PORT:'0',HOST:'127.0.0.1',OFFLINE:'1',GRAFFITI_DB:':memory:'}})
try{
  const url=String((await once(server.stdout,'data'))[0]).trim().replace(/.*localhost/,'http://127.0.0.1')
  const page=await browser.newPage({viewport:{width:800,height:500},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url+'/?test')
  await page.fill('#nickname','Benchmark')
  await page.click('#join button[type=submit]')
  await page.waitForFunction(()=>window.test?.w.net.online&&test.town.tiles.size===9&&[...test.town.tiles.values()].every(t=>t.built)&&!test.loading.active)
  const results=await page.evaluate(async()=>{
    const {w,town,renderer}=test,gl=renderer.getContext()
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    const samples=[],build=[],load=[],seen=new Map()
    const {distance}=await import('/city.js')
    let posts=0,minClearance=Infinity
    const stats=a=>{
      a.sort((x,y)=>x-y)
      const round=v=>Math.round(v*100)/100
      return {n:a.length,p50:round(a[Math.floor(a.length*.5)]),p95:round(a[Math.floor(a.length*.95)]),mean:round(a.reduce((s,n)=>s+n,0)/a.length)}
    }
    const route=[[10,10],[80,-200],[-200,-300],[-490,-200],[-790,-100],[-1050,-50],[-1350,-100]]
    const run=([x,z])=>new Promise(resolve=>{
      w.warp(x,z,Math.PI/2)
      let count=0,last
      test.sample=(now,logic,draw,{calls,triangles})=>{
        const ready=town.tiles.size===9&&[...town.tiles.values()].every(t=>t.built)
        if(last&&seen.size)samples.push({frame:now-last,logic,draw,calls,triangles})
        last=now
        for(const t of town.tiles.values())if(t.built&&seen.get(t)!==t.built){
          for(const [x,z] of t.posts){
            posts++
            for(const w of t.ways)if(w.width>=3)minClearance=Math.min(minClearance,distance(w.line,x,z)-w.width/2)
          }
          seen.set(t,t.built);build.push(t.buildMs);load.push(t.built-t.requested)
        }
        if(ready&&++count>=9){delete test.sample;resolve()}
      }
    })
    for(const point of route)await run(point)
    return {renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      route,posts,minClearance,build:stats(build),load:stats(load),...Object.fromEntries(Object.keys(samples[0]).map(k=>[k,stats(samples.map(s=>s[k]))]))}
  })
  if(errors.length)throw Error(errors.join('\n'))
  mkdirSync('.test',{recursive:true})
  writeFileSync('.test/benchmark.json',JSON.stringify(results,null,2))
  for(const [key,value] of Object.entries(results))console.log(key,JSON.stringify(value))
}finally{server.kill();await browser.close()}