// Before/after screenshots of named places in one run (docs/screenshots.md). One headless browser on the real
// graphics card, one page per server, the free camera moved from spot to spot in the same page; each picture is
// taken once the tiles in view are built and the renderer's memory has stopped changing, with the world frozen
// (dev/debug.js freeze) at one clock time and season, so before and after show the same moment.
//   node dev/shots.mjs --spots parnu-zebra,panel-block --after http://127.0.0.1:8252 [--before baseline|URL]
//        [--time 13:00] [--season summer] [--weather clear] [--size 960x600] [--name b1234] [--out .debug/shots]
//        [--crop x,y,w,h] [--rows 6] [--hud] [--no-freeze] [--swiftshader] [--renderer webgpu|own|own-gl|webgl,webgpu]
//   node dev/shots.mjs --at x,z[,dist,heading,pitch] --after URL      an unnamed spot, to find a view
//   node dev/shots.mjs --list
//   node dev/shots.mjs --add name (--at x,z,dist,heading,pitch | --cam x,y,z,yaw,pitch | --link 'URL?at=…')
//        --shows "what it shows" [--town Tallinn] [--notes …] [--check --after URL]
// --before baseline runs dev/baseline.mjs ensure (the shared origin/main server on 8260) and uses it.
// Servers must be DEBUG=1 (the free camera and the freeze come from dev/debug.js). Playwright: PLAYWRIGHT_PATH
// (a node_modules/playwright folder), else import('playwright'), else the charger checkout's copy.
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs,checkSpots,poseOf,targetOf,spotFrom,formatSpots,gridLayout,cropPixels,fileName} from './shots-rules.mjs'

const here=dirname(fileURLToPath(import.meta.url)),spotsFile=join(here,'spots.json')
const t0=Date.now(),secs=()=>((Date.now()-t0)/1000).toFixed(1)+'s'
const log=(...a)=>console.log(`[shots ${secs()}]`,...a)

export const gpuArgs=['--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']
// B1674: WebGPU in Playwright's Chromium (docs/webgpu-migration.md): its bundled browser lacks dxil.dll, so FXC compiles.
export const webgpuArgs=['--enable-unsafe-webgpu','--disable-dawn-features=use_dxc']
export const softArgs=['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']
// B1677: the game takes WebGPU by itself where the browser has it; a check that did not ask for it is to be drawn with WebGL.
const noWebgpu=['--disable-blink-features=WebGPU','--disable-features=WebGPUService']
const common=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']

export async function playwright(){
  const tries=[]
  for(const p of [process.env.PLAYWRIGHT_PATH,process.env.PLAYWRIGHT].filter(Boolean))tries.push(()=>import(pathToFileURL(/\.m?js$/.test(p)?p:join(p,'index.mjs')).href))
  tries.push(()=>import('playwright'))
  tries.push(()=>import(pathToFileURL('C:/Projects/Personal/charger/node_modules/playwright/index.mjs').href))
  let last
  for(const t of tries)try{const m=await t();return m.chromium?m:m.default}catch(e){last=e}
  throw Error('Playwright not found; set PLAYWRIGHT_PATH to a node_modules/playwright folder ('+last?.message+')')
}
const probe=async browser=>{
  const page=await browser.newPage()
  try{return await page.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');if(!g)return null;const d=g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)})}
  catch{return null}finally{await page.close()}
}
// The real graphics card when there is one, SwiftShader otherwise. Returns {browser,renderer,gpu}.
export async function launch({soft=false,webgpu=false}={}){
  const {chromium}=await playwright()
  if(!soft){
    // CHANNEL=chrome: the installed one, which compiles WebGPU's programs as a player's does (the bundled one takes many times
    // longer); an empty profile, no window.
    const channel=process.env.CHANNEL||undefined
    const browser=await chromium.launch({headless:true,channel,args:channel&&webgpu?['--mute-audio',...common]:[...gpuArgs,...webgpu?webgpuArgs:noWebgpu,...common]})
    const renderer=await probe(browser)
    if(renderer&&!/swiftshader|llvmpipe|software/i.test(renderer)){log('renderer (GPU):',renderer);return {browser,renderer,gpu:true}}
    log('no GPU context ('+(renderer||'none')+'), falling back to SwiftShader');await browser.close()
  }
  const browser=await chromium.launch({headless:true,args:[...softArgs,...noWebgpu,...common]})
  const renderer=await probe(browser)
  log('renderer (software):',renderer);return {browser,renderer,gpu:false}
}

export const readSpots=()=>JSON.parse(readFileSync(spotsFile,'utf8'))
export const frame=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))

// Joins a DEBUG server and freezes it. Returns the page.
export async function open(browser,url,o,label){
  const page=await browser.newPage({viewport:{width:o.size[0],height:o.size[1]}})
  const errors=[],logs=new Map()
  if(o.init)await page.addInitScript(o.init) // dev/live.mjs holds the frames of a page that waits
  page.setDefaultTimeout(120000) // a busy machine, or WebGPU's first pipelines, take their time
  // The console's warnings and errors, each line once with its count (what WebGPU refuses is only said there).
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){const t=m.text().slice(0,1500);logs.set(t,(logs.get(t)||0)+1)}})
  // A hook that throws takes its feature with it (public/game.js): an error, though the page goes on.
  page.on('console',m=>{if(m.type()==='error'&&/^hook .* threw/.test(m.text())&&errors.push(m.text().slice(0,300))<=3)log(label,m.text().slice(0,200))})
  page.on('pageerror',e=>{if(errors.push(e.message)<=3)log(label,'page error:',e.message.slice(0,200))})
  await page.addInitScript(([season,clock,weather,renderer])=>{try{localStorage.setItem('renderer',renderer);localStorage.setItem('season',season);localStorage.setItem('debug-clock',clock);localStorage.setItem('debug-weather',weather);localStorage.setItem('debug-open','0')}catch{}},[o.season,o.time,o.weather,o.renderer])
  // Joining now and then stalls on a fresh page; one reload and a second try.
  for(let tries=2;;){
    await page.goto(url.replace(/\/$/,'')+'/?test')
    await page.locator('#nickname').fill('Shots')
    // The jacket colours went into the appearance editor; an older join form still has them.
    const jacket=page.locator('#join fieldset label').nth(0);if(await jacket.isVisible())await jacket.click()
    await page.locator('#join button[type=submit]').click()
    const ok=await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:/webgpu|own/.test(o.renderer)?240000:120000}).then(()=>true,()=>false)
    if(ok)break
    if(--tries<=0)throw Error(label+': no window.debug after joining '+url+' — is it a DEBUG=1 server?')
    log(label,'join stalled, reloading')
  }
  // A story scene (cutscene.js) takes the camera after joining; the freeze stops it, an older server needs this.
  await page.evaluate(async()=>{window.__cut=await import('./cutscene.js')})
  const info=await page.evaluate(({freeze,clock,weather,hud})=>{
    const out={}
    // A server from before the freeze (an older main): pictures anyway, with the clock locked by debug-clock only.
    if(freeze&&typeof debug.freeze==='function')out.freeze=debug.freeze({clock,weather})
    // The sharpness tier stays at full: the pace judge never sees enough frames to change it (quality.js).
    const s=test.quality.state;s.level=0;Object.defineProperty(s,'times',{get:()=>[],set(){},configurable:true});window.onresize?.()
    if(!hud){
      test.renderer.domElement.dataset.shot='1'
      const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}'
      document.head.append(st)
    }
    window.__shot={info:null}
    test.sample=(now,cpu,gpu,i)=>{window.__shot.info={calls:i.drawCalls??i.calls,triangles:i.triangles,points:i.points,lines:i.lines}}
    if(test.renderer.isWebGPURenderer){out.renderer='WebGPU '+(test.renderer.backend?.device?.adapterInfo?.description||'');return out}
    const g=test.renderer.getContext(),d=g.getExtension('WEBGL_debug_renderer_info')
    out.renderer=d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)
    return out
  },{freeze:!o['no-freeze'],clock:o.time,weather:o.weather,hud:!!o.hud})
  log(label,'joined',url,info.freeze?'frozen at '+o.time:'NOT frozen'+(o['no-freeze']?'':' (this server\'s dev/debug.js has no freeze yet)'))
  return {page,errors,logs,info,frozen:!!info.freeze,at:o.time+' '+o.weather,flushed:false}
}

// Until the tiles round the camera are built from all their data with no rebuild waiting (debug.ready), no loading
// screen, fonts in, and the renderer's geometries, textures and programs unchanged for `frames` frames running, no program still being made
// (WebGPU leaves out what waits for one, gpu-patient.js). held: what was left out or drawn plainly for want of its program (patient.js): with an
// empty shader cache a house's walls take the driver up to half a minute under WebGL.
const steady=(page,hud,frames=15,timeout=90000)=>page.evaluate(async([hud,frames,timeout])=>{
  const t0=performance.now(),r=test.renderer;let same=0,prev=''
  while(performance.now()-t0<timeout){
    await new Promise(f=>requestAnimationFrame(f))
    if(window.__cut?.active())window.__cut.stop('shots')
    const m=r.info.memory,here=test.town.current(debug.fly.x,debug.fly.z)
    const ok=!!here?.built&&debug.ready()&&!debug.landing&&!test.patient?.waiting&&!r.busy&&(!hud||!test.loading.active)&&document.fonts.status==='loaded'
    const sig=[m.geometries,m.textures,r.info.programs?.length,test.patient?.programs,test.patient?.held,...[...test.town.tiles.values()].map(t=>t.built||0)].join()
    same=ok&&sig===prev?same+1:0;prev=sig
    if(same>=frames)return {ok:true,ms:Math.round(performance.now()-t0)}
  }
  return {ok:false,ms:Math.round(performance.now()-t0)}
},[hud,frames,timeout])

// Tiles built before the clock was frozen (or frozen at another time) ran on another clock: fly far off for two
// frames so city.js drops them (it keeps only the 3×3 round the camera) and the next spot's tiles are built frozen.
async function flush(page,{x,z}){
  await page.evaluate(([x,z])=>debug.flyMode(true,{x,y:300,z:z-6000,yaw:0,pitch:0}),[x,z])
  await frame(page);await frame(page)
}
// side.at is the moment the page is frozen at (null after a run), side.flushed whether its tiles were built at it: a
// page that stays open (dev/live.mjs) is thawed and flushed only when the moment changes.
export async function shoot(side,spots,o,tag,dir){
  const {page}=side,out=[]
  for(const spot of spots){
    const s0=Date.now(),target=targetOf(spot),{x,z}=target,time=spot.time||o.time
    const moment=time+' '+o.weather
    if(side.frozen&&(!side.flushed||side.at!==moment)){
      if(side.at!==moment)await page.evaluate(([clock,weather])=>debug.freeze({clock,weather}),[time,o.weather])
      side.at=moment;await flush(page,target);side.flushed=true
    }
    // A spot without its ground height: near the target first so its tiles load, then the exact pose.
    await page.evaluate(pose=>debug.flyMode(true,pose),poseOf(spot,0))
    // The street lamps (night.js) and the buses and trams (buses.js) come round the player, not the free camera: a
    // spot with a player puts the player there (out of the picture) once its tile is built. The buses are chosen
    // anew only when the clock moves, so such a spot also wants a short run.
    if(spot.player){
      await page.evaluate(([x,z])=>debug.teleport(x,z),spot.player)
      await page.waitForFunction(()=>!debug.landing,null,{timeout:90000}).catch(()=>log(side.name,spot.name,'the player did not land in time'))
    }
    let wait=await steady(page,o.hud),ground=spot.ground??null
    if(spot.look&&ground==null){
      ground=await page.evaluate(([x,z])=>test.town.current(x,z)?.height(x,z)??null,[x,z])
      await page.evaluate(pose=>debug.flyMode(true,pose),poseOf(spot,ground??0))
      const again=await steady(page,o.hud,8);wait={ok:wait.ok&&again.ok,ms:wait.ms+again.ms}
    }
    // What only builds up while the world runs (a queue at a red light): run it on from the frozen moment, freeze
    // again; the next spot starts from a fresh freeze.
    if(spot.run&&side.frozen){
      await page.evaluate(run=>debug.freeze({run}),spot.run)
      await page.waitForFunction(()=>!debug.running,null,{timeout:spot.run*1000+60000,polling:100})
      const after=await steady(page,o.hud,8);wait={ok:wait.ok&&after.ok,ms:wait.ms+after.ms}
      side.at=null
    }
    await frame(page)
    const stats=await page.evaluate(()=>({...window.__shot.info,programs:test.renderer.info.programs?.length??null,quality:test.quality.state.level,frozen:debug.frozen,tiles:test.town.tiles.size}))
    const png=join(dir,fileName(tag,spot.name,side.name))
    await page.screenshot({path:png})
    const crop=cropPixels(spot.crop||o.crop,o.size)
    let cropPng=null
    if(crop){cropPng=join(dir,fileName(tag,spot.name,side.name,'-crop'));await page.screenshot({path:cropPng,clip:crop})}
    const row={spot:spot.name,side:side.name,png,crop:cropPng,time,ground:ground==null?null:Math.round(ground*100)/100,built:wait.ok,waitMs:wait.ms,ms:Date.now()-s0,...stats}
    if(!row.built)log(side.name,spot.name,'NOT all tiles steady after the timeout; picture taken anyway')
    log(side.name.padEnd(6),spot.name.padEnd(22),`${row.ms} ms`,`calls ${stats.calls}`,`tris ${stats.triangles}`)
    out.push(row)
  }
  return out
}

// The labelled before|after sheets as JPEG (≤ max px wide, < 5 MB), drawn in a page of the same browser.
export async function sheets(browser,rows,cols,o,tag,dir,head){
  const [w,h]=o.size,layout=gridLayout({rows:rows.length,cols:cols.length,w,h,max:o.max,perSheet:o.rows})
  const page=await browser.newPage(),files=[]
  try{
    for(const [k,sheet] of layout.sheets.entries()){
      const cells=sheet.cells.map(c=>{const r=rows[c.row],file=r[cols[c.col]];return {...c,label:r.label+' · '+cols[c.col],src:file&&existsSync(file)?'data:image/png;base64,'+readFileSync(file).toString('base64'):null}})
      let quality=.88,data
      for(;;){
        data=await page.evaluate(async({sheet,cells,quality,head})=>{
          const cv=document.createElement('canvas');cv.width=sheet.width;cv.height=sheet.height
          const g=cv.getContext('2d');g.fillStyle='#14161a';g.fillRect(0,0,cv.width,cv.height)
          g.fillStyle='#fff';g.font='bold 16px Arial';g.textBaseline='middle';g.fillText(head,8,15)
          for(const c of cells){
            g.fillStyle='#ffd84a';g.font='bold 14px Arial';g.fillText(c.label,c.x+2,c.labelY+13)
            if(!c.src){g.fillStyle='#333';g.fillRect(c.x,c.y,c.w,c.h);continue}
            const im=new Image();im.src=c.src;await im.decode()
            const s=Math.min(c.w/im.width,c.h/im.height),iw=im.width*s,ih=im.height*s
            g.drawImage(im,c.x+(c.w-iw)/2,c.y+(c.h-ih)/2,iw,ih)
          }
          return cv.toDataURL('image/jpeg',quality)
        },{sheet,cells,quality,head})
        if(data.length*.75<4.8e6||quality<.4)break
        quality-=.12
      }
      const file=join(dir,`${tag}-grid${layout.sheets.length>1?'-'+(k+1):''}.jpg`)
      writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));files.push(file)
    }
  }finally{await page.close()}
  return files
}

async function main(){
  const o=parseArgs(process.argv.slice(2))
  if(o.help){console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\n').filter(l=>l.startsWith('//')).slice(0,17).join('\n'));return}
  const file=readSpots(),problems=checkSpots(file)
  if(problems.length)throw Error('dev/spots.json:\n'+problems.join('\n'))
  if(o.list){
    for(const s of file.spots){const {x,z}=targetOf(s);console.log(s.name.padEnd(24),(s.town||'Tallinn').padEnd(8),`${Math.round(x)},${Math.round(z)}`.padEnd(16),s.shows)}
    return
  }
  let spots
  if(o.add!=null){
    if(file.spots.some(s=>s.name===o.add))throw Error('a spot named '+o.add+' exists already (dev/spots.json)')
    const spot=spotFrom(o),next={...file,spots:[...file.spots,spot]},bad=checkSpots(next)
    if(bad.length)throw Error(bad.join('\n'))
    writeFileSync(spotsFile,formatSpots(next))
    log('added',JSON.stringify(spot),'to dev/spots.json')
    if(!o.check)return
    spots=[spot]
  }else if(o.at){
    const [x,z,dist=60,heading=0,pitch=30]=o.at
    spots=[{name:'at',look:[x,z,dist,heading,pitch],shows:'--at'}]
  }else if(o.cam){
    spots=[{name:'cam',cam:o.cam,shows:'--cam'}]
  }else{
    const want=o.spots.includes('all')?file.spots.map(s=>s.name):o.spots
    if(!want.length)throw Error('--spots a,b,c (or all); --list shows them')
    spots=want.map(n=>file.spots.find(s=>s.name===n)||(()=>{throw Error('no spot '+n+'; --list shows them')})())
  }
  if(!o.after&&!o.before)throw Error('--after URL (your DEBUG=1 server) and/or --before baseline|URL')
  let before=o.before,baseSha=null
  if(before==='baseline'){
    const {ensure}=await import('./baseline.mjs')
    const b=await ensure({});before=b.url;baseSha=b.sha
  }
  const tag=o.name||new Date().toISOString().slice(0,16).replace(/[-:T]/g,''),dir=resolve(o.out)
  mkdirSync(dir,{recursive:true})
  const {browser,renderer,gpu}=await launch({soft:!!o.swiftshader,webgpu:[o.renderer,o.rendererBefore].some(r=>r==='webgpu'||r==='own')})
  try{
    const sides=[before&&{name:'before',url:before},o.after&&{name:'after',url:o.after}].filter(Boolean)
    // Both servers at once, each in its own page.
    const results=await Promise.all(sides.map(async side=>{
      const opened=await open(browser,side.url,side.name==='before'?{...o,renderer:o.rendererBefore}:o,side.name)
      Object.assign(side,opened)
      const rows=await shoot(side,spots,o,tag,dir)
      await side.page.close()
      return rows
    }))
    const rows=spots.flatMap(spot=>{
      const by=Object.fromEntries(sides.map((s,k)=>[s.name,results[k].find(r=>r.spot===spot.name)]))
      const main={label:spot.name+(spot.shows?' — '+spot.shows:''),...Object.fromEntries(sides.map(s=>[s.name,by[s.name]?.png]))}
      const crop=sides.some(s=>by[s.name]?.crop)?[{label:spot.name+' (crop)',...Object.fromEntries(sides.map(s=>[s.name,by[s.name]?.crop]))}]:[]
      return [main,...crop]
    })
    const head=`${tag} · ${o.time} ${o.season} ${o.weather} · ${sides.map(s=>s.name+(s.frozen?' frozen':' NOT frozen')).join(', ')} · ${gpu?'GPU':'SwiftShader'} · ${sides.map(s=>s.name+' '+s.url).join(' | ')}${baseSha?' ('+baseSha.slice(0,8)+')':''}`
    const grids=await sheets(browser,rows,sides.map(s=>s.name),o,tag,dir,head)
    const report={tag,time:o.time,season:o.season,weather:o.weather,frozen:Object.fromEntries(sides.map(s=>[s.name,s.frozen])),size:o.size,renderer,gpu,
      servers:Object.fromEntries(sides.map(s=>[s.name,{url:s.url,renderer:s.info?.renderer,errors:s.errors,console:[...s.logs||[]].map(([text,times])=>({times,text}))}])),baselineSha:baseSha,
      spots:spots.map(s=>({name:s.name,shows:s.shows,look:s.look,cam:s.cam})),shots:results.flat(),grids,seconds:+((Date.now()-t0)/1000).toFixed(1)}
    // A spot added with --check keeps the ground height it was shot at, so its pose is final from then on.
    if(o.add!=null&&spots[0].look){
      const g=results.flat().find(r=>r.ground!=null)?.ground
      if(g!=null){const f=readSpots();const s=f.spots.find(s=>s.name===o.add);if(s&&s.ground==null){s.ground=g;writeFileSync(spotsFile,formatSpots(f));log('saved ground',g,'for',o.add)}}
    }
    const json=join(dir,tag+'-shots.json')
    writeFileSync(json,JSON.stringify(report,null,1))
    for(const g of grids)log('grid',g,(statSync(g).size/1e6).toFixed(2)+' MB')
    log('stats',json)
    log('done in',secs())
  }finally{await browser.close()}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
  main().catch(e=>{console.error('[shots]',e.message);process.exitCode=1})
