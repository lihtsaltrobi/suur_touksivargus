// B1830: who runs backwards? Walks through several scenes of a running game, watches every person and animal that moves
// and reports those that look more than 90 degrees off the way they go for more than half the time (public/facing.js has the
// convention; a walker who turns round at a corner or a kerb is off for a moment).
//   node dev/facing.mjs [--server http://127.0.0.1:8090] [--scenes linn,tonu] [--seconds 8] [--shots dir] [--clock 14:00] [--paths]
// Without --server it starts one of its own on a free port, in memory and offline (which also lets it start the mob).
// Exit code 1 when anybody goes backwards. Playwright and the graphics card as in dev/shots.mjs (PLAYWRIGHT_PATH).
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {launch} from './shots.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const seconds=+opt('seconds',8),shots=opt('shots'),clock=opt('clock','14:00'),only=opt('scenes')?.split(',')

// name, where to stand ([x,z] or a function in the page), what to start there (in the page), what to do while watching, what to put away after.
export const scenes=[
  ['linn',[60,-120]],
  ['jõuluturg',[640,140]],
  ['tõnu',[60,-120],()=>{test.shady.spawn(7);test.shady.guy.name},()=>{const g=test.shady.guy;if(g&&g.mode==='idle'){const p=test.w.p;test.w.warp(g.x+6,g.z+3,p.a)}}],
  ['tõnu läheb',[60,-120],()=>{test.shady.spawn(7);test.shady.answer('walk')}],
  ['agitaatorid',()=>{const q=test.canvass.at().square;return [q.x+12,q.z+4]}],
  ['politsei',[60,-120],async()=>{const {spawnSquad}=await import('./police-play.js'),p=test.w.p;test.w.wanted=30;spawnSquad(p.x+18,p.z+12)}],
  ['õnnetus',[318,-224],async()=>{ // the driver gets out after 2.5 s and walks round to the damage
    for(let i=0;i<20&&!test.accident.crash();i++)await new Promise(r=>setTimeout(r,300))
  }],
  ['kingikuller',[60,-120],()=>{test.w.net.onGift({gifts:[{n:1,item:'piparkoogid',from:'Mari'}]})},null,()=>{test.w.net.onGift({giftGone:1})}],
  ['jõuk',()=>[-2975,-2520],()=>{test.w.net.send({mob:{test:'start'}})}],
  ['gängisõda',async()=>{const {project}=await import('./projection.js');return project([26.998,57.845])},()=>{for(const k of [5,90,170,260,330,415,500,580])if(test.gangs.spawn(k))break;const c=test.gangs.clash;c&&test.w.warp(c.x+9,c.z+6,0)}],
  ['poevaras',()=>{const q=test.thief.rules.spot;return [q.x+7,q.z+7]}],
  ['kapajev',async()=>{const q=(await import('./kapajev-rules.js')).frame;return [q.x+14,q.z+14]}],
  ['kadriorg',async()=>(await import('./projection.js')).project([24.7905,59.4375])],
  ['turistid',()=>{const q=test.tourists.at(0);return [q.x+8,q.z+8]}],
  ['soomlased',[1366,-150]],
  ['telemeeskond',()=>{const q=test.tv.spots.reporter;return [q.x+9,q.z+9]}],
  ['maestro',()=>{const q=test.maestro.ruupor;return [q.x+14,q.z+14]}],
  ['pirogov',()=>{const q=test.piro.bust;return [q.x+12,q.z+12]},()=>{test.piro.force(5,1380)}],
  ['linnak',()=>{const q=test.camps.list[0].gate||test.camps.list[0];return [q.x??q[0],q.z??q[1]]}],
  ['lapitalu',async()=>{const q=(await import('./farm-rules.js')).middle;return [q.x+10,q.z+20]}],
]

// In the page: samples where every figure (joints) and animal (an animate() of its own) is and which way it looks.
function watch(ms){
  const seen=window.__facing??=new Map()
  seen.clear()
  const start=performance.now()
  const locate=o=>{ // by position and rotation up the tree: a frozen or far one's matrices may be old
    const at=o.position.clone().set(0,0,0),nose=at.clone().set(0,0,o.userData.frontZ||-1)
    for(let n=o;n;n=n.parent)for(const v of [at,nose])v.multiply(n.scale).applyQuaternion(n.quaternion).add(n.position)
    return {x:at.x,y:at.y,z:at.z,fx:nose.x-at.x,fy:nose.y-at.y,fz:nose.z-at.z}
  }
  return new Promise(done=>{
    let last=0
    const tick=()=>{
      const t=performance.now()
      if(t-last>120){
        last=t
        const root=test.scene||window.__root
        const visit=o=>{
          if(!o.visible)return
          const u=o.userData,person=!!u.joints?.body&&!!u.joints.legs,animal=!person&&u.tail&&typeof u.animate==='function'
          if(person||animal){
            const q=locate(o),r=seen.get(o.uuid)||{person,path:[],names:[]}
            r.o=o
            if(!r.names.length)for(let n=o;n;n=n.parent)if(n.name)r.names.push(n.name)
            r.path.push([t,q]);seen.set(o.uuid,r);if(person)return
          }
          for(const c of o.children)visit(c)
        }
        visit(root)
      }
      if(t-start<ms)return requestAnimationFrame(tick)
      const out=[],ids=new Map() // the walkers of the town, with what they are up to
      for(const t of test.town.tiles.values())for(const w of t.walkers)ids.set(w.actor,[w.id,w.role,w.mate&&'kaaslane',w.fright&&'ehmunud'].filter(Boolean).join(' '))
      for(const r of seen.values()){
        let moved=0,back=0,n=0,bad=0,worst=0
        for(let i=4;i<r.path.length;i++){
          const [t0,a]=r.path[i-4],[t1,b]=r.path[i],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),v=d/((t1-t0)/1000)
          const f=Math.hypot(b.fx,b.fz)
          // A jump to another place is no walk, one lying down looks nowhere.
          if(v<.35||v>12||f<.6*Math.hypot(b.fx,b.fy,b.fz))continue
          const off=Math.acos(Math.max(-1,Math.min(1,(dx*b.fx+dz*b.fz)/d/f)))*180/Math.PI
          n++;moved+=d/4;worst=Math.max(worst,off);if(off>90){bad++;back+=d/4}
        }
        const q=r.path.at(-1)[1]
        if(n>3)out.push({who:(r.person?'inimene':'loom')+(r.names[0]?' · '+r.names[0]:''),x:+q.x.toFixed(1),z:+q.z.toFixed(1),id:ids.get(r.o)||'',path:r.path.filter((_,i)=>i%6===0).map(([,q])=>[q.x.toFixed(1),q.z.toFixed(1),q.fx.toFixed(1),q.fz.toFixed(1)].join(' ')).join(' | '),moved:+moved.toFixed(1),bad:+(bad/n).toFixed(2),worst:Math.round(worst)})
      }
      done({seen:seen.size,moving:out})
    }
    tick()
  })
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  let url=opt('server'),server=null
  if(!url){
    const root=fileURLToPath(new URL('..',import.meta.url))
    server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,DEBUG:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',PORT:'0',HOST:'127.0.0.1',OFFLINE:'1'}})
    url='http://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  }
  if(shots)mkdirSync(shots,{recursive:true})
  const {browser}=await launch().catch(e=>{server?.kill();throw e});let wrong=0
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
    await page.addInitScript(c=>{localStorage.setItem('debug-open','0');localStorage.setItem('debug-clock',c)},clock)
    await page.goto(url+'/?test')
    await page.locator('#nickname').fill('Nina')
    await page.locator('#nickname').press('Enter')
    await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:45000})
    const skip=async()=>{for(let i=0;i<2;i++){await page.keyboard.down('Escape');await page.waitForTimeout(1500);await page.keyboard.up('Escape')}}
    await skip()
    await page.evaluate(async()=>{window.__root=(await import('./game.js')).scene})
    for(const [name,at,setup,during,after] of scenes){
      if(only&&!only.includes(name))continue
      try{
        const [x,z]=typeof at==='function'?await page.evaluate(at):at
        await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
        await page.waitForFunction(()=>!debug.landing&&debug.ready(),null,{timeout:15000}).catch(()=>console.log(name,'· maailm ei saanud valmis'))
        await page.waitForTimeout(1500)
        if(await page.evaluate(()=>!!test.cutscene?.active))await skip()
        if(setup)await page.evaluate(setup)
        if(during)await page.evaluate(during)
        const r=await page.evaluate(watch,seconds*1000),bad=r.moving.filter(o=>o.bad>.5&&o.moved>=1)
        wrong+=bad.length
        console.log(`${name}: näha ${r.seen}, liikus ${r.moving.length}, tagurpidi ${bad.length}`)
        for(const o of bad)console.log(`   ${o.who} ${o.id} @ ${o.x},${o.z} · ${o.moved} m, tagurpidi ${Math.round(o.bad*100)}% ajast, kuni ${o.worst}°`+(argv.includes('--paths')?'\n      '+o.path:''))
        if(shots)await page.screenshot({path:shots+'/'+name.replace(/\W+/g,'-')+'.png'})
        await page.evaluate(()=>{test.w.wanted=0})
        if(after)await page.evaluate(after)
      }catch(e){console.log(name,'· VIGA',e.message.split('\n')[0])}
    }
  }finally{await browser.close();server?.kill()}
  console.log('tagurpidi kokku',wrong);process.exitCode=wrong?1:0
}
