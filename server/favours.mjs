// B1795: the favours for passers-by (public/favours-rules.js) on the server: who does which one, each step judged by the
// server's clock and its own copy of the player, the pay worked out here. Who holds the giver is the shared note of
// B1922 (public/shared-people-rules.js); a favour runs only while that is this player's. Nothing is written to disk: a
// restart ends the ones under way, and an hour's limits begin again (the purse has its own caps, earn-rules.js).
import {limits,scene,refused,start,judge,clean} from '../public/favours-rules.js'

const HOUR=3600e3
// folk: the book of notes; climate(now): the shared season and weather. free: a test server, where any hour and weather will do.
export function favourDesk({folk,climate=()=>({}),free=false}){
  const jobs=new Map(),people=new Map(),paid=new Map() // by identity: the job; {last (the kind), ends: [ms]}; by the giver's key: when it was paid
  const of=uid=>{let q=people.get(uid);if(!q)people.set(uid,q={last:'',ends:[],free});return q}
  const holds=(k,p)=>{const r=folk.get(k);return !!r&&r.by===p.id&&!r.gone}
  function begin(o,p,now){
    const me=of(p.uid);me.ends=me.ends.filter(t=>now-t<HOUR)
    if(!holds(o.k,p))return {error:'Ta on praegu ametis'}
    if(paid.has(o.k))return {error:'Siin on juba aidatud'}
    if(me.last===o.kind)return {error:'Sama asja tegid just. Aita vahepeal kedagi teist.',last:me.last}
    if(!me.free&&me.ends.length&&now-me.ends.at(-1)<limits.rest*1e3)return {error:'Tõmba enne hinge'}
    if(!me.free&&me.ends.length>=limits.hour)return {error:'Selle tunni teened on tehtud, puhka natuke'}
    const sky=climate(now),why=refused(o,p,scene(o.k,o.at,{climate:sky}),now,me.free)
    if(why)return {error:why}
    me.told=null;const job=start(o,now,sky.season);jobs.set(p.uid,job)
    return {on:o.k,kind:o.kind}
  }
  // pay(euros) puts them in the purse and gives its state, or null when an hour's cap is full.
  function step(o,p,now,pay){
    const job=jobs.get(p.uid)
    // B2138: the answer to the last step was lost on the way: the same words again, no money.
    const told=people.get(p.uid)?.told
    if(!job&&told?.n===o.n&&now-told.at<60e3)return told.answer
    if(!job)return {error:'Seda teenet pole enam',over:true}
    if(!holds(job.k,p)){jobs.delete(p.uid);return {error:'Abi jäi pooleli',over:true}}
    const r=judge(job,o,p,now)
    if(r.over)jobs.delete(p.uid)
    if(!r.done)return {...r,n:o.n}
    const me=of(p.uid);jobs.delete(p.uid);paid.set(job.k,now);me.last=job.kind;me.ends.push(now)
    const state=pay(r.pay)
    const answer={done:job.k,kind:job.kind,n:o.n,pay:state?r.pay:0,right:job.right}
    me.told={n:o.n,at:now,answer};return {...answer,state}
  }
  return {
    ask(m,p,now,pay){
      const o=clean(m)
      if(!o)return null
      if(o.o==='begin')return begin(o,p,now)
      if(o.o==='step')return step(o,p,now,pay)
      jobs.delete(p.uid);return {dropped:true}
    },
    job:uid=>jobs.get(uid)||null,
    // A test server: another hour, weather or quicker turns do not matter for this identity, or do again.
    test(uid,o){if(free&&typeof o.free==='boolean')of(uid).free=o.free;if(free&&o.last==='')of(uid).last=''},
    tick(now){
      for(const [uid,j] of jobs)if(now-j.from>limits.longest*1e3)jobs.delete(uid)
      for(const [k,t] of paid)if(now-t>HOUR)paid.delete(k)
      for(const [uid,q] of people)if(!jobs.has(uid)&&(!q.ends.length||now-q.ends.at(-1)>4*HOUR))people.delete(uid)
    }
  }
}
