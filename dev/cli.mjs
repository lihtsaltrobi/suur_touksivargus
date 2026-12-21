// Debug tools for agents: drive a running DEBUG=1 server headless and get pictures and numbers back.
// node dev/cli.mjs <command> [args] [--server http://127.0.0.1:8090] [--out .debug/cli/name] [--season winter|spring|summer|autumn]
//   view <at>                  screenshots of a ?at= view: plain, with the F4 source data, and the F10 inspector text
//   find <name> [category]     search the debug lists (bridges, footbridges, buildings, landmarks, grades, places, fuel, roads), fly there, same output
//   profile <at> x0 z0 x1 z1   cast down every 10 m along a line: road and ground heights, to see roads sinking or floating
//   spots [category] [x z r]   print the debug list entries, optionally only those within r metres of x,z
// Needs Playwright: PLAYWRIGHT=/path/to/node_modules/playwright (default: the repo's own dependency).
//   --look x,z [--dist 60] [--heading 0] [--pitch 30]   view only: the free camera dist m from x,z on the ground,
//                              along a compass heading (0 north, 90 east), pitched down in degrees; no <at> needed
// --season, --weather clear|rain|snow and --clock HH:MM pin what changes over time, so before/after pictures compare
// (snow means winter). Pictures are taken once every tile in view is built and has stayed so for 1.5 s (B1416).
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
const argv=process.argv.slice(2),opt=k=>{const i=argv.indexOf('--'+k);return i<0?null:argv.splice(i,2)[1]}
const server=opt('server')||'http://127.0.0.1:8090',out=opt('out')||'.debug/cli/'+argv[0],season=opt('season'),weather=opt('weather'),clock=opt('clock'),look=opt('look'),dist=+(opt('dist')??60),headingDeg=+(opt('heading')??0),pitch=+(opt('pitch')??30)
const [cmd,...rest]=argv
if(weather&&!['clear','rain','snow'].includes(weather))throw Error('--weather clear|rain|snow')
if(clock&&!/^\d{1,2}:\d{2}$/.test(clock))throw Error('--clock HH:MM')
if(weather==='snow'&&season&&season!=='winter')throw Error('snow falls only in winter')
const pins={season:season||(weather==='snow'?'winter':null),'debug-weather':weather,'debug-clock':clock}
const target=look?.split(',').map(Number)
if(look&&(target.length!==2||target.some(n=>!Number.isFinite(n))))throw Error('--look x,z')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
mkdirSync(dirname(out+'x'),{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  // The player stands at the --look target, so its tiles are there when the camera moves in.
  const at=cmd==='view'&&target?target.join(',')+',0':cmd==='view'||cmd==='profile'?rest[0]:''
  await page.addInitScript(pins=>{for(const [k,v] of Object.entries(pins))if(v)localStorage.setItem(k,v)},pins)
  await page.goto(server+'/?test'+(at?'&at='+at:''))
  await page.locator('#nickname').fill('Agent')
  await page.locator('#join fieldset label').nth(0).click()
  await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(()=>window.debug?.spots?.bridges?.length,null,{timeout:45000})
  // Built means every tile around the view finished and none waits for a rebuild for 1.5 s on end (late data rebuilds).
  const settle=async()=>{
    const t0=Date.now()
    const ok=await page.waitForFunction(()=>{const s=window.__steady??={since:0};if(!debug.ready()){s.since=0;return false}s.since||=performance.now();return performance.now()-s.since>1500},null,{timeout:45000,polling:100}).then(()=>true,()=>false)
    await page.waitForTimeout(500)
    console.log(ok?'built in '+((Date.now()-t0)/1000).toFixed(1)+' s':'not all tiles built after 45 s, pictures anyway')
  }
  const shots=async()=>{
    await page.screenshot({path:out+'-plain.png'})
    await page.keyboard.press('F4');await page.waitForTimeout(2000)
    await page.screenshot({path:out+'-data.png'})
    await page.keyboard.press('F10');await page.waitForTimeout(1200)
    console.log((await page.locator('#dbgInfo').textContent().catch(()=>'')).trim())
    for(const id of ['dbgWhere','dbgCam'])console.log((await page.locator('#'+id).textContent().catch(()=>'')).trim())
    console.log('at',new URL(page.url()).searchParams.get('at'))
    console.log('pictures',out+'-plain.png',out+'-data.png')
  }
  if(cmd==='view'){
    await settle()
    if(target){await page.evaluate(a=>debug.lookAt(...a),[...target,dist,headingDeg,pitch]);await page.evaluate(()=>{window.__steady=null});await settle()}
    await shots()
  }
  else if(cmd==='find'){
    await page.keyboard.press('F8');await page.waitForTimeout(400)
    if(rest[1])await page.locator('#dbgCat').selectOption(rest[1])
    await page.locator('#dbgFind').fill(rest[0]);await page.waitForTimeout(300)
    const first=await page.locator('#dbgList').locator(':scope > *').first().textContent().catch(()=>null)
    if(!first)throw Error('nothing found for '+rest[0])
    console.log('found',first.trim())
    await page.locator('#dbgFind').press('Enter');await settle()
    await page.keyboard.press('F8');await page.waitForTimeout(300)
    await shots()
  }else if(cmd==='profile'){
    await settle()
    const rows=await page.evaluate(async([x0,z0,x1,z1])=>{
      const {scene}=await import('./game.js'),{T}=await import('./art.js')
      const meshes=[];scene.traverseVisible(o=>{if(o.isMesh&&!o.isSprite&&!o.isInstancedMesh)meshes.push(o)})
      const rc=new T.Raycaster(),n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/10)),rows=[]
      for(let i=0;i<=n;i++){
        const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n
        rc.set(new T.Vector3(x,400,z),new T.Vector3(0,-1,0))
        const hits=rc.intersectObjects(meshes,false).slice(0,4)
        rows.push([Math.round(x),Math.round(z),hits.map(h=>(h.object.name||h.object.geometry?.type||'?')+'@'+h.point.y.toFixed(1)).join(' ')])
      }
      return rows
    },rest.slice(1,5).map(Number))
    console.log('x\tz\ttop hits (mesh@height); PlaneGeometry is the ground, BufferGeometry roads and the rest')
    for(const r of rows)console.log(r.join('\t'))
  }else if(cmd==='spots'){
    const [cat,x,z,r]=rest
    const list=await page.evaluate(()=>debug.spots)
    for(const [k,rows] of Object.entries(list)){
      if(cat&&cat!==k)continue
      for(const e of rows){const [label,ex,ez]=e;if(r&&Math.hypot(ex-x,ez-z)>+r)continue;console.log(k+'\t'+label+'\t'+(+ex).toFixed(1)+','+(+ez).toFixed(1))}
    }
  }else throw Error('commands: view, find, profile, spots')
}finally{await browser.close()}
