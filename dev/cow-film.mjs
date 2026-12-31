// B2206: a cow going over, picture by picture with a held clock: node dev/cow-film.mjs --url http://127.0.0.1:8680 --out film.mp4 [--at x,z] [--cam side|behind|front|push] [--then chase|walk] [--edge] [--stills a,b,c]
// --stills: seconds of the act kept as pictures beside the film.  Needs ffmpeg.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8680'},out:{type:'string',default:'.debug/cow.mp4'},at:{type:'string',default:'49284,35449'},cam:{type:'string',default:'side'},then:{type:'string',default:'chase'},stills:{type:'string',default:''},
  time:{type:'string',default:'21:30'},size:{type:'string',default:'960x540'},fps:{type:'string',default:'20'},id:{type:'string'},edge:{type:'boolean'},s:{type:'string',default:'1'},far:{type:'string',default:'6.5'},long:{type:'string',default:'0'},hud:{type:'boolean'},nofilm:{type:'boolean'}}})
const {browser}=await launch(),[X,Z]=o.at.split(',').map(Number),fps=+o.fps,wait=ms=>new Promise(r=>setTimeout(r,ms))
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m&&m.pong)delete m.pong;return m}}`
const {page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:!!o.hud,init:deaf},'film')
await page.evaluate(async()=>{window.g=await import('./game.js')})
await page.waitForFunction(()=>window.__cut?.active?.(),null,{timeout:22000}).catch(()=>{});await page.evaluate(()=>window.__cut?.stop?.('film'))
await page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}test.herds.wish(true)},[X,Z+4]);await wait(5000)
// The opening film may come late: waited for and stopped before anything is held.
for(let i=0;i<50;i++){if(await page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('film');return on}))break;await wait(500)}
await wait(1500)
const c=await page.evaluate(([id,edge])=>{const l=test.cowTip.cows(80);if(edge)return l.filter(c=>c.does==='stand').sort((a,b)=>Math.hypot(b.x-b.h[0],b.z-b.h[1])-Math.hypot(a.x-a.h[0],a.z-a.h[1]))[0];return id?l.find(c=>c.id===id):l.filter(c=>c.deep>0).sort((a,b)=>b.deep-a.deep)[0]||l.filter(c=>c.does==='stand')[0]},[o.id,o.edge]);if(!c){console.log('VIGA siin pole seisvat lehma');await browser.close();process.exit(1)}
console.log('lehm',JSON.stringify(c))
// --edge: the cow nearest the fence, pushed towards it.
const s=o.edge?(Math.cos(c.a)*(c.x-c.h[0])-Math.sin(c.a)*(c.z-c.h[1])>0?1:-1):+o.s
// The player stands where the pusher does; the camera to the side of it all.
await page.evaluate(([c,s])=>{const r=-s*.86;g.p.x=c.x+Math.cos(c.a)*r;g.p.z=c.z-Math.sin(c.a)*r;g.p.a=c.a-s*Math.PI/2;g.p.y=g.floor(g.p.x,g.p.z)+.09},[c,s]);await wait(1500)
// Once she is getting up, whoever did it backs away.
const back={x:c.x-Math.cos(c.a)*s*4.6+Math.sin(c.a)*2.5,z:c.z+Math.sin(c.a)*s*4.6+Math.cos(c.a)*2.5}
const act=await page.evaluate(([id,s,then,prey])=>{window.__act=test.cowTip.replay({id,s,then,in:1e7,prey});return window.__act},[c.id,s,o.then,back])
// Camera: right|ahead of her in metres, on the side she falls to (side), from behind or in front of her, or on the pusher's side (push).
const cams={side:[1,.55],behind:[.45,-1],front:[.5,1],push:[-1,-.75]},[cr,cf]=cams[o.cam],cl=Math.hypot(cr,cf)
await page.evaluate(([c,right,ahead,s])=>{
  const at=(r,f)=>[c.x+Math.cos(c.a)*r-Math.sin(c.a)*f,c.z-Math.sin(c.a)*r-Math.cos(c.a)*f],[mx,mz]=at(s*.5,0),[x,z]=at(s*.5+right,ahead),y=g.floor(x,z)+1.7,ty=g.floor(mx,mz)+.8
  debug.flyMode(true,{x,y,z,yaw:Math.atan2(-(mx-x),-(mz-z)),pitch:Math.atan2(y-ty,Math.hypot(mx-x,mz-z))})
},[c,s*cr/cl*+o.far,cf/cl*+o.far,s]);await wait(1500)
await held(page)
const R=await page.evaluate(async()=>{const r=await import('./cow-tip-rules.js');return {off:r.offAt(window.__act)}}),total=+o.long||R.off+(o.then==='chase'?6:5),still=o.stills?o.stills.split(',').map(Number):[]
await page.evaluate(()=>{const a=window.__act,d=Math.round(g.net.now()+900)-a.at;a.at+=d;a.until+=d;for(const q of new Set([...a.trail,a.end].filter(Boolean)))q[3]+=d})
const ff=o.nofilm?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',o.out])
let k=0;const log=[]
for(let t=-.9;t<total;t+=1/fps){
  await page.evaluate(ms=>{if(window.__cut?.active?.())window.__cut.stop('film');window.__pc.step(ms)},1000/fps)
  if(t>R.off-3.4)await page.evaluate(([q,v])=>{const p=debug.fly.held,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.05)return;const k=Math.min(1,v/d);p.x+=dx*k;p.z+=dz*k;p.y=g.floor(p.x,p.z)+.09},[back,1.7/fps])
  const due=k<still.length&&t>=still[k];if(!ff&&!due)continue
  const shot=await page.screenshot({type:'jpeg',quality:88});if(ff&&!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))
  if(due){const {writeFileSync}=await import('node:fs');writeFileSync(o.out.replace(/\.mp4$/,'-'+String(still[k]).replace('.','_')+'.jpg'),shot);log.push([still[k],await page.evaluate(([id,h])=>{const q=test.cowTip.shown().find(q=>q.id===id),o=test.cowTip.figure(id);if(!q)return q;const {mesh}=o.userData,g=mesh.geometry.attributes.position,v=mesh.position.clone();let low=9,out=0;for(let i=0;i<g.count;i+=3){mesh.applyBoneTransform(i,v.fromBufferAttribute(g,i));v.applyMatrix4(mesh.matrixWorld);low=Math.min(low,v.y-window.g.floor(v.x,v.z));out=Math.max(out,Math.hypot(v.x-h[0],v.z-h[1]))}return {...q,low,out}},[c.id,c.h||[0,0]])]);k++}
}
if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
console.log(JSON.stringify(log.map(([t,q])=>[t,q&&'kalle '+q.roll.toFixed(2),q&&'madalaim '+q.low.toFixed(2),q&&'keskelt '+q.out.toFixed(2)])));console.log(errors.length?'VEAD: '+errors.join(' | '):'KORRAS '+total.toFixed(1)+' s');await browser.close();process.exit(errors.length?1:0)
