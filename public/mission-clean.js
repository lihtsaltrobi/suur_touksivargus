// B2111: three kinds of work of a mission (mission-steps.js says what a kind is), made for the honest road of the waste firm's story:
//   guard  somebody comes over the fence, now here, now there, to what stands in a yard: whoever gets a light in the face runs
//   gust   a storm rolls loose bins away blast by blast: catch them between two, hold on in the third, tie them up
//   sweep  a field full of litter: gather an armful, empty it, before the people come
// Pure, run by the server's engine.
import {gap,onFoot} from './crew-job-common.js'
import {count} from './mission-foes.js'
import {go,row,free,apart,HALVES} from './mind-rules.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),slack=2.5,r1=n=>Math.round(n*10)/10
const near=(list,q)=>{let best=-1,l=Infinity;list.forEach((o,i)=>{if(o&&gap(o,q)<l){l=gap(o,q);best=i}});return best}

// ---- guard: {targets:[{x,z,thing}], from:[{x,z}], n: how many at once, secs, most, name, dress, verb}
export const G={walk:1.9,run:5.6,work:7000,reach:3.4,first:2500,again:4200,least:2000,arm:1.5}
export const guard={
  faults:d=>some(!(d.targets?.length>=count(d.n,6)+2&&d.targets.every(at))&&'targets',!(d.from?.length>=2&&d.from.every(at))&&'from',!(d.secs>=20&&d.secs<=180)&&'secs',!(d.most>=1)&&'most',!d.name&&'name'),
  begin:(d,{players,now,ease=0})=>({end:now+d.secs*1000,bad:[],k:0,shooed:0,ease,most:d.most+ease,foes:Array.from({length:count(d.n,players)},(_,i)=>({n:i,x:d.from[i%d.from.length].x,z:d.from[i%d.from.length].z,a:0,st:'gone',mode:'wait',t:now+G.first+i*2600,to:-1,home:0}))}),
  act(s,d,q,o,now,env){
    const f=o.do==='shoo'&&Number.isInteger(o.i)?s.foes[o.i]:null
    if(!f||f.mode!=='in'&&f.mode!=='work')return 'none'
    if(!onFoot(q))return 'foot'
    if(gap(q,f)>G.reach+slack)return 'far'
    f.mode='out';s.shooed++;env?.quip?.('shoo');return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const e={...env,now,dt},g=e.ground||free;let news=false
    if(!g.ready([...d.targets,...d.from]))return {}
    const over=now>=s.end
    if(over&&s.foes.every(f=>f.mode==='wait'||f.mode==='out'))return {news:true,done:true}
    for(const f of s.foes)if(f.mode==='wait'&&!over&&now>=f.t){
      // Not where somebody stands, and to what nobody is at yet.
      const l=d.targets.map((o,i)=>s.bad.includes(i)||s.foes.some(x=>x.to===i)?null:i).filter(i=>i!==null);if(!l.length)continue
      const people=list.filter(q=>q.up&&!q.ai),far=o=>Math.min(...people.map(q=>gap(q,o)),99)
      s.k++;const ways=d.from.map((o,i)=>[far(o)+(i*7+s.k*5)%11,i]).sort((a,b)=>b[0]-a[0]);f.home=ways[0][1]
      l.sort((a,b)=>gap(d.targets[a],d.from[f.home])-gap(d.targets[b],d.from[f.home]));f.to=l[(s.k*3+f.n)%Math.min(3,l.length)];f.x=f.px=d.from[f.home].x;f.z=f.pz=d.from[f.home].z;f.way=null;f.mode='in';f.st='walk';news=true
    }
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES;e.now=now-(HALVES-1-h)*t*1000;if(h)for(const f of s.foes){f.px=f.x;f.pz=f.z}
      for(const f of s.foes){
        if(f.mode==='in'){f.st='walk';if(go(f,d.targets[f.to],G.walk*(1-.08*s.ease),t,e,G.arm)<=G.arm+.05){f.mode='work';f.t=e.now;f.st='work';news=true}}
        else if(f.mode==='out'){f.st='run';if(go(f,d.from[f.home],G.run,t,e,.6)<=.7||f.lost&&e.now-f.lost>1500){f.mode='wait';f.st='gone';f.to=-1;f.t=now+Math.max(G.least,G.again*(1+.25*s.ease)-s.shooed*90);news=true}}
      }
    }
    apart(s.foes.filter(f=>f.mode==='in'),.9,e)
    for(const f of s.foes)if(f.mode==='work'&&now-f.t>=G.work*(1+.2*s.ease)){s.bad.push(f.to);f.mode='out';news=true;env?.quip?.('bad');if(s.bad.length>=s.most)return {news:true,lost:d.lost||'Nad said oma töö tehtud.'}}
    return {news}
  },
  help(s,d,q){const l=s.foes.map(f=>f.mode==='in'||f.mode==='work'?f:null),i=near(l,q);return i<0?null:{to:l[i],near:2.4,every:3400,act:{do:'shoo',i}}},
  places(s,d){const l=s.foes.filter(f=>f.mode==='work'||f.mode==='in');return (l.length?l.map(f=>d.targets[f.to]):[d.targets[0]]).map(({x,z})=>({x,z}))},
  foes:()=>[],
  cast:s=>s.foes.map(f=>row(f.n,f)),
  view:s=>({bad:s.bad,most:s.most,end:s.end,g:s.foes.map(f=>f.mode==='in'?1:f.mode==='work'?2:0),w:s.foes.map(f=>f.mode==='work'?f.t:0)})
}

// ---- gust: {items:[{x,z}], n, to:{x,z,r}, mid:{x,z,r}: they stay within it, blow: the way it goes (radians, as a heading), thing, name}
// A blast is heard before it comes. Whoever has one in their hands holds on in time, or it goes on without them.
export const W={gap:[7200,4600],warn:1700,long:2100,push:4.4,lift:1.9,load:.72}
export const gust={
  faults:d=>some(!(Array.isArray(d.items)&&d.items.every(at)&&d.items.length>=count(d.n,6))&&'places for six',!(at(d.to)&&d.to.r>=3)&&'to',!(at(d.mid)&&d.mid.r>=6)&&'mid',!Number.isFinite(d.blow)&&'blow',!d.name&&'name'),
  begin:(d,{players,now,ease=0})=>({items:d.items.slice(0,count(d.n,players)).map(({x,z})=>({x,z,by:0,home:false})),at:now+5000,k:0,held:{},ease,torn:0}),
  act(s,d,q,o,now){
    const mine=s.items.find(t=>t.by===q.m)
    if(o.do==='hold'){if(!mine||now<s.at-W.warn||s.held[q.m])return 'none';s.held[q.m]=true;return 'ok'}
    if(o.do==='drop'){if(!mine)return 'none';mine.by=0;mine.x=q.x;mine.z=q.z;return 'ok'}
    const t=o.do==='take'&&Number.isInteger(o.i)?s.items[o.i]:null
    if(!t||t.home||mine)return 'none'
    if(t.by)return 'taken'
    if(!onFoot(q))return 'foot'
    if(gap(q,t)>W.lift+slack)return 'far'
    t.by=q.m;t.x=q.x;t.z=q.z;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    let news=false;const g=env?.ground||free,on=now>=s.at&&now<s.at+W.long
    if(on&&!s.on){ // it is here: who did not hold on stands there with empty hands
      s.on=true;news=true
      for(const t of s.items)if(t.by&&!s.held[t.by]&&!list.find(q=>q.m===t.by)?.ai){t.by=0;s.torn++;env?.quip?.('torn')}
    }
    if(s.on&&!on){s.on=false;s.held={};s.k++;const f=Math.min(1,s.k/8);s.at=now+(W.gap[0]+(W.gap[1]-W.gap[0])*f)*(1+.2*s.ease);news=true}
    s.items.forEach((t,i)=>{
      if(t.home)return
      if(t.by){
        const q=list.find(q=>q.m===t.by)
        if(!q?.up||!onFoot(q)||!q.near){t.by=0;news=true;return}
        t.x=q.x;t.z=q.z;if(gap(q,d.to)<=d.to.r){t.by=0;t.home=true;news=true;env?.quip?.('tied')}
        return
      }
      if(!on)return
      // Each goes a little its own way, and round again at the edge of the yard.
      const a=d.blow+Math.sin(i*2.7+s.k*1.9)*.8,v=W.push*(1-.1*s.ease)*(.7+.3*Math.sin(i*1.3))*dt;let x=t.x-Math.sin(a)*v,z=t.z-Math.cos(a)*v
      if(Math.hypot(x-d.mid.x,z-d.mid.z)>d.mid.r){const k=d.mid.r*.82,u=Math.hypot(t.x-d.mid.x,t.z-d.mid.z)||1;x=t.x-(t.x-d.mid.x)/u*(u-k)*.25;z=t.z-(t.z-d.mid.z)/u*(u-k)*.25}
      if(g.free(x,z)){t.x=x;t.z=z;news=true}
    })
    return {news,done:s.items.every(t=>t.home)}
  },
  left(s,d,q){const t=s.items.find(t=>t.by===q.m);if(!t)return false;t.by=0;t.x=q.x;t.z=q.z;return true},
  help(s,d,q){
    if(s.items.some(t=>t.by===q.m))return {to:d.to,near:1}
    const l=s.items.map(t=>t.home||t.by?null:t),i=near(l,q);return i<0?null:{to:l[i],near:1.3,act:{do:'take',i}}
  },
  places:(s,d)=>{const l=s.items.filter(t=>!t.home&&!t.by);return l.length?l.map(({x,z})=>({x,z})):[{...d.to}]},
  view:s=>({items:s.items.map(t=>[r1(t.x),r1(t.z),t.by,t.home?1:0]),at:s.at,on:!!s.on,held:Object.keys(s.held).map(Number),k:s.k})
}

// ---- sweep: {field:{x,z,a,w,d, up: the floor laid on the ground there}, n, to:[{x,z,r}], hold, secs, need: the part that has to be gone when the time is up, name}
export const V={reach:1.55,load:.3}
const dice=(i,k)=>{let h=Math.imul(i+1,0x9e3779b1)^Math.imul(k+7,0x85ebca6b);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>13,0x297a2d39);return ((h^h>>>16)>>>0)/4294967296}
// Where the ith piece lies, the same on the server and every page: in heaps where people stood, thinner between.
const laid=new WeakMap()
export function litter(d){
  let l=laid.get(d);if(l)return l
  const {x,z,a,w,d:deep}=d.field,c=Math.cos(a),s=Math.sin(a);l=[]
  for(let i=0;i<count(d.n,6);i++){const k=i%9,lone=dice(i,3)<.35,u=lone?dice(i,1)-.5:Math.max(-.5,Math.min(.5,dice(k,11)-.5+(dice(i,1)-.5)*.2)),v=lone?dice(i,2)-.5:Math.max(-.5,Math.min(.5,dice(k,12)-.5+(dice(i,2)-.5)*.34));l.push({x:x+u*w*c+v*deep*s,z:z-u*w*s+v*deep*c})}
  laid.set(d,l);return l
}
export const packed=got=>{let o='';for(let i=0;i<got.length;i+=4)o+=((got[i]||0)|(got[i+1]||0)<<1|(got[i+2]||0)<<2|(got[i+3]||0)<<3).toString(16);return o}
export const has=(text,i)=>!!(parseInt(text[i>>2],16)>>(i&3)&1)
export const sweep={
  faults:d=>some(!(at(d.field)&&d.field.w>=10&&d.field.d>=6&&Number.isFinite(d.field.a))&&'field',!(count(d.n,6)<=240)&&'n',!(d.to?.length&&d.to.every(o=>at(o)&&o.r>=2))&&'to',!(d.hold>=4)&&'hold',!(d.secs>=30&&d.secs<=300)&&'secs',!(d.need>0&&d.need<=1)&&'need',!d.name&&'name'),
  begin:(d,{players,now,ease=0})=>({got:Array(count(d.n,players)).fill(0),load:{},in:0,end:now+d.secs*1000*(1+.25*ease),need:Math.max(.3,d.need-.1*ease),told:0}),
  tick(s,d,list,now,dt,env){
    const l=litter(d);let news=false
    for(const q of list){
      if(!q.up||!onFoot(q)||!q.near)continue
      const m=q.m;let n=s.load[m]||0
      if(n&&d.to.some(o=>gap(q,o)<=o.r)){s.in+=n;s.load[m]=n=0;news=true;env?.quip?.('tipped')}
      for(let i=0;i<s.got.length&&n<d.hold;i++)if(!s.got[i]&&gap(l[i],q)<=V.reach){s.got[i]=1;n++;news=true}
      if(n!==(s.load[m]||0)){s.load[m]=n;if(n===d.hold)env?.quip?.('full')}
    }
    const all=s.got.length,held=Object.values(s.load).reduce((a,b)=>a+b,0),part=s.in/all
    if(s.in>=all)return {news:true,done:true}
    if(!s.told&&part>=.5){s.told=1;env?.quip?.('half')}
    if(now>=s.end)return part+held/all>=s.need?{news:true,done:true}:{news:true,lost:d.lost||'Aeg sai otsa.'}
    return {news}
  },
  left(s,d,q){if(!s.load[q.m])return false;s.in+=s.load[q.m];delete s.load[q.m];return true},
  help(s,d,q){
    if((s.load[q.m]||0)>=d.hold)return {to:d.to[near(d.to,q)],near:1}
    const l=litter(d),i=near(s.got.map((g,i)=>g?null:l[i]),q);return i<0?s.load[q.m]?{to:d.to[near(d.to,q)],near:1}:null:{to:l[i],near:.8}
  },
  places:(s,d)=>d.to.map(o=>({...o})),
  view:(s,d)=>({got:packed(s.got),n:s.got.length,load:s.load,hold:d.hold,in:s.in,end:s.end,need:Math.ceil(s.need*s.got.length)})
}
