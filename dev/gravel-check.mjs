// B2265: one player drives along an unpaved road, another stands by and looks on, in two real pages on one server (docs/gravel.md): do
// both see the car rock at the same places, does dust fly behind it on both, and what does it do with a controller and by touch.
//   node dev/gravel-check.mjs --url http://127.0.0.1:9190 [--before http://127.0.0.1:9191] [--at x,z,heading] [--film] [--out dir] [--speed 14] [--ride Car]
import {mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {sit} from './test-street.mjs'
import {plug,hand} from './pad-hand.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/gravel')),film=!!opt('film'),speed=+opt('speed',14),type=String(opt('ride','Car')),seconds=+opt('seconds',7)
const [x,z,heading]=String(opt('at','-3036,23691,-164')).split(',').map(Number),a=-heading*Math.PI/180,ux=-Math.sin(a),uz=-Math.cos(a)
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:9190')]]
mkdirSync(join(out,'raw'),{recursive:true})
const watch=async id=>{
  const {G,p,onFrame,town,camera,floor}=await import('./game.js')
  window.__seen=[];window.__who=id
  // No traffic in the way; the one who looks on sees it from the verge.
  if(!window.__watching)onFrame(205,()=>{for(const t of town.tiles.values())for(const c of t.cars)if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<120){c.actor.position.y-=60;c.actor.visible=false}})
  if(!window.__watching&&id!=='me')onFrame(509.5,()=>{try{const o=G.actors.get(window.__who);if(!o)return;const [X,Z]=__view,q=o.position,d=Math.hypot(q.x-X,q.z-Z);camera.position.set(X,floor(X,Z)+1.7,Z);camera.lookAt(q.x,q.y+.5,q.z);camera.fov=Math.max(18,Math.min(50,700/d));camera.updateProjectionMatrix();window.__ran=(window.__ran||0)+1}catch(e){window.__err=String(e)}})
  if(!window.__watching)onFrame(700,()=>{
    const o=window.__who==='me'?{position:p}:G.actors.get(window.__who),s=test.lean.of(window.__who==='me'?'me':window.__who)??test.lean.of('player:'+window.__who)
    if(o&&__seen.length<4000)__seen.push([o.position.x,o.position.z,s?.roll||0,s?.h||0,G.rough||0,p.speed||0])
  })
  window.__watching=true;window.__dust=(test.puffs.total.dust||0)+(test.puffs.total.haze||0)
}
// Along the middle of the road as it lies: the nose is turned to where the road is 8 m ahead.
const drive=async([v])=>{
  const {p,G,town,onFrame,floor}=await import('./game.js')
  G.keys.clear();G.keys.add('KeyW');p.speed=v
  if(!window.__held){window.__held=true;onFrame(205,()=>{if(!window.__go)return
    let best=0,far=1e9;__line.forEach((q,i)=>{const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<far){far=d;best=i}})
    const t=__line[Math.min(__line.length-1,best+8)],w=Math.atan2(p.x-t[0],p.z-t[1]),d=Math.atan2(Math.sin(w-p.a),Math.cos(w-p.a));p.a+=Math.max(-.02,Math.min(.02,d));if(p.speed>window.__go)p.speed=window.__go})}
  window.__go=v
}
const {browser}=await launch({})
for(const [label,url] of sides){
  const pages=[]
  for(const who of ['sõitja','vaataja']){
    const wrap={newPage:async o=>{const c=await browser.newContext({...o,...who==='sõitja'&&{hasTouch:true},...film&&{recordVideo:{dir:join(out,'raw'),size:o.viewport}}});return c.newPage()}}
    pages.push(await open(wrap,url,{size:[960,540],time:'13:00',season:String(opt('season','summer')),weather:String(opt('weather','clear')),hud:!film&&who==='sõitja','no-freeze':true,init:who==='sõitja'?plug:undefined},label+' '+who))
  }
  const [A,B]=pages.map(o=>o.page)
  for(const page of [A,B]){await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000});await page.waitForTimeout(2500)}
  // The road's line, a point a metre, from the place on.
  const line=await A.evaluate(async([x,z,ux,uz])=>{
    const {town}=await import('./game.js'),ways=[...town.tiles.values()].flatMap(t=>t.ways).filter(w=>w.width>=4&&w.surface),pts=[[x,z]];let dx=ux,dz=uz
    for(let i=0;i<260;i++){
      let best=null;const X=pts.at(-1)[0]+dx,Z=pts.at(-1)[1]+dz
      for(const w of ways)for(let k=1;k<w.line.length;k++){const [a,b]=w.line[k-1],[c,d]=w.line[k],l=(c-a)**2+(d-b)**2||1,f=Math.max(0,Math.min(1,((X-a)*(c-a)+(Z-b)*(d-b))/l)),px=a+(c-a)*f,pz=b+(d-b)*f,o=Math.hypot(px-X,pz-Z);if(!best||o<best[2])best=[px,pz,o]}
      if(!best||best[2]>3)break
      const l=Math.hypot(best[0]-pts.at(-1)[0],best[1]-pts.at(-1)[1]);if(l<.3)break
      dx=(best[0]-pts.at(-1)[0])/l;dz=(best[1]-pts.at(-1)[1])/l;pts.push(best.slice(0,2))
    }
    return pts
  },[x,z,ux,uz])
  const s=line[0],t=line[Math.min(6,line.length-1)],turn=Math.atan2(s[0]-t[0],s[1]-t[1])
  await A.evaluate(l=>{window.__line=l},line)
  const id=await A.evaluate(sit,[type,...s,turn,'kruus'])
  const mid=line[Math.min(line.length-1,Math.round(speed*4.5))],nx=Math.cos(turn),nz=-Math.sin(turn)
  await B.evaluate(async([x,z,X,Z])=>{const {p,floor}=await import('./game.js');Object.assign(p,{x,z,y:floor(x,z)+.09,a:Math.atan2(x-X,z-Z)});window.__view=[X,Z]},[mid[0]+nx*9,mid[1]+nz*9,mid[0]+nx*3.6,mid[1]+nz*3.6])
  await A.waitForTimeout(2500);await A.evaluate(watch,'me');await B.evaluate(watch,id)
  await B.waitForTimeout(300);if(!film)console.log(label,'looks on from',JSON.stringify(await B.evaluate(async()=>{const {G,camera}=await import('./game.js');return {view:window.__view,camera:camera.position.toArray().map(Math.round),ran:window.__ran,err:window.__err,id:window.__who,at:G.actors.get(window.__who)?.position.toArray(),me:[(await import('./game.js')).p.x,(await import('./game.js')).p.z]}})))
  const shots=[];await A.evaluate(drive,[speed])
  for(const s of [.4,.5]){await A.waitForTimeout(seconds*1000*s);for(const [k,page] of [A,B].entries()){const f=join(out,`${label}-${k?'vaataja':'sõitja'}-${s}.png`);await page.screenshot({path:f});shots.push(f)}}
  await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();window.__go=0;G.keys.add('Space')})
  const [sa,sb]=await Promise.all([A,B].map(p=>p.evaluate(()=>window.__seen))),dust=await Promise.all([A,B].map(p=>p.evaluate(()=>(test.puffs.total.dust||0)+(test.puffs.total.haze||0)-window.__dust)))
  // The strongest rocking in each stretch of 4 m, as each page showed it.
  const by=l=>{const m=new Map();for(const [x,z,r,h] of l){const k=Math.floor(((x-s[0])*-Math.sin(turn)+(z-s[1])*-Math.cos(turn))/4);m.set(k,Math.max(m.get(k)||0,Math.abs(r)*2+Math.abs(h)))}return m}
  const ma=by(sa),mb=by(sb),keys=[...ma.keys()].filter(k=>mb.has(k)&&k>1),va=keys.map(k=>ma.get(k)),vb=keys.map(k=>mb.get(k)),mean=l=>l.reduce((p,q)=>p+q,0)/l.length,da=va.map(v=>v-mean(va)),db=vb.map(v=>v-mean(vb))
  const r=da.reduce((p,q,i)=>p+q*db[i],0)/Math.sqrt(da.reduce((p,q)=>p+q*q,0)*db.reduce((p,q)=>p+q*q,0)||1)
  console.log(label,`${line.length} m of road, ${keys.length} stretches of 4 m both saw; rocking mean ${mean(va).toFixed(4)} | ${mean(vb).toFixed(4)}, most ${Math.max(...va).toFixed(3)} | ${Math.max(...vb).toFixed(3)}, alike ${r.toFixed(2)}; dust puffs ${dust.join(' | ')}; most shake ${Math.max(...sa.map(q=>q[4])).toFixed(3)}; speed at the end ${sa.at(-1)[5].toFixed(1)} m/s`)
  if(!film){
    // The controller and the touch buttons drive it as well.
    const back=async()=>{await A.evaluate(async([x,z,a])=>{const {p,G,floor}=await import('./game.js');G.keys.clear();Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:0,side:0,yaw:0})},[...s,turn]);await A.waitForTimeout(700)}
    const now=()=>A.evaluate(async()=>{const {p}=await import('./game.js');return {v:+p.speed.toFixed(1),a:+p.a.toFixed(2)}})
    await back();const h=hand(A);await h.set('RT',1);await A.waitForTimeout(1800);await h.axes([.6,0]);await A.waitForTimeout(500);console.log(label,'controller',await now(),'from',+turn.toFixed(2));await h.rest()
    await back();const cdp=await A.context().newCDPSession(A),b=await A.evaluate(()=>{const r=document.querySelector('.gas').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
    const put=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[b]:[]})
    await put('touchStart');await A.waitForTimeout(1800);console.log(label,'touch, the Gaas button',await now());await put('touchEnd')
  }
  for(const o of pages)if(o.errors.length)console.log(label,'page errors',o.errors.slice(0,4))
  const v=[A,B].map(p=>p.video());for(const p of [A,B])await p.context().close()
  if(film)for(const [i,q] of v.entries())renameSync(await q.path(),join(out,`${label}-${i?'vaataja':'sõitja'}.webm`))
}
await browser.close()
