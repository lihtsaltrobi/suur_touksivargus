// A browser that stays open on your server, so a question to the game takes seconds: the city is loaded once, then each
// command goes to the same page (docs/screenshots.md). One browser a worktree, headless, muted, on the real graphics
// card; it draws only while a command runs, and closes itself after 20 minutes without one.
//   node dev/live.mjs open --url http://127.0.0.1:8252 [--before baseline|URL] [--time 13:00] [--season summer]
//        [--weather clear] [--size 960x600] [--hud] [--no-freeze] [--renderer webgpu|webgl,webgpu] [--idle 20]
//   node dev/live.mjs shot [name] [--spots a,b | --at x,z[,dist,heading,pitch] | --cam x,y,z,yaw,pitch] [--time] [--crop]
//        a picture of that place, or of what is on the screen now; with --before a before|after sheet too
//   node dev/live.mjs go --spots a | --at … | --cam … | --player x,z[,heading]      move there and wait until it is built
//   node dev/live.mjs eval "debug.fly.x" | eval --file code.js [--side before]      page code; prints the value as JSON
//   node dev/live.mjs drive [name] --path "x,z x,z …" [--speed 14] [--every 0.5] [--eye 3]
//        the camera drives the path in real time, traffic running, a picture every so many seconds, one sheet
//   node dev/live.mjs reload        the page again after a code change (restart the server yourself if its code changed)
//   node dev/live.mjs status | close
// Pictures go to .debug/shots, the log to .debug/live.log. --timeout seconds (180) bounds any command.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {Script} from 'node:vm'
import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,unlinkSync,renameSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseLive,pathLength,wrap} from './live-rules.mjs'
import {launch,open,shoot,sheets,frame,readSpots} from './shots.mjs'

const script=fileURLToPath(import.meta.url),root=dirname(dirname(script)),stateFile=join(root,'.debug','live.json'),logFile=join(root,'.debug','live.log')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const readState=()=>{try{return JSON.parse(readFileSync(stateFile,'utf8'))}catch{return null}}
const saveState=s=>{writeFileSync(stateFile+'.new',JSON.stringify(s));renameSync(stateFile+'.new',stateFile)}
const dropState=token=>{if(readState()?.token===token)try{unlinkSync(stateFile)}catch{}}

// --- the client: one command, one answer ---------------------------------------------------------------------------
async function ask(state,argv,seconds){
  const r=await fetch(`http://127.0.0.1:${state.port}/`,{method:'POST',headers:{'x-live':state.token},body:JSON.stringify(argv),signal:AbortSignal.timeout((seconds+15)*1000)})
  return r.json()
}
async function current(){
  const s=readState();if(!s?.port)return null
  try{return (await ask(s,['status'],10)).ok?s:null}catch{return null}
}
async function client(argv){
  const o=parseLive(argv),t0=Date.now()
  let state=await current()
  if(o.cmd==='open'){
    if(state){console.log(`already open on ${state.url} (pid ${state.pid}); "close" it first for another server or other settings`);return}
    mkdirSync(dirname(stateFile),{recursive:true});try{unlinkSync(stateFile)}catch{}
    const out=openSync(logFile,'w'),token=randomBytes(16).toString('hex')
    const child=spawn(process.execPath,[script,'serve',...argv.slice(1)],{cwd:root,env:{...process.env,LIVE_TOKEN:token},detached:true,windowsHide:true,stdio:['ignore',out,out]})
    let gone=false;child.on('exit',()=>gone=true);child.unref();closeSync(out)
    while(!(state=readState())?.port){
      if(gone)throw Error('the browser did not open:\n'+readFileSync(logFile,'utf8').split('\n').slice(-12).join('\n'))
      await sleep(150)
    }
    console.log(`open on ${state.url} in ${((Date.now()-t0)/1000).toFixed(1)}s (pid ${state.pid}), ${state.renderer}`);return
  }
  if(!state)throw Error('no open browser in this worktree: node dev/live.mjs open --url http://127.0.0.1:PORT')
  // A file is read here, relative to the caller's folder.
  if(o.file)argv=['eval',readFileSync(o.file,'utf8'),...o.side?['--side',o.side]:[],'--timeout',String(o.timeout)]
  const a=await ask(state,argv,o.timeout)
  if(!a.ok)throw Error(a.error)
  if(a.lines?.length)console.log(a.lines.join('\n'))
  if('value' in a)console.log(typeof a.value==='string'?a.value:JSON.stringify(a.value,null,1))
  for(const e of a.pageErrors||[])console.error('[page error]',e)
  console.error(`[live] ${((Date.now()-t0)/1000).toFixed(1)}s`)
}

// --- the browser's own process ---------------------------------------------------------------------------------------
// Frames are held back while no command runs: an open city would otherwise draw all the time beside the other agents.
const gate=()=>{
  const raf=window.requestAnimationFrame.bind(window);let held=[],shut=false
  window.requestAnimationFrame=f=>shut?(held.push(f),0):raf(f)
  window.__hold=on=>{shut=on;if(!on){const h=held;held=[];for(const f of h)raf(f)}}
}
const settle=(page,timeout)=>page.evaluate(async timeout=>{
  const t0=performance.now();let same=0
  while(performance.now()-t0<timeout){
    await new Promise(f=>requestAnimationFrame(f))
    if(window.__cut?.active())window.__cut.stop('shots')
    same=debug.ready()&&!debug.landing?same+1:0
    if(same>=15)return true
  }
  return false
},timeout)

// What an unfinished place still waits for: usually a map layer from an outside service (loading-rules.js).
const missing=async page=>'NOT all built'+await page.evaluate(async()=>{
  const {progress}=await import('./loading-rules.js'),{waiting}=progress(test.town.tiles.values())
  return waiting.length?', no data yet: '+[...waiting].join(', '):''
}).catch(()=>'')

async function serve(argv){
  const o={...parseLive(argv),init:gate},token=process.env.LIVE_TOKEN||randomBytes(16).toString('hex'),dir=resolve(root,o.out)
  mkdirSync(dir,{recursive:true})
  let before=o.before
  if(before==='baseline'){const {ensure}=await import('./baseline.mjs');before=(await ensure({})).url}
  const {browser,renderer,gpu}=await launch({soft:!!o.swiftshader,webgpu:[o.renderer,o.rendererBefore].includes('webgpu')})
  const sides=[before&&{name:'before',url:before},{name:'after',url:o.url}].filter(Boolean)
  const join1=async side=>{const old=side.page;Object.assign(side,await open(browser,side.url,side.name==='before'?{...o,renderer:o.rendererBefore}:o,side.name));await side.page.evaluate(()=>window.__hold(true));await old?.close()} // held at once: the other page may still be loading
  const hold=on=>Promise.all(sides.map(s=>s.page.evaluate(on=>window.__hold(on),on).catch(()=>{})))
  let quitting=false
  const quit=async code=>{if(quitting)return;quitting=true;dropState(token);await browser.close().catch(()=>{});process.exit(code)}
  try{await Promise.all(sides.map(join1))}catch(e){console.error(e.message);return quit(1)}
  browser.on('disconnected',()=>quit(1))
  await hold(true)

  const placeSpots=(p)=>{
    if(p.at){const [x,z,dist=60,heading=0,pitch=30]=p.at;return [{name:'at',look:[x,z,dist,heading,pitch]}]}
    if(p.cam)return [{name:'cam',cam:p.cam}]
    const all=readSpots().spots
    return p.spots.map(n=>all.find(s=>s.name===n)||(()=>{throw Error('no spot '+n+'; node dev/shots.mjs --list shows them')})())
  }
  const stand=async(p,ms)=>Promise.all(sides.map(async s=>{
    await s.page.evaluate(([x,z,a])=>{if(debug.fly.on)debug.flyMode(false);debug.teleport(x,z,a==null?undefined:a*Math.PI/180)},p.player)
    if(!await settle(s.page,ms*.6))throw Error(s.name+': '+await missing(s.page))
  }))
  const stamp=()=>new Date().toISOString().slice(11,19).replace(/:/g,'')
  const run={
    // B1675: with the console's warnings and errors so far (WebGPU says only there what it refuses).
    status:async()=>({lines:sides.flatMap(s=>[`${s.name}: ${s.url}, ${s.info?.renderer}, ${s.at?'frozen at '+s.at:'not frozen at a set moment'}`,...[...s.logs].map(([t,n])=>`  console ×${n}: ${t.slice(0,700)}`),...s.errors.map(e=>'  page error: '+e)])}),
    reload:async()=>{await Promise.all(sides.map(join1));return {lines:['loaded again']}},
    eval:async p=>{
      const side=sides.find(s=>s.name===(p.side||'after'));if(!side)throw Error('no '+p.side+' page is open')
      const parses=src=>{try{new Script(src);return true}catch{return false}}
      return {value:await side.page.evaluate(wrap(p.word,parses))??null}
    },
    go:async(p,ms)=>{
      if(p.player){await stand(p,ms);return {lines:['standing at '+p.player.join()]}}
      const rows=(await Promise.all(sides.map(s=>shoot(s,placeSpots(p).slice(0,1),p,'go',dir)))).flat()
      return {lines:await Promise.all(rows.map(async(r,i)=>`${r.side}: ${r.built?'built':await missing(sides[i].page)}, ground ${r.ground}`))}
    },
    shot:async(p,ms)=>{
      const tag=p.word||'live-'+stamp(),lines=[];let rows
      if(p.player)await stand(p,ms)
      if(p.place&&!p.player){
        const spots=placeSpots(p),got=await Promise.all(sides.map(s=>shoot(s,spots,p,tag,dir)))
        for(const [i,s] of sides.entries())for(const r of got[i])lines.push((r.crop||r.png)+(r.built?'':'  '+await missing(s.page)))
        rows=spots.flatMap(spot=>['png',...got[0].some(r=>r.crop)?['crop']:[]].map(k=>({label:spot.name+(k==='crop'?' (crop)':''),...Object.fromEntries(sides.map((s,i)=>[s.name,got[i].find(r=>r.spot===spot.name)?.[k]]))})))
      }else{
        const row={label:tag}
        await Promise.all(sides.map(async s=>{
          const built=await settle(s.page,ms/4);await frame(s.page)
          row[s.name]=join(dir,`${tag}-${s.name}.png`);await s.page.screenshot({path:row[s.name]})
          lines.push(row[s.name]+(built?'':'  '+await missing(s.page)))
        }))
        rows=[row]
      }
      if(sides.length>1)lines.push(...await sheets(browser,rows,sides.map(s=>s.name),p,tag,dir,tag+' · '+sides.map(s=>s.url).join(' | ')))
      return {lines}
    },
    // In real time, so what appears late or flickers shows as it does for a player; both pages one after the other.
    drive:async(p,ms)=>{
      const tag=p.word||'drive-'+stamp(),length=pathLength(p.path),seconds=length/p.speed,got={},notes=[]
      if(seconds*sides.length*1000>ms*.45)throw Error(`the drive takes ${Math.round(seconds*sides.length)} s: a shorter path, a higher --speed or --timeout`)
      for(const s of sides){
        // A frozen world holds its picture while a tile is being built (dev/debug.js): it would hide what appears late.
        if(s.frozen){await s.page.evaluate(()=>debug.freeze(false));s.at=null}
        await s.page.evaluate(({path,eye})=>{
          const seg=[];let L=0
          for(let i=1;i<path.length;i++){const [a,b]=path[i-1],[c,d]=path[i],l=Math.hypot(c-a,d-b);if(l){seg.push({a,b,c,d,l,s:L});L+=l}}
          let y=null
          const at=m=>{const g=seg.find(g=>m<=g.s+g.l)||seg.at(-1),k=Math.min(1,(m-g.s)/g.l),x=g.a+(g.c-g.a)*k,z=g.b+(g.d-g.b)*k
            y=test.town.current(x,z)?.height(x,z)??y??0
            return {x,y:y+eye,z,yaw:Math.atan2(-(g.c-g.a),-(g.d-g.b)),pitch:.05}}
          window.__way={at,L,m:0};debug.flyMode(true,at(0))
        },{path:p.path,eye:p.eye})
        if(!await settle(s.page,ms/4))notes.push(`${s.name} at the start: ${await missing(s.page)}`)
        await s.page.evaluate(speed=>{
          const w=window.__way,t0=performance.now()
          debug.flyMode(true,w.at(0))
          const step=()=>{w.m=Math.min(w.L,(performance.now()-t0)/1000*speed);Object.assign(debug.fly,w.at(w.m));if(w.m<w.L)requestAnimationFrame(step)}
          requestAnimationFrame(step)
        },p.speed)
        const start=Date.now(),list=got[s.name]=[]
        for(let k=0;;k++){
          await sleep(Math.max(0,start+k*p.every*1000-Date.now()))
          const file=join(dir,`${tag}-${s.name}-${String(k).padStart(3,'0')}.png`)
          await s.page.screenshot({path:file})
          // Read after the picture: a busy page takes it late, further on.
          const m=await s.page.evaluate(()=>window.__way.m);list.push({m,file})
          if(m>=length-.01)break
        }
      }
      const n=Math.max(...sides.map(s=>got[s.name].length)),rows=[],one=sides.length===1,cols=one?['1','2','3']:sides.map(s=>s.name)
      if(one)for(let k=0;k<n;k+=3)rows.push({label:got.after.slice(k,k+3).map(q=>Math.round(q.m)).join(' | ')+' m',...Object.fromEntries(cols.map((c,i)=>[c,got.after[k+i]?.file]))})
      // The two drives' pictures side by side by the place, not by their number: a slower page has fewer.
      else for(const a of got.after){const b=got.before.reduce((x,y)=>Math.abs(y.m-a.m)<Math.abs(x.m-a.m)?y:x);rows.push({label:`${Math.round(b.m)} | ${Math.round(a.m)} m`,before:b.file,after:a.file})}
      const files=await sheets(browser,rows,cols,{...p,rows:p.given.includes('rows')?p.rows:8},tag,dir,`${tag} · ${p.speed} m/s, ${Math.round(length)} m`)
      return {lines:[`${n} pictures, ${Math.round(length)} m at ${p.speed} m/s`,...notes,...files]}
    },
  }
  let last=Date.now(),queue=Promise.resolve()
  const answer=async list=>{
    const p=parseLive(list);p.size=o.size;p.hud=o.hud // the page's own, set when it was opened
    for(const k of ['time','season','weather'])if(!p.given.includes(k))p[k]=o[k]
    if(p.given.includes('season')&&p.season!==o.season)throw Error('the season is chosen at open')
    if(p.cmd==='close'){setTimeout(()=>quit(0),50);return {lines:['closed']}}
    if(!run[p.cmd])throw Error('not a command for an open browser: '+p.cmd)
    if(p.cmd==='status')return run.status()
    const errors=sides.map(s=>s.errors.length);let timer
    await hold(false)
    try{
      const ms=p.timeout*1000
      const out=await Promise.race([run[p.cmd](p,ms),new Promise((_,no)=>timer=setTimeout(()=>no(Error(`${p.cmd} was not ready in ${p.timeout} s; "reload" if the page hangs`)),ms))])
      return {...out,pageErrors:sides.flatMap((s,i)=>s.errors.slice(p.cmd==='reload'?0:errors[i])).slice(0,5)}
    }finally{clearTimeout(timer);await hold(true)}
  }
  const server=createServer((req,res)=>{
    // Only this machine and only who has read the state file: eval runs any code in the page.
    if(req.method!=='POST'||req.headers['x-live']!==token){res.writeHead(403).end();return}
    let body='';req.on('data',d=>body+=d).on('end',()=>{
      queue=queue.then(async()=>{
        last=Date.now();let out
        try{out={ok:true,...await answer(JSON.parse(body))}}catch(e){out={ok:false,error:String(e.message).slice(0,2000)}}
        last=Date.now();res.end(JSON.stringify(out))
      })
    })
  })
  server.listen(0,'127.0.0.1',()=>saveState({pid:process.pid,port:server.address().port,token,url:o.url,before:before||null,renderer:(gpu?'GPU: ':'SOFTWARE: ')+renderer}))
  setInterval(()=>{if(Date.now()-last>o.idle*60000){console.log('closed after',o.idle,'idle minutes');quit(0)}},15000)
}

const argv=process.argv.slice(2)
if(!argv.length||argv[0]==='help'||argv.includes('--help'))console.log(readFileSync(script,'utf8').split('\n').filter(l=>l.startsWith('//')).slice(0,17).join('\n'))
else (argv[0]==='serve'?serve:client)(argv).catch(e=>{console.error('[live]',e.message);process.exit(1)})
