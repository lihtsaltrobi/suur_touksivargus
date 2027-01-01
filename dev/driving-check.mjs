// B2388: everything that drives by itself, in a real page and with a held clock (docs/driving.md): a car left in the lane, one across a bus's lane, an ambulance, a
// blow from the side, a lorry with its trailer, the police of a chase at the fence of the roadworks, and a player's car into that fence. In each picture the rear axle
// of everybody in the neighbourhood is measured: how far it went sideways, and how much further somebody turned than the lock lets them. Ends with 1 when it did.
//   node dev/driving-check.mjs --url http://127.0.0.1:8689 [--scenes auto,buss,kiirabi,hoop,haagis,politsei,piire] [--out .debug/soit] [--name enne] [--seconds 14] [--nofilm]
// Also on a server from before, for the film. Two pages side by side: --pair (where the same cars are in both). Needs ffmpeg for the films.
import {parseArgs} from 'node:util'
import {spawn,spawnSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
import {sit} from './test-street.mjs'
import {specOf} from '../public/drive-rules.js'
import {hulls} from '../public/thing-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8689'},scenes:{type:'string',default:'auto,buss,kiirabi,hoop,haagis,politsei,piire'},out:{type:'string',default:'.debug/soit'},name:{type:'string',default:'parast'},
  seconds:{type:'string',default:'14'},size:{type:'string',default:'800x450'},nofilm:{type:'boolean'},pair:{type:'boolean'},time:{type:'string',default:'13:00'},renderer:{type:'string',default:'webgl'}}})
const fps=30,wait=ms=>new Promise(r=>setTimeout(r,ms))
// at: where the player stands; set: run in the page when the place is there, answers the camera {x,z: what it looks at, a: from which side, far, up, follow}.
const scenes={
  // park: where a car is to be left, found in the running game; near: who comes then.
  auto:{at:[541,594],park:({ahead}=globalThis)=>ahead(.1),near:({moving}=globalThis)=>moving().map(c=>({x:c.actor.position.x,z:c.actor.position.z,a:c.actor.rotation.y}))},
  buss:{at:[541,594],park:({far,town,route}=globalThis)=>{
    for(const v of town.transit.live.filter(v=>v.g.visible&&v.k.sections===1&&!v.k.rail).sort((a,b)=>far(a)-far(b))){
      const q=route.point(v.r,v.d+130,v.k.side);if(!q)continue
      if([...town.tiles.values()].some(t=>t.junctions?.some?.(j=>Math.hypot(j.x-q.x,j.z-q.z)<20)))continue
      return {x:q.x,z:q.z,a:Math.atan2(q.dx,q.dz)+Math.PI,turn:1.1}
    }
    return null},near:({town}=globalThis)=>town.transit.live.filter(v=>!v.k.rail)},
  // Everybody in a busy place for as long as --seconds says, sirens among them all the time: nobody sideways, no two in one another (apart()).
  koik:{at:[541,594],set:async({p,test,later}=globalThis)=>{
    const c=await import('./callout.js');for(let s=0;s<600;s+=6)later(s+.1,()=>{if(!test.callout.live.some(l=>l.phase==='come'))window.__sent=(window.__sent||0)+!!c.send(s%12?'fire':'ambulance',{x:p.x+(s*37%120)-60,y:p.y,z:p.z+(s*53%120)-60,id:'koik'+s})})
    return {x:p.x,z:p.z,a:.6,far:30,up:70}}},
  // Filmed from the moment a car is before it that has to let it by.
  kiirabi:{at:[541,594],set:async({p,test,town}=globalThis)=>{
    const c=await import('./callout.js'),l=test.callout.live.find(l=>l.kind==='ambulance'&&l.phase==='come');window.__tries=(window.__tries||0)+1
    if(!l){if(!test.callout.live.some(l=>Math.hypot(l.x-p.x,l.z-p.z)<70))c.send('ambulance',{x:p.x,y:p.y,z:p.z,id:'proov'+window.__tries});return null}
    const before=[...town.tiles.values()].flatMap(t=>t.cars).some(c=>{const q=c.actor.position,x=q.x-l.x,z=q.z-l.z,on=-x*Math.sin(l.a)-z*Math.cos(l.a);return !c.off&&c.wheel?.on!==false&&on>9&&on<26&&Math.abs(x*Math.cos(l.a)-z*Math.sin(l.a))<2.6&&Math.cos(c.actor.rotation.y-l.a)>.8})
    if(!before&&window.__tries<380||Math.hypot(l.x-p.x,l.z-p.z)>90||Math.hypot(l.x-p.x,l.z-p.z)<30)return null
    const {t0}=l;return {who:()=>{const q=test.callout.live.find(q=>q.t0===t0);return q&&{x:q.x,z:q.z,a:q.a}},far:14,up:30,late:40}}},
  hoop:{at:[-1990,1290],fast:5,set:({moving,test,g,later}=globalThis)=>{const c=moving()[0];if(!c)return null;const a=c.actor.rotation.y;later(1,()=>{if(g.G.nudge)g.G.nudge(c,{vx:Math.cos(a)*3.2-Math.sin(a)*c.speed*.6,vz:-Math.sin(a)*3.2-Math.cos(a)*c.speed*.6,w:1.6,blow:3.2});else test.accident.blow(c.id,[Math.cos(a)*3.2,-Math.sin(a)*3.2,1.6])});return {who:()=>({x:c.actor.position.x,z:c.actor.position.z,a}),far:9,up:14}}},
  // The next lorry with a trailer that comes to a corner anywhere on the map's loaded part: the player goes to the corner.
  haagis:{at:[12852,-5730],set:({town,p,g}=globalThis)=>{
    const t=(window.viewNow?.()??g.net.now())/1000
    const was=window.__lorry;window.__lorry=null;(window.__tried??=new Set())
    if(was&&!was.c.off&&was.c.actor.visible&&Math.hypot(was.c.actor.position.x-was.x,was.c.actor.position.z-was.z)>3)return {who:()=>({x:was.c.actor.position.x,z:was.c.actor.position.z,a:.6}),far:16,up:34}
    for(const c of [...town.tiles.values()].flatMap(t=>t.cars)){
      if(!c.turns||window.__tried.has(c)||c.off||c.stolen||c.crash||Math.abs(c.actor.position.y-g.floor(c.actor.position.x,c.actor.position.z))>.8||c.actor.position.y<-50||c.actor.position.x>4e5)continue
      const u=c.way.now(t).u,q=m=>({...c.way.at(u+m)}),a=q(1),at=[24,28,32].find(m=>!q(m+18).gone&&Math.cos(q(m).heading-a.heading)>.9&&Math.cos(q(m+12).heading-a.heading)<.5);if(!at)continue
      const o=q(at+6);Object.assign(p,{x:o.x+Math.cos(a.heading)*14,z:o.z-Math.sin(a.heading)*14,fall:0});p.y=g.floor(p.x,p.z)+.1
window.__tried.add(c);window.__lorry={c,x:c.actor.position.x,z:c.actor.position.z};return null
    }
    return null}},
  // The patrol car is put before the fence, the player stands behind it.
  politsei:{at:[-1990,1290],fast:1.5,set:async({p,test,g,town,onFrame}=globalThis)=>{
    const e=window.__fence||=test.streetEvents.force('toru',{at:Date.now()-60e3}),cars=[...town.tiles.values()].flatMap(t=>t.cars)
    if(!window.__chase){window.__chase=true;Object.assign(p,{x:e.x+Math.sin(e.a)*30,z:e.z+Math.cos(e.a)*30,fall:0});p.y=g.floor(p.x,p.z)+.1;onFrame(150,()=>{if(window.__hunt){g.w.wanted=28;g.w.crime||='chase'}})}
    const [a,b]=[...town.tiles.values()].flatMap(t=>t.things||[]).filter(q=>q.kind==='barrier'&&Math.hypot(q.x-e.x,q.z-e.z)<12),c=cars.filter(c=>c.police&&!c.off&&!c.crash&&c.actor.parent&&c.actor.position.y>-50&&c.actor.position.x<4e5)[0];if(!b||!c)return null
    const l=Math.hypot(a.x-b.x,a.z-b.z),u=(a.x-b.x)/l,v=(a.z-b.z)/l,q=c.actor.position
    Object.assign(p,{x:b.x-u*26,z:b.z-v*26,fall:0});p.y=g.floor(p.x,p.z)+.1
    window.__hunt=true;g.w.wanted=28;g.w.crime||='chase';q.x=a.x+u*13;q.z=a.z+v*13;q.y=g.floor(q.x,q.z)+.08;c.actor.rotation.y=Math.atan2(u,v)
    if(!(await import('./police-play.js')).takeUp(c))return null
    return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,a:Math.atan2(u,v)+.4,far:12,up:30}}},
  // ride: where the player gets into a car before the clock is held; then it drives straight on.
  piire:{at:[541,594],ride:async({test,town}=globalThis)=>{
    window.__event||=test.streetEvents.force('toru',{at:Date.now()-60e3});await new Promise(r=>setTimeout(r,4000))
    const [a,b]=[...town.tiles.values()].flatMap(t=>t.things||[]).filter(q=>q.kind==='barrier');if(!b)return null
    const l=Math.hypot(a.x-b.x,a.z-b.z),u=(a.x-b.x)/l,v=(a.z-b.z)/l;return [a.x+u*26,a.z+v*26,Math.atan2(u,v)]},
    set:({p,test,g,later}=globalThis)=>{window.__hunt=false;g.w.wanted=0;const e=window.__event,c=test.streetEvents.drawn[0];later(1,()=>{p.speed=12;g.G.keys.add('KeyW')});later(3.5,()=>{g.G.keys.delete('KeyW');g.G.keys.add('Space')});later(6,()=>g.G.keys.delete('Space'));return {x:e.x,z:e.z,a:e.a+.5,far:10,up:14,own:true}}}
}
const spec=Object.fromEntries([...Object.keys(hulls),'Car'].map(t=>{const k=specOf(t);return [t,{back:k.back,tight:k.tight,long:k.long,wide:k.wide}]}))
const inPage=spec=>{
  const g=window.g,{town,p,onFrame,net,floor}=g;Object.assign(window,{town,p});window.__laters=[];window.__view=null
  window.far=v=>Math.hypot(v.x-p.x,v.z-p.z)
  window.later=(s,f)=>__laters.push([__n+s*30,f]);window.__n=0
  const wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI,was=new Map(),W=window.__worst={slid:0,steps:0,most:{}}
  window.moving=()=>[...town.tiles.values()].flatMap(t=>t.cars).filter(c=>!c.off&&!c.stolen&&!c.crash&&c.actor.visible&&c.actor.position.y>-50&&c.speed>5&&!(c.mv?.shift)).sort((a,b)=>Math.hypot(a.actor.position.x-p.x,a.actor.position.z-p.z)-Math.hypot(b.actor.position.x-p.x,b.actor.position.z-p.z))
  // A straight place some way further on for one that drives.
  window.ahead=turn=>{
    for(const c of moving())for(const more of [14,18,22,10]){const t=(window.viewNow?.()??net.now())/1000,u=c.way.now(t).u,[f,q,r]=[-4,0,4].map(s=>({...c.way.at(u+more+s)}));if(q.gone||r.gone||f.gone||Math.hypot(q.x-p.x,q.z-p.z)>130)continue
      const d=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),a=d(f,q);if(Math.abs(wrap(d(q,r)-a))>.05)continue
      return {x:q.x,z:q.z,a:a+Math.PI,turn}}
    return null
  }
  const see=(key,kind,x,z,a,k)=>{const w=was.get(key);was.set(key,[x,z,a,__n]);if(!w||w[3]!==__n-1)return
    const X=x+Math.sin(a)*k.back,Z=z+Math.cos(a)*k.back,U=w[0]+Math.sin(w[2])*k.back,V=w[1]+Math.cos(w[2])*k.back,on=Math.hypot(X-U,Z-V);if(on>4)return
    const mid=w[2]+wrap(a-w[2])/2,side=Math.abs((X-U)*Math.cos(mid)-(Z-V)*Math.sin(mid)),turn=Math.max(0,Math.abs(wrap(a-w[2]))-on/k.tight)*k.back,m=Math.max(side,turn)
    W.steps++;const o=W.most[kind]??={most:0,over:0,steps:0};o.steps++;if(m>.06){o.over++;W.slid++}if(m>o.most){o.most=+m.toFixed(3);o.who=key+' at '+x.toFixed(1)+','+z.toFixed(1)+' picture '+__n+' ('+[w[0],w[1],w[2],x,z,a].map(n=>+n.toFixed(2))+')'}}
  // No two bodies in one another, whoever they are. Boxes, 20 cm let be; a blow may press them together for some pictures, more than FEW is a fault.
  const FEW=5,met=new Map(),cut=(a,b)=>{
    const dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>20||Math.abs(dz)>20||Math.abs(a.y-b.y)>2)return false
    const s=Math.sin(a.a),c=Math.cos(a.a),u=Math.sin(b.a),v=Math.cos(b.a),C=Math.abs(s*u+c*v),S=Math.abs(s*v-c*u),l=a.long-.2,w=a.wide-.1,p=b.long-.2,q=b.wide-.1
    return Math.abs(dx*s+dz*c)<l+p*C+q*S&&Math.abs(dx*c-dz*s)<w+p*S+q*C&&Math.abs(dx*u+dz*v)<p+l*C+w*S&&Math.abs(dx*v-dz*u)<q+l*S+w*C}
  function apart(){
    const all=[],near=(x,z)=>Math.hypot(x-p.x,z-p.z)<110,add=(id,x,y,z,a,k,v,more)=>{if(near(x,z))all.push({id,x,y,z,a,long:k.long,wide:k.wide,v:v||0,more})}
    for(const t of town.tiles.values())for(const c of t.cars){const q=c.actor.position;if(c.off||q.y<-50||c.actor.visible===false)continue;add((c.pursuit?'politsei ':'auto ')+c.type+' '+c.id,q.x,q.y,q.z,c.actor.rotation.y,spec[c.type]||spec.Car,c.speed,c.crash?'avarii':'')}
    for(const v of town.transit.live)if(!v.k.rail&&v.g.visible)for(const q of v.pieces||[])add('buss '+(v.id??v.name),q.x,q.y,q.z,q.a,{long:1,wide:1.2},v.speed)
    for(const c of test.callout?.live||[])add('kutse '+c.kind+' '+c.t0,c.x,c.y,c.z,c.a,spec[c.kind==='fire'?'Truck':'Van'],c.v,c.phase+' '+(net.now()/1000-c.t0).toFixed(1)+' s, stops '+c.stops)
    W.bodies=Math.max(W.bodies||0,all.length)
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.id===b.id||!cut(a,b))continue
      const key=a.id+' | '+b.id,m=met.get(key)?.last>=__n-2?met.get(key):{first:__n,n:0,a:{...a},b:{...b}};m.n++;m.last=__n;met.set(key,m)
      if(m.n===FEW+1){W.through++;m.key=key;(W.met??=[]).push(m)}}
  }
  onFrame(992,()=>{
    if(!window.__pc?.on)return;__n++
    for(const l of __laters)if(l[0]===__n)l[1]()
    for(const t of town.tiles.values())for(const c of t.cars){const q=c.actor.position;if(c.off||c.wheel?.b&&(c.wheel.b[5]||c.wheel.b[6])||q.y<-50||Math.hypot(q.x-p.x,q.z-p.z)>(c.actor.userData.unseen===true?55:110))continue;see(c.id,c.pursuit?'politsei':c.crash?'avarii':'auto',q.x,q.z,c.actor.rotation.y,spec[c.type]||spec.Car)}
    for(const v of town.transit.live)if(!v.k.rail&&v.g.visible&&Math.hypot(v.x-p.x,v.z-p.z)<58)see('buss'+(v.id??v.name),'buss',v.x,v.z,v.a??0,{back:v.k.axles?v.k.axles[0].slice(1).reduce((n,q)=>n+q[0],0)/(v.k.axles[0].length-1):3,tight:7})
    for(const [i,c] of (test.callout?.live||[]).entries())see('kutse'+i+c.kind,'kutse',c.x,c.z,c.a,spec[c.kind==='fire'?'Truck':'Van'])
    apart()
  })
  onFrame(503,()=>{const e=window.__eye;if(!e||!window.__pc?.on)return;g.camera.position.set(e[0],e[1],e[2]);g.camera.lookAt(e[3],e[4],e[5]);g.camera.updateProjectionMatrix()})
  window.__aim=()=>{window.__eye=null
    if(window.__cut?.active?.())window.__cut.stop('soit')
    const v=window.__view;if(!v)return null;const q=v.who?v.who():v;if(!q)return null
    const a=v.from??(v.from=v.who?(q.a||0)+(v.by??.2):v.a),y=floor(q.x,q.z),x=q.x+Math.sin(a)*v.far,z=q.z+Math.cos(a)*v.far
    if(v.own)window.__eye=[x,y+v.up,z,q.x,y+1,q.z] // the player drives: the keys are its own, only the picture is taken from there
    else debug.flyMode(true,{x,y:y+v.up,z,yaw:a,pitch:Math.atan2(v.up-1,v.far)})
    return [q.x,q.z]
  }
}
mkdirSync(o.out,{recursive:true})
const {browser}=await launch({webgpu:/own|webgpu/.test(o.renderer)});let bad=0
// The server's clock runs on while the page's is held: what it says of the time and of late buses is left out, this page's own word stands.
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m){delete m.pong;delete m.late}return m}}`
const go=async(page,[x,z])=>{await page.evaluate(async([x,z])=>{debug.flyMode(false);debug.teleport(x,z);for(let i=0;i<600;i++){await new Promise(r=>setTimeout(r,100));if(window.__cut?.active?.())window.__cut.stop('soit');if(i>20&&debug.ready()&&!debug.landing)break}},[x,z]);await wait(4000)}
const start=async label=>{
  const {page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:false,renderer:o.renderer,init:deaf},label)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.route=await import('./transit.js');window.viewNow=(await import('./view-clock.js').catch(()=>({}))).viewNow});await page.evaluate(inPage,spec);return {page,errors}
}
try{
  const {page,errors}=await start('soit');await page.evaluate(()=>{window.onFrame=g.onFrame})
  if(o.pair){
    const two=await start('teine'),all=[page,two.page];for(const q of all)await go(q,[541,594]);await wait(25000)
    const rows=[],near=[]
    for(let n=0;n<30;n++){
      // Both pages at one moment of the shared clock: what each has for its cars, asked for at once and carried to that moment by speed.
      const [a,b]=await Promise.all(all.map(q=>q.evaluate(()=>({t:g.net.now()/1000,cars:[...g.town.tiles.values()].flatMap(t=>t.cars).filter(c=>!c.off&&!c.crash&&!c.stolen&&c.actor.position.y>-50).map(c=>[c.id,c.actor.position.x,c.actor.position.z,c.actor.rotation.y,c.speed])}))))
      const by=new Map(b.cars.map(c=>[c[0],c]));for(const c of a.cars){const q=by.get(c[0]);if(!q)continue;const on=(a.t-b.t)*q[4];const m=Math.hypot(c[1]-q[1]+Math.sin(q[3])*on,c[2]-q[2]+Math.cos(q[3])*on);rows.push(m);if(Math.hypot(c[1]-541,c[2]-594)<90)near.push(m)}
      await wait(2500)
    }
    for(const [what,l] of [['all of the nine tiles',rows],['within 90 m of both players',near]]){l.sort((x,y)=>x-y);const at=f=>l[l.length*f|0]?.toFixed(2);console.log('two pages,',what+':',l.length,'compared, apart: half under',at(.5),'m, 75 % under',at(.75),'m, 90 % under',at(.9),'m; the same within 1 m',(100*l.filter(m=>m<1).length/l.length).toFixed(0)+' %')}
    await two.page.close()
  }else for(const name of o.scenes.split(',')){
    const s=scenes[name];await page.evaluate(()=>{window.__hunt=false;window.g.w.wanted=0});await go(page,s.at)
    let view=null;await page.evaluate(()=>{window.__n=0;window.__laters.length=0})
    if(s.ride){const q=await page.evaluate(f=>(0,eval)('('+f+')')(),s.ride.toString());if(!q){console.log(name,'has nothing to drive into');continue}const [x,z,a]=q;await page.evaluate(sit,['Car',x,z,a,'piire']);await wait(800)}
    if(s.park){
      let q=null;for(let i=0;i<80&&!q;i++){q=await page.evaluate(f=>(0,eval)('('+f+')')(),s.park.toString());if(!q)await wait(500)}
      if(!q){console.log(name,'found no place');bad=1;continue}
      await page.evaluate(sit,['Car',q.x,q.z,q.a+q.turn,'proov']);await wait(1500)
      await page.evaluate(async([x,z,a])=>{test.breakables.leave();for(let i=0;i<60&&g.p.ride;i++)await new Promise(r=>setTimeout(r,50));Object.assign(g.p,{x:x+Math.cos(a)*16,z:z-Math.sin(a)*16});g.p.y=g.floor(g.p.x,g.p.z)+.1},[q.x,q.z,q.a])
      await wait(1500);await held(page)
      view={x:q.x+Math.sin(q.a)*9,z:q.z+Math.cos(q.a)*9,a:q.a+.4,far:12,up:30}
      for(let i=0;i<400;i++){
        const near=await page.evaluate(([f,q])=>(0,eval)('('+f+')')().some(c=>{const dx=q.x-c.x,dz=q.z-c.z,on=-dx*Math.sin(c.a)-dz*Math.cos(c.a),off=dx*Math.cos(c.a)-dz*Math.sin(c.a);return on>18&&on<42&&Math.abs(off)<2.5}),[s.near.toString(),q]);if(near)break
        await page.evaluate(ms=>{for(let n=0;n<8;n++)window.__pc.step(ms)},1000/fps)
      }
      await page.evaluate(v=>{window.__view=v},view)
    }else await held(page)
    const steps=n=>page.evaluate(async n=>{for(let i=0;i<n;i++){window.__pc.step(1000/30);if(i%10===9)await new Promise(r=>setTimeout(r,5))}},n)
    for(let i=0;i<400&&!view;i++){view=await page.evaluate(async f=>{const v=await (0,eval)('('+f+')')();window.__view=v;return v&&{...v,who:!!v.who}},s.set.toString());if(!view)await steps(30)}
    if(!view){console.log(name,'found nobody to film');bad=1;await page.evaluate(()=>window.__pc.hold(false));continue}
    await steps(12);await wait(1200);await page.evaluate(()=>{const W=window.__worst;W.slid=W.steps=W.through=0;W.most={};W.met=[];W.bodies=0})
    const file=o.out+'/'+name+'-'+o.name,ff=o.nofilm?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','15','-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','24','-movflags','+faststart',file+'.mp4'])
    for(let n=0;n<+o.seconds*fps;n++){
      const seen=await page.evaluate(ms=>{const q=window.__aim();window.__pc.step(ms);return q},1000/fps)
      if(!seen&&n>90&&view.who&&!view.late)break
      if(ff&&n%2===0){const shot=await page.screenshot({type:'jpeg',quality:85});if(!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))}
    }
    if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));spawnSync('ffmpeg',['-v','error','-y','-i',file+'.mp4','-vf','fps='+(s.fast||1)+',scale=480:-1,tile=4x4','-frames:v','1',file+'.jpg'])}
    const w=await page.evaluate(()=>window.__worst);const {met,...rest}=w;console.log(name,JSON.stringify(rest));for(const m of met||[])console.log('  in one another:',JSON.stringify(m));if(w.slid||w.through)bad=1
    await page.evaluate(()=>{window.__view=null;window.__pc.hold(false)})
  }
  console.log(errors.length?'VEAD: '+errors.slice(0,8).join(' | '):bad?'VEAD: somebody sideways or in another':'KORRAS')
}finally{await browser.close()}
process.exit(bad)
