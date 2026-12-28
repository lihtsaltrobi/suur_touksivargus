// B1997: a skid and a bend in the running game, on the airport's runway where nothing is in the way (docs/physics.md): the keys
// pressed as a player does, the page's clock held, seen from behind and above; how far it slides, how fast it is, who falls.
// Before | after side by side. The same without a page and for every vehicle: handling-bench.mjs.
//   node dev/skid-check.mjs --url http://127.0.0.1:8820 [--before http://127.0.0.1:8821] [--out dir] [--film] [--only kasipidur]
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
import {sit} from './test-street.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/skid')),film=!!opt('film'),only=opt('only')
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:8820')]]
const W='KeyW',A='KeyA',D='KeyD',S='Space'
// keys: [from this second on, these are down]
const scenes=[
  {name:'kasipidur',text:'tõuks, kuiv · käsipidur ja pööre',ride:'Bolt',v:10,secs:3.2,keys:[[0,[W]],[.4,[A,S]],[.85,[W]]]},
  {name:'mootorratas',text:'mootorratas, kuiv · libisemine ja vasturool',ride:'Moto',v:19,secs:3.4,keys:[[0,[W]],[.4,[A,S]],[1,[D]],[1.3,[W]]]},
  {name:'hoiab',text:'mootorratas, kuiv · hoiab liiga kaua',ride:'Moto',v:19,secs:3.4,keys:[[0,[W]],[.4,[A,S]]]},
  {name:'lumi',text:'tõuks, lumi · gaas ja pööre',ride:'Bolt',v:10,secs:3.4,snow:true,keys:[[0,[W]],[.4,[W,A]],[2,[W]]]},
  {name:'nurk-auto',text:'auto 70 km/h, täispööre',ride:'Car',v:19.4,secs:3.6,far:true,keys:[[0,[]],[.4,[A]],[2.4,[]]]},
  {name:'nurk-sport',text:'sportauto 70 km/h, täispööre',ride:'Sport',v:19.4,secs:3.6,far:true,keys:[[0,[]],[.4,[A]],[2.4,[]]]},
  // B2133: through the game's own camera: one hard turn, and left, right, left.
  {name:'poore90',text:'auto 90 km/h, täispööre',ride:'Car',v:25,secs:3.2,chase:true,keys:[[0,[W]],[.4,[W,A]],[1.8,[W]]]},
  {name:'slaalom90',text:'maastur 90 km/h, vasak-parem',ride:'SUV',v:25,secs:3.6,chase:true,keys:[[0,[W]],[.4,[W,A]],[1,[W,D]],[1.8,[W,A]],[2.4,[W]]]}
].filter(s=>!only||String(only).split(',').includes(s.name))
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a],{encoding:'utf8'});if(r.status)throw Error(r.stderr)}
const place=async()=>{const {runway:[a,b,c,d]}=await import('./airport-data.js'),f=.45;return {x:a+(c-a)*f,z:b+(d-b)*f,a:Math.atan2(-(c-a),-(d-b))}}
const view=async([q,far,chase])=>{
  const {p,camera,floor,onFrame,town,G}=await import('./game.js'),s=Math.sin(q.a),c=Math.cos(q.a),k=far?2.1:1
  window.__path=[]
  // It goes along with the ride but does not turn with it, so the slide shows against the lines of the runway.
  window.__view=chase?()=>{}:()=>{const back=far?9:4.6,up=far?5.2:2.7,over=far?4.5:2.6,y=floor(p.x,p.z);camera.position.set(p.x+s*back+c*over,y+up,p.z+c*back-s*over);camera.lookAt(p.x-s*1.5,y+.5,p.z-c*1.5);camera.fov=52;camera.updateProjectionMatrix()}
  if(window.__watching)return;window.__watching=true
  town.onRoad=()=>true // the runway holds as a street does
  const box=document.createElement('div');box.style.cssText='position:fixed;left:16px;bottom:14px;z-index:99999;font:600 22px sans-serif;color:#fff;background:#0009;padding:6px 10px;border-radius:4px';document.documentElement.append(box)
  onFrame(503,()=>window.__view())
  onFrame(701,()=>{box.textContent=p.ride?Math.round(Math.hypot(p.speed||0,p.side||0)*3.6)+' km/h · libisemine '+Math.round(Math.abs(p.drift||0)*57.3)+'°':'maas'})
  onFrame(205,()=>{for(const t of town.tiles.values())for(const o of [...t.cars,...t.walkers])if(o.actor&&Math.hypot(o.actor.position.x-p.x,o.actor.position.z-p.z)<70){o.actor.position.y-=60;o.actor.visible=false}})
}
const step=async([ms,keys])=>{
  const {G,p}=await import('./game.js');G.keys.clear();if(p.ride)for(const k of keys)G.keys.add(k) // let go once thrown off
  window.__pc.step(ms);await new Promise(r=>setTimeout(r,6))
  return {x:p.x,z:p.z,v:Math.hypot(p.speed||0,p.side||0),b:p.drift||0,skid:p.skid||0,ride:p.ride}
}
mkdirSync(join(out,'raw'),{recursive:true})
const {browser}=await launch({}),table={}
for(const [label,url] of sides)for(const snow of [false,true]){
  const list=scenes.filter(s=>!!s.snow===snow);if(!list.length)continue
  const {page,errors}=await open(browser,url,{size:[960,600],time:'13:00',season:snow?'winter':'summer',weather:'clear',hud:false,'no-freeze':true,init:clock},label)
  const q=await page.evaluate(place)
  await page.evaluate(q=>debug.teleport(q.x,q.z),q);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000});await page.waitForTimeout(snow?6000:3000)
  for(const s of list){
    await page.evaluate(sit,[s.ride,q.x,q.z,q.a,'skid']);await page.evaluate(view,[q,!!s.far,!!s.chase]);await page.waitForTimeout(500);await held(page)
    await page.evaluate(async([q,v])=>{const {p,G}=await import('./game.js');Object.assign(p,{x:q.x,z:q.z,a:q.a,speed:v,side:0,yaw:0,steer:0,slip:0,fall:0});G.keys.clear()},[q,s.v])
    const path=[],n=Math.round(s.secs*60)
    for(let i=0;i<n;i++){
      path.push(await page.evaluate(step,[1000/60,s.keys.findLast(([t])=>t<=i/60)[1]]))
      if(film&&i%2===0)await page.screenshot({path:join(out,'raw',`${s.name}-${label}-${String(i/2).padStart(3,'0')}.jpg`),type:'jpeg',quality:88})
    }
    if(!film)await page.screenshot({path:join(out,s.name+'-'+label+'.png')})
    const o=path[0],e=path.at(-1),row={slide:+(Math.max(...path.map(p=>Math.abs(p.b)))*57.3).toFixed(0),skid:+Math.max(...path.map(p=>p.skid)).toFixed(2),end:+(e.v*3.6).toFixed(0),ahead:+Math.max(...path.map(e=>-(e.x-o.x)*Math.sin(q.a)-(e.z-o.z)*Math.cos(q.a))).toFixed(1),aside:+(-(e.x-o.x)*Math.cos(q.a)+(e.z-o.z)*Math.sin(q.a)).toFixed(1),fell:s.ride===e.ride?0:+(path.findIndex(p=>!p.ride)/60).toFixed(2)}
    ;(table[s.name]??={})[label]=row;console.log(s.name.padEnd(12),label.padEnd(7),JSON.stringify(row))
    await page.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();window.__pc.hold(false)});await page.waitForTimeout(s.ride===e.ride?200:2500)
    if(film)ff(['-framerate','30','-i',join(out,'raw',`${s.name}-${label}-%03d.jpg`),'-vf',`drawtext=text='${label} · ${s.text}':x=14:y=12:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=7`,'-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'-'+label+'.mp4')])
  }
  if(errors.length)console.log(label,'page errors',errors)
  await page.close()
}
await browser.close()
writeFileSync(join(out,'skid.json'),JSON.stringify(table,null,1))
if(film&&sides.length>1){
  for(const s of scenes)ff([...sides.flatMap(([l])=>['-i',join(out,s.name+'-'+l+'.mp4')]),'-filter_complex','hstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'.mp4')])
  if(scenes.some(s=>s.name==='nurk-auto')&&scenes.some(s=>s.name==='nurk-sport'))ff(['-i',join(out,'nurk-auto.mp4'),'-i',join(out,'nurk-sport.mp4'),'-filter_complex','vstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,'nurk.mp4')])
}
