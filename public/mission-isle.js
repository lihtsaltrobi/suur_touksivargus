// B2394: the kinds of work of the island's story „Valetuli“ (mission-steps.js says what a kind is). Pure, run by the server's engine.
//   doubt   somebody in the back of the truck says something about what comes along the road: does one believe it? The answer counts when the
//           place is passed. Whoever lies cannot keep their hand from their nose.
import {gap} from './crew-job-common.js'
import {lineOf,onLine} from './mission-firm.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean)

// ---- doubt: {way:[[x,z],…], to:{x,z,r}, ride, riders:[three of the folk], claims:[{m: metres along the way, side?, pool:[{who,text,ok,end,thing?,board?}]}], most, id?}
// ok: whether it is true; end: what they say when it is passed. id: what one believed last is chosen under it: 'usun' or 'ei'.
export const U={ahead:230,secs:15,aside:140,back:60,look:900}
// How far along the way q is, looked for from `from` on, and how far aside of it; null when they are nowhere near.
export function alongWay(way,q,from=0){
  const {s}=lineOf(way);let best=U.aside,l=null
  for(let i=1;i<way.length;i++){
    if(s[i]<from-U.back||s[i-1]>from+U.look)continue
    const [a,b]=way[i-1],[c,d]=way[i],u=c-a,v=d-b,f=Math.max(0,Math.min(1,((q.x-a)*u+(q.z-b)*v)/(u*u+v*v||1))),k=Math.hypot(q.x-a-u*f,q.z-b-v*f)
    if(k<best){best=k;l=s[i-1]+(s[i]-s[i-1])*f}
  }
  return l
}
export const claimOf=(d,s,k=s.k)=>d.claims[k]?.pool[s.n[k]]||null
export const placeOf=(d,k)=>onLine(d.way,d.claims[k].m,{})
const wrong=c=>!(c.pool?.length&&c.pool.every(q=>q.who&&q.text&&q.end&&typeof q.ok==='boolean'))
export const doubt={
  faults:d=>some(!(d.way?.length>=2&&d.way.every(q=>q.length===2&&q.every(Number.isFinite)))&&'way',!(at(d.to)&&d.to.r>=4)&&'to',!d.ride&&'ride',!(d.riders?.length<=3&&d.riders.length)&&'riders',!(d.most>=1)&&'most',
    !(d.claims?.length)&&'claims',d.claims?.some(wrong)&&'a claim',d.claims?.some(c=>c.pool.some(q=>!d.riders.includes(q.who)))&&'a claim of who is not there',
    d.way?.length>=2&&d.claims?.some((c,i)=>!(c.m>(d.claims[i-1]?.m??0)&&c.m<=lineOf(d.way).l))&&'claims along the way'),
  // kept: how far they had come when it was lost; the claims passed do not come back, and another set is asked from there on.
  begin:(d,{now,ease=0,kept})=>({l:kept?.l||0,k:kept?.k||0,n:d.claims.map((c,i)=>(Math.floor(now/997)+i*i+ease)%c.pool.length),open:false,votes:{},first:0,good:0,bad:0,most:d.most+ease,in:0,told:0,was:null,pick:'',start:kept?.l||0}),
  act(s,d,q,o){
    if(o.do!=='say'||o.k!==s.k||!s.open||o.i!==0&&o.i!==1||!q.near)return 'none'
    if(s.votes[q.m]===o.i)return 'none'
    s.votes[q.m]=o.i;s.first||=q.m;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const q=list.find(q=>q.up&&q.near&&!q.ai&&q.ride===d.ride&&!q.seat),was=s.in;let news=false
    s.in=q?.m||0;news=was!==s.in
    if(q){const l=alongWay(d.way,q,s.l);if(l!==null)s.l=Math.max(s.l,l)}
    const c=d.claims[s.k]
    if(c&&q&&!s.open&&s.l>=c.m-Math.max(U.ahead,Math.abs(q.speed||0)*U.secs)&&(d.id||!(env?.rest?.()>0))){
      if(s.l>c.m-70){s.k++;return {news:true}} // they came by it in the middle of other words
      s.open=true;s.votes={};s.first=0;env?.line?.('claims:'+s.k+':'+s.n[s.k],claimOf(d,s));return {news:true}
    }
    if(s.open&&s.l>=c.m){
      const one=claimOf(d,s),all=Object.values(s.votes),yes=all.filter(v=>v===0).length,no=all.length-yes
      const say=!all.length?null:yes===no?s.votes[s.votes[q?.m]!==undefined?q.m:s.first]===0:yes>no,right=say===one.ok
      s.open=false;s.was={k:s.k,right,mute:say===null};s.pick=say?'usun':'ei'
      if(right)s.good++;else s.bad++
      env?.line?.('claims:'+s.k+':'+s.n[s.k]+':end',{who:one.who,text:one.end})
      s.k++;news=true
      if(s.bad>=s.most)return {news:true,lost:d.lost||'Sa jäid vahele.',keep:{l:s.l,k:s.k}}
    }
    return {news,done:s.k>=d.claims.length&&!!q&&gap(q,d.to)<=d.to.r,pick:d.id?s.pick||'ei':undefined}
  },
  places:(s,d)=>[{...d.to}],foes:()=>[],
  view:s=>({k:s.k,n:s.n,open:s.open,votes:s.votes,good:s.good,bad:s.bad,most:s.most,in:s.in,was:s.was,l:Math.round(s.start)})
}
