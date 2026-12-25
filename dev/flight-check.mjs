// B1996: vehicles that leave the ground, in the running game on one or two servers (docs/physics.md): over a real street's
// crest and off a ramp that this script lays on a street, with numbers and one film side by side. The page's clock stands
// still and goes on by one picture at a time (held-clock.mjs).
//   node dev/flight-check.mjs --url http://127.0.0.1:8820 [--before http://127.0.0.1:8821] [--out dir] [--film] [--only ramp25] [--fps 60]
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/flight')),film=!!opt('film'),only=opt('only')
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:8820')]]
// ramp: height and length (m) of a wedge laid on the street, 0 for the street as it is. drive: what the keys do in the air.
const scenes=[
  {name:'kink',text:'päris tänava künka otsast üle, 90 km/h',ride:'Car',speed:25,secs:4},
  {name:'ramp25',text:'auto 90 km/h, ramp 1,6 m',ride:'Car',speed:25,ramp:[1.6,9],secs:4},
  {name:'moto25',text:'mootorratas 90 km/h, ramp 1,6 m',ride:'Moto',speed:25,ramp:[1.6,9],secs:4},
  {name:'touks9',text:'tõuks 32 km/h, ramp 0,6 m',ride:'Bolt',speed:9,ramp:[.6,4],gas:true,secs:5},
  {name:'rool25',text:'õhus rool, pidur',ride:'Car',speed:25,ramp:[1.6,9],secs:4,keys:['KeyA','KeyS']},
  {name:'korge',text:'katuselt alla, 7 m',ride:'Car',speed:20,ramp:[7,30],gas:true,secs:5.5}
]
// Round here is a street over a crest, and there a long straight level one.
const crest={x:264,z:335},level={x:-546,z:4037}
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a],{encoding:'utf8'});if(r.status)throw Error(r.stderr)}
const place=async([s,known])=>{ // known: the piece of street the first side found, so both drive the same one
  const {G,p,floor,town,camera,onFrame,net,scene}=await import('./game.js'),{T}=await import('./art.js')
  window.__cut?.stop?.('check');G.keys.clear();G.push=null
  if(p.ride){const key='ride:'+G.rideId;await new Promise(done=>{test.breakables.leave();const t=setInterval(()=>{if(!p.ride){clearInterval(t);done()}},30)});await new Promise(done=>net.change({[key]:null},done,done))}
  const near=[...town.tiles.values()].flatMap(t=>t.ways||[]).filter(w=>w.width>=5&&w.line.length>1)
  // Else the longest straight and level piece round here.
  const free=(x,z,y)=>!G.walls.concat(G.props).some(b=>b.h>y+.4&&Math.hypot((b.x??(b.minX+b.maxX)/2)-x,(b.z??(b.minZ+b.maxZ)/2)-z)<60&&(b.line?false:Math.abs((x-b.x)*Math.cos(b.a||0)-(z-b.z)*Math.sin(b.a||0))<b.w/2+1.4&&Math.abs((z-b.z)*Math.cos(b.a||0)+(x-b.x)*Math.sin(b.a||0))<b.d/2+1.4))
  // The camera's own lane beside the street (window.__view), free too.
  const wide=(s.ramp?.[0]>3?1.5:1)*7.5,seen=(x,z,ux,uz,h)=>[.6,1].every(k=>free(x+uz*wide*k,z-ux*wide*k,h))
  let best=known
  if(known);else if(s.ramp)for(const w of near)for(let i=1;i<w.line.length;i++){
    const [a,b]=w.line[i-1],[c,d]=w.line[i],L=Math.hypot(c-a,d-b);if(L<95)continue
    for(const dir of [1,-1]){
      const ux=(c-a)/L*dir,uz=(d-b)/L*dir,x0=(dir>0?a:c)-uz*1.6,z0=(dir>0?b:d)+ux*1.6;let lo=1e9,hi=-1e9,ok=true
      for(let u=0;u<95&&ok;u+=2){const x=x0+ux*u,z=z0+uz*u,h=floor(x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);ok=free(x,z,h)&&seen(x,z,ux,uz,h)}
      if(ok&&(!best||hi-lo<best.d))best={x:x0,z:z0,ux,uz,d:hi-lo}
    }
  }
  // Without a ramp: the crest round here that throws a car at this speed the highest, on a piece of street straight enough.
  else for(const w of near)for(const line of [w.line,[...w.line].reverse()]){
    const pts=[];let u=0
    for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],L=Math.hypot(c-a,d-b),ux=(c-a)/L,uz=(d-b)/L;for(;u<L;u++)pts.push({x:a+ux*u-uz*1.7,z:b+uz*u+ux*1.7,ux,uz});u-=L}
    for(const q of pts)q.h=floor(q.x,q.z)
    for(let i=45;i<pts.length-40;i++){
      const o=pts[i-45],e=pts[i],lift=e.h+(e.h-pts[i-4].h)/4*10-9.81*(10/s.speed)**2/2-pts[i+10].h
      if(o.ux*pts[i+35].ux+o.uz*pts[i+35].uz<.995||best&&lift<=best.lift||pts.slice(i-45,i+40).some((q,j,l)=>j&&Math.abs(q.h-l[j-1].h)>.4||!free(q.x,q.z,q.h)))continue
      best={x:o.x,z:o.z,ux:o.ux,uz:o.uz,lift,mid:45,name:w.name}
    }
  }
  if(!best)return null
  const {x,z,ux,uz}=best;if(best.name)console.info(best.name)
  window.__own??=town.height;town.height=window.__own;window.__ramp?.removeFromParent()
  if(s.ramp){
    const [high,long]=s.ramp,at0=30,wide=4,own=window.__own
    town.height=(X,Z,y)=>{const h=own(X,Z,y),u=(X-x)*ux+(Z-z)*uz-at0,v=(X-x)*uz-(Z-z)*ux;return u>0&&u<long&&Math.abs(v)<wide/2+.5?h+high*u/long:h}
    // Laid once more before the drive: the heights of a tile further off come later still.
    window.__lay=()=>{
    window.__ramp?.removeFromParent()
    const g=new T.BufferGeometry(),q=(u,v,up)=>{const X=x+ux*(at0+u)+uz*v,Z=z+uz*(at0+u)-ux*v;return [X,own(X,Z)+.1+up,Z]},A=q(0,-2,0),B=q(0,2,0),C=q(long,-2,high),D=q(long,2,high),E=q(long,-2,-.1),F=q(long,2,-.1)
    g.setAttribute('position',new T.Float32BufferAttribute([A,B,C,C,B,D, C,D,E,E,D,F, A,C,E, B,F,D].flat(),3));g.computeVertexNormals()
    window.__ramp=new T.Mesh(g,new T.MeshStandardMaterial({color:0xc98a45,side:T.DoubleSide,roughness:.8}));window.__ramp.castShadow=window.__ramp.receiveShadow=true;scene.add(window.__ramp)
    }
    window.__lay()
  }else window.__lay=null
  const a=Math.atan2(-ux,-uz)
  p.x=x;p.z=z;p.y=floor(x,z)+.09
  let got=false;for(let i=0;i<5&&!got;i++){got=await test.breakables.enter(s.ride,x,z,a,'check'+Math.random().toString(36).slice(2,7));if(!got)await new Promise(r=>setTimeout(r,500))}
  if(!got)throw Error('did not get into '+s.ride)
  Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:s.speed,side:0,yaw:0,steer:0,wear:0,crush:undefined,fall:0});G.vy=0;G.grounded=true;p.chill=true
  // From the side, going along with it at the height of the street: from over the street, where no house stands.
  window.__view=()=>{
    const e=G.actors.get('me')?.position||p,k=s.ride==='Bolt'?.6:s.ramp?.[0]>3?1.5:1,u=(e.x-x)*ux+(e.z-z)*uz+2.5,g=window.__own(x+ux*u,z+uz*u,e.y)
    // A real street has houses close by: from behind there, low.
    if(!s.ramp){const b=u-9.5;camera.position.set(x+ux*b+uz*2.4,window.__own(x+ux*b,z+uz*b,e.y)+1.3,z+uz*b-ux*2.4);camera.lookAt(e.x,(g+e.y)/2+.6,e.z);camera.fov=42;camera.updateProjectionMatrix();return}
    camera.position.set(x+ux*u+uz*7.5*k,g+1.7,z+uz*u-ux*7.5*k);camera.lookAt(x+ux*(u-1.5),(g+e.y)/2+.8,z+uz*(u-1.5));camera.fov=62;camera.updateProjectionMatrix()
  }
  if(!window.__hooked){
    window.__hooked=true;onFrame(503,()=>window.__view())
    onFrame(205,()=>{for(const t of town.tiles.values())for(const c of [...t.cars,...t.walkers])if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<60){c.actor.position.y-=60;c.actor.visible=false}})
  }
  return {...best,ride:p.ride}
}
const run=([ms,keys,gas])=>new Promise(async done=>{
  const {G,p,floor}=await import('./game.js')
  G.keys.clear();if(G.grounded===false)for(const k of keys)G.keys.add(k);else if(gas)G.keys.add('KeyW')
  if(window.__cut?.active())window.__cut.stop('check')
  window.__pc.step(ms);await 0
  const o=G.actors.get('me')
  done({x:p.x,y:p.y,z:p.z,a:p.a,v:Math.hypot(p.speed||0,p.side||0),up:G.grounded===false,over:p.y-.09-floor(p.x,p.z,p.y-.9),hit:G.hit||0,pitch:o?.rotation.x,ride:p.ride,wear:p.wear||0,heard:test.suspension?.heard.thumps,dust:Object.values(test.puffs.total).reduce((a,b)=>a+b,0)})
})
mkdirSync(out,{recursive:true})
const t0=performance.now()
const {browser}=await launch({}),table={},spots={}
for(const [label,url] of sides){
  const {page,errors}=await open(browser,url,{size:[960,540],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true,init:clock},label)
  let here=null
  for(const s of scenes){
    if(only&&!String(only).split(',').includes(s.name))continue
    const at=s.ramp?level:crest
    if(here!==at){await page.evaluate(()=>window.__pc.hold(false));await page.evaluate(([x,z])=>debug.teleport(x,z),[at.x,at.z]);await page.waitForTimeout(800);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000});await page.waitForFunction(()=>!test.loading?.active);
      // The heights of the ground come a little after the houses: until they stand still, and are not the flat 0 before them.
      await page.waitForFunction(async()=>{const {p,floor,town}=await import('./game.js'),g=window.__ground??={n:-1,t:0},n=town.ground+':'+floor(p.x,p.z).toFixed(3);if(g.n!==n){g.n=n;g.t=performance.now()};return Math.abs(floor(p.x,p.z))>.5&&performance.now()-g.t>2500},null,{timeout:60000,polling:300})
      here=at}
    for(const fps of film?[60]:String(opt('fps','30,60,144')).split(',').map(Number)){
      await page.evaluate(()=>window.__pc.hold(false));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
      const q=await page.evaluate(place,[s,spots[s.name]]);spots[s.name]=q;if(!q)throw Error('no free street for '+s.name)
      // Once the player has got in (acts.js boarding holds the brake), back to the start at full speed.
      await page.waitForTimeout(1600);await page.waitForFunction(()=>!test.loading?.active,null,{timeout:60000});await held(page)
      await page.evaluate(async([q,v])=>{window.__lay?.();const {p,floor}=await import('./game.js');Object.assign(p,{x:q.x,z:q.z,a:Math.atan2(-q.ux,-q.uz),y:floor(q.x,q.z)+.09,speed:v,side:0,yaw:0,wear:0})},[q,s.speed])
      const path=[],dir=join(out,s.name+'-'+label);if(film)mkdirSync(dir,{recursive:true})
      let pic=0
      for(let i=0;i<Math.round(s.secs*fps);i++){path.push(await page.evaluate(run,[1000/fps,s.keys||[],s.gas]));if(film&&i%2===0)await page.screenshot({path:join(dir,String(pic++).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92})}
      if(opt('trace'))for(const [i,o] of path.entries())if(o.up||path[i-1]?.up||path[i+1]?.up)console.log(i,JSON.stringify(o))
      for(const [i,o] of path.entries())if(i&&o.wear>path[i-1].wear+.01)console.log('  '+s.name,'dented at',(i/fps).toFixed(2)+' s',o.wear.toFixed(2),o.up?'in the air':o.hit?'landing':'on the ground')
      const air=path.filter(o=>o.up),first=path.findIndex(o=>o.up),turned=first<0?0:Math.max(...air.map(o=>Math.abs(o.a-path[first].a)))
      const flights=path.reduce((n,o,i)=>n+(o.up&&!path[i-1]?.up),0)
      const row={way:+Math.hypot(path.at(-1).x-path[0].x,path.at(-1).z-path[0].z).toFixed(1),air:+(air.length/fps).toFixed(2),flights,over:+Math.max(...path.map(o=>o.over)).toFixed(2),far:air.length?+Math.hypot(air.at(-1).x-air[0].x,air.at(-1).z-air[0].z).toFixed(1):0,vIn:air.length?+air[0].v.toFixed(2):0,vOut:air.length?+air.at(-1).v.toFixed(2):0,turned:+turned.toFixed(3),
        hit:+Math.max(...path.map(o=>o.hit)).toFixed(1),pitch:[Math.min(...path.map(o=>o.pitch)),Math.max(...path.map(o=>o.pitch))].map(v=>+v.toFixed(2)),wear:+path.at(-1).wear.toFixed(2),ride:path.at(-1).ride,thumps:path.at(-1).heard-path[0].heard,dust:path.at(-1).dust-path[0].dust}
      ;(table[s.name]??={})[label+' '+fps]=row;console.log(s.name.padEnd(8),label.padEnd(7),(fps+' fps').padEnd(8),JSON.stringify(row))
      if(film)ff(['-framerate','30','-i',join(dir,'%04d.jpg'),'-vf',`drawtext=text='${label} · ${s.text}':x=16:y=14:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8`,'-c:v','libx264','-crf','19','-pix_fmt','yuv420p',join(out,s.name+'-'+label+'.mp4')])
    }
  }
  console.log(label,((performance.now()-t0)/1000).toFixed(0)+' s')
  if(errors.length)console.log(label,'page errors',errors)
  await page.close()
}
await browser.close()
writeFileSync(join(out,'flight.json'),JSON.stringify(table,null,1))
if(film&&sides.length>1){
  const list=scenes.filter(s=>!only||String(only).split(',').includes(s.name))
  for(const s of list)ff(['-i',join(out,s.name+'-enne.mp4'),'-i',join(out,s.name+'-pärast.mp4'),'-filter_complex','hstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'.mp4')])
  writeFileSync(join(out,'list.txt'),list.map(s=>`file '${s.name}.mp4'`).join('\n'))
  ff(['-f','concat','-safe','0','-i',join(out,'list.txt'),'-c','copy',join(out,'enne-parast.mp4')])
  console.log(join(out,'enne-parast.mp4'))
}
