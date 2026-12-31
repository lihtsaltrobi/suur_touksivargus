// B1997: things and a parked scooter knocked about, in two real pages on one server (docs/physics.md): what each shows, whether
// both have everything in the same place at the end, and what a page that comes later finds. With --before a second server first.
// --film: one page a server, its clock held (held-clock.mjs) and stepped picture by picture: before | after side by side.
//   node dev/topple-check.mjs --url http://127.0.0.1:8820 [--before http://127.0.0.1:8821] [--out dir] [--film] [--only tanav]
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {find,sit} from './test-street.mjs'
import {clock,held} from './held-clock.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/topple')),film=!!opt('film'),only=opt('only')
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:8820')]]
// things: [kind, metres along the drive, metres to its right]; ride: a scooter parked there.
const scenes=[
  {name:'tanav',text:'auto läbi tänava asjade',things:[['cone',24,0],['cone',25,.5],['cone',26,-.5],['bin',27.5,.3],['crate',29,-.4],['crate',29.6,.4],['box',30.5,0],['chair',32,.5],['cone',33,-.4],['bin',35,.9]]},
  {name:'sein',text:'asjad vastu seina',wall:true,off:9,things:[['bin',24,0],['cone',25,.6],['crate',25,-.6],['chair',26,.2]]},
  {name:'touks',text:'pargitud tõuksid',rides:[['Bolt',26,0],['Bolt',27.2,.5],['Bike',28.6,-.2]]},
  {name:'kukkumine',text:'tõuksiga vastu posti',type:'Bolt',off:7,speed:10,things:[['lamp',28,0]]}
].filter(s=>!only||String(only).split(',').includes(s.name))
const spot={x:-546,z:4037}
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a],{encoding:'utf8'});if(r.status)throw Error(r.stderr)}
const ready=async page=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[spot.x,spot.z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000})
  await page.waitForFunction(async()=>{const {p,town,floor}=await import('./game.js');return !!town.current(p.x,p.z)?.grid&&Math.abs(floor(p.x,p.z))>1},null,{timeout:120000,polling:300})
  // The compiled physics comes some seconds into the game (topple.js); a server from before it has none.
  await page.waitForFunction(()=>!('phys' in (window.test.topple||{}))||window.test.topple.phys,null,{timeout:40000}).catch(()=>{})
  await page.waitForTimeout(3000)
}
const lay=async([things,q])=>{const {town}=await import('./game.js');for(let i=0;i<60&&!town.current(q.x+q.ux*30,q.z+q.uz*30)?.things;i++)await new Promise(r=>setTimeout(r,250));for(const [kind,u,s] of things)if(!test.breakables.place(kind,q.x+q.ux*u-q.uz*s,q.z+q.uz*u+q.ux*s,u))console.warn('not placed',kind,u)}
// Every body and light ride near the scene, by name: where it is and how it is turned.
const now=async q=>{
  const {G,floor}=await import('./game.js'),r=n=>Math.round(n*1000)/1000,all={},{T}=await import('./art.js')
  const put=(k,o)=>{const m=o.matrixWorld;o.updateMatrixWorld?.(true);const e=m.elements,box=new T.Box3().setFromObject(o);if(Math.hypot(e[12]-q.x,e[14]-q.z)<70)all[k]={x:r(e[12]),y:r(e[13]),z:r(e[14]),up:r(e[5]),nose:[r(e[8]),r(e[10])],low:r(box.min.y-floor((box.min.x+box.max.x)/2,(box.min.z+box.max.z)/2)),high:r(box.max.y-box.min.y)}}
  for(const b of test.things.bodies)put(b.q.kind+' '+r(b.q.x)+' '+b.n,b.spin||b.g)
  for(const [id,o] of G.parked)if(/^(topple|ram)/.test(id))put(id.startsWith('ram')?'ram':id,o)
  return all
}
const watch=async view=>{
  const {G,p,town,camera,floor,onFrame}=await import('./game.js');window.__view=view
  if(window.__watching)return;window.__watching=true
  onFrame(205,()=>{for(const t of town.tiles.values())for(const c of [...t.cars,...t.walkers])if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<70){c.actor.position.y-=60;c.actor.visible=false}})
  onFrame(503,()=>{const v=window.__view,y=floor(v.x,v.z);camera.position.set(v.x+v.uz*v.off-v.ux*3,y+3.6,v.z-v.ux*v.off-v.uz*3);camera.lookAt(v.x+v.ux*2,y+.6,v.z+v.uz*2);camera.fov=52;camera.updateProjectionMatrix()})
}
const clean=page=>page.evaluate(async()=>{const {net}=await import('./game.js');test.things.mendAll();const c={};for(const k in net.state)if(k.startsWith('ride:topple'))c[k]=null;if(Object.keys(c).length)await new Promise(d=>net.change(c,d,d))})
mkdirSync(join(out,'raw'),{recursive:true})
const {browser}=await launch({}),table={},t0=performance.now()
const size=film?[960,600]:[720,480],o={size,time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true,...film&&{init:clock}}
for(const [label,url] of sides){
  const wrap={newPage:async a=>(await browser.newContext(a)).newPage()}
  const pages=[];for(const who of film?['lööja']:['lööja','teine'])pages.push(await open(wrap,url,o,label+' '+who))
  const [A,B]=pages.map(o=>o.page),both=film?[A]:[A,B];await Promise.all(both.map(ready))
  await clean(A);if(B)await B.evaluate(()=>test.things.mendAll());await A.waitForTimeout(600) // what a run that was cut short left broken
  for(const s of scenes){
    if(s!==scenes[0])for(const page of both){await page.evaluate(async()=>{const {p,G}=await import('./game.js');p.ride='';G.rideId='';p.speed=0});await ready(page)} // the last scene's car went far
    const q=await A.evaluate(find,!!s.wall);if(!q)throw Error('no place for '+s.name)
    const a=Math.atan2(-q.ux,-q.uz),at=(u,s=0)=>[q.x+q.ux*u-q.uz*s,q.z+q.uz*u+q.ux*s],mid=s.type?25.5:s.wall?27:30
    await A.evaluate(sit,[s.type||'Car',...at(2),a,'ram']);if(B)await B.evaluate(sit,['',...at(mid,-14),0])
    for(const page of both){await page.evaluate(lay,[s.things||[],q]);await page.evaluate(watch,{x:at(mid)[0],z:at(mid)[1],ux:q.ux,uz:q.uz,off:s.off||11})}
    for(const [i,[type,u,side]] of (s.rides||[]).entries())await A.evaluate(async([id,type,x,z,a])=>{const {net}=await import('./game.js');await new Promise(d=>net.change({['ride:'+id]:{type,id,x,z,a,wear:0}},d,d))},['topple-'+i,type,...at(u,side),a+1.2+i])
    await A.waitForTimeout(1800)
    if(film)await held(A)
    const v=s.speed||(s.wall?16:14)
    await A.evaluate(async([x,z,a,v])=>{const {p,G,floor}=await import('./game.js');Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:v,side:0,yaw:0});G.keys.add('KeyW')},[...at(s.wall?14:9),a,v])
    if(film){
      for(let i=0;i<135;i++){
        const keys=s.wall&&i===27||i===62?['Space']:i===119?[]:null
        await A.evaluate(async k=>{if(k){const {G}=await import('./game.js');G.keys.clear();for(const c of k)G.keys.add(c)}window.__pc.step(1000/30);await new Promise(r=>setTimeout(r,8))},keys)
        await A.screenshot({path:join(out,'raw',`${s.name}-${label}-${String(i).padStart(3,'0')}.jpg`),type:'jpeg',quality:88})
      }
      await A.evaluate(()=>window.__pc.hold(false))
      ff(['-framerate','30','-i',join(out,'raw',`${s.name}-${label}-%03d.jpg`),'-vf',`drawtext=text='${label} · ${s.text}':x=14:y=12:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=7`,'-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'-'+label+'.mp4')])
      await clean(A);continue
    }
    const early=[];for(let i=0;i<4;i++){await A.waitForTimeout(450);if(i===1)await A.evaluate(async w=>{const {G}=await import('./game.js');if(w){G.keys.clear();G.keys.add('Space')}},!!s.wall);early.push(await Promise.all([A,B].map(p=>p.evaluate(now,q))))}
    await A.waitForTimeout(700);await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();G.keys.add('Space')});await A.waitForTimeout(1900);await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear()})
    // Till all is told and has come to rest on both.
    await A.waitForFunction(()=>!window.test.topple?.jobs?.length,null,{timeout:15000}).catch(()=>{});await A.waitForTimeout(6500)
    const [ea,eb]=await Promise.all([A,B].map(p=>p.evaluate(now,q))),moved=Object.keys(ea).filter(k=>eb[k])
    const apart=k=>Math.hypot(ea[k].x-eb[k].x,ea[k].y-eb[k].y,ea[k].z-eb[k].z)
    // While it goes on: how far the second page is from the first (its lag in it).
    const row={bodies:Object.keys(ea).length,both:moved.length,apart:+Math.max(0,...moved.map(apart)).toFixed(3),turned:+Math.max(0,...moved.map(k=>Math.hypot(ea[k].nose[0]-eb[k].nose[0],ea[k].nose[1]-eb[k].nose[1]))).toFixed(3),
      low:[Math.min(...Object.values(ea).map(o=>o.low)),Math.max(...Object.values(ea).map(o=>o.low))],topple:await A.evaluate(()=>window.test.topple?.last),me:await A.evaluate(async()=>{const {p}=await import('./game.js');return [p.ride||'jalgsi',+p.x.toFixed(1),+p.z.toFixed(1),p.fall||0,p.health]}),to:at(27).map(Math.round)}
    ;(table[s.name]??={})[label]=row;console.log(s.name.padEnd(9),label.padEnd(7),JSON.stringify(row))
    for(const [page,who] of [[A,'looja'],[B,'teine']])await page.screenshot({path:join(out,`${s.name}-${label}-${who}.png`)})
    if(row.low[1]>.5)console.log('in the air:',JSON.stringify(await A.evaluate(()=>test.things.bodies.filter(b=>b.way).map(b=>[b.q.kind,b.way.rows.map(r=>r.slice(0,4).concat(r[8],r[9]).map(n=>+n.toFixed(2)))]).filter(([,r])=>Math.abs(r.at(-1)[2]-r[0][2])>.8))))
    writeFileSync(join(out,s.name+'-'+label+'.json'),JSON.stringify({early,ea,eb},null,1))
    if(label==='pärast'&&s===scenes.at(-1)&&opt('late')){ // who comes later finds the same, from the room state (bodies of things not placed there: rides only)
      const C=await open(wrap,url,o,'hiline');await ready(C.page);await C.page.evaluate(([x,z])=>debug.teleport(x,z),at(mid,-14));await C.page.waitForTimeout(6000);const ec=await C.page.evaluate(now,q)
      for(const k in ec)if(ea[k])console.log('  hiline',k,Math.hypot(ec[k].x-ea[k].x,ec[k].y-ea[k].y,ec[k].z-ea[k].z).toFixed(3));await C.page.context().close()
    }
    await clean(A)
    await B.evaluate(()=>test.things.mendAll());await A.waitForTimeout(400)
  }
  for(const o of pages){if(o.errors.length)console.log(label,'page errors',o.errors);for(const [t] of o.logs||[])if(/not placed/.test(t))console.log(t)}
  console.log(label,((performance.now()-t0)/1000).toFixed(0)+' s')
  for(const page of both)await page.context().close()
}
await browser.close()
if(!film)writeFileSync(join(out,'topple.json'),JSON.stringify(table,null,1))
if(film&&sides.length>1)for(const s of scenes)ff([...sides.flatMap(([label])=>['-i',join(out,s.name+'-'+label+'.mp4')]),'-filter_complex','hstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'.mp4')])
