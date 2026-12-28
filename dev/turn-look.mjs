// B2133: vehicles in a hard turn at 90 km/h, close, from behind and from both sides, at the same moment before and after: the wheels in
// their arches, the body clear of the ground, the driver under the roof. On the runway, the clock held (skid-check.mjs); then a car of
// one's own, another player's as this page sees it, and one of the traffic.
//   node dev/turn-look.mjs --url http://127.0.0.1:9010 [--before http://127.0.0.1:9011] [--out dir] [--only Car,SUV,Van,own,other,traffic]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
import {sit} from './test-street.mjs'
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const out=opt('out','.debug/turn-look'),only=opt('only','Car,SUV,Van,own,other,traffic').split(','),has=s=>only.includes(s)
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:9010')]]
mkdirSync(out,{recursive:true})
const place=async()=>{const {runway:[a,b,c,d]}=await import('./airport-data.js'),f=.45;return {x:a+(c-a)*f,z:b+(d-b)*f,a:Math.atan2(-(c-a),-(d-b))}}
// The camera stands by the vehicle __who (an id of lean.js), [back, aside, up] from it.
const look=async runway=>{
  const {camera,onFrame,town,p}=await import('./game.js'),{driven}=await import('./lamps.js')
  if(runway)town.onRoad=()=>true
  window.__who='me';window.__at=[5.4,0,1.3]
  onFrame(596,()=>{ // after camera-blend.js
    const v=driven().find(v=>v.id===window.__who);if(!v)return
    const o=v.o,a=o.rotation.y,s=Math.sin(a),c=Math.cos(a),[back,side,up]=window.__at,q=v.pos
    camera.position.set(q.x+s*back+c*side,q.y+up,q.z+c*back-s*side);camera.lookAt(q.x,q.y+.7,q.z);camera.fov=40;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  })
  if(runway)onFrame(205,()=>{for(const t of town.tiles.values())for(const o of [...t.cars,...t.walkers])if(o.actor&&Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z)<70){o.actor.position.y-=60;o.actor.visible=false}})
}
const views={taga:[5.4,0,1.2],vasak:[.4,-5.2,1],parem:[.4,5.2,1]}
const about=id=>{const l=test.lean.of(id),g=test.parts.of(id)?.gaps;return {roll:+((l?.roll||0)*57.3).toFixed(1),pitch:+((l?.pitch||0)*57.3).toFixed(1),wheelsOffGround:g?.with.map(v=>+v.toFixed(3))}}
const shots=async(page,name,label,id)=>{
  console.log(name,label,JSON.stringify(await page.evaluate(about,id)))
  for(const [v,at] of Object.entries(views)){
    await page.evaluate(async([id,at])=>{window.__who=id;window.__at=at;for(let i=0;i<2;i++){window.__pc.step(.01);await new Promise(r=>setTimeout(r,40))}},[id,at])
    await page.screenshot({path:join(out,`${name}-${v}-${label}.jpg`),type:'jpeg',quality:92})
  }
}
const step=async([ms,keys])=>{const {G}=await import('./game.js');G.keys.clear();for(const k of keys)G.keys.add(k);window.__pc.step(ms);await new Promise(r=>setTimeout(r,6))}
const start=async([q,v])=>{const {p,G}=await import('./game.js');Object.assign(p,{x:q.x,z:q.z,a:q.a,speed:v,side:0,yaw:0,steer:0,slip:0,fall:0});G.keys.clear()}
const o={size:[720,480],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true,init:clock}
const ready=async(page,q)=>{await page.evaluate(q=>debug.teleport(q.x,q.z),q);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000});await page.waitForTimeout(3000)}
const spot=opt('at','').split(',').map(Number),town=spot.length>1?{x:spot[0],z:spot[1]}:{x:0,z:0}
const {browser}=await launch({})
try{
  for(const [label,url] of sides){
    const {page,errors}=await open(browser,url,o,label),q=await page.evaluate(place);await ready(page,q);await page.evaluate(look,true)
    for(const [name,type,id] of [['Car','Car','look'],['SUV','SUV','look'],['Van','Van','look'],['own','Estate','own-look-']])if(has(name))try{
      await page.evaluate(sit,[type,q.x,q.z,q.a,id]);await page.waitForTimeout(500);await held(page);for(let i=0;i<20;i++)await page.evaluate(step,[1000/60,[]]);await page.evaluate(start,[q,25])
      for(let i=0;i<54;i++)await page.evaluate(step,[1000/60,i<12?['KeyW']:['KeyW','KeyA']])
      await shots(page,name,label,'me')
    }catch(e){console.log(name,label,'failed:',e.message)}finally{await page.evaluate(async()=>{(await import('./game.js')).G.keys.clear();window.__pc.hold(false)});await page.waitForTimeout(400)}
    if(has('other')){
      const two=await open(browser,url,o,label+'2');await ready(two.page,q);await two.page.evaluate(look,true)
      const id=await page.evaluate(sit,['Car',q.x,q.z,q.a,'look'])
      await two.page.bringToFront().catch(()=>{});await page.waitForTimeout(1500)
      await page.evaluate(start,[q,25]);await page.evaluate(async()=>{const {G}=await import('./game.js');G.keys.add('KeyW');G.keys.add('KeyA')})
      const got=await two.page.waitForFunction(id=>Math.abs(test.lean.of(id)?.roll||0)>.055,id,{timeout:15000,polling:'raf'}).then(()=>true,()=>false)
      await held(two.page);console.log('other seen leaning:',got);await shots(two.page,'other',label,id)
      await page.evaluate(async()=>{(await import('./game.js')).G.keys.clear()});await two.page.close()
    }
    if(has('traffic')){
      await page.evaluate(sit,[null,q.x,q.z,q.a,'x']).catch(()=>{});await ready(page,town);await page.evaluate(()=>{window.__who=''})
      // The one that leans most as it turns at the crossing; the wait ends with the first that leans a degree.
      const {id,most,seen}=await page.evaluate(async()=>{
        const {drivenNear}=await import('./lamps.js'),{soft}=await import('./lean-rules.js');let most=0;const seen=new Set()
        for(let i=0;i<1800;i++){
          for(const v of drivenNear())if(!v.player&&soft[v.type]){seen.add(v.id);const r=Math.abs(test.lean.of(v.id)?.roll||0);most=Math.max(most,r);if(r>.0175){window.__pc.hold(true);return {id:v.id,most,seen:seen.size}}}
          await new Promise(r=>setTimeout(r,50))
        }
        return {most,seen:seen.size}
      })
      console.log('traffic seen',seen,'most',(most*57.3).toFixed(1)+'°')
      if(id){await held(page);await page.evaluate(async id=>{window.__who=id;for(let i=0;i<15;i++){window.__pc.step(1);await new Promise(r=>setTimeout(r,20))}},id);await shots(page,'traffic',label,id)}else console.log('traffic: none leaned');if(!id)await page.screenshot({path:join(out,'traffic-none.jpg')})
    }
    if(errors.length)console.log(label,'page errors',errors)
    await page.close()
  }
}finally{await browser.close()}
