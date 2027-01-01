// B2386: the flags in the wind, picture by picture with a held clock (docs/cloth.md).
//   node dev/flag-film.mjs --url http://127.0.0.1:8687 --scenes column,hermann --out .debug/flags [--renderer own|webgl] [--seconds 5] [--stills 1,3]
// Each scene is filmed once for each of its winds (strength as G.wind: 0 a calm, .45 a usual day, 1.7 a storm), trees and all in the same one.
// --stills: seconds kept as pictures; --nofilm: only those; --bare: without the cloths.
// --view x,y,z,tx,ty,tz --at x,z --name old: a camera of one's own, also on a server from before the cloths. Needs ffmpeg for the film.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8687'},scenes:{type:'string',default:'column'},out:{type:'string',default:'.debug/flags'},renderer:{type:'string',default:'own'},
  seconds:{type:'string',default:'5'},size:{type:'string',default:'960x540'},fps:{type:'string',default:'30'},time:{type:'string',default:'13:00'},stills:{type:'string',default:''},nofilm:{type:'boolean'},winds:{type:'string'},bare:{type:'boolean'},view:{type:'string'},at:{type:'string'},name:{type:'string',default:'view'},season:{type:'string',default:'summer'}}})
// at: where the player goes; eye, look: the camera's place and what it looks at, [x, z, metres above the ground there] or
// beside a flag: off: [to the right, up, on] of it in metres; of one that moves, by the way it goes.
const scenes={
  column:{at:[540,500],eye:[519.5,492,5],look:[510,479.5,9],winds:[0,.45,1.7]},
  hermann:{find:()=>globalThis.test.cloth.flags.find(f=>f.size[0]>7),off:[-13,3,17],winds:[0,.45,1.7]},
  kardla:{at:[-113372,47478],find:()=>globalThis.test.cloth.flags.filter(f=>f.size[0]===1.7).sort((a,b)=>Math.hypot(a.own?.x-globalThis.g.p.x,a.own?.z-globalThis.g.p.z)-Math.hypot(b.own?.x-globalThis.g.p.x,b.own?.z-globalThis.g.p.z))[0],off:[8,-1.5,12],winds:[.45,1.7]},
  bus:{at:[541,594],before:()=>{globalThis.test.motorcade.host('FI')},find:()=>globalThis.fastest(.3),off:[2.1,.35,1.9],winds:[.45]},
  // The line starts where it will: the player goes there.
  motorcade:{at:[488,1300],before:()=>{globalThis.test.motorcade.host('FI')},find:()=>{
    const m=globalThis.test.motorcade,l=globalThis.test.cloth.flags.filter(f=>f.size[0]===.42&&f.own?.fixed&&f.ref.deref()?.visible);if(!m.line){m.host('FI');m.spawn()}
    const f=l[0];if(f&&f.own.far>70&&!(globalThis.__went>Date.now()-4000)){globalThis.__went=Date.now();globalThis.debug.teleport(f.own.x+6,f.own.z+6)}
    return globalThis.fastest(.42)},off:[1.9,.5,1.6],winds:[.45]},
  // The yacht of the quay's show, under way at seven metres a second.
  boat:{at:[-400,-2600],before:async()=>{const y=await import('/yacht.js'),s=y.display('film',{x:-400,z:-2700,a:1.2},0x25406b);globalThis.g.onFrame(483.4,dt=>{s.pose.x-=Math.sin(1.2)*7*dt;s.pose.z-=Math.cos(1.2)*7*dt})},find:()=>globalThis.fastest(1.05),off:[6,1.2,-4],winds:[.45]},
}
if(o.view){scenes.view={at:o.at.split(',').map(Number),view:o.view.split(',').map(Number),name:o.name,winds:[.45]};o.scenes='view'}
const fps=+o.fps,wait=ms=>new Promise(r=>setTimeout(r,ms)),stills=o.stills?o.stills.split(',').map(Number):[]
mkdirSync(o.out,{recursive:true})
const own=/own|webgpu/.test(o.renderer),{browser}=await launch({webgpu:own})
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m&&m.pong)delete m.pong;return m}}`
try{
  const {page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:o.season,time:o.time,weather:'clear','no-freeze':true,renderer:o.renderer,init:deaf},'film')
  await page.evaluate(async()=>{
    window.g=await import('./game.js')
    // The worst of all cloths so far: how much stretched, how near the mast, whether whole.
    window.__worst=[0,1,1];window.g.onFrame(991.5,()=>{const l=window.test.cloth?.loom();if(!l)return;for(const f of window.test.cloth.flags)if(f.own?.id>=0){const a=[0,1,3].map(k=>l.ask(f.own.id,k));if(a[0]>window.__worst[0]){window.__worst[0]=a[0];window.__worst[3]=f.size[0]+' '+f.own.put+' '+Math.hypot(f.own.wx,f.own.wz).toFixed(1)}window.__worst[1]=Math.min(window.__worst[1],a[1]);window.__worst[2]=Math.min(window.__worst[2],a[2])}})
    window.fastest=size=>window.test.cloth.flags.filter(f=>f.size[0]===size&&f.own?.fixed&&f.own.level>=0&&Math.hypot(f.own.vx,f.own.vz)>4).sort((a,b)=>a.own.far-b.own.far)[0]
    // The wind of the scene, after the city's (wind.js 312), for the trees too.
    window.__wind=null;window.g.onFrame(312.5,()=>{if(window.__wind!==null){window.g.G.wind=window.__wind;window.test.wind.power.value=window.__wind}})
  })
  if(o.bare)await page.evaluate(()=>{window.test.cloth.stats.on=false})
  const uncut=()=>page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('film');return !!on})
  for(let i=0;i<16;i++){await uncut();await wait(500)}
  for(const name of o.scenes.split(',')){
    const q=scenes[name]
    if(q.at)await page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<400;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},q.at)
    await page.evaluate(()=>debug.flyMode(false));await wait(4000);await uncut()
    if(q.before)await page.evaluate(f=>{return (0,eval)('('+f+')')()},q.before.toString())
    for(const wind of o.winds?o.winds.split(',').map(Number):q.winds){
      await page.evaluate(w=>{window.__wind=w},wind)
      if(q.find)for(let i=0;i<120;i++){if(await page.evaluate(f=>!!(0,eval)('('+f+')')()?.own?.fixed,q.find.toString()))break;await wait(500)}
      const seen=await page.evaluate(([q,find])=>{
        window.__find=find?(0,eval)('('+find+')'):null;window.__f=window.__find?.()??null;window.__q=q
        window.__aim=()=>{
          let e,t
          if(q.view){e=q.view.slice(0,3);t=q.view.slice(3)}
          else if(q.eye){const at=([x,z,h])=>[x,window.g.floor(x,z)+h,z];e=at(q.eye);t=at(q.look)}
          else{const f=window.__f;if(!f?.own)return null;const {x,y,z,vx,vz}=f.own,w=f.size[0]*.35,v=Math.hypot(vx,vz),[a,h,b]=q.off
            if(v>1){const k=window.__way??=[vx/v,vz/v];k[0]+=(vx/v-k[0])*.1;k[1]+=(vz/v-k[1])*.1;const [X,Z]=k;t=[x-X*w,y-f.size[1]*.5,z-Z*w];e=[x-Z*a+X*b,y+h,z+X*a+Z*b]}else{t=[x+w,y-f.size[1]*.5,z];e=[x+a,y+h,z+b]}}
          const dx=t[0]-e[0],dy=t[1]-e[1],dz=t[2]-e[2];debug.flyMode(true,{x:e[0],y:e[1],z:e[2],yaw:Math.atan2(-dx,-dz),pitch:-Math.atan2(dy,Math.hypot(dx,dz))});return [e,t]
        };return window.__aim()
      },[{...q,find:undefined,before:undefined},q.find?.toString()])
      console.log(name,wind,JSON.stringify(seen))
      await wait(name==='boat'?15000:2500);await held(page);await page.evaluate(()=>{window.__way=null})
      for(let k=0;k<(wind?180:420);k++)await page.evaluate(ms=>{window.__aim();window.__pc.step(ms)},1000/fps)
      const file=o.out+'/'+(q.name||name)+'-'+String(wind).replace('.','_')
      const ff=o.nofilm?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','22','-movflags','+faststart',file+'.mp4'])
      let k=0
      for(let t=0;t<+o.seconds;t+=1/fps){
        await page.evaluate(ms=>{if(!window.__q.eye&&!window.__q.view)window.__aim();window.__pc.step(ms)},1000/fps)
        const due=k<stills.length&&t>=stills[k];if(!ff&&!due)continue
        const shot=await page.screenshot({type:'jpeg',quality:90});if(ff&&!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))
        if(due)writeFileSync(file+'-'+String(stills[k++]).replace('.','_')+'.jpg',shot)
      }
      if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
      console.log(JSON.stringify(await page.evaluate(()=>({...window.test.cloth?.stats,worst:window.__worst,wind:window.g.G.wind}))))
      await page.evaluate(()=>window.__pc.hold(false))
    }
  }
  console.log(errors.length?'VEAD: '+errors.slice(0,8).join(' | '):'KORRAS')
}finally{await browser.close()}
