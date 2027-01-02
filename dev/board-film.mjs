// B2449, B2453: a parked car's doors, picture by picture with a held clock: node dev/board-film.mjs --url http://127.0.0.1:8697 --out film.mp4
//   [--types Car,SUV,Van] (one after another) [--paint 3366cc] [--side left|right] [--from back|front|far] [--kind taxi|police]
//   [--cam side|front|back|game] [--long 3.5] [--stills .5,1,2] [--nofilm] [--other] (a second player's page films it) [--hold L,RR] (pictures only: those doors
//   stand open) [--time 23:00] [--renderer own|webgl] [--at x,z] [--exit] (and out again). Needs ffmpeg. Invented players only.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8697'},out:{type:'string',default:'.debug/board.mp4'},types:{type:'string',default:'Car'},paint:{type:'string',default:'b3262b'},side:{type:'string',default:'left'},from:{type:'string',default:'back'},
  kind:{type:'string',default:''},cam:{type:'string',default:'back'},long:{type:'string',default:'3.6'},stills:{type:'string',default:''},nofilm:{type:'boolean'},other:{type:'boolean'},hold:{type:'string',default:''},time:{type:'string',default:'13:00'},renderer:{type:'string'},
  at:{type:'string',default:'700,-500'},size:{type:'string',default:'960x540'},fps:{type:'string',default:'20'},exit:{type:'boolean'},crush:{type:'string',default:''}}})
const fps=+o.fps,wait=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch({webgpu:!!o.renderer&&o.renderer!=='webgl'})
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m&&m.pong)delete m.pong;return m}}`
const s=o.side==='left'?-1:1;let bad=1
const start=async(name,held_)=>{
  const {page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:false,...held_?{init:deaf}:{},...o.renderer?{renderer:o.renderer}:{}},name)
  await page.evaluate(async()=>{window.g=await import('./game.js')})
  const film=()=>page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('film');return on});for(let i=0;i<30&&!await film();i++)await wait(500)
  await page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},o.at.split(',').map(Number));await wait(2500);await film()
  return {page,errors,film}
}
try{
  const one=await start('esimene',true),two=o.other?await start('teine',true):null,eye=two||one
  // A level place by the road with room round it.
  const q=await one.page.evaluate(()=>{const {G,p,town,floor}=g;for(let r=0;r<90;r+=3)for(let i=0;i<16;i++){const x=p.x+Math.sin(i/16*6.28)*r,z=p.z+Math.cos(i/16*6.28)*r
    if([[0,0],[4,0],[-4,0],[0,5],[0,-5],[7,4],[-7,4],[7,-4],[-7,-4]].every(([a,b])=>!G.walls.some(w=>Math.abs(w.x-x-a)<w.w/2+1.5+Math.abs(w.d)&&Math.abs(w.z-z-b)<w.d/2+1.5+Math.abs(w.w))&&Math.abs(floor(x+a,z+b)-floor(x,z))<.12))return {x:+x.toFixed(2),z:+z.toFixed(2),a:0}}return {x:p.x,z:p.z,a:0}})
  const at=(r,f)=>({x:q.x+r,z:q.z-f}),stand={back:[2.2,-2.4],front:[2.2,2.6],far:[-2.3,-1]}[o.from],ff=o.nofilm||o.hold?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',o.out])
  const cams={side:[s*5.6,-.3,1.7],front:[s*4.2,3.4,1.7],back:[s*4.4,-3.6,1.8],close:[s*2.9,-1.6,1.55]},where=cams[o.cam]
  let n=0,going=false
  for(const type of o.types.split(',')){
    const id='film-'+type+'-'+Date.now()%1e6
    await one.page.evaluate(([id,type,q,paint,kind,crush,p])=>{const put=n=>g.net.change({['ride:'+id]:{id,type,x:q.x,z:q.z,a:q.a,wear:crush.length?Math.max(...crush):0,...crush.length&&{crush},color:paint,owner:null,...kind==='taxi'&&{taxi:true},...kind==='police'&&{police:true}}},()=>{},()=>{if(n)setTimeout(()=>put(n-1),150)});put(20)
      Object.assign(g.p,{x:p.x,z:p.z,a:p.a,ride:''})},[id,type,q,parseInt(o.paint,16),o.kind,o.crush?o.crush.split(',').map(Number):[],{...at(s*stand[0],stand[1]),a:s*(o.from==='far'?-1:1)*Math.PI/2}])
    if(two)await two.page.evaluate(p=>Object.assign(g.p,p),at(where[0]*1.5,where[1]*1.5))
    if(where)await eye.page.evaluate(([cam,mid])=>{const y=g.floor(cam.x,cam.z)+cam.h,ty=g.floor(mid.x,mid.z)+.85,yaw=Math.atan2(-(mid.x-cam.x),-(mid.z-cam.z)),pitch=Math.atan2(y-ty,Math.hypot(mid.x-cam.x,mid.z-cam.z))
      window.__aim=()=>{g.camera.position.set(cam.x,y,cam.z);g.camera.rotation.set(-pitch,yaw,0,'YXZ')};if(!window.__aims){window.__aims=true;g.onFrame(502.1,()=>__aim());g.onFrame(505.9,()=>__aim());g.onFrame(598,()=>__aim())}},[{...at(where[0],where[1]),h:where[2]},at(s*.5,.1)])
    if(going)for(const q of [one,two])await q?.page.evaluate(()=>window.__pc.on=true)
    for(let i=0;i<60;i++){await wait(150);if(going)for(const q of [one,two])await q?.page.evaluate(ms=>window.__pc.step(ms),50);if(await eye.page.evaluate(id=>!!g.G.parked.get(id)?.children.length,id))break}
    await eye.film()
    if(o.hold){
      for(let k=0;k<2;k++){await wait(900);for(const k of o.hold.split(','))console.log(type,k,await eye.page.evaluate(([id,k])=>test.board.hold(id,k[0]==='L'?-1:1,1,k.length>1),[id,k]))}
      await wait(1500);writeFileSync(o.out.replace(/\.\w+$/,'-'+type+'.jpg'),await eye.page.screenshot({type:'jpeg',quality:90}))
      console.log(type,JSON.stringify(await eye.page.evaluate(id=>{let n=0;g.G.parked.get(id).traverse(m=>{if(m.isMesh&&m.visible)n++});return {meshes:n}},id)))
    }else{
      await wait(1500);if(!going){await held(one.page);if(two)await held(two.page);going=true}
      const still=o.stills?o.stills.split(',').map(Number):[];let k=0,out=false
      for(let t=-.4;t<+o.long;t+=1/fps){
        if(t>=0&&n===0){n=1;await one.page.evaluate(id=>test.board.board(id),id)}
        if(o.exit&&!out&&t>+o.long-1.4){out=true;await one.page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e'}));setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',key:'e'})),60)})}
        for(const q of [one,two])await q?.page.evaluate(ms=>{if(window.__cut?.active?.())window.__cut.stop('film');window.__pc.step(ms)},1000/fps);await wait(two?25:Math.round(t*fps)%4?0:25)
        const due=k<still.length&&t>=still[k];if(!ff&&!due)continue
        const shot=await eye.page.screenshot({type:'jpeg',quality:88});if(ff&&!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))
        if(due){writeFileSync(o.out.replace(/\.mp4$/,'-'+type+'-'+String(still[k]).replace('.','_')+'.jpg'),shot);k++
          console.log(type,still[k-1],JSON.stringify(await one.page.evaluate(()=>({ride:g.p.ride,x:+g.p.x.toFixed(2),z:+g.p.z.toFixed(2),own:!!test.board.own,scenes:test.board.scenes.size}))))}
      }
      n=0
    }
    await one.page.evaluate(id=>{g.p.ride='';g.G.rideId='';g.net.change({['ride:'+id]:null},()=>{},()=>{})},id);await wait(300)
  }
  if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
  const errors=[...one.errors,...two?.errors||[]];console.log(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');bad=errors.length?1:0
}catch(e){console.log('VIGA',e.stack)}
await browser.close();process.exit(bad)
