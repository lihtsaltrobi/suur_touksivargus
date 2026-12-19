// The shared "before" server for screenshots (docs/screenshots.md): ONE git worktree on origin/main and ONE DEBUG=1
// server for every agent, instead of a worktree and a server each.
//   node dev/baseline.mjs ensure [--offline]   reuse it when it runs today's origin/main, else update and restart it
//   node dev/baseline.mjs stop                 stop it (only the process recorded in its own pidfile, verified)
//   node dev/baseline.mjs status
// BASELINE_DIR (default <main checkout>/../stv-wt/_baseline) and BASELINE_PORT (8260) move it.
// It only ever stops the pid it recorded itself, and only after checking that pid's command line is node running
// <BASELINE_DIR>/server.mjs; anything else on the port is reported, never touched.
import {execFileSync,spawn} from 'node:child_process'
import {existsSync,mkdirSync,openSync,closeSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {isBaselineServer,plan,staleLock} from './baseline-rules.mjs'

const here=dirname(fileURLToPath(import.meta.url)),repo=resolve(here,'..')
const git=(args,cwd=repo,timeout=120000)=>execFileSync('git',['-c','safe.directory=*',...args],{cwd,encoding:'utf8',timeout,stdio:['ignore','pipe','pipe']}).trim()
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const say=(...a)=>console.log('[baseline]',...a)

export function paths(){
  const common=git(['rev-parse','--path-format=absolute','--git-common-dir'])
  const main=dirname(common)
  const dir=resolve(process.env.BASELINE_DIR||join(dirname(main),'stv-wt','_baseline'))
  const state=join(common,'stv-baseline')
  return {dir,state,pidfile:join(state,'server.json'),lock:join(state,'lock'),log:join(state,'server.log'),port:+(process.env.BASELINE_PORT||8260)}
}
const read=f=>{try{return JSON.parse(readFileSync(f,'utf8'))}catch{return null}}
function running(pid){try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}
// The command line of a process, or '' when it is gone.
export function commandLine(pid){
  if(!Number.isInteger(pid)||pid<=0)return ''
  try{
    if(process.platform==='win32')return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
      `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`],{encoding:'utf8',timeout:20000,windowsHide:true,stdio:['ignore','pipe','ignore']}).trim()
    return readFileSync(`/proc/${pid}/cmdline`,'utf8').replace(/\0/g,' ').trim()
  }catch{return ''}
}
const ours=(pid,dir)=>running(pid)&&isBaselineServer(commandLine(pid),dir)
async function health(port){
  try{const r=await fetch(`http://127.0.0.1:${port}/healthz`,{signal:AbortSignal.timeout(2500)});return r.ok?(await r.text()).trim():null}catch{return null}
}

async function lock(p){
  mkdirSync(p.state,{recursive:true})
  const until=Date.now()+5*60*1000
  for(;;){
    try{const fd=openSync(p.lock,'wx');writeFileSync(fd,JSON.stringify({pid:process.pid,at:Date.now()}));closeSync(fd);return ()=>{try{unlinkSync(p.lock)}catch{}}}
    catch(e){if(e.code!=='EEXIST')throw e}
    const held=read(p.lock)
    if(staleLock(held,Date.now(),held&&running(held.pid))){say('removing a stale lock',JSON.stringify(held));try{unlinkSync(p.lock)}catch{};continue}
    if(Date.now()>until)throw Error('baseline lock held by pid '+held?.pid+' for too long: '+p.lock)
    await sleep(700)
  }
}

async function stopRecorded(p){
  const s=read(p.pidfile)
  if(!s){say('no pidfile; nothing of ours to stop');return false}
  if(!running(s.pid)){say('recorded pid',s.pid,'is gone');try{unlinkSync(p.pidfile)}catch{};return false}
  const cmd=commandLine(s.pid)
  if(!isBaselineServer(cmd,p.dir)){say('pid',s.pid,'is not the baseline server any more, left alone:',cmd||'(no command line)');try{unlinkSync(p.pidfile)}catch{};return false}
  process.kill(s.pid)
  for(let i=0;i<50&&running(s.pid);i++)await sleep(200)
  if(running(s.pid))throw Error('baseline server pid '+s.pid+' did not stop')
  try{unlinkSync(p.pidfile)}catch{}
  say('stopped pid',s.pid,'(was',s.sha?.slice(0,8)+')')
  return true
}

function worktree(p,sha){
  const listed=git(['worktree','list','--porcelain']).split('\n').filter(l=>l.startsWith('worktree ')).map(l=>resolve(l.slice(9)))
  const registered=listed.some(d=>d.toLowerCase()===p.dir.toLowerCase())
  if(!registered){
    if(existsSync(p.dir))throw Error(p.dir+' exists but is not a registered worktree; move it away by hand')
    git(['worktree','prune'])
    git(['worktree','add','--detach',p.dir,sha])
    say('worktree added',p.dir)
    return
  }
  if(!existsSync(join(p.dir,'server.mjs')))throw Error(p.dir+' is registered but has no server.mjs; check it by hand')
  // A dedicated worktree: a hard reset there is fine (it never holds anyone's work).
  if(git(['rev-parse','HEAD'],p.dir)!==sha){git(['reset','--hard','--quiet',sha],p.dir);say('worktree moved to',sha.slice(0,8))}
}

function start(p,sha,offline){
  const env={...process.env,DEBUG:'1',PORT:String(p.port)}
  for(const k of ['REVISION','GRAFFITI_DB','APARTMENT_DB','HOST'])delete env[k]
  env.HOST='127.0.0.1'
  if(offline)env.OFFLINE='1';else delete env.OFFLINE
  const out=openSync(p.log,'a'),script=join(p.dir,'server.mjs').replace(/\\/g,'/')
  const child=spawn(process.execPath,[script],{cwd:p.dir,env,detached:true,windowsHide:true,stdio:['ignore',out,out]})
  child.unref();closeSync(out)
  writeFileSync(p.pidfile,JSON.stringify({pid:child.pid,sha,port:p.port,offline:!!offline,script,started:new Date().toISOString()},null,1))
  return child.pid
}

// Ensure the baseline runs origin/main. Returns {url,sha,reused}.
export async function ensure({offline=false,fetch:doFetch=true}={}){
  const p=paths()
  if(doFetch)try{git(['fetch','--quiet','origin','main'])}catch(e){say('fetch failed, using the local origin/main:',e.message.split('\n')[0])}
  const sha=git(['rev-parse','origin/main']),url=`http://127.0.0.1:${p.port}`
  const check=async()=>{const s=read(p.pidfile),h=await health(p.port);return {s,checks:{alive:!!s&&ours(s.pid,p.dir),healthy:h!=null,portBusy:h!=null}}}
  let {s,checks}=await check()
  if(plan(s,{sha,offline},checks)==='reuse'){say('reusing',url,'at',sha.slice(0,8));return {url,sha,reused:true}}
  const unlock=await lock(p)
  try{
    ;({s,checks}=await check()) // another agent may have done it while we waited
    const what=plan(s,{sha,offline},checks)
    if(what==='reuse'){say('reusing',url,'at',sha.slice(0,8));return {url,sha,reused:true}}
    if(what==='blocked')throw Error(`port ${p.port} answers but is not the recorded baseline server; stop it yourself or set BASELINE_PORT`)
    if(what==='restart')await stopRecorded(p)
    for(let i=0;i<25&&await health(p.port)!=null;i++)await sleep(200)
    if(await health(p.port)!=null)throw Error(`port ${p.port} is still taken`)
    worktree(p,sha)
    const pid=start(p,sha,offline)
    say('starting pid',pid,'at',sha.slice(0,8),offline?'(OFFLINE)':'','log',p.log)
    const t0=Date.now()
    while(await health(p.port)==null){
      if(!running(pid))throw Error('baseline server exited; see '+p.log)
      if(Date.now()-t0>120000)throw Error('baseline server not healthy after 120 s; see '+p.log)
      await sleep(300)
    }
    say('healthy in',((Date.now()-t0)/1000).toFixed(1),'s:',url)
    return {url,sha,reused:false}
  }finally{unlock()}
}
export async function stop(){
  const p=paths(),unlock=await lock(p)
  try{return await stopRecorded(p)}finally{unlock()}
}
export async function status(){
  const p=paths(),s=read(p.pidfile),h=await health(p.port)
  return {...p,recorded:s,alive:!!s&&ours(s.pid,p.dir),healthz:h,origin:(()=>{try{return git(['rev-parse','origin/main'])}catch{return null}})()}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [cmd]=process.argv.slice(2),offline=process.argv.includes('--offline')
  try{
    if(cmd==='ensure')await ensure({offline})
    else if(cmd==='stop')await stop()
    else if(cmd==='status')console.log(JSON.stringify(await status(),null,1))
    else{console.log('node dev/baseline.mjs ensure [--offline] | stop | status');process.exitCode=2}
  }catch(e){console.error('[baseline]',e.message);process.exitCode=1}
}
