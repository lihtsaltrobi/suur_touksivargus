// B2012: the opponents with minds of their own, three kinds of work of a mission (mission-steps.js says what a kind is):
//   fight   they surround whom they are after, two at a time go in, strike and back off; with `gun` they keep their distance
//   sneak   guards who walk their round, see in a cone, hear steps, look, chase, search and give up
//   chase   cars that follow along the streets and in the players' own tracks
// Pure, run by the server's engine. More players mean more of them, never tougher ones. Companions (q.ai) are not aimed at.
import {gap,pace} from './crew-job-common.js'
import {J} from './crew-job-rules.js'
import {headingTo,headingOf} from './facing.js'
import {go,apart,sees,row,free,turned,HALVES} from './mind-rules.js'
export const count=(n,players)=>Array.isArray(n)?n[0]+Math.floor(n[1]*(Math.max(1,players)-1)):n||1
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean)
export const aimed=(q,now)=>q.up&&!q.ai&&!q.chill&&!(q.safe>now)&&!q.away
const halves=(list,env,step)=>{
  const dt=env.dt/HALVES
  for(let h=0;h<HALVES;h++){step(dt,env.now-(HALVES-1-h)*dt*1000);if(h===0)for(const f of list){f.px=f.x;f.pz=f.z}}
}
// Hits as a page tells them, judged as in the gangs' jobs. True when it counted; then f knows who it was.
function struck(s,q,o,now){
  if(o.do!=='hit')return 'none'
  const k=Object.hasOwn(J.kinds,o.k)?J.kinds[o.k]:null,f=Number.isInteger(o.i)?s.foes[o.i]:null
  if(!k||!f||!(s.hp[o.i]>0))return 'none'
  if(q.chill)return 'calm'
  if(gap(q,f)>k.range+(o.k==='shot'?15:4))return 'far'
  const tag=o.k+'#'+q.m
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'wait'
  s.last[tag]=now;s.hp[o.i]=Math.max(0,s.hp[o.i]-k.dmg)
  return 'ok'
}

// ---- fight: {at:{x,z}, n, name, gun?, r?: metres round `at` they come from, lines?, hit?}
// B2352: hit: {dmg, wind, rest, most, warn, help: ms between a companion's blows, shy: ms before the next goes in
// when a player has struck one of them: who fights back is hit less than who stands still}: what differs from F for this one. warn: so many ms after they have seen somebody nobody strikes: they
// come and stand round, the part's quip 'seen' is said and the line on the screen counts down.
const hey='Hei! Teie seal!'
export const F={see:30,far:55,run:5.6,walk:1.9,ring:5,near:1.35,reach:2.2,wind:480,dmg:9,rest:2300,most:2,flee:9,weak:20,warn:0,
  gun:{ring:12,range:19,gap:2600,dmg:5,most:2}}
export const fight={
  faults:d=>some(!at(d.at)&&'at',!(count(d.n,6)<=14)&&'n',d.hit&&!Object.entries(d.hit).every(([k,v])=>['dmg','wind','rest','most','warn','help','shy'].includes(k)&&(v>=0||k==='most'&&count(v,1)>=1))&&'hit'),
  danger:d=>[d.at],
  begin(d,{players,now,ground=free}){
    const n=count(d.n,players)
    return {hp:Array(n).fill(J.hp),last:{},up:0,t0:now,fires:now+F.gun.gap,foes:Array.from({length:n},(_,i)=>{
      const q=pace(d.at,i,n,0),o=ground.open?.(q.x,q.z)||q
      return {x:o.x,z:o.z,a:q.a,st:'stand',m:0,t:0,rest:now+i*350,look:0}
    })}
  },
  act(s,d,q,o,now,env){
    const why=struck(s,q,o,now)
    if(why!=='ok')return why
    if(!s.up)wake(s,d,now,env)
    const f=s.foes[o.i];if(!q.ai)f.m=q.m
    if(s.hp[o.i]<=0)f.st='down'
    else if(s.hp[o.i]<=F.weak&&!f.fled){f.fled=true;f.mode='back';f.off=F.flee;f.t=now+3200} // badly hurt: out of it for a while, once
    else if(o.k==='blow'&&f.mode==='swing'){f.mode='back';f.t=now+700}
    if(d.hit?.shy&&!q.ai)for(const f of s.foes)if(f.rest<now+d.hit.shy)f.rest=now+d.hit.shy
    return 'ok'
  },
  tick(s,d,list,now,dt,env){
    if(s.hp.every(h=>h<=0))return {news:true,done:true}
    const e={...env,now,dt},g=e.ground||free
    if(!g.ready([d.at]))return {}
    const alive=s.foes.filter((f,i)=>s.hp[i]>0),prey=list.filter(q=>aimed(q,now)&&q.near),shots=[]
    if(!s.up&&prey.some(q=>alive.some(f=>gap(f,q)<F.see&&g.clear(f.x,f.z,q.x,q.z)))){wake(s,d,now,e);e.say?.(s.foes.indexOf(alive[0]),(d.lines||[hey])[0])}
    const K=d.hit?{...F,...d.hit}:F,most=count(K.most,list.filter(q=>!q.ai&&q.near).length)
    const gun=!!d.gun,ring=gun?F.gun.ring:F.ring
    // Whom each is after: the nearest, but not all the same one.
    const after=new Map(prey.map(q=>[q.m,[]]))
    if(s.up)for(const f of alive){
      if(!after.has(f.m)||now>=f.look){f.look=now+2500;f.m=[...prey].filter(q=>gap(q,f)<F.far).sort((a,b)=>gap(a,f)+4*after.get(a.m).length-gap(b,f)-4*after.get(b.m).length)[0]?.m||0}
      after.get(f.m)?.push(f)
    }
    halves(alive,e,(dt,now)=>{
      e.now=now
      for(const f of alive){
        const i=s.foes.indexOf(f),q=prey.find(q=>q.m===f.m)
        if(!q){ // nobody to fight: back to where they stood
          const h=pace(d.at,i,s.foes.length,Math.max(0,now-s.t0)/1000);f.mode='';go(f,h,F.walk,dt,e,.3);f.st='walk';continue
        }
        const mates=after.get(q.m),l=gap(f,q),face=headingTo(f,q)
        if(f.mode==='swing'){
          f.a=face
          if(now>=f.t){
            if(l<=F.reach&&!shots.some(x=>x.to===q.m))shots.push({to:q.m,i,dmg:K.dmg,how:'blow'})
            f.mode='back';f.off=ring+1;f.t=now+900;f.rest=now+K.rest+(i*379)%1400
          }
          f.st=f.mode==='swing'?'swing':'back';continue
        }
        if(f.mode==='back'){
          const to={x:q.x+(f.x-q.x)/(l||1)*f.off,z:q.z+(f.z-q.z)/(l||1)*f.off}
          if(g.clear(f.x,f.z,to.x,to.z))go(f,to,f.off>ring+1?F.run:3,dt,e,.2)
          f.a=face;f.st='back';if(now>=f.t)f.mode='';continue
        }
        if(!gun&&f.mode!=='in'&&now>=f.rest&&now>=s.up+K.warn&&l<ring+4&&mates.filter(o=>o.mode==='in'||o.mode==='swing').length<most){f.mode='in';f.t=now+4000}
        if(f.mode==='in'){
          go(f,q,F.run,dt,e,F.near);f.st='run'
          if(gap(f,q)<=F.near+.25&&g.clear(f.x,f.z,q.x,q.z)){f.mode='swing';f.t=now+K.wind;f.a=headingTo(f,q);f.st='swing'}
          else if(now>=f.t){f.mode='';f.rest=now+800}
          continue
        }
        // Round them, each at a place of its own that has room and sight of them; the ring turns slowly.
        const k=mates.indexOf(f),turn=now/9000
        let to=null
        for(const [off,r] of [[0,ring],[.5,ring],[-.5,ring],[0,ring*.6],[1.1,ring],[-1.1,ring]]){
          const a=turn+off+k*2*Math.PI/mates.length,o={x:q.x+Math.cos(a)*r,z:q.z+Math.sin(a)*r}
          if(g.free(o.x,o.z)&&g.clear(o.x,o.z,q.x,q.z)){to=o;break}
        }
        const x=f.x,z=f.z,far=go(f,to||q,gap(f,to||q)>2.5?F.run:F.walk,dt,e,to?.35:F.near)
        const moved=Math.hypot(f.x-x,f.z-z)/dt
        f.st=gun&&l<F.gun.range&&far<3?'aim':moved>3?'run':moved>.2?'walk':'stand'
        if(moved<3||l<ring+2)f.a=headingTo(f,q)
      }
      apart(alive,.95,e)
    })
    if(gun&&now>=s.fires){
      s.fires=now+F.gun.gap
      for(const f of alive){
        const q=prey.find(q=>q.m===f.m)
        if(shots.length>=F.gun.most)break
        if(q&&!shots.some(x=>x.to===q.m)&&gap(f,q)<F.gun.range&&g.clear(f.x,f.z,q.x,q.z))shots.push({to:q.m,i:s.foes.indexOf(f),dmg:F.gun.dmg,how:'shot'})
      }
    }
    return {shots}
  },
  // A companion wades in too, and strikes less often than a player.
  help(s,d,q,now){
    let best=-1
    if(s.up){ // the second companion takes the second nearest
      const l=s.foes.map((f,i)=>i).filter(i=>s.hp[i]>0&&gap(s.foes[i],q)<40).sort((a,b)=>gap(s.foes[a],q)-gap(s.foes[b],q));best=l[Math.min(q.k||0,l.length-1)]??-1
    }
    return best<0?null:{to:s.foes[best],near:1.5,every:d.hit?.help||3600,act:{do:'hit',k:'blow',i:best}}
  },
  places:(s,d)=>[{x:d.at.x,z:d.at.z}],
  foes:s=>s.foes.filter((f,i)=>s.hp[i]>0).map(({x,z})=>({x,z})),
  cast:s=>s.foes.map((f,i)=>row(i,s.hp[i]>0?f:{...f,st:'down'})),
  view:(s,d)=>({hp:s.hp,...d.hit?.warn&&s.up&&{blows:s.up+d.hit.warn}})
}
// The time of grace runs from when the warning is said: it may have to wait for somebody to finish.
function wake(s,d,now,env){const at=env?.quip?.('seen','',true);s.up=d.hit?.warn?Math.max(now,at||0):now}

// ---- sneak: {guards:[{way:[{x,z,a?},…]}], n?, to:{x,z,r}, all?, name, range?, lines?, hit?}: get to `to` with nobody after you.
// B2352: hit: {dmg, every, warn}: what differs from S; warn: so many ms from the shout to the first blow, time to run.
export const S={range:17,half:.85,walk:1.5,run:5.9,look:3,rest:1800,hear:{run:9,walk:3,ride:16},give:2600,search:13e3,touch:1.7,dmg:14,every:1500,call:22,
  lines:{look:['Kes seal on?','Kas seal oli keegi?'],chase:['Stopp! Seisa!','Hei, sina!'],lost:['Küllap oli kass.','Mulle vist tundus.']}}
const line=(d,k,i)=>{const l=d.lines?.[k]||S.lines[k];return l[i%l.length]}
export const sneak={
  faults:d=>some(!(at(d.to)&&d.to.r>=3)&&'to',!(d.guards?.length>=count(d.n??d.guards?.length,6)&&d.guards.every(g=>g.way?.length&&g.way.every(at)))&&'guards for six',!(count(d.n??d.guards?.length,6)<=10)&&'n',d.hit&&!Object.entries(d.hit).every(([k,v])=>['dmg','every','warn'].includes(k)&&v>=0)&&'hit'),
  danger:d=>(d.guards||[]).flatMap(g=>g.way||[]),
  begin:(d,{players})=>({in:[],was:{},hp:[],foes:d.guards.slice(0,count(d.n??d.guards.length,players)).map(({way:[q,w]},i)=>
    ({x:q.x,z:q.z,a:q.a??(w?headingTo(q,w):0),st:'stand',mode:'round',k:0,t:0,m:0,sure:0,last:null,hit:0,n:i}))}),
  tick(s,d,list,now,dt,env){
    const e={...env,now,dt},g=e.ground||free,shots=[]
    if(!g.ready([d.to,...s.foes]))return {}
    const prey=list.filter(q=>aimed(q,now)&&q.near),fast={}
    for(const q of prey){const w=s.was[q.m];fast[q.m]=w&&dt?Math.min(9,gap(w,q)/dt):0;s.was[q.m]={x:q.x,z:q.z}}
    for(const f of s.foes){
      // What it notices: the surest of what it sees and hears.
      let seen=null,heard=null
      for(const q of prey){
        const l=gap(f,q),v=fast[q.m],range=d.range||S.range
        if(sees(f,q,range,S.half,g)&&(!seen||l<gap(f,seen)))seen=q
        if(l<(q.ride?S.hear.ride:v>5.2?S.hear.run:v>.8?S.hear.walk:0)&&(!heard||l<gap(f,heard)))heard=q
      }
      if(seen){
        const l=gap(f,seen),slow=fast[seen.m]<.3?.5:1 // one who stands still is noticed later
        f.sure=Math.min(1.3,f.sure+dt*(1.9-1.4*l/(d.range||S.range))*slow*(seen.hide?.4:1))
      }else if(heard)f.sure=Math.min(.9,f.sure+dt*.7)
      else f.sure=Math.max(0,f.sure-dt*.22)
      const q=seen||heard
      if(q&&(f.mode!=='chase'||q.m===f.m||!prey.some(o=>o.m===f.m)))f.last={x:q.x,z:q.z},f.m=q.m,f.saw=now
      if(f.mode==='chase'&&!prey.some(q=>q.m===f.m)){f.mode='search';f.t=now+S.search/2;f.m=0}
      if(f.mode!=='chase'&&seen&&f.sure>=(f.mode==='search'?.6:1)){
        f.mode='chase';f.cry=now;e.say?.(f.n,line(d,'chase',f.n))
        for(const o of s.foes)if(o!==f&&o.mode==='round'&&gap(o,f)<S.call){o.mode='search';o.t=now+S.search;o.last={...f.last};o.pick=0;o.spot=null}
      }else if(f.mode==='round'&&f.sure>.35&&f.last){f.mode='look';f.t=now+S.look*1000;if(!(now-f.told<9000)){f.told=now;e.say?.(f.n,line(d,'look',f.n))}}
      else if(f.mode==='chase'&&now-f.saw>S.give){f.mode='search';f.t=now+S.search;f.pick=0;f.spot=null;f.sure=.5}
      else if((f.mode==='look'||f.mode==='search')&&now>=f.t){if(f.mode==='search')e.say?.(f.n,line(d,'lost',f.n));f.mode='round';f.m=0;f.sure=0;f.last=null;f.t=now}
      else if(f.mode==='look'&&f.sure>.75){f.mode='search';f.t=now+S.search;f.pick=0;f.spot=null}
    }
    halves(s.foes,e,(dt,now)=>{
      e.now=now
      for(const f of s.foes){
        const way=d.guards[f.n].way
        if(f.mode==='round'){
          if(now<f.t){f.st='stand';continue}
          if(go(f,way[f.k],S.walk,dt,e,.3)<=.35){f.a=way[f.k].a??f.a;f.k=(f.k+1)%way.length;f.t=now+S.rest;f.st='stand'}else f.st='walk'
        }else if(f.mode==='look'){const to=headingTo(f,f.last);f.a=turned(f.a+Math.max(-dt*3,Math.min(dt*3,turned(to-f.a))));f.st='look'}
        else if(f.mode==='chase'){go(f,f.last,S.run,dt,e,S.touch*.7);f.a=gap(f,f.last)>.2?headingTo(f,f.last):f.a;f.st='chase'}
        else{ // round the place it lost them: there first, then a few places about it
          f.st='search'
          if(!f.spot){f.pick=(f.pick||0)+1;const a=f.n*2.1+f.pick*2.4,r=f.pick>1?6:0,o={x:f.last.x+Math.cos(a)*r,z:f.last.z+Math.sin(a)*r};f.spot=g.open(o.x,o.z)||f.last;f.wait=0}
          if(go(f,f.spot,3,dt,e,.5)<=.6||f.lost&&now-f.lost>1500){f.wait||=now+1100;f.a=turned(f.a+dt*2.2);if(now>=f.wait)f.spot=null}
        }
      }
      apart(s.foes,.95,e)
    })
    const K=d.hit?{...S,...d.hit}:S
    for(const f of s.foes){
      const q=f.mode==='chase'&&prey.find(q=>q.m===f.m)
      if(q&&gap(f,q)<=S.touch+.4&&now-f.hit>=K.every&&now-f.cry>=(K.warn||0)){f.hit=now;f.st='swing';shots.push({to:q.m,i:f.n,dmg:K.dmg,how:'blow'})}
    }
    const up=list.filter(q=>q.up&&!q.ai&&q.near),there=up.filter(q=>gap(q,d.to)<=d.to.r).map(q=>q.m),hunted=m=>s.foes.some(f=>f.mode==='chase'&&f.m===m)
    const news=JSON.stringify(there)!==JSON.stringify(s.in)||s.hot!==s.foes.some(f=>f.mode==='chase');s.in=there;s.hot=s.foes.some(f=>f.mode==='chase')
    return {news,shots,done:d.all?there.length>0&&there.length===up.length&&!there.some(hunted):there.some(m=>!hunted(m))}
  },
  places:(s,d)=>[{...d.to}],
  foes:s=>s.foes.map(({x,z})=>({x,z})),
  cast:s=>s.foes.map(f=>row(f.n,f,Math.round(Math.min(1,f.sure)*10)/10)),
  view:s=>({in:s.in,hot:!!s.hot})
}

// B2014: through: only `to` ends it, and they never fall far behind. crates: [for one, for each one more] to throw out of the back, whoever comes upon one stops to gather it up; most: they do
// not ram but ask to stop, and that many times is too many.
// ---- chase: {from:[{x,z},…], n, name, speed?, gap?, secs?, to?:{x,z,r}, car?}: over when nobody of them has been within `gap` m of
// anybody for `secs`, or everybody is at `to`. They follow the streets of the map and, close by, the player's own track, so
// never through a house. They tire, so it ends.
export const C={speed:17,gap:85,secs:6,least:10e3,come:40e3,tire:60,up:5,down:10,touch:3.8,every:1900,dmg:{ride:6,foot:14},step:2.5,keep:160,plan:1600}
export const chase={
  faults:d=>some(!(d.from?.length>=count(d.n,6)&&d.from.every(at))&&'from for six',!(count(d.n,6)<=6)&&'n',!((d.speed??C.speed)<=26)&&'speed',d.to&&!(at(d.to)&&d.to.r>=3)&&'to'),
  danger:d=>d.from||[],
  begin:(d,{players,now,ease=0})=>({t0:now,free:0,ways:{},left:d.crates?count(d.crates,players)+2*ease:0,boxes:[],asked:0,most:(d.most||0)+ease,ease,foes:d.from.slice(0,count(d.n,players)).map((q,i)=>({x:q.x,z:q.z,a:q.a||0,st:'stand',v:0,till:0,m:0,line:null,on:-1,t:now+i*300,hit:0}))}),
  act(s,d,q,o,now,env){
    if(o.do!=='drop'||!(q.ride||q.seat)||!(s.left>0)||now<(s.drop||0))return 'none'
    s.drop=now+900;s.left--
    const w=s.ways[q.m]?.at,b=w?.length>2?w.at(-3):q // a few metres behind
    s.boxes.push({x:Math.round(b.x*10)/10,z:Math.round(b.z*10)/10,t:now});if(s.boxes.length>8)s.boxes.shift()
    env?.quip?.('drop');return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const e={...env,now,dt},g=e.ground||free,shots=[],prey=list.filter(q=>q.up&&!q.ai&&q.near);let news=false
    while(s.boxes.length&&now-s.boxes[0].t>25e3){s.boxes.shift();news=true}
    for(const f of s.foes)if(f.till<=now){
      const i=s.boxes.findIndex(b=>gap(b,f)<6)
      if(i>=0){s.boxes.splice(i,1);f.till=now+(d.pick||7000);news=true;e.quip?.('box',d.who?.[s.foes.indexOf(f)%d.who.length])}
    }
    const back=f=>d.through?Math.max(0,Math.min(11,(Math.min(...prey.map(q=>gap(q,f)))-22)*.14)):0
    const base=(d.speed??C.speed)*(1-.06*s.ease)*Math.max(d.through?1:.35,1-Math.max(0,(now-s.t0)/1000-C.tire)*.015)
    for(const m in s.ways)if(!prey.some(q=>q.m===+m))delete s.ways[m]
    for(const q of prey){ // the tracks of the last few hundred metres, k0: how many points were let go of before them
      const w=s.ways[q.m]??={k0:0,at:[],v:0},l=w.at.at(-1)
      if(w.now)w.v+=(Math.min(40,gap(w.now,q)/(dt||1))-w.v)*.5
      w.now={x:q.x,z:q.z}
      if(l&&gap(l,q)>60){w.k0+=w.at.length;w.at=[]} // brought elsewhere: no track leads there
      if(!w.at.length||gap(w.at.at(-1),q)>=C.step)w.at.push({x:q.x,z:q.z})
      while(w.at.length>C.keep){w.at.shift();w.k0++}
    }
    for(const f of s.foes){
      if(!prey.some(q=>q.m===f.m)){f.m=[...prey].sort((a,b)=>gap(a,f)-gap(b,f))[0]?.m||0;f.on=-1;f.line=null}
      const w=s.ways[f.m];if(!w)continue
      // On the track already, or near enough to it to turn in; else by the streets.
      if(f.on<w.k0){
        f.on=-1;let best=13
        w.at.forEach((o,k)=>{const l=gap(o,f);if(l<best&&g.clear(f.x,f.z,o.x,o.z)){best=l;f.on=w.k0+k}})
        if(f.on<0&&now>=f.t){const l=g.drive(f,prey.find(q=>q.m===f.m));if(l){f.line=l;f.leg=1;f.t=now+C.plan}else f.t=now+250}
      }
      if(f.on>=0)f.line=null
    }
    halves(s.foes,e,dt=>{
      for(const f of s.foes){
        const w=s.ways[f.m],q=w&&prey.find(q=>q.m===f.m)
        if(!q||f.till>e.now){f.v=0;f.st='stand';continue}
        const top=base+back(f),l=gap(f,q),next=()=>f.on>=0?w.at[f.on-w.k0]||q:f.line?.[f.leg]&&{x:f.line[f.leg][0],z:f.line[f.leg][1]}
        const after=()=>f.on>=0?w.at[f.on-w.k0+1]||q:f.line?.[f.leg+1]&&{x:f.line[f.leg+1][0],z:f.line[f.leg+1][1]}
        let to=next()
        // As fast as the bend ahead lets it, not into the one in front, and at the player's side no faster than they.
        let want=to?top:0
        if(to){const b=after(),turn=b?Math.abs(turned(headingTo(to,b)-headingTo(f,to))):0,near=gap(f,to);want=Math.min(want,Math.sqrt((turn>.4?Math.max(3.5,13-7*turn):top)**2+2*C.down*.6*near))}
        if(l<22)want=Math.min(want,Math.max(l>C.touch?3:0,w.v+(l-C.touch)*.6))
        for(const o of s.foes)if(o!==f&&gap(o,f)<8&&Math.abs(turned(headingTo(f,o)-f.a))<.6)want=Math.min(want,o.v*.8)
        f.v=want>f.v?Math.min(want,f.v+C.up*dt):Math.max(want,f.v-C.down*dt)
        let left=f.v*dt;const x=f.x,z=f.z
        while(left>1e-6&&to){
          const m=gap(f,to)
          if(m>left){f.x+=(to.x-f.x)/m*left;f.z+=(to.z-f.z)/m*left;break}
          f.x=to.x;f.z=to.z;left-=m
          if(f.on>=0){if(f.on-w.k0>=w.at.length)break;f.on++}else f.leg++
          to=next()
        }
        if(Math.hypot(f.x-x,f.z-z)>.03)f.a=headingOf(f.x-x,f.z-z)
        f.st=f.v>.3?'run':'stand'
      }
      apart(s.foes,3.4,e)
    })
    for(const f of s.foes){
      const q=prey.find(q=>q.m===f.m)
      if(d.most){ // polite ones: they draw level and ask
        if(q&&f.till<=now&&gap(f,q)<=C.touch+2.6){f.on=-1;f.line=null;for(const o of s.foes)if(o===f||gap(o,q)<14)o.till=now+4500;s.asked++;news=true;e.quip?.('ask',d.who?.[s.foes.indexOf(f)%d.who.length]);if(s.asked>=s.most)return {news:true,lost:d.lost||'Te jäite viisakusest seisma.'}}
        continue
      }
      if(q&&gap(f,q)<=C.touch+(q.ride?.8:0)&&now-f.hit>=C.every&&aimed(q,now)&&!shots.some(x=>x.to===q.m)){f.hit=now;f.v*=.3;shots.push({to:q.m,i:s.foes.indexOf(f),dmg:q.ride||q.seat?C.dmg.ride:C.dmg.foot,how:'car'})}
    }
    const clear=prey.length>0&&prey.every(q=>s.foes.every(f=>gap(f,q)>(d.gap??C.gap))),was=s.free
    if(prey.length&&!clear||now-s.t0>C.come)s.met=true // not over before they have come at all
    s.free=clear&&s.met?s.free||now:0
    return {news:news||!was!==!s.free,shots,done:!d.through&&!!s.free&&now-s.t0>=C.least&&now-s.free>=(d.secs??C.secs)*1000||!!d.to&&prey.length>0&&prey.every(q=>gap(q,d.to)<=d.to.r)&&(!d.ride||prey.some(q=>q.ride===d.ride))}
  },
  places:(s,d)=>d.to?[{...d.to}]:[],
  foes:s=>s.foes.map(({x,z})=>({x,z})),
  cast:s=>s.foes.map((f,i)=>row(i,f)),
  view:(s,d)=>({free:s.free,secs:d.secs??C.secs,n:s.foes.length,...d.crates&&{left:s.left,boxes:s.boxes.map(b=>[b.x,b.z])},...d.most&&{asked:s.asked,most:s.most}})
}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
// Every second one of them is a woman (mission-cast.js rival), and says the second of two lines.
export const voiced=[{who:'vastane',voice:'m',text:hey},...Object.values(S.lines).flatMap(l=>l.map((text,i)=>({who:'valvur',voice:i%2?'w':'m',text})))]
