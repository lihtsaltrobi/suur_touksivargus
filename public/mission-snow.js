// B2014: a snowman round a scooter, in any season (act I, mission 4). What a kind of work is: mission-steps.js.
//   roll   snowballs are taken from a pile, grow by the metres they are rolled on the snow and are lifted one on another.
//          {pile:{x,z}, patch:{x,z,r}, to:{x,z}, sizes:[metres of the lowest, of the next, …]}
//   watch  the snowman must look like one for a while: those who want a picture of it are sent away before they take one, it
//          must not blink, and nobody moves while the hunters look. {at:{x,z}, from:[{x,z},…], n, secs, most, way:[{x,z},{x,z}], who:[two]}
import {gap,onFoot} from './crew-job-common.js'
import {headingTo} from './facing.js'
import {row} from './mind-rules.js'
import {count} from './mission-foes.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),slack=2.5
export const R={reach:2.6,load:.72,melt:.35}
export const sizeOf=l=>.22+Math.min(1,l/75)*.5 // metres rolled => the ball's radius
export const roll={
  faults:d=>some(!at(d.pile)&&'pile',!(at(d.patch)&&d.patch.r>=5)&&'patch',!at(d.to)&&'to',!(d.sizes?.length>=1&&d.sizes.length<=4&&d.sizes.every(v=>v>0))&&'sizes'),
  begin:(d,{ease=0})=>({balls:[],up:0,k:Math.max(.5,1-.2*ease)}),
  act(s,d,q,o,now,env){
    if(!onFoot(q))return 'foot'
    const mine=s.balls.find(b=>b.by===q.m)
    if(o.do==='take'){
      if(mine)return 'taken'
      const b=s.balls.find(b=>!b.by&&gap(b,q)<=R.reach+slack)
      if(b){b.by=q.m;return 'ok'}
      if(gap(q,d.pile)>R.reach+slack)return 'far'
      if(s.balls.length+s.up>=d.sizes.length)return 'none'
      s.balls.push({by:q.m,x:q.x,z:q.z,l:0});return 'ok'
    }
    if(!mine)return 'none'
    if(o.do==='let'){mine.by=0;mine.x=q.x;mine.z=q.z;return 'ok'}
    if(o.do!=='lift')return 'none'
    if(gap(q,d.to)>R.reach+slack)return 'far'
    if(mine.l<d.sizes[s.up]*s.k)return 'small'
    s.balls.splice(s.balls.indexOf(mine),1);s.up++;env?.quip?.('up'+s.up);return 'ok'
  },
  tick(s,d,list,now,dt,env){
    let news=false
    for(const b of s.balls){
      const q=b.by&&list.find(q=>q.m===b.by)
      if(b.by&&(!q?.up||!onFoot(q)||!q.near)){b.by=0;news=true}
      if(!b.by)continue
      const l=Math.min(9*dt,gap(q,b)),was=Math.floor(b.l/3);b.x=q.x;b.z=q.z
      if(gap(b,d.patch)<=d.patch.r+1)b.l=Math.min(90,b.l+l)
      else if(gap(b,d.to)>d.patch.r)b.l=Math.max(0,b.l-l*R.melt)
      if(Math.floor(b.l/3)!==was){news=true;if(b.l>=9&&!s.said){s.said=true;env?.quip?.('grow')}}
    }
    return {news,done:s.up>=d.sizes.length}
  },
  left(s,d,q){const b=s.balls.find(b=>b.by===q.m);if(!b)return false;b.by=0;return true},
  // A companion rolls round the patch, and leaves the lifting of the first to a player for a while.
  help(s,d,q,now){
    const b=s.balls.find(b=>b.by===q.m)
    if(!b)return s.balls.length+s.up<d.sizes.length?{to:d.pile,near:1.6,every:2500,act:{do:'take'}}:null
    if(b.l>=d.sizes[s.up]*s.k)return {to:d.to,near:1.8,every:1500,act:{do:'lift'}}
    const t=headingTo(d.patch,q)+.9,r=d.patch.r*.62;return {to:{x:d.patch.x-Math.sin(t)*r,z:d.patch.z-Math.cos(t)*r},near:.8}
  },
  places:(s,d)=>s.balls.some(b=>b.l>=d.sizes[s.up]*s.k)?[{...d.to}]:[{...d.pile}],
  view:(s,d)=>({up:s.up,of:d.sizes.length,need:(d.sizes[s.up]||0)*s.k,balls:s.balls.map(b=>({by:b.by,x:Math.round(b.x*10)/10,z:Math.round(b.z*10)/10,l:Math.round(b.l)}))})
}
export const W={walk:1.7,photo:3200,near:2.3,shoo:3,rest:4500,warn:2600,look:3200,every:[9e3,14e3],still:.5,grace:450,blink:[13e3,21e3],hush:2.6,men:50}
const between=([a,b])=>a+Math.random()*(b-a)
const towards_=(f,to,v,dt)=>{const l=gap(f,to);f.a=headingTo(f,to);if(l<=v*dt){f.x=to.x;f.z=to.z;return true}f.x+=(to.x-f.x)/l*v*dt;f.z+=(to.z-f.z)/l*v*dt;return false}
export const watch={
  faults:d=>some(!at(d.at)&&'at',!(d.from?.length>=count(d.n,6)+1&&d.from.every(q=>at(q)&&gap(q,d.at)>=10))&&'from for six and one more, 10 m off',!(d.secs>=20&&d.secs<=150)&&'secs',!(d.most>=2)&&'most',!(d.way?.length===2&&d.way.every(at))&&'way',!(d.who?.length===2)&&'who'),
  begin(d,{players,now,ease=0}){
    const n=count(d.n,players)
    return {end:now+d.secs*1000,bad:0,most:d.most+ease,ease,blink:0,nextBlink:now+between(W.blink),warn:0,look:0,over:0,nextLook:now+W.every[0],hold:{},caught:false,used:n,
      guests:Array.from({length:n},(_,i)=>({x:d.from[i].x,z:d.from[i].z,a:0,mode:'wait',till:now+2500+i*3800,home:i,st:'stand'})),men:[0,1].map(i=>({x:d.way[0].x+i*1.1,z:d.way[0].z,a:0,to:1,st:'walk'}))}
  },
  act(s,d,q,o,now,env){
    if(!onFoot(q))return 'foot'
    if(o.do==='hush'){if(!s.blink)return 'none';if(gap(q,d.at)>W.hush+slack)return 'far';s.blink=0;s.nextBlink=now+between(W.blink);return 'ok'}
    const f=o.do==='shoo'&&Number.isInteger(o.i)&&s.guests[o.i]
    if(!f||f.mode==='wait'||f.mode==='away')return 'none'
    if(gap(q,f)>W.shoo+slack)return 'far'
    f.mode='away';env?.quip?.('shoo');return 'ok'
  },
  tick(s,d,list,now,dt,env){
    let news=false;const bad=(why)=>{s.bad++;news=true;env?.quip?.(why)}
    // The hunters: a warning, then they look, then on they go.
    if(!s.look&&now>=s.nextLook&&s.end-now>W.warn+W.look){s.warn=now;s.look=now+W.warn;s.over=s.look+W.look*(1-.12*Math.min(3,s.ease));s.caught=false;s.hold=null;news=true;env?.quip?.('look')}
    const eyes=s.look&&now>=s.look
    if(eyes){
      const here=list.filter(q=>!q.ai&&q.up&&q.near)
      if(!s.hold&&now>=s.look+W.grace){s.hold={};for(const q of here)s.hold[q.m]={x:q.x,z:q.z}}
      if(s.hold&&!s.caught&&now<s.over&&(s.blink||here.some(q=>s.hold[q.m]&&gap(q,s.hold[q.m])>W.still))){s.caught=true;bad('seen')}
      if(now>=s.over){s.look=s.warn=0;s.nextLook=now+between(W.every);news=true}
    }
    if(!s.blink&&now>=s.nextBlink&&!s.look){s.blink=now;news=true;env?.quip?.('blink')}
    for(const f of s.men){f.px=f.x;f.pz=f.z}for(const f of s.guests){f.px=f.x;f.pz=f.z}
    s.men.forEach((f,i)=>{
      if(s.look){f.st='look';f.a=headingTo(f,d.at);return}
      const o=d.way[f.to];f.st='walk';if(towards_(f,{x:o.x+(i?.9:0),z:o.z+(i?.7:0)},1.3,dt))f.to=1-f.to
    })
    for(const f of s.guests){
      if(s.look&&f.mode!=='wait'){f.st='stand';f.till+=dt*1000;continue} // they stand still for politeness
      if(f.mode==='wait'){f.st='stand';if(now>=f.till&&s.end-now>9000)f.mode='come'}
      else if(f.mode==='come'){
        f.st='walk'
        if(gap(f,d.at)<=W.near){f.mode='photo';f.till=now+W.photo;f.st='aim';news=true;env?.quip?.('photo')}
        else towards_(f,d.at,W.walk+.15*Math.min(4,s.guests.length-1),dt)
      }else if(f.mode==='photo'){
        f.st='aim';f.a=headingTo(f,d.at)
        if(now>=f.till){f.mode='away';bad('flash')}
      }else{
        f.st='walk'
        if(towards_(f,d.from[f.home],2.6,dt)){f.home=s.used++%d.from.length;f.x=d.from[f.home].x;f.z=d.from[f.home].z;f.mode='wait';f.till=now+W.rest*(.7+Math.random()*.6)}
      }
    }
    for(const l of [s.men,s.guests])for(const f of l){if(Math.hypot(f.x-f.px,f.z-f.pz)>3){f.px=f.x;f.pz=f.z}f.px=(f.px+f.x)/2;f.pz=(f.pz+f.z)/2}
    if(s.bad>=s.most)return {news:true,lost:d.lost||'Lumememm sai liiga kuulsaks.'}
    return {news,done:now>=s.end&&!s.look}
  },
  help(s,d,q,now){ // the guest nearest to its picture, unless a player is by them; stands while they look
    if(s.look)return null
    let best=-1,l=9;s.guests.forEach((f,i)=>{const m=f.mode==='photo'?1.5:f.mode==='come'?gap(f,d.at):99;if(m<l){l=m;best=i}})
    return best<0?null:{to:{x:s.guests[best].x,z:s.guests[best].z},near:2,every:9000,act:{do:'shoo',i:best}}
  },
  places:(s,d)=>[{...d.at}],
  foes:s=>s.guests.filter(f=>f.mode!=='wait').map(({x,z})=>({x,z})),
  cast:s=>[...s.guests.map((f,i)=>row(i,f)),...s.men.map((f,i)=>row(W.men+i,f))],
  view:s=>({end:s.end,bad:s.bad,most:s.most,blink:s.blink,warn:s.warn,look:s.look,over:s.over,g:s.guests.map(f=>f.mode==='wait'?0:f.mode==='come'?1:f.mode==='photo'?2:3)})
}
