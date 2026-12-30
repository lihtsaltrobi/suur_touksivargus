// B1979: goes round the game and listens: every town, the named spots, a sample of places of each kind, the days with something
// of their own, the rooms and the starts of the missions, by day and night, in rain and snow. It starts its own server (offline,
// databases in memory) and needs nothing but Playwright (PLAYWRIGHT_PATH or PLAYWRIGHT: a node_modules/playwright folder).
//   node dev/tour.mjs --quick            a minute and a half, before a merge: ten places, and the Christmas market or the summer
//   node dev/tour.mjs --list             the parts, each about a minute
//   node dev/tour.mjs --part linnad-1    one part (or several: --part linnad,aeg)
//   node dev/tour.mjs                    all of them, and a table
//   … --online                        with the web's data too (heights, live streets and houses): slower, and it may be down
//   … --renderer webgpu               the same with WebGPU (B1674), or own, own-gl (docs/own-renderer.md, docs/own-gl.md); CHANNEL=chrome before it: in the installed Chrome
//   … --root <worktree>                  another copy of the game; --json file: the results as data
// It ends with 1 when it heard an error: a page error, a broken part of a tile (public/tile-guard.js), a tile that never
// stood, a hook that threw, a failed request. Warnings are listed only.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {launch} from './shots.mjs'
import {shiftDate} from './clock-shift.mjs'
import {parts,pick,quick,days,judge,tally,failed,summary} from './tour-rules.mjs'

const here=dirname(fileURLToPath(import.meta.url)),argv=process.argv.slice(2)
const opt=name=>{const i=argv.indexOf('--'+name);return i<0?undefined:argv[i+1]}
const root=resolve(opt('root')||join(here,'..')),sleep=ms=>new Promise(r=>setTimeout(r,ms))

async function serve(at){
  const args=[...at?['--import',pathToFileURL(join(here,'clock-shift.mjs')).href]:[],'server.mjs']
  const child=spawn(process.execPath,args,{cwd:root,stdio:['ignore','pipe','pipe'],env:{...process.env,DEBUG:'1',OFFLINE:argv.includes('--online')?'':'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',PORT:'0',HOST:'127.0.0.1',...at?{CLOCK_AT:at}:{}}})
  const heard=[];child.stderr.on('data',d=>heard.push(String(d)))
  const port=await new Promise((ok,bad)=>{
    child.stdout.on('data',d=>{const m=String(d).match(/localhost:(\d+)/);if(m)ok(m[1])})
    child.once('exit',c=>bad(Error('the server ended with '+c+': '+heard.join('').slice(-600))));setTimeout(()=>bad(Error('the server did not start in 60 s')),60000)
  })
  child.stdout.resume()
  return {url:'http://127.0.0.1:'+port,heard,async stop(){child.removeAllListeners('exit');if(child.exitCode===null){child.kill();await Promise.race([once(child,'exit'),sleep(4000)])}}}
}

// A page in the game, with an ear on everything it says. ctx.at: where it is now.
async function join_(browser,server,part,rows){
  const page=await browser.newPage({viewport:{width:480,height:300}}),ctx={at:'algus'}
  const hear=(kind,text,o={})=>{const level=judge({kind,text,...o});if(level)tally(rows,level,(o.path?o.status+' '+o.path.replace(/-?\d+/g,'*'):text),ctx.at)}
  page.on('pageerror',e=>hear('page',e.message+' '+String(e.stack||'').split('\n')[1]?.trim()))
  page.on('console',m=>{const k=m.type();if(k==='error'||k==='warning')hear(k,m.text())})
  page.on('response',r=>{if(r.status()>=400)hear('request','',{status:r.status(),path:new URL(r.url()).pathname})})
  if(part.at)await page.addInitScript(shiftDate,Date.parse(part.at))
  await page.addInitScript(o=>{try{for(const [k,v] of Object.entries(o))if(v)localStorage.setItem(k,v)}catch{}},{season:part.season,'debug-clock':part.clock,'debug-weather':part.weather,...argv.includes('--pieces')?{halves:'on',graphics:'low'}:{},renderer:opt('renderer')})
  await page.goto(server.url+'/?test')
  await page.locator('#nickname').fill('Tuur');await page.keyboard.press('Enter')
  await page.waitForFunction(()=>window.test?.w?.net?.online,null,{timeout:60000})
  if(['own','own-gl'].includes(opt('renderer'))&&!await page.evaluate(()=>!!window.test.renderer.isOwnRenderer))hear('page','our own renderer was asked for and the game is drawn with another')
  // With another renderer than the one asked for (it fell back) the tour would say nothing about it.
  if(opt('renderer')==='webgpu'&&!await page.evaluate(()=>!!window.test.renderer.isWebGPURenderer))hear('page','WebGPU was asked for and the game is drawn with WebGL')
  // No story scene takes the camera on the way, and nobody hurts the traveller.
  await page.evaluate(async()=>{const cut=await import('./cutscene.js');window.__tour={cut,free:true};setInterval(()=>{if(window.__tour.free&&cut.active())cut.stop('tour')},200)})
  return {page,ctx,hear}
}

// There, as by a teleport, until the loading screen lifts: the nine tiles round the place stand and are drawn. Past 12 s the
// place's own tile is enough; one that never comes is an error.
async function visit({page,ctx,hear},stop,most=20000){
  ctx.at=stop.name+' ('+Math.round(stop.x)+','+Math.round(stop.z)+')'
  const r=await page.evaluate(async([x,z,most])=>{
    const {w,town}=window.test,t0=performance.now(),{tileReady}=await import('./loading-rules.js'),frame=()=>new Promise(f=>setTimeout(f,60))
    if(w.game)window.test.exit()
    w.warp(x,z,w.p.a)
    let here,near=[],whole=0
    for(;;){
      await frame();const ms=performance.now()-t0
      here=town.current(x,z);w.p.hp=100
      near=[...town.tiles.values()].filter(t=>Math.hypot(t.x-x,t.z-z)<460)
      if(ms>400&&here&&tileReady(here)&&!window.test.loading.active)break
      // All of it stands and only the first picture's programs are awaited (loading-rules.js pictureWait): not for long.
      whole=near.length>=9&&near.every(t=>tileReady(t))?whole||ms:0;if(whole&&ms-whole>3000)break
      if(ms>most||ms>12000&&here?.built)break
    }
    const ms=Math.round(performance.now()-t0)
    await new Promise(f=>setTimeout(f,350)) // a few frames of its traffic, people and lamps
    const all=[...town.tiles.values()],p=w.p
    // B1982: what moves here and costs too many draws of its own (docs/draws.md).
    const {costs,where,LIMIT}=await import('./draw-cost.js'),{scene}=await import('./game.js')
    const dear=costs(scene,{x:p.x,z:p.z}).slice(0,5).map(q=>({name:q.name,draws:q.draws,loose:q.loose,over:q.draws>LIMIT,at:q.draws>LIMIT/2?where(q.of):''}))
    // B2260: what stands here at body height and stops nobody (docs/solids.md).
    const {throughs,MOST}=await import('./walk-through.js')
    const open=throughs({x:p.x,z:p.z},{far:22}).filter(q=>q.cells>MOST).slice(0,3)
    const {full}=await import('./screen-count.js') // B2272: docs/ui/hud.md
    return {hud:full(),open,dear,ms,whole,lifted:!window.test.loading.active,built:!!here?.built,failed:here?.failed?.message,build:Math.round(Math.max(0,...near.map(t=>t.buildMs||0))),n:all.filter(t=>t.built).length,ok:Number.isFinite(p.y)&&Number.isFinite(p.x)}
  },[stop.x,stop.z,most])
  if(!r.built)hear('page','ruut ei saanud valmis '+Math.round(r.ms/1000)+' sekundiga'+(r.failed?': '+r.failed:''))
  if(!r.lifted&&!r.whole)hear('warning','laadimisvaade oli veel ees '+Math.round(r.ms/1000)+' s pärast, valmis '+r.n+'/9 ruutu')
  if(!r.ok)hear('page','mängija koht ei ole arv')
  for(const q of r.dear)if(q.over)hear('page','liiga palju joonistusi: '+q.name+' '+q.draws+' ('+q.at+'), vt docs/draws.md')
  for(const q of r.open)hear('page','läbikõnnitav asi: '+(q.what.trim()||'nimeta')+' kohal '+q.x+','+q.z+' ('+q.wide+' m lai), vt docs/solids.md')
  for(const f of r.hud)hear('page','mänguekraanil '+f+', vt docs/ui/hud.md')
  return {...r,name:stop.name}
}

// Every room one after another: in, a moment there, out.
async function rooms({page,ctx,hear},kind){
  const list=await page.evaluate(async kind=>{
    const {test}=window,go={},T=window.__tour;T.go=go
    if(kind.startsWith('mangud')){const half=test.plugins.length+1>>1;for(const g of kind.endsWith('1')?test.plugins.slice(0,half):test.plugins.slice(half))go['mäng '+g.id]=()=>test.enter(g)}
    if(kind==='poed')for(const s of test.shops.list)go['pood '+s.id]=()=>test.shops.visit(s.id)
    if(kind==='majad'){
      const {visit}=await import('./places.js')
      go['kaubanduskeskus']=()=>test.mall.enter();go['bussijaam']=()=>test.busstationHall.enter()
      // One place of each kind the round about the Old Town has.
      const seen=new Set();for(const t of test.town.tiles.values())for(const q of t.places||[]){const k=q.shop||q.kind;if(!k||seen.has(k)||seen.size>=30)continue;seen.add(k);go['koht '+k+' '+q.name]=()=>test.enter(visit(q))}
    }
    return Object.keys(go)
  },kind)
  const out=[]
  for(const name of list){
    ctx.at=name;const t0=Date.now()
    const r=await page.evaluate(async name=>{
      const {test}=window,p=test.w.p;if(test.w.game)test.exit()
      if(p.seat||p.ride)Object.assign(p,{seat:null,ride:null})
      try{window.__tour.go[name]()}catch(e){return {error:'ei avane: '+e.message+' '+String(e.stack).split('\n')[1]?.trim()}}
      for(let i=0;i<20&&!test.w.game;i++)await new Promise(f=>setTimeout(f,100))
      const inside=!!test.w.game
      await new Promise(f=>setTimeout(f,900))
      const hud=(await import('./screen-count.js')).full()
      try{if(test.w.game)test.exit()}catch(e){return {error:'ei sulgu: '+e.message}}
      return {inside,hud}
    },name)
    for(const f of r.hud||[])hear('page','mänguekraanil '+f+', vt docs/ui/hud.md')
    if(r.error)hear('page',r.error);else if(!r.inside)hear('warning','ei läinud sisse')
    out.push({name,ms:Date.now()-t0})
  }
  return out
}

// The starts of what the game asks of a player: story scenes, errands, favours, the invitation, the gangs' jobs' code.
async function missions({page,ctx,hear}){
  const out=[]
  const run=async(name,fn,arg)=>{
    ctx.at=name;const t0=Date.now()
    try{const r=await page.evaluate(fn,arg);if(typeof r==='string')hear('warning',r)}catch(e){hear('page',e.message.split('\n').slice(0,2).join(' '))}
    out.push({name,ms:Date.now()-t0})
  }
  await page.waitForFunction(()=>!window.test.loading.active,null,{timeout:30000}).catch(()=>{})
  const scenes=await page.evaluate(async()=>Object.keys((await import('./story-rules.js')).cutscenes))
  for(const id of scenes)await run('stseen '+id,async id=>{
    const T=window.__tour;T.free=false
    try{if(!window.test.story.play(id))return 'ei alanud';await new Promise(f=>setTimeout(f,1500));T.cut.stop('tour')}finally{T.free=true}
    await new Promise(f=>setTimeout(f,150))
  },id)
  const kinds=await page.evaluate(()=>{const seen=new Set();return window.test.chores.all().filter(t=>!seen.has(t.kind)&&seen.add(t.kind)).slice(0,8).map(t=>({id:t.id,kind:t.kind,x:t.x,z:t.z}))})
  for(const k of kinds){
    out.push(await visit({page,ctx,hear},{name:'töö '+k.kind,x:k.x+2,z:k.z+2}))
    await run('töö '+k.kind,async id=>{const c=window.test.chores,t=c.all().find(t=>t.id===id);if(!t)return 'kadus';if(!c.start(t))return 'ei alanud';await new Promise(f=>setTimeout(f,900));if(!c.run)return 'ei jäänud käima'},k.id)
    await run('töö '+k.kind,()=>new Promise(f=>setTimeout(f,300)))
  }
  // B2258: at the nearest place where somebody asks for help now.
  const helper=await page.evaluate(async()=>{const S=await import('./shared-people-rules.js'),g=await import('./game.js'),l=S.keysNear('c',621,124,9000,g.net.now()+60e3).map(k=>{const {cx,cz}=S.parse(k);return S.middle('c',cx,cz)}).filter(q=>S.keysNear('c',q.x,q.z,1,g.net.now()).length);return l.sort((a,b)=>Math.hypot(a.x-621,a.z-124)-Math.hypot(b.x-621,b.z-124))[0]})
  if(helper)out.push(await visit({page,ctx,hear},{name:'teened',...helper}))
  if(helper)await run('teened',async()=>{
    const R=await import('./favours-rules.js'),S=await import('./shared-people-rules.js'),{favours}=window.test,none=[]
    for(const kind of Object.keys(R.kinds||favours.kinds||{})){
      favours.force((k,o)=>{const seed=S.seedOf(k),q=R.planOf(kind,seed,o);return q&&{k,seed,...q}})
      let seen=false;for(let i=0;i<12&&!seen;i++){await new Promise(f=>setTimeout(f,150));seen=favours.list.length>0}
      if(!seen)none.push(kind)
    }
    favours.force('');return none.length>5?'siin ei leidnud kohta: '+none.join(', '):null // some need a kind of door or a slope
  })
  await run('kutse',async()=>{const k=window.test.kutse;k.letter();await new Promise(f=>setTimeout(f,400));k.accept();await new Promise(f=>setTimeout(f,600));k.toCamp?.();await new Promise(f=>setTimeout(f,3000));k.toCity?.();await new Promise(f=>setTimeout(f,1500))})
  return out
}

async function drive(browser,server,part){
  const t0=Date.now(),rows=[],r={name:part.name,rows,stops:[]};let side
  try{
    side=await join_(browser,server,part,rows)
    if(!part.stops){r.stops.push(await visit(side,quick[0]));if(part.missions)r.stops.push(...await missions(side));else r.stops.push(...await rooms(side,part.rooms))}
    else for(const s of part.stops)r.stops.push(await visit(side,s))
    // What the page counted itself: nothing that was said once is lost, and a hook that was switched off is named.
    const own=await side.page.evaluate(()=>({faults:window.test.faults||[],hooks:{failed:window.test.hooks?.failed||0,disabled:window.test.hooks?.disabled||0}}))
    r.faults=own.faults
    for(const f of own.faults){const said=rows.find(q=>q.text.includes('"'+f.part+'"'));if(said)said.n=Math.max(said.n,f.count);else tally(rows,'error','katkine osa "'+f.part+'": '+f.message+' '+(f.stack.split('\n')[1]||'').trim(),f.x+','+f.z)}
    if(own.hooks.failed)tally(rows,'error',own.hooks.failed+' konksu viskas vea, '+own.hooks.disabled+' lülitati välja','kokku')
  }catch(e){r.crash=e.message.split('\n')[0];tally(rows,'error',r.crash,side?.ctx.at||'algus')}
  await side?.page.close().catch(()=>{})
  r.took=Date.now()-t0;return r
}

async function main(){
  if(!existsSync(join(root,'server.mjs')))throw Error('no server.mjs in '+root)
  const t0=Date.now();let todo
  if(argv.includes('--quick')){
    // And the other half of the year in one more look at the square.
    const market=m=>m===11||m===0,winter=market(new Date().getMonth()),other=days.find(d=>d.name===(winter?'jaanioo':'turg-oo'))
    todo=[{name:'kiire',stops:quick},{name:'kiire-'+other.name,...other,name:'kiire-'+other.name,stops:quick.slice(0,1)}]
  }
  let server=null,day,browser=null;const results=[]
  const at=async want=>{if(server&&day===want)return server;await server?.stop();server=null;server=await serve(want);day=want;return server}
  try{
    if(!todo){
      const kinds=await (await fetch((await at()).url+'/debug/spots')).json()
      const all=parts({spots:JSON.parse(readFileSync(join(here,'spots.json'),'utf8')).spots,kinds})
      todo=pick(all,opt('part')?.split(','))
      if(argv.includes('--list')){for(const p of all)console.log(p.name.padEnd(20),[p.at?.slice(0,10),p.season,p.clock,p.weather].filter(Boolean).join(' '),'·',p.stops?.map(s=>s.name).join(', ')||p.rooms||'missioonide algused');return}
      if(!todo.length)throw Error('no such part: '+opt('part')+' (see --list)')
    }
    ;({browser}=await launch({webgpu:['webgpu','own'].includes(opt('renderer'))}))
    for(const p of todo){
      const r=await drive(browser,await at(p.at),p);results.push(r)
      console.log(r.name+': '+r.stops.length+' peatust, '+r.rows.filter(q=>q.level==='error').length+' viga, '+Math.round(r.took/1000)+' s')
      if(opt('json'))writeFileSync(opt('json'),JSON.stringify(results,null,1))
    }
  }finally{await browser?.close().catch(()=>{});await server?.stop()}
  console.log('\n'+summary(results)+'\n\n'+(failed(results)?'KATKI':'KORRAS')+' · '+Math.round((Date.now()-t0)/1000)+' s')
  process.exitCode=failed(results)?1:0
}
await main()
