// B1984: from opening the page to a playable picture, and the 20 s after it: what each second waits for. It opens the game as
// a player does who picks a place on the welcome screen and joins at once, in a browser of its own for each run: first cold
// (no files kept, no shader kept, the driver's cache in an empty folder), then once more in the same browser (warm).
//   node dev/first-load.mjs                              three places, one run each
//   … --places vanalinn,tartu,office  --runs 5          ids of public/start-rules.js; office is the ordinary start
//   … --root A,B                                        two copies of the game, turn about, for before and after
//   … --think 3000                                      ms spent at the welcome screen (0)
//   … --shots dir                                       the first picture the player sees and the ones 1, 3 and 20 s later
//   … --trace                                         with --json: each call that held the page and each program, by name
//   … --slow market.glb=6000                          that file comes so many ms late
//   … --graphics low                                the player's graphics setting
//   … --play "code"                                 run in the page a second after the screen has gone
//   … --online                                          the servers may ask the web (they are offline)
//   … --json file                                       the results as data
// The numbers are this machine's: compare two copies, do not read them as a player's seconds.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {playwright,gpuArgs} from './shots.mjs'
import {phases,frames,table} from './first-load-rules.mjs'

const argv=process.argv.slice(2),opt=(name,d)=>{const i=argv.indexOf('--'+name);return i<0?d:argv[i+1]},has=name=>argv.includes('--'+name)
const here=dirname(fileURLToPath(import.meta.url)),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const roots=opt('root',join(here,'..')).split(',').map(p=>resolve(p)),spots=opt('places','vanalinn,office,tartu').split(','),runs=+opt('runs',1),think=+opt('think',0),shots=opt('shots')

async function serve(root){
  const child=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:['ignore','pipe','pipe'],env:{...process.env,DEBUG:'',OFFLINE:has('online')?'':'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',PORT:'0',HOST:'127.0.0.1'}})
  child.stderr.resume()
  const port=await new Promise((ok,bad)=>{child.stdout.on('data',d=>{const m=String(d).match(/localhost:(\d+)/);if(m)ok(m[1])});child.once('exit',c=>bad(Error('the server ended with '+c)))})
  child.removeAllListeners('exit')
  return {url:'http://127.0.0.1:'+port,async stop(){if(child.exitCode===null){child.kill();await Promise.race([once(child,'exit'),sleep(4000)])}}}
}

// In the page, before anything of the game: a clock on every frame, on the loading screen and on what is asked of the driver.
function probe({grab,trace}){
  const L=window.__load={gaps:[],frames:0,gl:{link:0,ask:0,upload:0,other:0},links:[],form:0,join:0,shown:0,lift:0,trace:[],tiles:{},online:0,heap:0,heapAtLift:0,shots:{},held:0}
  performance.setResourceTimingBufferSize(9999)
  const P=WebGL2RenderingContext.prototype
  const time=(kind,...names)=>{for(const k of names){const f=P[k];P[k]=function(...a){const t=performance.now(),r=f.apply(this,a);L.gl[kind]+=performance.now()-t;return r}}}
  const link=P.linkProgram;P.linkProgram=function(q){L.links.push(performance.now());return link.call(this,q)}
  // --trace: every call that held the page for over 10 ms, and which program each link was for and who asked.
  if(trace){
    const names=new WeakMap(),of=q=>names.get(q)||'?',who=()=>new Error().stack.split('\n').slice(3).map(l=>l.trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\//,'').replace(/\(|\)/g,'')).filter(l=>!/three\.(core|module)/.test(l)).slice(0,5).join(' < ')
    const src=P.shaderSource;P.shaderSource=function(o,text){names.set(o,(text.match(/#define SHADER_NAME (\S+)/)||[])[1]+(text.match(/#define SHADER_TYPE (\S+)/)?.[1]||'')+' '+text.length);return src.call(this,o,text)}
    const att=P.attachShader;P.attachShader=function(q,o){names.set(q,((names.get(q)||'')+' '+(names.get(o)||'')).trim());return att.call(this,q,o)}
    const l0=P.linkProgram;P.linkProgram=function(q){L.trace.push([performance.now(),'link',0,of(q),who()]);return l0.call(this,q)}
    // --draws: after each draw the page waits for the card, so the time is that draw's own (the whole takes longer).
    if(trace==='draws'){
      let program=null,target=null;const use=P.useProgram,bind=P.bindFramebuffer,sync=gl=>{const e=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();const px=new Uint8Array(4);gl.clientWaitSync(e,gl.SYNC_FLUSH_COMMANDS_BIT,0);gl.getError();gl.deleteSync(e)}
      P.useProgram=function(q){program=q;return use.call(this,q)};P.bindFramebuffer=function(a,b){target=b;return bind.call(this,a,b)}
      for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=P[k];P[k]=function(...a){if(!L.shown||L.lift)return f.apply(this,a);sync(this);const t=performance.now();f.apply(this,a);sync(this);const ms=performance.now()-t;L.draws??=[];L.draws.push([t,k,ms,of(program),a[1]||a[2]])}}
    }
    for(const k of Object.getOwnPropertyNames(P)){if(k==='linkProgram'||k==='shaderSource'||k==='attachShader')continue;const d=Object.getOwnPropertyDescriptor(P,k);if(typeof d.value!=='function')continue;const f=d.value;P[k]=function(...a){const t=performance.now(),r=f.apply(this,a),ms=performance.now()-t;if(ms>10)L.trace.push([t,k,ms,a[0] instanceof WebGLProgram?of(a[0]):'',who()]);return r}}
  }
  time('link','compileShader','shaderSource');time('ask','getProgramParameter','getActiveUniform','getUniformLocation','getActiveAttrib','getProgramInfoLog','getShaderInfoLog','getShaderParameter');time('upload','texImage2D','texSubImage2D','bufferData','bufferSubData','texImage3D','texSubImage3D','compressedTexSubImage2D','generateMipmap','readPixels','getBufferSubData','clientWaitSync','getSyncParameter')
  const canvas=()=>document.querySelector('#game'),keep=name=>{if(!grab||L.shots[name])return;const c=document.createElement('canvas'),g=canvas();c.width=960;c.height=Math.round(960*g.height/g.width);c.getContext('2d').drawImage(g,0,0,c.width,c.height);L.shots[name]=c.toDataURL('image/jpeg',.9)}
  // The screen goes in the game's own frame: right after it the picture just drawn is still on the canvas.
  const watch=new MutationObserver(()=>{const el=document.querySelector('#loading');if(!el)return;if(!el.hidden&&!L.shown)L.shown=performance.now();if(el.hidden&&L.shown&&!L.lift){L.lift=performance.now();L.heapAtLift=performance.memory?.usedJSHeapSize||0;L.heldAtLift=window.test?.patient?.held||0;L.linksAtLift=L.links.length;keep('lift')}})
  addEventListener('DOMContentLoaded',()=>watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']}))
  let last=0
  const tick=()=>{
    requestAnimationFrame(tick);const now=performance.now(),T=window.test
    if(last&&now-last>34)L.gaps.push([last,now-last]);last=now;L.frames++
    if(L.lift&&now<L.lift+20000)L.after=(L.after||0)+1
    L.heap=Math.max(L.heap,performance.memory?.usedJSHeapSize||0)
    if(!L.form&&document.querySelector('#join button[type=submit]')?.offsetParent)L.form=now
    if(!T?.town)return
    L.online||=T.w.net.online&&now
    if(L.join&&T.w.p)for(const [k,t] of T.town.tiles)if(Math.abs(t.x/300-Math.round(T.w.p.x/300))<=1&&Math.abs(t.z/300-Math.round(T.w.p.z/300))<=1){
      const q=L.tiles[k]??={seen:now,core:0,all:0,built:0}
      if(!q.core&&['tile','terrain','oldtown'].every(l=>!t.layers.includes(l)||t.arrived.has(l)))q.core=now
      if(!q.all&&t.layers.every(l=>t.arrived.has(l)))q.all=now
      if(t.built&&!t.dirty){q.built||=t.built;q.last=t.built;q.ms=t.buildMs}
    }
  }
  requestAnimationFrame(tick)
}

async function open(ctx,url,place,shotName){
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(probe,{grab:!!shotName,trace:has('draws')?'draws':has('trace')})
  await page.addInitScript(([place,graphics])=>{localStorage.setItem('shaderChecks','off');localStorage.setItem('season','winter');if(place!=='office')localStorage.setItem('start',JSON.stringify({id:place}));else localStorage.removeItem('start');if(graphics)localStorage.setItem('graphics',graphics)},[place,opt('graphics')])
  const late=opt('slow')?.split('=');if(late)await page.route('**/'+late[0]+'*',async r=>{await sleep(+late[1]);await r.continue()})
  await page.goto(url+'/?test',{waitUntil:'commit'})
  const info=await ctx.browser().newBrowserCDPSession(),{processInfo}=await info.send('SystemInfo.getProcessInfo');await info.detach()
  // The memory of the page's process (the largest of the browser's pages) and of the graphics process, ten times a second.
  const ids=kind=>processInfo.filter(q=>q.type===kind).map(q=>q.id),pids={page:ids('renderer'),gpu:ids('GPU')},rss={page:0,gpu:0,pageAtLift:0,gpuAtLift:0}
  const read=k=>Math.max(0,...pids[k].map(id=>{try{return +readFileSync('/proc/'+id+'/status','utf8').match(/VmRSS:\s+(\d+)/)[1]/1024}catch{return 0}}))
  const meter=setInterval(()=>{for(const k of ['page','gpu'])rss[k]=Math.max(rss[k],read(k))},100)
  try{
    await page.waitForFunction(()=>window.__load.form,null,{timeout:90000,polling:20})
    if(think)await sleep(think)
    await page.locator('#nickname').fill('Laadija')
    await page.evaluate(()=>{window.__load.join=performance.now();document.querySelector('#join button[type=submit]').click()})
    await page.waitForFunction(()=>window.__load.lift,null,{timeout:90000,polling:50})
    rss.pageAtLift=read('page');rss.gpuAtLift=read('gpu')
    if(opt('play')){await sleep(1000);await page.evaluate(opt('play'))}
    if(shotName){for(const s of [1,3,20]){await page.waitForFunction(s=>performance.now()-window.__load.lift>s*1000,s,{timeout:40000});writeFileSync(shotName+'+'+s+'.jpg',await page.screenshot({type:'jpeg',quality:88}))}}
    else await sleep(20500)
    const L=await page.evaluate(()=>({...window.__load,late:(window.test.patient?.held||0)-window.__load.heldAtLift,log:window.test.loading.log,res:performance.getEntriesByType('resource').map(e=>[new URL(e.name).pathname,Math.round(e.startTime),Math.round(e.responseEnd),e.transferSize]),faults:window.test.faults?.length||0,programs:window.__load.trace.length?window.test.renderer.info.programs.map(q=>[q.id,q.name,q.type,q.usedTimes,q.cacheKey]):undefined}))
    if(shotName)for(const [k,v] of Object.entries(L.shots))writeFileSync(shotName+'+0.jpg',Buffer.from(v.split(',')[1],'base64'))
    delete L.shots
    return {...L,rss,errors}
  }finally{clearInterval(meter);await page.close()}
}

async function main(){
  const {chromium}=await playwright(),rows=[];let card
  if(shots)mkdirSync(shots,{recursive:true})
  const servers=await Promise.all(roots.map(serve))
  try{
    for(let run=1;run<=runs;run++)for(const place of spots)for(let q=0;q<roots.length;q++){
      const r=(q+run)%roots.length,cache=mkdtempSync(join(tmpdir(),'first-load-')) // turn about, so a noisy minute hits both
      const browser=await chromium.launch({headless:true,env:{...process.env,MESA_SHADER_CACHE_DIR:cache},args:[...gpuArgs,'--enable-precise-memory-info','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
      try{
        const ctx=await browser.newContext({viewport:{width:1280,height:720}})
        card??=await (async()=>{const p=await ctx.newPage(),v=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),d=g?.getExtension('WEBGL_debug_renderer_info');return g?g.getParameter(d?d.UNMASKED_RENDERER_WEBGL:g.RENDERER)+' · KHR_parallel_shader_compile: '+!!g.getExtension('KHR_parallel_shader_compile'):'no WebGL2'});await p.close();console.log(v);return v})()
        for(const cache of ['cold','warm']){
          const name=basename(roots[r]),L=await open(ctx,servers[r].url,place,shots&&join(shots,[name,place,cache,run].join('-')))
          const row={root:name,place,cache,run,...phases(L),...frames(L),...L.rss,heap:Math.round(L.heap/1048576),errors:L.errors.length+L.faults,raw:L};rows.push(row)
          console.log(table([row]))
        }
      }finally{await browser.close();rmSync(cache,{recursive:true,force:true})}
      if(opt('json'))writeFileSync(opt('json'),JSON.stringify({card,rows}))
    }
  }finally{for(const s of servers)await s.stop()}
  console.log('\n'+table(rows,true))
}
await main()
