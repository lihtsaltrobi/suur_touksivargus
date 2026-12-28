// B2014: pursuers with very good manners (act I, mission 3). What a kind of work is: mission-steps.js.
//   polite  0471 is brought on foot from one place to another while they run after it. What stops them is politeness: they
//           stack fallen boxes again, listen to a tune to its end, take the tourists' picture, hold a door. Whoever they catch
//           is begged pardon; too many times and they have it.
// {from:[{x,z},…], n, who?, name?, at:{x,z}: where 0471 stands, to:{x,z,r}, tricks:[{x,z,a?,how,name}], most, speed?, quips?}
import {gap,onFoot} from './crew-job-common.js'
import {headingTo} from './facing.js'
import {go,apart,row,free,HALVES} from './mind-rules.js'
import {count} from './mission-foes.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),slack=2.5
// What stops them: verb: what E does; r: who comes so near is held; secs: for so long; st: what they do meanwhile.
export const TRICKS={
  kast:{verb:'Lükka kastid ümber',r:5,secs:6,st:'work'},
  lugu:{verb:'Viska münt mütsi',r:11,secs:10,st:'stand'},
  pilt:{verb:'Palu, et nad teeks pilti',r:7,secs:8,st:'aim'},
  uks:{verb:'Jäta värav lahti',r:5,secs:7,st:'stand'}
}
export const V={speed:5.5,more:2.4,led:.82,reach:2.5,live:13e3,rest:16e3,touch:1.5,sorry:5e3,shake:11}
export const polite={
  faults:d=>some(!(d.from?.length>=count(d.n,6)&&d.from.every(at))&&'from for six',!at(d.at)&&'at',!(at(d.to)&&d.to.r>=3)&&'to',!(d.tricks?.length>=2&&d.tricks.every(t=>at(t)&&Object.hasOwn(TRICKS,t.how)))&&'tricks',!(d.most>=2)&&'most'),
  danger:d=>d.from||[],
  begin:(d,{players,now,ease=0})=>({by:0,x:d.at.x,z:d.at.z,caught:0,most:d.most+ease,ease,t0:now,on:d.tricks.map(()=>0),again:d.tricks.map(()=>0),
    foes:d.from.slice(0,count(d.n,players)).map((q,i)=>({x:q.x,z:q.z,a:headingTo(q,d.at),st:'stand',till:now+2200+i*400,how:'',had:-1}))}),
  act(s,d,q,o,now,env){
    if(!onFoot(q))return 'foot'
    if(o.do==='take'){
      if(s.by)return 'taken'
      if(gap(q,s)>V.reach+slack)return 'far'
      s.by=q.m;return 'ok'
    }
    const t=Number.isInteger(o.i)?d.tricks[o.i]:null
    if(o.do!=='trick'||!t||s.on[o.i]>now||s.again[o.i]>now)return 'none'
    if(gap(q,t)>V.reach+slack)return 'far'
    s.on[o.i]=now+V.live;s.again[o.i]=now+V.live+V.rest;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const e={...env,now,dt},g=e.ground||free;let news=false
    if(!g.ready([s,...s.foes]))return {}
    const q=s.by&&list.find(q=>q.m===s.by)
    if(s.by){if(!q?.up||!onFoot(q)||!q.near){s.by=0;news=true}else{s.x=q.x;s.z=q.z}}
    s.on.forEach((t,i)=>{if(t&&t<=now){s.on[i]=0;news=true}})
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES;if(h)for(const f of s.foes){f.px=f.x;f.pz=f.z}
      e.now=now-(HALVES-1-h)*t*1000
      for(const [i,f] of s.foes.entries()){
        if(f.till>e.now){if(f.how)f.st=f.how;continue}
        f.how=''
        const k=d.tricks.findIndex((o,k)=>s.on[k]>now&&f.had!==s.on[k]&&gap(o,f)<=TRICKS[o.how].r+i*.4)
        if(k>=0){const o=d.tricks[k],T=TRICKS[o.how];f.had=s.on[k];f.till=e.now+T.secs*1000*(1+.15*s.ease)+i*350;f.how=f.st=T.st;f.a=headingTo(f,o);e.quip?.(o.how,d.who?.[i%d.who.length]);continue}
        const l=gap(f,s)
        go(f,s,((d.speed??V.speed)-.25*s.ease+Math.max(0,Math.min(V.more,(l-14)*.12)))*(1-i*.02),t,e,V.touch*.7);f.st='run'
      }
      apart(s.foes,.95,e)
    }
    // Caught: a hand on the handlebar, and an apology.
    const f=s.foes.find(f=>f.till<=now&&gap(f,s)<V.touch)
    if(f){
      s.caught++;news=true;e.quip?.('caught',d.who?.[s.foes.indexOf(f)%d.who.length])
      for(const o of s.foes)if(gap(o,s)<9){o.till=now+V.sorry;o.how=o.st='stand';o.a=headingTo(o,s)}
      if(s.caught>=s.most)return {news:true,lost:d.lost||'Nad palusid 0471 väga viisakalt tagasi.'}
    }
    const clear=s.foes.every(f=>f.till>now||gap(f,s)>V.shake)
    if(clear!==s.clear){s.clear=clear;news=true}
    return {news,done:gap(s,d.to)<=d.to.r&&clear}
  },
  left(s,d,q){if(s.by!==q.m)return false;s.by=0;s.x=q.x;s.z=q.z;return true},
  // A companion sees to the next trick on their way.
  help(s,d,q,now){
    if(!s.by)return null
    let best=-1,l=30
    d.tricks.forEach((o,i)=>{if(s.on[i]>now||s.again[i]>now)return;const m=Math.min(...s.foes.map(f=>f.till>now+1500?99:gap(f,o)));if(m>4&&m<l&&gap(o,s)<30){l=m;best=i}})
    return best<0?null:{to:d.tricks[best],near:1.6,every:11e3,act:{do:'trick',i:best}}
  },
  places:(s,d)=>s.by?[{...d.to}]:[{x:s.x,z:s.z}],
  foes:s=>s.foes.map(({x,z})=>({x,z})),
  cast:s=>s.foes.map((f,i)=>row(i,f)),
  view:s=>({by:s.by,x:Math.round(s.x*10)/10,z:Math.round(s.z*10)/10,on:s.on,again:s.again,caught:s.caught,most:s.most,clear:!!s.clear,n:s.foes.length})
}
