// B2012: the companions of a mission (public/mission-people.js), run by the server for everybody. They go where the player they
// are with has gone: the server keeps that player's track (every half metre, with height and room), and whoever walks in it
// comes round every wall, through every door and up every stair the player did. So the server need not know the houses from
// inside, and a companion cannot get stuck. Off the track (to a job, to somebody who lies there) they find their own way over
// mind-ground.mjs. In a car they take a free seat, in a bus or tram they stand beside the player. Who is left behind (a ride
// without a seat, a flight, a swim) comes after unseen: never where somebody is looking.
import {FIRST,HALVES,go,apart,unseen,row,turned,free} from '../public/mind-rules.js'
import {headingOf,headingTo} from '../public/facing.js'
import {gap,onFoot} from '../public/crew-job-common.js'
import {layouts,capacity,exits,seatOf} from '../public/seats.js'
import {personOf} from '../public/mission-people.js'
import {bandOf,withOf} from '../public/mission-rules.js'
export const B={
  gap:1.3,each:.6,      // metres behind the player on their track, and each further one behind that
  side:[-1.45,2.1,-2.6,2.9], // and how far beside it they are drawn, out of the camera's way; the server goes by the track itself, and the
                        // page, which knows the fences, draws them nearer to it where there is no room (mission-cast.js)
  top:9.6,              // m/s when behind: a sprint is 8
  far:45,away:60,       // metres behind on the track, or as the crow flies, from which they come after unseen
  wait:14e3,            // so long at most: then where it is seen least
  board:4.6,slow:4,jump:14, // metres to the car's middle, how fast it may roll, and from how far they still catch it unseen
  tram:18,              // metres to the player who has got on a bus or a tram
  step:.5,keep:700,     // a track's points
  job:70,lift:40,lifts:2, // how far they go for work, to somebody who lies there, and how often in one try of a step
  hands:3,              // so many of them and the players together work at a part; from then on companions only come along
  quiet:7e3             // between two things they say of themselves
}
const foot=p=>!p.ride&&!p.seat&&!p.bus&&!p.heli&&!p.boat&&!p.glide&&!p.swimming&&!p.roll
const airborne=p=>!!(p.climb||p.hang||p.mantle)

// ---- A player's track: {id: a new one after each break, at:[{x,y,z,room,l: metres from its beginning, air}]}
export const newTrail=()=>({id:0,at:[],on:false})
export function note(t,p){
  const on=foot(p)
  if(!on){t.on=false;return}
  const e=t.at.at(-1),same=e&&e.room===p.room,d=same?Math.hypot(p.x-e.x,p.y-e.y,p.z-e.z):0
  if(!t.on||e&&same&&Math.hypot(p.x-e.x,p.z-e.z)>14){t.id++;t.at=[{x:p.x,y:p.y,z:p.z,room:p.room,l:0,air:false}];t.on=true;return}
  const air=airborne(p)
  if(same&&(d<B.step||p.jump&&!p.landed&&!air))return // a hop on the way is the player's own
  t.at.push({x:p.x,y:p.y,z:p.z,room:p.room,l:e.l+d,air})
  if(t.at.length>B.keep)t.at.splice(0,60)
}
// Where s metres along it is.
export function along(t,s){
  const l=t.at;let lo=0,hi=l.length-1
  while(lo<hi){const m=(lo+hi+1)>>1;if(l[m].l<=s)lo=m;else hi=m-1}
  const a=l[lo],b=l[lo+1]
  if(!b||b.room!==a.room||!(b.l>a.l))return {...a}
  const f=Math.max(0,(s-a.l)/(b.l-a.l));return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,room:a.room,air:a.air||b.air}
}

const loose=c=>c.s==null&&!c.car&&!c.bus&&c.room==='city'
export function minds(){
  const trails=new WeakMap() // a player (their connection's state) -> track; only of those in a mission with companions
  const trailOf=p=>{let t=trails.get(p);if(!t)trails.set(p,t=newTrail());return t}
  const put=(c,q)=>{c.x=q.x;c.y=q.y;c.z=q.z;c.room=q.room}
  const ride=(p,peers)=>{
    const d=p.ride?p:p.seat?[...peers.values()].find(q=>q.id===p.seat.with):null
    return d&&d.ride&&capacity(d.ride)&&d.wear!==3?{with:d.id,type:d.ride,x:d.x,y:d.y,z:d.z,a:d.a||0,speed:Math.abs(d.speed||0),d}:null
  }
  // A seat nobody sits in: not a player, the hitchhiker, the co-driver or another companion.
  function seat(v,peers,band,c){
    const taken=[...peers.values()].filter(q=>seatOf(q)?.with===v.with).map(q=>q.seat.at)
    if(v.d.hitch)taken.push(v.d.hitch.at);if(v.d.nav)taken.push(1)
    for(const o of band)if(o!==c&&o.car?.with===v.with)taken.push(o.car.at)
    if(c.car&&!taken.includes(c.car.at))return c.car.at
    for(let n=1;n<=capacity(v.type);n++)if(!taken.includes(n))return n
    return 0
  }
  function speak(run,c,k,now,env){
    if(now-(run.talk||0)<B.quiet||run.spoken?.some(q=>q.at<now+2500&&q.to>now))return // B2013: not into the mission's own talk
    const l=personOf(c.who).lines[k];if(!l)return
    run.talk=now;env.say(c.m,l[(c.n[k]=(c.n[k]??-1)+1)%l.length])
  }
  // Comes after: on the player's track behind them, or near them when there is none yet, where nobody looks.
  function bring(c,k,p,ctx,force){
    const t=trailOf(p),{ground}=ctx.env,end=t.at.at(-1),spots=[]
    if(!foot(p)||!t.on||!end)return false
    if(!force&&!unseen(c,ctx.eyes))return false
    for(const back of [9,14,6,20,4])if(end.l-t.at[0].l>=back){const q=along(t,end.l-back);if(!q.air)spots.push({...q,s:end.l-back})}
    if(p.room==='city')for(const r of [7,4])for(const a of [Math.PI,2.4,-2.4]){
      const h=p.a+a,x=p.x-Math.sin(h)*r,z=p.z-Math.cos(h)*r
      if(ground.free(x,z)&&ground.clear(x,z,p.x,p.z))spots.push({x,y:null,z,room:'city',s:null})
    }
    const others=ctx.run.band.filter(o=>o!==c)
    const q=spots.find(q=>unseen(q,ctx.eyes)&&others.every(o=>gap(o,q)>1.2))||force&&(spots[0]||{...along(t,Math.max(t.at[0].l,end.l-1.5)),s:null})
    if(!q)return false
    put(c,q);c.px=c.x;c.pz=c.z;c.s=q.s;c.tid=t.id;c.way=null;c.behind=0;c.hop=ctx.now;c.lost=null
    speak(ctx.run,c,c.new?'hello':'back',ctx.now,ctx.env);c.new=false;return true
  }
  // One stretch of the way in the player's track. gapTo: how far behind its end to stop.
  function follow(c,p,gapTo,dt,ctx){
    const t=trailOf(p),end=t.at.at(-1);c.st='stand'
    if(!end)return
    if(c.tid!==t.id){c.tid=t.id;c.s=null}
    if(c.s!=null&&c.s<t.at[0].l)c.s=null
    if(c.via?.length){if(go(c,c.via[0],3.2,dt,{...ctx.env,ground:free},.3)<=.35)c.via.shift();c.st='walk';return}
    if(c.s==null){ // back into it, where it is nearest; beside a player who has not gone anywhere yet they wait
      if(c.room===end.room&&gap(c,end)<4.6&&(end.room!=='city'||ctx.env.ground.clear(c.x,c.z,end.x,end.z))){c.lost=null;c.v=0;return}
      let best=null,l=Infinity
      for(const q of t.at)if(q.room===c.room){const d=gap(q,c);if(d<=l){l=d;best=q}}
      if(!best){c.lost??=ctx.now;return}
      const v=l>8?7:3.4,x=c.x,z=c.z,left=go(c,best,v,dt,ctx.env,.15)
      if(left<=.2){c.s=best.l;c.y=best.y}
      else{c.y=null;if(left<5&&c.x===x&&c.z===z)c.via=[{x:best.x,z:best.z}]} // the player stood where the map has a wall, a porch say: the last steps after them all the same
      if(!c.lost)c.st=v>4?'run':'walk'
      return
    }
    if(c.room!==p.room)gapTo=0 // through the door after them
    // They have come back past here: no need for the whole round.
    if(end.l-c.s>5)for(let i=t.at.length-1;i>=0&&t.at[i].l>c.s+4;i--){const q=t.at[i];if(q.room===c.room&&gap(q,c)<.8&&Math.abs(q.y-(c.y??q.y))<.7){c.s=q.l;break}}
    const want=end.l-gapTo-c.s
    if(c.room!==p.room&&c.room!==end.room&&want<1){ // at the door: in after them, to where they came in
      let i=t.at.length-1;while(i&&t.at[i-1].room===end.room)i--
      c.s=t.at[i].l;put(c,t.at[i]);c.v=0;if(!c.dx&&!c.dz)c.dz=-1;return
    }
    if(want<(c.v>0?.12:1)){c.v=0;return}
    c.v+=(Math.min(B.top,Math.max(1.6,(t.v||0)+want*2))-c.v)*Math.min(1,dt*7)
    c.s=Math.min(end.l-gapTo,c.s+c.v*dt)
    const q=along(t,c.s),dx=q.x-c.x,dz=q.z-c.z
    if(q.room===c.room&&Math.hypot(dx,dz)>.02){c.a=headingOf(dx,dz);const f=Math.min(1,dt*4);c.dx=(c.dx||0)*(1-f)+dx/Math.hypot(dx,dz)*f;c.dz=(c.dz||0)*(1-f)+dz/Math.hypot(dx,dz)*f}
    put(c,q);c.st=q.air?'air':c.v>3?'run':'walk'
  }
  const me={
    trailOf,
    // From the position messages (server/msg/position.mjs): every step of who has a track.
    stepped(p){const t=trails.get(p);if(t)note(t,p)},
    // The companions of the part that is on; new ones come, others go.
    band(run,def,ctx){
      const want=withOf(def,run.i,run.k),order=bandOf(def)
      run.band??=[]
      for(const c of [...run.band])if(!want.some(q=>q.who===c.who)&&unseen(c,ctx.eyes))run.band.splice(run.band.indexOf(c),1)
      for(const q of want){
        let c=run.band.find(c=>c.who===q.who)
        if(!c){
          const p=ctx.lead;if(!p)continue
          c={who:q.who,m:FIRST+order.indexOf(q.who),x:p.x,y:p.y,z:p.z,px:p.x,pz:p.z,a:p.a||0,room:p.room,st:'stand',v:0,s:null,tid:-1,n:{},lifts:0,did:0,behind:0,new:!run.met?.has(q.who)}
          ;(run.met??=new Set()).add(q.who)
          if(q.at){put(c,{x:q.at.x,y:null,z:q.at.z,room:'city'});c.a=q.at.a||0}
          else if(!bring(c,0,p,ctx,true))continue
          run.band.push(c)
        }
        c.stay=q.at||null
      }
      return run.band
    },
    // As the kinds of work and the engine see them: like players, with ai.
    seen:run=>(run.band||[]).map(c=>({m:c.m,ai:true,id:0,x:c.x,y:c.y??0,z:c.z,room:c.room,up:c.room==='city'&&!c.car&&!c.bus&&c.st!=='gone',near:c.room==='city',c})),
    // Can one of them still help this one up?
    helper:(run,r)=>(run.band||[]).some(c=>c.lifts<B.lifts&&c.room==='city'&&!c.car&&!c.bus&&gap(c,r)<B.lift),
    // A shared scene (B2013): they stand where they are until it is over, and begin anew then.
    still(run){for(const c of run.band||[]){Object.assign(c,{px:c.x,pz:c.z,v:0,lost:null,runs:0,behind:0,lifting:0});if(!c.car&&!c.bus)c.st='stand'}},
    fresh(run){for(const c of run.band||[])c.lifts=0},
    // Half a second's worth or less. ctx: {run, now, dt, env, eyes, lead: the player they are with, peers, list: the players, kind, s, d}
    tick(ctx){
      const {run,lead:p,peers,list,kind,s,d,env}=ctx,band=run.band;let news=false
      if(!band?.length||!p)return news
      const t=trailOf(p),l=t.at.at(-1)?.l||0
      t.v=t.was===t.id&&ctx.dt?Math.max(0,Math.min(11,(l-t.l)/ctx.dt)):0;t.l=l;t.was=t.id // how fast they are walking now
      const v=ride(p,peers),up=list.filter(q=>q.up&&q.near)
      for(const [k,c] of band.entries()){
        const was=c.room
        for(let h=0;h<HALVES;h++){
          const dt=ctx.dt/HALVES,now=ctx.now-(HALVES-1-h)*dt*1000
          news=one(c,k,{...ctx,v,up,now,env:{...env,now}},dt)||news
          if(h===0){c.px=c.x;c.pz=c.z}
        }
        if(k&&loose(c)){const l=band.filter(loose);for(let n=0;n<3;n++)apart(l,.9,env)} // at one job they do not stand in one another
        if(was!==c.room||c.hop===ctx.now||c.car||c.bus){c.px=c.x;c.pz=c.z}
      }
      return news
    },
    // B2012: what the pages draw: more = {r: room, y, s:[driver, seat, vehicle], b: bus}, only what there is.
    cast:run=>(run.band||[]).map(c=>{
      const more={};if(c.room!=='city')more.r=c.room;if(c.y!=null&&!c.car&&!c.bus)more.y=Math.round(c.y*100)/100
      if(c.car)more.s=[c.car.with,c.car.at,c.car.type];if(c.bus)more.b=c.bus;if(c.hop)more.h=c.hop
      if(c.s!=null&&c.st!=='air'&&(c.dx||c.dz)){const w=B.side[(c.m-FIRST)%B.side.length];more.w=[Math.round(-c.dz*w*5)/5,Math.round(c.dx*w*5)/5]}
      return row(c.m,c,more)
    })
  }
  function one(c,k,ctx,dt){
    const {run,lead:p,peers,list,kind,s,d,env,v,up,now}=ctx;let news=false
    // ---- In a vehicle.
    if(c.car){
      const same=v&&v.with===c.car.with&&v.type===c.car.type,at=same&&!c.stay?seat(v,peers,run.band,c):0
      if(at){c.car={with:v.with,type:v.type,at,x:v.x,y:v.y,z:v.z,a:v.a};put(c,{x:v.x,y:v.y,z:v.z,room:'city'});c.a=v.a;c.st='seat';return false}
      // Out, at the side of the seat; whoever is on the other side of the car goes round behind it.
      const o=c.car,[own,other,back]=exits(o,o.type,o.at),L=layouts[o.type],out=env.ground.free(...own)?own:env.ground.free(...other)?other:Object.values(env.ground.open(...back)||{x:p.x,z:p.z})
      put(c,{x:out[0],y:null,z:out[1],room:'city'});c.car=null;c.s=null;c.tid=-1;c.st='stand';c.v=0
      const sin=Math.sin(o.a),cos=Math.cos(o.a),side=q=>(q[0]-o.x)*cos-(q[1]-o.z)*sin,rear=x=>({x:o.x+x*cos+L.back*sin,z:o.z-x*sin+L.back*cos})
      const mine=side(out),theirs=side([p.x,p.z]);c.via=foot(p)&&mine*theirs<0&&(env.ground.free(...own)||env.ground.free(...other))?[rear(Math.sign(mine)*L.side),rear(Math.sign(theirs)*L.side)]:null
      return false
    }
    if(c.bus){
      if(p.bus&&!c.stay){c.bus=p.bus;put(c,{x:p.x,y:p.y,z:p.z,room:'city'});c.a=p.a||0;c.st='bus';return false}
      c.bus=null;c.s=null;c.tid=-1;c.v=0
      const o=env.ground.open(p.x+Math.cos(k*2.4)*1.1,p.z+Math.sin(k*2.4)*1.1)||p;put(c,{x:o.x,y:null,z:o.z,room:p.room})
    }
    // ---- Somebody lies there. A player who is near has the first go.
    if(c.room==='city'&&c.lifts<B.lifts){
      const lies=list.filter(q=>q.r.down&&q.room==='city'&&(!q.r.help||q.r.help.by===c.m)&&gap(q,c)<B.lift&&!run.band.some(o=>o!==c&&o.lifting===q.m)).sort((a,b)=>gap(a,c)-gap(b,c))[0]
      if(lies&&(lies.r.help||now-lies.r.down>4000||!up.some(q=>onFoot(q)&&gap(q,lies)<8))&&!run.again){
        c.lifting=lies.m;c.s=null;c.y=null
        if(go(c,lies,7.5,dt,env,1.2)<=1.4){
          c.a=headingTo(c,lies);c.st='lift'
          if(!lies.r.help){lies.r.help={by:c.m,at:now};c.lifts++;news=true;speak(run,c,'lift',now,env)}
        }else c.st=c.lost?'stand':'run'
        if(!c.lost)return news
      }else c.lifting=0
    }
    // ---- Work, while there are few of them.
    const working=k<Math.max(0,B.hands-up.length)||s?.items?.some?.(t=>t.by===c.m)
    if(kind?.help&&s&&working&&!c.stay&&!v&&c.room==='city'&&foot(p)&&now>=(c.skip||0)&&now-run.since>1500){
      const q={m:c.m,k,ai:true,id:0,x:c.x,y:0,z:c.z,room:'city',up:true,near:true},job=kind.help(s,d,q,now,up)
      if(job&&gap(job.to,p)<B.job){
        const near=go(c,job.to,s.items?5.2:6.4,dt,env,job.near)
        c.s=null;c.y=null;c.v=0
        if(c.lost&&now-c.lost>5000)c.skip=now+12e3
        else{
          const busy=s.items?.some?.(t=>t.by===c.m)
          c.st=near>job.near+.15?c.lost?'stand':busy?'carry':'run':s.spots?.some?.(t=>t.by===c.m)?'work':busy?'carry':'stand'
          if(near<=job.near+.3){
            if(job.act?.do==='hit')c.a=headingTo(c,job.to)
            if(job.act&&now-c.did>=(job.every||700)){
              c.did=now;if(job.act.do==='hit')c.punch=now
              if(kind.act(s,d,q,job.act,now)==='ok'){news=true;speak(run,c,job.act.do==='hit'?'fight':'work',now,env)}
            }
          }
          if(now-(c.punch||0)<450)c.st='swing'
          return news
        }
      }
    }
    // ---- A place of their own for this part.
    if(c.stay){
      if(gap(c,c.stay)>B.away||c.room!=='city'){if(unseen(c,ctx.eyes)&&unseen(c.stay,ctx.eyes))put(c,{x:c.stay.x,y:null,z:c.stay.z,room:'city'});if(c.room!=='city'){c.st='stand';return news}}
      const near=go(c,c.stay,3.4,dt,env,.25);c.s=null;c.y=null;c.st=near>.35&&!c.lost?'walk':'stand'
      if(c.st==='stand')c.a=gap(c,p)<7?headingTo(c,p):c.stay.a??c.a
      return news
    }
    // ---- With the player: into what they ride, or after them.
    // Who was close when it drove off has got in too, if the driver was not looking at them.
    if(v&&(v.speed<=B.slow&&gap(c,v)<B.board||v.speed>B.slow&&gap(c,v)<B.jump&&unseen(c,ctx.eyes))&&c.room==='city'){
      const at=seat(v,peers,run.band,c)
      if(at){c.car={with:v.with,type:v.type,at,x:v.x,y:v.y,z:v.z,a:v.a};c.behind=0;speak(run,c,'car',now,env);return news}
    }
    // A tram is long and its middle far from the door: they run for it, and are in before it is off.
    if(!p.bus)c.runs=0
    else if(c.room==='city'&&gap(c,p)<(c.runs?B.tram*2:B.tram)){
      c.runs||=now;c.s=null;c.y=null
      if(gap(c,p)<4||now-c.runs>1500){c.bus=p.bus;c.runs=0;c.behind=0}
      else c.st=go(c,p,6,dt,env,2)>2.2&&!c.lost?'run':'stand'
      return news
    }
    if(v&&v.speed<1&&gap(c,v)>=B.board&&gap(c,v)>25){ // it stands: they come running from behind it
      const L=layouts[v.type],q={x:v.x+Math.sin(v.a)*(L.back+4+k),z:v.z+Math.cos(v.a)*(L.back+4+k)}
      if(unseen(c,ctx.eyes)&&unseen(q,ctx.eyes)&&env.ground.free(q.x,q.z)){put(c,{...q,y:null,room:'city'});c.hop=ctx.now;c.s=null}
    }
    if(v&&gap(c,v)<25&&c.s==null&&c.room==='city'){c.st=go(c,v,6,dt,env,2)>2.2&&!c.lost?'run':'stand';c.y=null;return news}
    follow(c,p,v||p.bus?0:B.gap+k*B.each,dt,ctx)
    if(c.st==='stand'&&c.room===p.room&&gap(c,p)<9&&gap(c,p)>.4){const to=headingTo(c,p),by=turned(to-c.a);c.a=turned(c.a+Math.max(-4*dt,Math.min(4*dt,by)))}
    // ---- Left behind.
    const t=trailOf(p),end=t.at.at(-1),lag=c.s!=null&&end?end.l-c.s:0
    if(foot(p)&&(lag>B.far||c.lost&&now-c.lost>1500||c.room!==p.room&&c.s==null||c.room===p.room&&gap(c,p)>B.away)){
      c.behind||=now;bring(c,k,p,ctx,now-c.behind>B.wait)
    }else c.behind=0
    return news
  }
  return me
}
