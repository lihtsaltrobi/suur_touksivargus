// B2014: a fight in the aisle of a moving tram (act I, mission 5; the tram: special-tram.js, its inside: buswalk-rules.js).
// Everything here is in the tram's own metres: z back from the middle of the first section, x to the right, so a hit is a hit
// however fast it goes. One comes after 0471 along the aisle from the front; who stands in the way is shoved, and shoves
// back. When the driver rings, all who do not hold on fly forward. At a stop with open doors one helps them off.
//   aisle  {n:[2,1], most: seconds they may pull at 0471, front: z they come from, back: z of 0471, ask:[{who, x, z}: a passenger
//          who wants to see tickets], heavy: how many of them are hard to shove, name}. Its step has `tram`: which line it is in.
import {row} from './mind-rules.js'
import {count} from './mission-foes.js'
import {braking} from './special-tram.js'
export const A={walk:1,reach:1.75,slack:1.1,block:.95,shove:2.3,heavy:1.25,stun:750,weak:2500,every:1700,back:1.05,push:750,fly:3.6,lie:4300,bell:2.9,hold:1300,out:2.1,door:2.7,ask:3.6,asked:7000,asks:15e3,pull:1.1,front:-2.6}
const some=(...l)=>l.filter(Boolean),doors=[-2.45,2.7,7.4,12.6,17.3,22.45]
// What the tram is doing t seconds after its start: bell: rings before it brakes hard, open: the doors, i: the stop it is at
// or drives to, jolts: how often it has braked hard.
export function phase(r,t){
  let bell=false,open=false,i=0,jolts=0,next=0
  for(let k=0;k<r.stops.length;k++){
    const b=braking(r,k)
    if(r.jolts[k]){if(t>=b.from)jolts++;else if(t>=b.from-A.bell)bell=true}
    if(t>=b.stands&&t<b.goes){i=k;if(!r.jolts[k]&&t>=b.stands+.8&&t<b.goes-.8)open=true;break}
    if(t<b.stands){i=k;next=b.stands-t;break}
    i=k
  }
  return {bell,open,i,jolts,next}
}
const near=(q,z,m)=>!!q.stand&&Math.abs(q.stand.z-z)<=m
export const aisle={
  faults:d=>some(!(count(d.n,6)>=1&&count(d.n,6)<=6)&&'n',!(d.most>=3)&&'most',!(d.back>d.front+8)&&'back',!(d.ask?.length&&d.ask.every(a=>a.who&&Number.isFinite(a.x)&&Number.isFinite(a.z)))&&'ask'),
  begin(d,{players,now,ease=0,tram}){
    const n=count(d.n,players)
    return {out:0,n,grab:0,most:d.most+2*ease,jolts:tram?phase(tram.r,tram.t).jolts:0,hold:{},push:{},fly:0,asked:d.ask.map(()=>0),next:{},bell:false,open:false,stop:0,
      foes:Array.from({length:n},(_,i)=>({x:0,z:d.front-.75*i,a:Math.PI,st:'stand',till:now+3500+i*2600,out:false,heavy:i<(d.heavy||0),hit:0,down:0}))}
  },
  act(s,d,q,o,now,env){
    if(!q.stand)return 'none'
    if(o.do==='hold'){s.hold[q.m]=now+A.hold+(s.bell?A.bell*1000:0);return 'ok'}
    if(now<(s.next[q.m]||0))return 'wait'
    if(o.do==='ask'){
      const k=o.i,a=d.ask[k];if(!a||s.asked[k]>now||!near(q,a.z,A.reach+A.slack))return 'none'
      const f=s.foes.filter(f=>!f.out&&Math.abs(f.z-a.z)<=A.ask).sort((x,y)=>Math.abs(x.z-a.z)-Math.abs(y.z-a.z))[0]
      if(!f)return 'none'
      f.till=now+A.asked;f.down=0;f.st='work';f.a=a.x>0?-Math.PI/2:Math.PI/2;s.asked[k]=now+A.asks;env?.quip?.('ask',a.who);return 'ok'
    }
    const f=Number.isInteger(o.i)?s.foes[o.i]:null
    if(!f||f.out||!near(q,f.z,A.reach+A.slack))return 'none'
    s.next[q.m]=now+A.push
    if(o.do==='off'){
      if(!s.open||!(f.weak>now||f.st==='work'))return 'none' // who stands firm is shoved first
      const at=doors.reduce((m,z)=>Math.abs(z-f.z)<Math.abs(m-f.z)?z:m)
      if(Math.abs(at-f.z)>A.door&&!f.down)return 'none'
      f.out=true;f.st='gone';s.out++;env?.quip?.('off');return 'ok'
    }
    if(o.do!=='push')return 'none'
    // Those who stand behind him go with him.
    const by=f.heavy?A.heavy:A.shove,to=Math.max(A.front,f.z-by)
    for(const g of s.foes)if(!g.out&&g.z<=f.z&&g.z>to-.75){g.z=Math.max(A.front,Math.min(g.z,g===f?to:to-.75));g.till=Math.max(g.till,now+(s.open?A.stun*2:A.stun));g.weak=now+A.weak;if(!g.down)g.st='back'}
    if(!(s.word>now)){s.word=now+20e3;env?.quip?.('push')}
    return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const tram=env?.tram;if(!tram)return {}
    let news=false
    const h=phase(tram.r,tram.t),here=list.filter(q=>q.stand&&q.up)
    if(h.bell!==s.bell||h.open!==s.open||h.i!==s.stop){if(h.bell&&!s.bell)env.quip?.('bell');if(h.open&&!s.open)env.quip?.('stop');s.bell=h.bell;s.open=h.open;s.stop=h.i;news=true}
    if(h.jolts>s.jolts){ // whoever does not hold on
      s.jolts=h.jolts;s.fly=now;news=true
      for(const q of here)if(!(s.hold[q.m]>=now))s.push[q.m]={t:now,by:-A.fly}
      let k=0;for(const f of [...s.foes].sort((a,b)=>a.z-b.z))if(!f.out){f.z=Math.max(A.front+.75*k++,f.z-A.fly*1.25);f.till=now+A.lie;f.weak=f.till;f.down=now;f.st='down'}
    }
    const alive=s.foes.filter(f=>!f.out).sort((a,b)=>b.z-a.z)
    let ahead=null,pulls=false
    for(const f of alive){
      f.px=f.x;f.pz=f.z
      if(f.till>now){ahead=f;continue}
      f.down=0;f.a=Math.PI
      if(ahead&&ahead.z-f.z<.8){f.st='stand';ahead=f;continue}
      ahead=f
      const q=here.filter(q=>Math.abs(q.stand.x)<.55&&q.stand.z>f.z-.25&&q.stand.z-f.z<A.block).sort((a,b)=>a.stand.z-b.stand.z)[0]
      if(q){
        if(now-f.hit<600)f.st='swing'
        else if(now-f.hit>=A.every){f.hit=now;f.st='swing';if(!q.ai){s.push[q.m]={t:now,by:A.back*(f.heavy?1.4:1)};news=true}}
        else f.st='back'
      }else if(f.z>=d.back-A.pull){f.st='work';pulls=true}
      else{f.z=Math.min(d.back-A.pull+.05,f.z+A.walk*(f.heavy?.85:1)*dt);f.st='walk'}
      f.px=(f.px+f.x)/2;f.pz=(f.pz+f.z)/2
    }
    const was=Math.floor(s.grab*2)
    s.grab=pulls?s.grab+dt:Math.max(0,s.grab-dt*.5);if(Math.floor(s.grab*2)!==was){news=true;if(pulls&&!was)env.quip?.('grab')}
    if(s.grab>=s.most)return {news:true,lost:d.lost||'0471 läks nende kaasa. Helve lasi tagurpidi tagasi.'}
    return {news,done:s.out>=s.n}
  },
  places:()=>[],
  cast:s=>s.foes.filter(f=>!f.out).map(f=>row(s.foes.indexOf(f),f)),
  view:s=>({out:s.out,n:s.n,grab:Math.round(s.grab*10)/10,most:s.most,hold:s.hold,push:s.push,fly:s.fly,asked:s.asked,bell:s.bell,open:s.open,stop:s.stop,gone:s.foes.map(f=>f.out?1:0),down:s.foes.map(f=>f.down?1:0),weak:s.foes.map(f=>f.weak||0)})
}
