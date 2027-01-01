// B2394: the kind `salvage`: things roll in the breakers off a beach and are taken from a small boat with a hook, when the wave has them up. Pure, run by the
// server's engine (mission-steps.js says what a kind is). The sea there is the same for everybody: where a wave and a thing are follows from the clock alone.
//   salvage {shore:{x,z,out:[x,z]: the way out to sea, a unit vector}, coast:[[u,v],…], boats:[places on the sand], foot, home:{x,z,r}, things:[[u,v],…], thing,
//            n, need: of them for one player (each other one brings `more` [n, need]), tow?: one at a time on a rope, else `hold` of them in the boat,
//            stones:[[u,v,r],…], rivals?: boats that take them too, to `base` [u,v], stay?: the next part is also at sea}
// Its measure: u metres along the shore, v metres out from `shore`.
import {gap} from './crew-job-common.js'
import {row} from './mind-rules.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),TAU=Math.PI*2
export const B={long:36,period:6600,tall:1.5,up:.38,slack:400,reach:6.5,near:26,bump:3000,rope:5.5,keep:16,
  rival:{go:6,tow:3.4,hook:5,rest:7,shy:5500,splash:9,fast:6.5}}
export const toSea=(d,x,z)=>{const [a,b]=d.shore.out,u=x-d.shore.x,v=z-d.shore.z;return [u*b-v*a,u*a+v*b]}
export const ofSea=(d,u,v)=>{const [a,b]=d.shore.out;return {x:d.shore.x+b*u+a*v,z:d.shore.z-a*u+b*v}}
export function edgeAt(d,u){const l=d.coast;if(u<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(u<=l[i][0]){const [a,b]=l[i-1],[c,e]=l[i];return b+(e-b)*(u-a)/(c-a)}return l.at(-1)[1]}
// A wave at v: 1 on its crest, below 0 in the trough. They come in from the sea.
export const crest=(v,now)=>Math.cos(TAU*((now%B.period)/B.period+v/B.long))
// How high the water stands there: gone at the sand and far out, steep and narrow at the top.
export const tallAt=(off,v)=>B.tall*Math.max(0,Math.min(1,(off-4)/26))*Math.max(0,Math.min(1,(330-v)/70))
// No crest is quite straight or even: n is its number since the clock began, x how far v is from it.
export const bend=(u,n)=>1.1*Math.sin(u*.05+n)+.6*Math.sin(u*.13+n*2.1),lump=(u,n)=>.86+.22*Math.sin(u*.09+n*1.7)
export const profile=x=>Math.max(0,Math.cos(TAU*x/B.long))**2.2
export function swellOf(d,u,v,now){const k=(now%B.period)/B.period,N=Math.round(v/B.long+k),n=(N+Math.floor(now/B.period))%997,V=(N-k)*B.long;return tallAt(V-edgeAt(d,u),V)*lump(u,n)*profile(v-V-bend(u,n))}
// ms until the next crest is there.
export const until=(v,now)=>{const k=((now%B.period)/B.period+v/B.long)%1;return (1-k)%1*B.period}
// Where a loose thing is: round its own place, and pushed on by each wave.
export function floats(c,i,now){const t=now/1000;return [c[2]+4.5*Math.sin(t*.13+i*2.1)+2*Math.sin(t*.31+i),c[3]+2.5*Math.sin(t*.17+i*1.3)-1.5*crest(c[3],now)]}
const loose=(c,i,u,v,now)=>{c[0]=0;c[2]=c[3]=0;const k=floats([0,0,u,v],i,now);c[2]=u+(u-k[0]);c[3]=v+(v-k[1])}
// Round the stones on the way from a to b: the next point to make for.
export function roundStones(a,b,stones,room=4.5){
  const u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v)||1;let first=null,least=l
  for(const [x,y,r] of stones){const f=((x-a[0])*u+(y-a[1])*v)/l,s=(-(x-a[0])*v+(y-a[1])*u)/l,R=r+room;if(f>-1&&f<least+R&&Math.abs(s)<R&&f<l+r){if(f<least||!first){least=f;first=[x,y,R,s]}}}
  if(!first)return b
  const [x,y,R,s]=first,k=s>0?-1:1;return [x-v/l*R*1.25*k,y+u/l*R*1.25*k]
}
const pairs=(l,n=2)=>Array.isArray(l)&&l.length>0&&l.every(q=>q.length>=n&&q.every(Number.isFinite))
const count=(d,players)=>{const k=Math.max(0,players-1),[a,b]=d.more||[2,1];return [Math.min(d.things.length,d.n+a*k),d.need+b*k]}
// c: [who has it: 0 nobody, 1 to 6 a player, -1 and -2 a rival; home: 1 ours, 2 theirs; u; v].
export const salvage={
  faults(d){
    const o=d.shore?.out;if(!(at(d.shore)&&Math.abs(Math.hypot(...o||[0])-1)<.02&&pairs(d.coast)&&pairs(d.things)&&pairs(d.stones,3)))return ['shore']
    const clear=([u,v],r)=>v>edgeAt(d,u)+r&&d.stones.every(([x,y,k])=>Math.hypot(u-x,v-y)>k+r)
    return some(!(at(d.home)&&d.home.r>=5)&&'home',!(d.boats?.length>=6&&d.boats.every(at))&&'six boats',!at(d.foot)&&'foot',!(d.n>=d.need&&d.need>=1&&count(d,6)[0]>=count(d,6)[1])&&'n',!d.tow&&!(d.hold>=1)&&'hold',
      !d.things.every(q=>clear(q,8))&&'a thing on a stone',d.rivals&&!(d.base&&clear(d.base,3))&&'base',at(d.home)&&!clear(toSea(d,d.home.x,d.home.z),4)&&'home on a stone')
  },
  begin(d,{players,now,ease=0}){
    const [n,need]=count(d,players),list=d.things.slice(0,n).map(([u,v])=>[0,0,u,v])
    return {c:list,need:Math.max(1,need-(ease>2?1:0)),ease,hit:{},was:{},kand:0,got:0,told:0,riv:Array.from({length:d.rivals||0},(_,i)=>({u:d.base[0]+i*6,v:d.base[1]+i*3,a:0,go:-1,wait:now+(6000+i*9000)*(1+.5*ease),t:0,shy:0}))}
  },
  act(s,d,q,o,now){
    if(o.do==='hook'){
      const c=s.c[o.i];if(!c)return 'none'
      if(!q.boat)return 'foot'
      if(c[1]||c[0])return 'taken'
      const mine=s.c.filter(k=>k[0]===q.m).length;if(mine>=(d.tow?1:d.hold))return 'none'
      const [u,v]=floats(c,o.i,now),[x,y]=toSea(d,q.x,q.z);if(Math.hypot(u-x,v-y)>B.reach+4)return 'far'
      if(Math.max(crest(v,now),crest(v,now-B.slack),crest(v,now+B.slack*.5))<B.up)return 'none'
      c[0]=q.m;return 'ok'
    }
    if(o.do==='let'){let any=false;s.c.forEach((c,i)=>{if(c[0]===q.m){free(s,d,i,q,now);any=true}});return any?'ok':'none'}
    return 'none'
  },
  tick(s,d,list,now,dt,env){
    let news=false;s.now=now
    const at={}
    for(const q of list){
      if(q.ai)continue
      const [u,v]=toSea(d,q.x,q.z),w=s.was[q.m];at[q.m]={u,v,boat:!!q.boat&&q.up,fast:w?Math.hypot(u-w.u,v-w.v)/Math.max(.05,dt):0};s.was[q.m]={u,v}
      if(!q.boat||!q.up)continue
      if(gap(q,d.home)<=d.home.r){
        let n=0;for(const c of s.c)if(c[0]===q.m){c[0]=0;c[1]=1;n++}
        if(n){s.got+=n;news=true;env?.quip?.(s.got===n?'first':'home')}
      }
      for(const [x,y,r] of d.stones)if(Math.hypot(u-x,v-y)<r+2&&now>(s.hit[q.m]||0)){
        s.hit[q.m]=now+B.bump;news=true;const i=s.c.findLastIndex(c=>c[0]===q.m);if(i>=0)free(s,d,i,{x:q.x,z:q.z},now,[x,y,r]);env?.quip?.('stone');break
      }
    }
    s.c.forEach((c,i)=>{if(c[0]>0&&!at[c[0]]?.boat){const w=s.was[c[0]];free(s,d,i,w?ofSea(d,w.u,w.v):null,now);news=true}}) // who has left the boat holds nothing
    // The others' boats. A wake close by shakes their hook, or what they have on it, loose.
    const R=B.rival,slow=1/(1+.18*s.ease)
    s.riv.forEach((f,i)=>{
      const me=-1-i,had=s.c.findIndex(c=>c[0]===me),wake=Object.values(at).some(q=>q.boat&&q.fast>R.fast&&Math.hypot(q.u-f.u,q.v-f.v)<R.splash)
      if(wake&&now>f.shy&&(had>=0||f.t)){f.shy=now+R.shy*(1+.3*s.ease);f.wait=now+R.shy*.7;f.t=0;f.go=-1;if(had>=0)free(s,d,had,ofSea(d,f.u,f.v),now);env?.quip?.('wake',undefined,true);news=true;return}
      if(now<f.wait){f.st='look';return}
      if(had>=0){
        if(sailTo(f,d.base,R.tow*slow,dt,d)<5){s.c[had][0]=0;s.c[had][1]=2;s.kand++;f.wait=now+R.rest*1000;env?.quip?.('kand');news=true}
        f.st='carry';return
      }
      if(f.go<0||s.c[f.go][0]||s.c[f.go][1]){ // the nearest that nobody makes for
        let best=-1,l=1e9;s.c.forEach((c,k)=>{if(c[0]||c[1]||s.riv.some(o=>o!==f&&o.go===k))return;const [u,v]=floats(c,k,now),q=Math.hypot(u-f.u,v-f.v)+(i?0:12*(k%2));if(q<l){l=q;best=k}})
        f.go=best;f.t=0;if(best<0){f.st='stand';return}
      }
      const to=floats(s.c[f.go],f.go,now),l=Math.hypot(to[0]-f.u,to[1]-f.v)
      if(l>4)sailTo(f,to,R.go*slow,dt,d),f.st='walk'
      else{f.st='work';f.t||=now+R.hook*1000*(1+.3*s.ease);if(now>=f.t&&crest(to[1],now)>.7){s.c[f.go][0]=me;f.t=0;f.go=-1;news=true}}
    })
    const spare=s.c.length-s.kand-s.need
    if(spare<0)return {news:true,lost:d.lost||'Nad said rohkem kui sina.'}
    if(d.rivals&&!spare&&!s.told){s.told=1;env?.quip?.('last')}
    const done=s.got>=s.need
    return {news:news||done,done,...done&&!d.stay&&{bring:list.filter(q=>!q.ai&&q.boat).map(q=>({m:q.m,to:{...d.foot,x:d.foot.x+((q.m-1)%3-1)*1.4,z:d.foot.z+(q.m>3?1.6:0)}}))}}
  },
  left(s,d,q){let any=false;s.c.forEach((c,i)=>{if(c[0]===q.m){free(s,d,i,q,s.now||0);any=true}});return any},
  places:(s,d)=>[{...d.home}],foes:()=>[],
  cast:(s,d)=>s.riv.map((f,i)=>row(i,{...ofSea(d,f.u,f.v),a:f.a,st:f.st||'stand'},s.c.findIndex(c=>c[0]===-1-i)+1)),
  view:s=>({c:s.c.map(c=>c.map(v=>Math.round(v*10)/10)),need:s.need,got:s.got,kand:s.kand,riv:s.riv.length,hit:s.hit})
}
// Loose again where q is, clear of the sand and of the stones.
function free(s,d,i,q,now,stone){
  let [u,v]=q?toSea(d,q.x,q.z):[s.c[i][2],s.c[i][3]]
  if(stone){const l=Math.hypot(u-stone[0],v-stone[1])||1,k=stone[2]+11;u=stone[0]+(u-stone[0])/l*k;v=stone[1]+(v-stone[1])/l*k}
  for(const [x,y,r] of d.stones){const l=Math.hypot(u-x,v-y)||1;if(l<r+9){u=x+(u-x)/l*(r+9);v=y+(v-y)/l*(r+9)}}
  loose(s.c[i],i,u,Math.max(v,edgeAt(d,u)+22),now)
}
function sailTo(f,to,speed,dt,d){
  const [x,y]=roundStones([f.u,f.v],to,d.stones,3),u=x-f.u,v=y-f.v,l=Math.hypot(u,v),k=Math.min(l,speed*dt);if(l>.01){f.u+=u/l*k;f.v+=v/l*k;const q=ofSea(d,f.u,f.v),n=ofSea(d,f.u+u,f.v+v);f.a=Math.atan2(q.x-n.x,q.z-n.z)}
  return Math.hypot(to[0]-f.u,to[1]-f.v)
}
