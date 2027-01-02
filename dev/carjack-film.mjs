// B2426: somebody's car is taken, picture by picture with a held clock: node dev/carjack-film.mjs --url http://127.0.0.1:8692 --out film.mp4
//   [--mood scared|angry|pleading|holds|fights] [--seats driver,right] [--type Car] [--kind taxi|police] [--crash] [--side left|right]
//   [--cam front|behind|close|high|game] [--long 9] [--stills 0.5,1,2] [--nofilm] [--renderer own|webgpu|webgl] [--at x,z] [--box]  (--box: the player hits back)
// A car of the traffic with such people is looked for near --at and made to stand. Needs ffmpeg. Invented players only.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8692'},out:{type:'string',default:'.debug/carjack.mp4'},mood:{type:'string',default:'scared'},seats:{type:'string',default:'driver'},type:{type:'string',default:'Car'},
  kind:{type:'string',default:''},crash:{type:'boolean'},side:{type:'string',default:'left'},cam:{type:'string',default:'front'},long:{type:'string',default:'9'},stills:{type:'string',default:''},nofilm:{type:'boolean'},renderer:{type:'string'},at:{type:'string'},
  box:{type:'boolean'},time:{type:'string',default:'13:00'},size:{type:'string',default:'960x540'},fps:{type:'string',default:'20'}}})
const fps=+o.fps,wait=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch({webgpu:!!o.renderer&&o.renderer!=='webgl'})
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m&&m.pong)delete m.pong;return m}}`
let bad=1
try{
  const {page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:false,init:deaf,...o.renderer?{renderer:o.renderer}:{}},'film')
  await page.evaluate(async()=>{window.g=await import('./game.js');window.rules=await import('./car-people-rules.js');window.fists=await import('./local-npcs.js')})
  const film=()=>page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('film');return on})
  for(let i=0;i<40&&!await film();i++)await wait(500)
  const go=(x,z)=>page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},[x,z])
  if(o.at)await go(...o.at.split(',').map(Number))
  await wait(3000)
  const look=()=>page.evaluate(([mood,seats,type,kind,taken])=>{
    const list=[];for(const t of g.town.tiles.values())for(const c of t.cars)if(!c.stolen&&!c.crash&&c.actor.parent&&c.actor.visible&&c.type===type&&(kind?c[kind]:!c.taxi&&!c.police&&!c.mupo)&&c.actor.position.y>-50){
      const all=rules.peopleOf(c);if(all.map(q=>q.seat).join()!==seats||mood&&rules.temper(c.id,all[0])!==mood)continue
      list.push({id:c.id,d:Math.hypot(c.actor.position.x-g.p.x,c.actor.position.z-g.p.z)})}
    return list.sort((a,b)=>a.d-b.d)[0]||null},[o.kind==='police'?'':o.mood,o.seats,o.type,o.kind])
  const places=[[700,-500],[-900,300],[1500,500],[300,1300],[-1800,-700],[2600,900],[3800,-300]]
  let c=null,q=null;const s=o.side==='left'?-1:1,at=(r,f)=>({x:q.x+Math.cos(q.a)*r-Math.sin(q.a)*f,z:q.z-Math.sin(q.a)*r-Math.cos(q.a)*f})
  // It stands; the player beside it, a little way off. One that drives off the map meanwhile is no use: another.
  const stand=()=>page.evaluate(id=>{const c=test.carjack.find(id);if(!c)return null;c.hold=g.net.now()/1000+900;const q=c.actor.position;return q.y<-50?null:{x:q.x,y:q.y,z:q.z,a:c.actor.rotation.y,v:c.speed}},c.id)
  for(let n=0;n<5&&!q;n++){
    c=null;for(let i=0;i<90&&!c;i++){c=await look();if(!c){if(i%8===7&&places.length)await go(...places.shift());await wait(700)}}
    if(!c)throw Error('no such car near')
    await stand();await wait(2500);q=await stand();if(!q)continue
    await go(at(s*2.7,-1.6).x,at(s*2.7,-1.6).z);await wait(2500);await film();q=await stand()
  }
  if(!q)throw Error('the car has gone')
  if(o.crash){await page.evaluate(id=>test.accident.crash(id),c.id);await wait(7000)}
  // The camera where it was asked for, or where nothing is in between.
  const cams={front:[s*5.2,5,1.9],behind:[s*4.6,-6,2],close:[s*3.6,3.1,1.6],high:[s*7,3,6]},wish=cams[o.cam]?[cams[o.cam],...Object.values(cams),[s*1.2,7,2],[s*1.2,-7.5,2.2],[s*2.6,5,2.2]]:[[0,0,0]]
  const clear=await page.evaluate(async([list,mid])=>{const {inside}=await import('./city.js');return list.findIndex(c=>{for(let u=0;u<=1;u+=.05){const x=mid.x+(c.x-mid.x)*u,z=mid.z+(c.z-mid.z)*u;if(g.G.walls.some(b=>b.h>g.p.y+1.5&&inside(b,x,z,.6)))return false}return true})},[wish.map(w=>at(w[0],w[1])),at(s*1.6,0)])
  const where=wish[Math.max(0,clear)]
  await page.evaluate(([p,cam,mid])=>{g.p.x=p.x;g.p.z=p.z;g.p.a=p.a
    const y=g.floor(cam.x,cam.z)+cam.h,ty=g.floor(mid.x,mid.z)+.9,yaw=Math.atan2(-(mid.x-cam.x),-(mid.z-cam.z)),pitch=Math.atan2(y-ty,Math.hypot(mid.x-cam.x,mid.z-cam.z))
    if(!cam.h)return;const aim=()=>{g.camera.position.set(cam.x,y,cam.z);g.camera.rotation.set(-pitch,yaw,0,'YXZ')};g.onFrame(502.1,aim);g.onFrame(505.9,aim)},
    [{...at(s*2.7,-1.6),a:q.a+s*Math.PI/2},{...at(where[0],where[1]),h:where[2]},at(s*1.6,0)]);await wait(2500);await film()
  await held(page)
  const still=o.stills?o.stills.split(',').map(Number):[],log=[]
  const ff=o.nofilm?null:spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',o.out])
  let k=0,hit=0
  for(let t=-.6;t<+o.long;t+=1/fps){
    if(t>=0&&!c.begun){c.begun=true;await page.evaluate(id=>test.carjack.begin(id),c.id)}
    await page.evaluate(ms=>{if(window.__cut?.active?.())window.__cut.stop('film');window.__pc.step(ms)},1000/fps);if(Math.round(t*fps)%5===0)await wait(20) // the server's word comes by its own clock
    const state=await page.evaluate(id=>{const s=test.carjack.scenes.get(id),all=[...test.carjack.crowd];return {own:!!test.carjack.own,ride:g.p.ride,fight:!!s?.fight?.q.fig,people:s?.people.map(q=>q.seat+':'+q.state+(q.fig?'*':'')),crowd:all.map(m=>m.did?.do+' '+m.x.toFixed(1)+','+m.z.toFixed(1)),health:Math.round(g.stats.health),seen:g.G.actors.get('me')?.visible}},c.id)
    if(o.box&&state.fight&&t>hit){hit=t+1.4;if(t>6)await page.evaluate(id=>{const f=test.carjack.scenes.get(id).fight.q.fig;[...fists.locals].find(e=>e.body===f)?.hit('blow',g.p)},c.id)}
    const due=k<still.length&&t>=still[k];if(!ff&&!due)continue
    const shot=await page.screenshot({type:'jpeg',quality:88});if(ff&&!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))
    if(due){writeFileSync(o.out.replace(/\.mp4$/,'-'+String(still[k]).replace('.','_')+'.jpg'),shot);log.push([still[k],state]);k++}
  }
  if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
  for(const l of log)console.log(JSON.stringify(l))
  console.log(c.id,errors.length?'VEAD: '+errors.join(' | '):'KORRAS');bad=errors.length?1:0
}catch(e){console.log('VIGA',e.message)}
await browser.close();process.exit(bad)
