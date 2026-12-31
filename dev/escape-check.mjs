// B2123: five ways to get away from the police (by car, on foot, by bus, in other clothes, hidden), and that who stands still does not.
// Each starts at a deed the police see; the player then goes along the streets at a true pace. The server is one's own, started with DEBUG=1.
//   node dev/escape-check.mjs --url http://127.0.0.1:8603 [--only auto,jalgsi,buss,riided,peidus,seisab,blokk] [--at x,z] [--stars 2] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:3000'},only:{type:'string'},at:{type:'string',default:'-18,515'},stars:{type:'string',default:'2'},shots:{type:'string'}}})
const ways=(o.only||'auto,jalgsi,buss,riided,peidus,seisab,blokk').split(','),[X,Z]=o.at.split(',').map(Number),sleep=ms=>new Promise(r=>setTimeout(r,ms));let bad=0
const say=(what,ok,more='')=>{if(!ok)bad++;console.log((ok?'ok   ':'VIGA ')+what+(more?'  · '+more:''))}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch()
try{
  const {page,errors}=await open(browser,o.url,{size:[1280,720],season:'summer',time:'14:00',weather:'clear','no-freeze':true,hud:true},'Põgenik')
  page.setDefaultTimeout(15000)
  await page.evaluate(async()=>{
    window.g=await import('./game.js');const c=await import('./cutscene.js'),{graph}=await import('./callout.js'),{nearest}=await import('./couriers-rules.js')
    setInterval(()=>{if(c.active())c.stop('s');if(!window.mortal)g.stats.health=100;g.p.input=Math.round(g.net.clock())},200) // the script's player is at the keys (public/away.js)
    // A way along the streets from the player, ever farther from where they stand: [[x,z],…].
    window.route=long=>{
      const gr=graph();if(!gr)return null
      const s=nearest(gr,g.p.x,g.p.z,80);if(!s)return null
      const key=q=>Math.round(q[0]*10)+','+Math.round(q[1]*10),at={};for(const e of gr.edges)for(const q of [e.a,e.b])(at[key(q)]??=[]).push(e)
      const far=q=>Math.hypot(q[0]-g.p.x,q[1]-g.p.z),used=new Set([s.e]);let q=far(s.e.a)>far(s.e.b)?s.e.a:s.e.b,l=0;const out=[[s.x,s.z],[...q]]
      while(l<long){
        const next=(at[key(q)]||[]).filter(e=>!used.has(e)).map(e=>({e,to:key(e.a)===key(q)?e.b:e.a})).sort((a,b)=>far(b.to)-far(a.to))[0]
        if(!next)break
        used.add(next.e);l+=Math.hypot(next.to[0]-q[0],next.to[1]-q[1]);q=next.to;out.push([...q])
      }
      return out
    }
    // Goes along it at v m/s of game time.
    window.go=(line,v)=>{
      let i=1,last=g.G.elapsed;window.going=true
      const f=()=>{
        if(!window.going)return
        const dt=Math.min(.2,g.G.elapsed-last);last=g.G.elapsed;let s=v*dt
        while(s>0&&i<line.length){const dx=line[i][0]-g.p.x,dz=line[i][1]-g.p.z,d=Math.hypot(dx,dz);if(d<=s){g.p.x=line[i][0];g.p.z=line[i][1];s-=d;i++}else{g.p.x+=dx/d*s;g.p.z+=dz/d*s;g.p.a=Math.atan2(-dx,-dz);s=0}}
        if(g.p.ride)g.p.speed=v
        if(i>=line.length){window.going=false;return}
        requestAnimationFrame(f)
      };f()
    }
    // Runs as a player would: from house corner to house corner, to where none of the police sees, until out of sight for `calm` seconds.
    const {lineOfSight}=await import('./police.js'),{eyes}=await import('./police-play.js')
    window.slip=(v,calm=5,most=120)=>{
      const from=g.G.elapsed;let last=from,to=null,quiet=0;window.going=true
      const clear=(x,z,l=1.2)=>lineOfSight({x:g.p.x,y:g.p.y+l,z:g.p.z},{x,y:g.p.y+l,z},g.G.walls)
      const pick=()=>{
        let best=null;const list=eyes().filter(e=>Math.hypot(e.x-g.p.x,e.z-g.p.z)<120)
        for(let i=0;i<24;i++)for(const d of [9,18,30]){
          const a=i/24*Math.PI*2,x=g.p.x+Math.cos(a)*d,z=g.p.z+Math.sin(a)*d
          if(!clear(x,z)||!clear(x+.5,z+.5))continue
          let near=1e3,seen=0;for(const e of list){near=Math.min(near,Math.hypot(e.x-x,e.z-z));if(lineOfSight({x:e.x,y:g.p.y+1.4,z:e.z},{x,y:g.p.y+1.2,z},g.G.walls))seen++}
          const k=test.sight.ring,out=k?.r?Math.min(Math.hypot(x-k.x,z-k.z),k.r+30):0,s=(seen?0:60)-seen*4+Math.min(near,90)*.6+out*.9-d*.2;if(!best||s>best.s)best={s,x,z}
        }
        return best
      }
      const f=()=>{
        const t=g.G.elapsed,dt=Math.min(.2,t-last);last=t;quiet=g.w.sight==='seen'||g.w.sight==='coming'?0:quiet+dt
        if(!window.going||quiet>calm||t-from>most||!(g.w.wanted>0)){window.going=false;return}
        if(!to||Math.hypot(to.x-g.p.x,to.z-g.p.z)<.6)to=pick()
        if(to){const dx=to.x-g.p.x,dz=to.z-g.p.z,d=Math.hypot(dx,dz)||1,s=Math.min(d,v*dt);g.p.x+=dx/d*s;g.p.z+=dz/d*s;g.p.a=Math.atan2(-dx,-dz)}
        requestAnimationFrame(f)
      };f()
    }
    window.see=()=>({t:g.G.elapsed,w:g.w.wanted,sight:g.w.sight||'',officers:g.G.officers.length,known:Object.keys(g.net.known||{}),hidden:test.sight.hidden,r:Math.round(test.sight.ring.r),blocks:test.blocks.list.length,heli:!!test.policeHeli.at,tyres:g.p.tyres,cuffed:!!g.G.cuffs||g.stats.health<=0||!!g.G.rescue||!!g.down()})
  })
  const see=()=>page.evaluate(()=>see()),pic=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'})
  const until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  const clean=async()=>{
    await page.evaluate(([x,z])=>{window.going=false;g.w.wanted=0;test.wanted.tell&&0;g.p.ride='';g.p.speed=0;g.p.tyres=0;delete g.p.profile?.mask;debug.teleport(x,z)},[X,Z])
    await sleep(400);await until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await until('!!route(50)',20000);await sleep(1500)
  }
  // The deed, before an officer's eyes; then the chase runs until it ends or `most` seconds of the game.
  const deed=async stars=>{await page.evaluate(n=>{for(let i=0;i<n;i++)test.offend('Rööv');g.w.wanted=n*10},stars);await sleep(1500);console.log('     known at once: '+(await see()).known.join(' '))}
  const watch=async(most,{shot,step}={})=>{
    const a=await see(),seen=new Set();let s=a,arrested=false,blocks=0,heli=false,ring=0,snap=false
    for(;s.t-a.t<most;){
      await sleep(250);s=await see();seen.add(s.sight);blocks=Math.max(blocks,s.blocks);heli||=s.heli;ring=Math.max(ring,s.r);arrested||=s.cuffed
      if(shot&&!snap&&s.sight!=='seen'&&s.t-a.t>6){snap=true;await pic(shot)}
      if(step)await step(s,s.t-a.t)
      if(!(s.w>0)||arrested)break
    }
    return {time:Math.round(s.t-a.t),free:!(s.w>0)&&!arrested&&![...seen].every(q=>q==='seen'),arrested,seen:[...seen].join(' '),blocks,heli,ring,known:s.known.join(' '),left:Math.round(s.w)}
  }
  const tell=r=>JSON.stringify(r).replace(/["{}]/g,'')
  for(const way of ways){
    await clean();const stars=+o.stars
    if(way==='auto'){
      await page.evaluate(([x,z])=>{const r=route(60);test.breakables.enter('Car',r[0][0],r[0][1],Math.atan2(r[0][0]-r[1][0],r[0][1]-r[1][1]),'pogen'+Date.now()%1e5)},[X,Z]);await sleep(1500)
      await deed(stars);await page.evaluate(()=>go(route(3000),19));const r=await watch(150,{shot:'auto'});say('by car: away',r.free,tell(r))
    }else if(way==='jalgsi'){
      await deed(stars);await page.evaluate(()=>slip(7.6,40,200));const r=await watch(200,{shot:'jalgsi'});say('on foot: away',r.free,tell(r))
    }else if(way==='buss'){
      await deed(stars);await page.evaluate(()=>slip(5.2));await until('!window.going',240000);await page.evaluate(()=>{g.w.wanted=Math.max(g.w.wanted,10)})
      const at=await page.evaluate(()=>{const v=test.busride.waiting(8);if(v)debug.teleport(v.x+2,v.z);return v});await sleep(2500)
      const on=at&&await page.evaluate(id=>{try{const v=g.town.transit.ride(id);if(v)test.busride.board(v)}catch(e){window.busError=String(e)}},at.id).then(()=>until('!!g.p.bus',6000));const r=on?await watch(90,{shot:'buss'}):{free:false,note:'no bus took us'};say('by bus: away',r.free,tell(r))
    }else if(way==='riided'){
      await deed(stars);await page.evaluate(()=>slip(5.2,3));await until('!window.going',240000)
      const before=await page.evaluate(()=>test.known.current())
      await page.evaluate(()=>{const f=g.p.profile||{};g.p.profile={...f,model:((f.model||0)+1)%2,fit:[2,3,1,4,1,2],mask:1};g.net.update()});await sleep(500)
      const after=await page.evaluate(()=>test.known.current());say('other clothes look different',before.clothes!==after.clothes,before.clothes+' → '+after.clothes)
      const r=await watch(60,{shot:'riided'});say('in other clothes: away',r.free,tell(r))
    }else if(way==='peidus'){
      await deed(stars);await page.evaluate(()=>slip(5.2,3));await until('!window.going',240000)
      const spot=await page.evaluate(async()=>{const {town}=g;let best=null;for(const t of town.tiles.values()){const l=(t.details||[]).filter(d=>d[0]==='tree');for(const d of l){const far=Math.hypot(d[1]-g.p.x,d[2]-g.p.z);if(far<250&&l.filter(q=>Math.hypot(q[1]-d[1],q[2]-d[2])<8).length>=5&&(!best||far<best.far))best={x:d[1]+1.2,z:d[2]+1.2,far}}}if(best){debug.teleport(best.x,best.z)}return best});await sleep(1500)
      const r=spot?await watch(90,{shot:'peidus'}):{free:false,note:'no wood near'};say('hidden among trees: away',r.free&&/hidden/.test(r.seen),tell(r))
    }else if(way==='seisab'){
      await page.evaluate(()=>{window.mortal=true});await deed(stars);const r=await watch(75,{shot:'seisab'});say('who stands still is caught or shot down',r.arrested&&!r.free,tell(r));await sleep(9000);say('and not known again while down or in hospital',!((await see()).w>0));await page.evaluate(()=>{window.mortal=false})
    }else if(way==='blokk'){
      await page.evaluate(()=>{const r=route(60);test.breakables.enter('Car',r[0][0],r[0][1],0,'pogen'+Date.now()%1e5)});await sleep(1500);await deed(6);await page.evaluate(()=>{g.w.wanted=60;go(route(5000),17)})
      let snap=false;const r=await watch(80,{step:async(s,t)=>{await page.evaluate(()=>{if(g.w.wanted>0)g.w.wanted=60});if(o.shots&&s.blocks&&!snap){snap=true;const b=await page.evaluate(()=>test.blocks.list[0]);await page.evaluate(b=>{debug.flyMode(true,{x:b.x-Math.sin(b.a+1.2)*24,y:g.floor(b.x,b.z)+9,z:b.z-Math.cos(b.a+1.2)*24,yaw:b.a+1.2+Math.PI,pitch:.25})},b);await sleep(900);await pic('teesulg');await page.evaluate(()=>debug.flyMode(false))}if(t>30&&s.heli&&snap!=='heli'){snap='heli';await pic('kopter')}}})
      say('at six stars streets are closed and the helicopter comes',r.blocks>0&&r.heli,tell(r))
    }
  }
  say('no errors on the page',!errors.length,errors.slice(0,3).join(' | ').slice(0,400))
}finally{await browser.close()}
console.log(bad?'VIGU '+bad:'KORRAS');process.exit(bad?1:0)
