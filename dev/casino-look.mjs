// B2083, B2084: pictures and measures of the casino from the concept's camera places. Needs a DEBUG=1 server. Style tamm is the game's own room
// (public/plugins/kasiino); meri is the sample of the VIP floor to come (B2234, dev/casino/), which this script hands to the page.
//   node dev/casino-look.mjs --url http://127.0.0.1:9100 --out .debug/kasiino [--style tamm,meri] [--eye wide,bar] [--size 1080x640] [--speed] [--phone] [--renderer webgpu] [--time 21:00]
import {parseArgs} from 'node:util'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},out:{type:'string',default:'.debug/kasiino'},style:{type:'string',default:'tamm'},eye:{type:'string'},size:{type:'string',default:'1080x640'},speed:{type:'boolean'},phone:{type:'boolean'},renderer:{type:'string',default:'webgl'},time:{type:'string',default:'20:20'}}})
mkdirSync(o.out,{recursive:true});const here=fileURLToPath(new URL('./casino/',import.meta.url)),t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s  '+s)
const {browser}=await launch(),{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...o.phone&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:false,renderer:o.renderer},'Mari')
page.on('pageerror',e=>say('ERROR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))say('console '+m.text().slice(0,400))})
// The samples' modules, as if they stood in public/casino/; what they need of the game is the game's own.
await page.route('**/casino/*.js',r=>{const f=join(here,r.request().url().split('/casino/')[1].split('?')[0]);return existsSync(f)?r.fulfill({contentType:'text/javascript',body:readFileSync(f,'utf8').replace(/from '\.\/(?!hall|meri)/g,"from '../")}):r.abort()})
try{
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000})
  await page.evaluate(async()=>{
    window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    const r=test.renderer,cam=test.camera,old=r.render.bind(r);window.eye=null
    r.render=(s,c)=>{const v=window.eye;if(c===cam&&v){cam.fov=v[6]||55;cam.position.set(v[0],v[1],v[2]);cam.lookAt(v[3],v[4],v[5]);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);if(test.casino?.rooms&&g.w.game?.id==='kasiino')test.casino.show(cam);const me=g.G.actors.get('me');if(me)me.visible=false}return old(s,c)}
  })
  // The whole frame, from its first pass until the card is through with it (readPixels, or the WebGPU queue's word), one frame at a time.
  const speed=n=>page.evaluate(async n=>{window.eye=n&&eyes[n];const R=test.renderer,gpu=R.backend?.device,gl=gpu?null:R.getContext(),px=new Uint8Array(4),old=R.render,list=[];let calls=0,tris=0,first=0,c0=0,t0=0
    R.render=(s,c)=>{first||=performance.now();const i=R.info.render,c1=gpu?i.drawCalls:0,t1=gpu?i.triangles:0;old(s,c);const q=i.drawCalls??i.calls;c0+=q-(q<c1?0:c1);t0+=i.triangles-(q<c1?0:t1)} // WebGPU counts on from pass to pass
    await new Promise(requestAnimationFrame);first=c0=t0=0
    const end=performance.now()+3000;while(performance.now()<end){await new Promise(requestAnimationFrame);if(!first)continue;if(gpu)await gpu.queue.onSubmittedWorkDone();else gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);list.push(performance.now()-first);calls=Math.max(calls,c0);tris=Math.max(tris,t0);first=c0=t0=0}
    R.render=old;list.sort((a,b)=>a-b);return {frames:list.length,median:+list[list.length>>1].toFixed(1),p95:+list[list.length*.95|0].toFixed(1),calls,tris}},n)
  if(o.speed){await page.evaluate(()=>debug.teleport(1953,471));await page.waitForTimeout(1500);await page.waitForFunction(()=>debug.ready(),null,{timeout:60000});await page.waitForTimeout(4000);say('tänav '+JSON.stringify(await speed(null)));await page.evaluate(async()=>{test.enter(test.plugins.find(q=>q.id==='maakler'))});await page.waitForTimeout(3000);say('maakleri saal '+JSON.stringify(await speed(null)))}
  for(const id of o.style.split(',')){
    const names=await page.evaluate(async([id,phone])=>{
      if(g.w.game)test.exit()
      if(id==='tamm'){test.casino.make();test.enter(test.plugins.find(q=>q.id==='kasiino'));window.room={get stats(){const {stats:s}=test.casino.rooms;return {...s,people:test.casino.folk.list.length}}}
        window.eyes={wide:[0,2.7,14.3,0,3.85,-6,60],gallery:[-13,6.5,10.8,2.5,1.9,-3.5,58],table:[-5.5,2.15,7.5,-8.1,.98,3.7,50],ceiling:[1.3,1.4,11.2,-.3,7.4,-1.5,64],bar:[3.9,1.85,7.4,-.7,1.95,0,54],machines:[11.9,1.75,5.2,15.6,1.35,-1.2,56],stage:[-5.6,2.1,-1.6,.6,2.5,-13,56],in:[7.2,1.7,7.9,-3,3.2,-3,64],
          foyer:[1.6,2.1,26.9,-.6,2.1,19,66],foyer2:[-5.4,2.2,16.2,4.6,1.6,24.5,66],cash:[2.6,1.8,19.6,9,1.5,19.3,58],coat:[-2.6,1.8,20.6,-9,1.4,19.3,58],poker:[-7.2,2.5,-11.6,-15.5,1.2,-20,62],poker2:[-14,1.8,-11.3,-13.7,1.6,-24,62],vip:[12.4,6.5,-11.2,14,6.4,-15,60],salon:[-12.6,6.5,-11.2,-13.9,6.4,-15,60],stairs:[2.2,1.9,-4.6,9.5,2.6,-10,60],lift:[-12.4,1.7,10.2,-16.4,1.5,12.8,56],back:[0,2.6,-6.6,0,3.4,15,64],cross:[-13.2,1.8,-7,4,2,8,64]}
        return Object.keys(eyes)}
      const H=await import('./casino/hall.js'),S=(await import('./casino/'+id+'.js'))[id];window.room=H.sample(S,phone?{mirror:false,few:true}:{});window.eyes={...H.eyes,...S.eyes};test.enter(room);return Object.keys(eyes)},[id,o.phone])
    await page.waitForTimeout(1500);say(id+' '+JSON.stringify(await page.evaluate(()=>room.stats)))
    for(const n of o.eye?o.eye.split(','):names){await page.evaluate(n=>{window.eye=eyes[n]},n);await page.waitForTimeout(700);await page.screenshot({path:join(o.out,id+(o.phone?'-telefon-':'-')+n+'.png')})}
    if(o.speed)for(const n of ['wide','gallery','in'])say(id+' '+n+' '+JSON.stringify(await speed(n)))
    say(id+' done')
  }
}finally{if(errors.length)console.log(errors.slice(0,5).join('\n'));await browser.close()}
