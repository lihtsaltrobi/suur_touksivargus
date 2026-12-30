// B2034: the bouts on the tournament ground before the Viru Gate (public/turniir-rules.js has the place, the shows and the
// measures). One bout at a time, in memory: a player against one of the knights, whom the server moves, or against another
// player. A stroke is judged when it lands, `windup` after it began, by where both stand then and by the shield; a shield
// raised just before that parries, and the parrier's quick answer counts double. Every change of what is seen makes the
// keeper dirty; server/msg/turniir.mjs sends view() to those near then and pays the winner.
import {M,knights,marks,world,local,facing,ring,showAt,nextShow,meets,covered,near2,near} from '../public/turniir-rules.js'
import {headingTo} from '../public/facing.js'
import {cityEpoch} from '../public/clock.js'

// A knight gets better with every bout one has won of him, up to this.
const most=4
export const skill=level=>({shield:.34+.09*level,parry:.12+.07*level,rest:1900-230*level,answer:.35+.13*level})
const free=p=>p.room==='city'&&!p.ride&&!p.seat&&!(p.health===0)&&!p.away
export function tourney({epoch=cityEpoch,random=Math.random}={}){
  let bout=null,waiting=null,serial=0,dirty=false
  const wins=new Map() // uid -> bouts won of a knight since the server began
  const say=()=>{dirty=true}
  const spot=f=>f.p||f
  const fighter=(o)=>({life:M.life,act:null,cut:null,guard:0,raised:-1e9,down:-1e9,reel:0,counter:0,safe:0,last:-1e9,...o})
  const begin=(a,b,kind,now)=>{
    waiting=null
    const [m0,m1]=marks
    bout={n:++serial,kind,start:now+M.count,f:[fighter({p:a,id:a.id,uid:a.uid,name:a.name}),b?fighter({p:b,id:b.id,uid:b.uid,name:b.name}):null],win:null,over:0}
    if(!b){
      const level=Math.min(most,wins.get(a.uid)||0),k=1
      bout.f[1]=fighter({id:-1,knight:k,name:knights[k].name,...world(m1.u,m1.v),a:facing(m1,m0),level,next:bout.start+900,to:null,moved:0})
    }
    say();return {ok:true,bout}
  }
  const of=p=>bout?bout.f.findIndex(f=>f.p===p):-1
  const running=now=>bout&&bout.win===null&&now>=bout.start&&!bout.over
  function done(i,now,why=''){
    if(!bout||bout.over)return
    bout.win=i;bout.why=why;bout.over=now
    for(const f of bout.f){f.cut=null;f.guard=0;f.act=null}
    const w=bout.f[i];if(w?.uid&&bout.kind==='knight')wins.set(w.uid,(wins.get(w.uid)||0)+1)
    say()
  }
  // The shield goes up or down. One raised again too soon after the last time covers, but parries nothing.
  function raise(f,on,now){
    if(on){
      if(f.guard||now<f.reel||now<f.down+M.rest&&f.tired)return false
      f.tired=false;f.fresh=now-f.raised>=M.rearm;f.raised=f.guard=now;f.cut=null
    }else{if(!f.guard)return false;f.guard=0;f.down=now}
    say();return true
  }
  function swing(f,now){
    if(f.cut||now<f.reel||now-f.last<M.cooldown&&!(now<f.counter))return false
    const quick=now<f.counter
    if(f.guard)raise(f,false,now)
    f.last=now;f.sides=((f.sides||0)+1)%2;f.act={k:'cut',t:now,side:f.sides,quick};f.cut={at:now+(quick?M.quick:M.windup),quick};f.counter=0
    say();return true
  }
  // The stroke of fighter i lands now.
  function land(i,now){
    const a=bout.f[i],b=bout.f[1-i],quick=a.cut.quick,from={x:spot(a).x,z:spot(a).z,a:spot(a).a},to={x:spot(b).x,z:spot(b).z,a:spot(b).a}
    a.cut=null;say()
    const out=r=>{bout.last={r,by:i,t:now,n:(bout.last?.n||0)+1};return r}
    if(!meets(from,to))return out('miss')
    if(now<b.safe)return out('block')
    if(b.guard&&!quick&&covered(to,from)){
      if(b.fresh&&now-b.guard<=M.parry){
        a.reel=now+M.reel;a.act={k:'reel',t:now};b.counter=now+M.counter;b.act={k:'shield',t:now};b.fresh=false
        return out('parry')
      }
      b.act={k:'shield',t:now};return out('block')
    }
    b.life=Math.max(0,b.life-(quick?2:1));b.safe=now+M.safe;b.act={k:'hurt',t:now};b.cut=null
    if(b.guard)raise(b,false,now)
    out('hit')
    if(!b.life)done(i,now)
    return 'hit'
  }
  // The knight: keeps his distance, strikes when he is in reach and rested, and answers what he sees coming.
  function think(f,foe,now,dt){
    const k=skill(f.level),q=foe.p,d=near2(f,q)
    f.a=headingTo(f,q)
    const want=now<f.reel?0:foe.cut&&f.plan==='back'?-1:d>M.reach-.15?1:d<1.25?-1:0
    if(want){
      const s=(want>0?1.7:1.5)*dt,at=local(f.x-Math.sin(f.a)*s*want,f.z-Math.cos(f.a)*s*want),m=.55
      const {x,z}=world(Math.max(m-ring.u,Math.min(ring.u-m,at.u)),Math.max(m-ring.v,Math.min(ring.v-m,at.v)))
      if(near2({x,z},f)>.002){f.x=x;f.z=z;if(now-f.moved>140){f.moved=now;say()}f.walks=true}
    }else if(f.walks){f.walks=false;f.moved=now;say()}
    if(foe.cut&&f.seen!==foe.act.t){
      // He sees the stroke begin, and makes up his mind once.
      f.seen=foe.act.t
      const x=random();f.plan=foe.cut.quick||f.cut?'':x<k.parry?'parry':x<k.parry+k.shield?'shield':x<k.parry+k.shield+.1?'back':''
      f.up=foe.cut.at-(f.plan==='parry'?120+random()*120:M.parry+60)
    }
    if(foe.cut&&(f.plan==='parry'||f.plan==='shield')&&!f.guard&&now>=f.up)raise(f,true,now)
    if(!foe.cut&&f.guard&&now-f.guard>520)raise(f,false,now)
    if(now<f.counter&&!f.cut&&f.plan==='parry'){f.plan='';if(random()<k.answer)f.next=now+140;else f.counter=0}
    if(now>=f.next&&!f.guard&&d<=M.reach+.1&&swing(f,now))f.next=now+k.rest*(.7+.7*random())
  }
  let ticked=0
  return {
    get bout(){return bout},
    // A player asks for a bout: kind 'knight' or 'player'. {error} or {ok}; {wait:true} while nobody stands against them.
    join(p,kind,now){
      if(!free(p))return {error:'ride'}
      const h=world(ring.u,0);if(near2(p,h)>near.join+3&&near2(p,ring)>near.join+3)return {error:'far'}
      if(bout)return {error:'busy'}
      if(showAt(now,epoch)||nextShow(now,epoch).start-now<M.length+M.count+M.after+1000)return {error:'show'}
      if(kind==='player'){
        if(waiting&&waiting.p!==p){if(waiting.p.uid&&waiting.p.uid===p.uid)return {error:'self'};return begin(waiting.p,p,'player',now)}
        waiting={p,until:now+M.wait};say();return {ok:true,wait:true}
      }
      if(waiting?.p===p)waiting=null
      return begin(p,null,'knight',now)
    },
    strike(p,now){const i=of(p);return i>=0&&!!running(now)&&swing(bout.f[i],now)},
    guard(p,on,now){const i=of(p);return i>=0&&!!running(now)&&raise(bout.f[i],!!on,now)},
    leave(p,now){
      if(waiting?.p===p){waiting=null;say();return true}
      const i=of(p);if(i<0||bout.over)return false
      done(1-i,now,'left');return true
    },
    // Twenty times a second while something is on. here(p): the player is still connected. {won: fighter, bout} once a bout is decided.
    tick(now,here=()=>true){
      const dt=Math.min(.2,Math.max(0,(now-ticked)/1000));ticked=now
      if(waiting&&(now>waiting.until||!here(waiting.p)||!free(waiting.p)||near2(waiting.p,ring)>25)){waiting=null;say()}
      if(!bout)return null
      if(bout.over){
        const first=!bout.told&&bout;bout.told=true
        if(now>bout.over+M.after){bout=null;say()}
        return first?{won:first.f[first.win]||null,bout:first}:null
      }
      bout.f.forEach((f,i)=>{if(f.p&&!bout.over&&(!here(f.p)||!free(f.p)||near2(f.p,ring)>12))done(1-i,now,'left')})
      if(!bout.over&&now>=bout.start){
        for(const f of bout.f)if(f.guard&&now-f.guard>M.hold){f.tired=true;raise(f,false,now)}
        // Both may strike at once: whose stroke began first lands first, and a hit breaks off the other's.
        for(const i of bout.f[0].cut&&bout.f[1].cut&&bout.f[1].cut.at<bout.f[0].cut.at?[1,0]:[0,1])if(!bout.over&&bout.f[i].cut&&now>=bout.f[i].cut.at)land(i,now)
        if(!bout.over&&bout.f[1].knight!==undefined)think(bout.f[1],bout.f[0],now,dt)
        if(!bout.over&&now-bout.start>M.length){const [a,b]=bout.f;done(a.life===b.life?-1:a.life>b.life?0:1,now,'time')}
      }
      return null
    },
    // Whether what is seen has changed since the last time this was asked.
    fresh(){const d=dirty;dirty=false;return d},
    busy:()=>!!(bout||waiting),
    view(){
      if(!bout)return {bout:null,wait:waiting&&{id:waiting.p.id,name:waiting.p.name,until:waiting.until}}
      const round=v=>Math.round(v*100)/100
      return {wait:null,bout:{n:bout.n,kind:bout.kind,start:bout.start,win:bout.over?bout.win:null,over:bout.over||0,why:bout.why||'',last:bout.last||null,
        f:bout.f.map(f=>({id:f.id,name:f.name,life:f.life,act:f.act,guard:f.guard,counter:f.counter,tired:!!f.tired,...f.knight!==undefined&&{knight:f.knight,x:round(f.x),z:round(f.z)}}))}}
    }
  }
}
