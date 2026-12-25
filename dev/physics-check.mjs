// B956: the same moves in the running game on two servers, before and after: at a house wall on foot, on a scooter and in a
// car, with numbers and one film side by side (docs/physics.md). The page's clock stands still and goes on by exactly one
// picture at a time, so a slow machine changes nothing. A free wall is looked up by itself round --at x,z.
//   DEBUG=1 PORT=8820 node server.mjs            your branch; the older one from another worktree on another port
//   node dev/physics-check.mjs --url http://127.0.0.1:8820 [--before http://127.0.0.1:8821] [--out dir] [--film] [--at x,z] [--only car35]
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {launch,open} from './shots.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/physics')),film=!!opt('film'),at=opt('at'),only=opt('only')
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:8820')]]
// deg: how steeply they go at the wall; speed at the start (m/s); W held or not; secs of the scene.
const scenes=[
  {name:'jalgsi30',text:'jalgsi, 30° seina poole, W all',ride:'',deg:30,back:6,secs:4,key:true},
  {name:'jalgsi55',text:'jalgsi, 55° seina poole, W all',ride:'',deg:55,back:5,secs:3.5,key:true},
  {name:'touks40',text:'tõuks 16 km/h, 40°, gaas all',ride:'Bolt',deg:40,speed:4.5,back:7,secs:4,key:true},
  {name:'auto20',text:'auto 50 km/h, 20°',ride:'Car',deg:20,speed:13.9,back:15,secs:3},
  {name:'auto35',text:'auto 50 km/h, 35°',ride:'Car',deg:35,speed:13.9,back:15,secs:3.5},
  {name:'auto60',text:'auto 40 km/h, 60°',ride:'Car',deg:60,speed:11.1,back:12,secs:3},
  {name:'auto90',text:'auto 40 km/h, otse',ride:'Car',deg:90,speed:11.1,back:12,secs:2.5}
]
const clock=()=>{
  const now=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),born=Date.now()-now()
  const v=window.__pc={on:false,at:0,skew:0,frames:[],
    hold(on){if(on===v.on)return;if(on){v.at=now()-v.skew;v.on=true}else{v.on=false;v.skew=now()-v.at;const f=v.frames;v.frames=[];for(const g of f)window.requestAnimationFrame(g)}},
    step(ms){v.at+=ms;const f=v.frames;v.frames=[];for(const g of f)g(v.at)}}
  performance.now=()=>v.on?v.at:now()-v.skew
  Date.now=()=>Math.round(born+performance.now())
  window.requestAnimationFrame=f=>v.on?(v.frames.push(f),v.frames.length):raf(()=>f(performance.now()))
}
// In the page: a wall at least 26 m long with free, level ground in front, as far off the map's axes as there is one.
const wall=async at=>{
  const {G,p,floor,town}=await import('./game.js'),{inside}=await import('./city.js'),found=[]
  for(const b of G.walls)if(b.line&&!b.gaps)for(let i=1;i<b.line.length;i++){
    const [x0,z0]=b.line[i-1],[x1,z1]=b.line[i],L=Math.hypot(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2,tx=(x1-x0)/L,tz=(z1-z0)/L
    if(L<26||Math.hypot(x-p.x,z-p.z)>260||at&&Math.hypot(x-at[0],z-at[1])>3)continue
    for(const s of [1,-1]){
      const nx=-tz*s,nz=tx*s,y=floor(x+nx*2,z+nz*2);let free=true
      for(let u=-15;u<=15&&free;u+=1.5)for(let d=1.5;d<=13&&free;d+=1.5){
        const X=x+tx*u+nx*d,Z=z+tz*u+nz*d
        free=!(G.walls.some(w=>w!==b&&inside(w,X,Z,.7))||G.props.some(w=>inside(w,X,Z,.7))||inside(b,X,Z,.6)||Math.abs(floor(X,Z)-y)>.7||town.water(X,Z)||G.rides.some(v=>Math.hypot(v.x-X,v.z-Z)<3))
      }
      if(free)found.push({x,z,nx,nz,tx,tz,L,turn:Math.min(Math.abs(tx),Math.abs(tz)),far:Math.hypot(x-p.x,z-p.z)})
    }
  }
  return found.sort((a,b)=>b.turn-a.turn)[0]||null
}
const stage=async([q,s])=>{
  const {G,p,floor,town,camera,onFrame,net}=await import('./game.js'),{T}=await import('./art.js'),a=s.deg*Math.PI/180
  const dx=q.tx*Math.cos(a)-q.nx*Math.sin(a),dz=q.tz*Math.cos(a)-q.nz*Math.sin(a),off=s.deg===90?0:-6
  const x=q.x+q.nx*1.4+q.tx*off-dx*s.back,z=q.z+q.nz*1.4+q.tz*off-dz*s.back,way=Math.atan2(-dx,-dz)
  window.__cut?.stop?.('check')
  G.keys.clear();G.footVel=null;G.push=null
  if(p.ride){ // and the one used before is taken away, or the next one would drive into it
    const key='ride:'+G.rideId
    await new Promise(done=>{test.breakables.leave();const t=setInterval(()=>{if(!p.ride){clearInterval(t);done()}},30)})
    await new Promise(done=>net.change({[key]:null},done,done))
  }
  if(s.ride)await test.breakables.enter(s.ride,x,z,way,'check'+Math.random().toString(36).slice(2,7))
  Object.assign(p,{x,z,a:way,y:floor(x,z)+.09,speed:s.speed||0,side:0,yaw:0,steer:0,wear:0,fall:0});G.vy=0;G.grounded=true;p.chill=true
  window.__view=()=>{
    const g=floor(q.x+q.nx*3,q.z+q.nz*3),near=s.ride==='Car'?1:.62
    camera.position.set(q.x+q.nx*13*near-q.tx*9*near,g+8.5*near,q.z+q.nz*13*near-q.tz*9*near)
    camera.lookAt(q.x+q.nx*1+q.tx*(s.deg===90?0:2),g+.6,q.z+q.nz*1+q.tz*(s.deg===90?0:2));camera.fov=55;camera.updateProjectionMatrix()
  }
  if(!window.__hooked){
    window.__hooked=true
    onFrame(503,()=>window.__view())
    // Nobody and nothing else in the way of the scene.
    onFrame(205,()=>{for(const t of town.tiles.values())for(const c of [...t.cars,...t.walkers])if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<35){c.actor.position.y-=60;c.actor.visible=false}})
  }
}
const run=([ms,key])=>new Promise(async done=>{
  const {G,p}=await import('./game.js')
  if(key)G.keys.add('KeyW');else G.keys.delete('KeyW')
  if(window.__cut?.active())window.__cut.stop('check') // a story scene would take the camera and the keys
  window.__pc.step(ms);await 0
  done({x:p.x,z:p.z,a:p.a,v:Math.hypot(p.speed||0,p.side||0),ride:p.ride,wear:p.wear||0})
})
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a],{encoding:'utf8'});if(r.status)throw Error(r.stderr)}
mkdirSync(out,{recursive:true})
const {browser,renderer}=await launch({}),table={}
console.log(renderer)
let q=null
for(const [label,url] of sides){
  const {page}=await open(browser,url,{size:[960,540],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true,init:clock},label)
  if(at)await page.evaluate(([x,z])=>debug.teleport(x+8,z+8),String(at).split(',').map(Number))
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000});await page.waitForTimeout(4000)
  q??=await page.evaluate(wall,at&&String(at).split(',').map(Number))
  if(!q)throw Error('no free wall here')
  if(label===sides[0][0])console.log('sein',q.x.toFixed(1)+','+q.z.toFixed(1),'pikk',q.L.toFixed(0)+' m, kaardi telgedest',(Math.asin(q.turn)*180/Math.PI).toFixed(0)+'°')
  await page.evaluate(stage,[q,scenes[0]]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000});await page.waitForTimeout(3000)
  for(const s of scenes){
    if(only&&!String(only).split(',').includes(s.name))continue
    for(const fps of film?[60]:[30,60,144]){
      await page.evaluate(()=>window.__pc.hold(true));await page.evaluate(stage,[q,s]);await page.waitForTimeout(400)
      const path=[],n=Math.round(s.secs*fps),dir=join(out,s.name+'-'+label);if(film)mkdirSync(dir,{recursive:true})
      let pic=0
      for(let i=0;i<n;i++){path.push(await page.evaluate(run,[1000/fps,!!s.key]));if(film&&i%2===0)await page.screenshot({path:join(dir,String(pic++).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92})}
      const e=path.at(-1),o=path[0],along=(e.x-o.x)*q.tx+(e.z-o.z)*q.tz
      const turns=path.slice(1).map((b,i)=>Math.abs(Math.atan2(Math.sin(b.a-path[i].a),Math.cos(b.a-path[i].a)))*180/Math.PI)
      const last=path[Math.max(0,n-Math.round(fps*1))],pace=Math.hypot(e.x-last.x,e.z-last.z)
      ;(table[s.name]??={})[label+' '+fps]={along:+along.toFixed(2),turn:+Math.max(...turns).toFixed(1),lastSecond:+pace.toFixed(2),end:+e.v.toFixed(1),wear:+e.wear.toFixed(2),ride:e.ride,x:e.x,z:e.z}
      const {x,z,...show}=table[s.name][label+' '+fps];console.log(s.name.padEnd(9),label.padEnd(7),(fps+' fps').padEnd(8),JSON.stringify(show))
      if(film)ff(['-framerate','30','-i',join(dir,'%04d.jpg'),'-vf',`drawtext=text='${label} · ${s.text}':x=16:y=14:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8`,'-c:v','libx264','-crf','19','-pix_fmt','yuv420p',join(out,s.name+'-'+label+'.mp4')])
    }
  }
  await page.close()
}
await browser.close()
writeFileSync(join(out,'physics.json'),JSON.stringify({wall:q,table},null,1))
if(film&&sides.length>1){
  const list=scenes.filter(s=>!only||String(only).split(',').includes(s.name))
  for(const s of list)ff(['-i',join(out,s.name+'-enne.mp4'),'-i',join(out,s.name+'-pärast.mp4'),'-filter_complex','hstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'.mp4')])
  writeFileSync(join(out,'list.txt'),list.map(s=>`file '${s.name}.mp4'`).join('\n'))
  ff(['-f','concat','-safe','0','-i',join(out,'list.txt'),'-c','copy',join(out,'enne-parast.mp4')])
  console.log(join(out,'enne-parast.mp4'))
}
