// B2083: pictures and measures of the casino's sample rooms (dev/casino/), the same camera places for every style. Needs a
// DEBUG=1 server; the rooms are handed to the page by this script, the game itself knows nothing of them.
//   node dev/casino-look.mjs --url http://127.0.0.1:9100 --out .debug/kasiino [--style tamm,meri] [--eye wide,bar] [--size 1080x640] [--speed] [--phone]
import {parseArgs} from 'node:util'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},out:{type:'string',default:'.debug/kasiino'},style:{type:'string',default:'tamm,meri'},eye:{type:'string'},size:{type:'string',default:'1080x640'},speed:{type:'boolean'},phone:{type:'boolean'},renderer:{type:'string',default:'webgl'}}})
mkdirSync(o.out,{recursive:true});const here=new URL('./casino/',import.meta.url).pathname,t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s  '+s)
const {browser}=await launch(),{page,errors}=await open(browser,o.url,{size:o.size.split('x').map(Number),season:'summer',time:'21:00',weather:'clear','no-freeze':true,hud:false,renderer:o.renderer},'Mari')
page.on('pageerror',e=>say('ERROR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))say('console '+m.text().slice(0,400))})
// A module that is not among the samples is the game's own.
await page.route('**/casino/*.js',r=>{const f=join(here,r.request().url().split('/casino/')[1].split('?')[0]);return existsSync(f)?r.fulfill({contentType:'text/javascript',body:readFileSync(f)}):r.fulfill({contentType:'text/javascript',body:`export * from '../${f.slice(here.length)}'`})})
try{
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000})
  await page.evaluate(async()=>{
    window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    const r=test.renderer,cam=test.camera,old=r.render.bind(r);window.eye=null
    r.render=(s,c)=>{const v=window.eye;if(c===cam&&v){cam.fov=v[6]||55;cam.position.set(v[0],v[1],v[2]);cam.lookAt(v[3],v[4],v[5]);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const me=g.G.actors.get('me');if(me)me.visible=false}return old(s,c)}
  })
  // The whole frame: every pass drawn and waited for (readPixels), summed from one frame to the next.
  const speed=n=>page.evaluate(async n=>{window.eye=n&&eyes[n];const R=test.renderer,gl=R.getContext(),px=new Uint8Array(4),old=R.render,list=[];let calls=0,tris=0,ms=0,c0=0,t0=0
    R.render=(s,c)=>{const t=performance.now();old(s,c);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);ms+=performance.now()-t;c0+=R.info.render.calls;t0+=R.info.render.triangles}
    const end=performance.now()+3000;while(performance.now()<end){await new Promise(requestAnimationFrame);if(ms)list.push(ms);calls=Math.max(calls,c0);tris=Math.max(tris,t0);ms=c0=t0=0}
    R.render=old;list.sort((a,b)=>a-b);return {frames:list.length,median:+list[list.length>>1].toFixed(1),p95:+list[list.length*.95|0].toFixed(1),calls,tris}},n)
  if(o.speed){await page.waitForTimeout(4000);say('tänav '+JSON.stringify(await speed(null)));await page.evaluate(async()=>{test.enter(test.plugins.find(q=>q.id==='maakler'))});await page.waitForTimeout(3000);say('maakleri saal '+JSON.stringify(await speed(null)))}
  for(const id of o.style.split(',')){
    const names=await page.evaluate(async([id,phone])=>{const H=await import('./casino/hall.js'),S=(await import('./casino/'+id+'.js'))[id];if(g.w.game)test.exit();window.room=H.sample(S,phone?{mirror:false,few:true}:{});window.eyes={...H.eyes,...S.eyes};test.enter(room);return Object.keys(eyes)},[id,o.phone])
    await page.waitForTimeout(1500);say(id+' '+JSON.stringify(await page.evaluate(()=>room.stats)))
    for(const n of o.eye?o.eye.split(','):names){await page.evaluate(n=>{window.eye=eyes[n]},n);await page.waitForTimeout(700);await page.screenshot({path:join(o.out,id+(o.phone?'-telefon-':'-')+n+'.png')})}
    if(o.speed)for(const n of ['wide','gallery','in'])say(id+' '+n+' '+JSON.stringify(await speed(n)))
    say(id+' done')
  }
}finally{if(errors.length)console.log(errors.slice(0,5).join('\n'));await browser.close()}
