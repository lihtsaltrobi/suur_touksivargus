// The gangs' server without a server, for tests/crew*.test.mjs: a purse book, the store, the jobs and players who ask.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as C from '../public/crew-rules.js'
import {crewStore} from '../server/crew.mjs'
import {crewJobs} from '../server/crew-job.mjs'
import {crewField,crewHello} from '../server/msg/crew.mjs'
import {moneyStore} from '../server/money.mjs'

export const R=C.R,T0=Date.UTC(2026,11,24,10),day=864e5
export function file(){const tmp=mkdtempSync(join(tmpdir(),'touks-crew-'));return {path:join(tmp,'g.sqlite'),done:()=>rmSync(tmp,{recursive:true,force:true})}}
export const rich=(m,who,n=5000)=>{m.open(who,'tab-aaaaaaaa',T0);if(n)m.adjust(who,n,T0)}
export const wish=(name,o={})=>({name,colour:1,sign:'kilu',...o})

export function world(o={}){
  const f=file(),money=moneyStore(f.path,{MONEY_EARN_BURST:'5000'}),crews=crewStore(f.path,money),jobs=crewJobs(()=>0)
  const g={f,money,crews,now:T0,sent:[],all:[]}
  g.w={peers:new Map(),send:(s,m)=>g.sent.push([s.id,m]),all:m=>g.all.push(m),money,crews,crewJobs:jobs,crewMade:new Map(),awayAfter:180000,testState:true,...o}
  g.join=(name,cash=5000)=>{
    const id=g.w.peers.size+1,s={id,money:{tab:'tab-aaaaaaaa'}},p={id,uid:'u-'+name,name,room:'city',x:0,y:0,z:0,active:Infinity}
    rich(money,p.uid,cash);g.w.peers.set(s,p);crewHello(g.w,s,p,g.now)
    const c={credits:100}
    const ask=(q,gap=20000)=>{g.now+=gap;g.sent.length=0;crewField.crew({crew:q},{s,p,now:g.now,c,w:g.w});return g.sent.filter(([i,m])=>i===id&&m.crew).at(-1)?.[1].crew}
    const got=()=>g.sent.filter(([i,m])=>i===id&&m.crew).map(([,m])=>m.crew)
    return {id,s,p,c,ask,got,cash:()=>money.state(p.uid,g.now).cash}
  }
  g.done=()=>{money.close();crews.close();f.done()}
  return g
}
export const together=(g,n,first='Mari')=>{
  const a=g.join(first);a.ask({make:wish('Kilu Karbid')});const out=[a]
  for(let i=1;i<n;i++){const b=g.join('M'+i);a.ask({invite:b.id});b.ask({yes:a.p.crew});out.push(b)}
  return out
}

export function job(n){
  const g=world(),all=together(g,n),h=C.hideouts[0],a=all[0]
  a.ask({put:3000});a.ask({buy:h.id});for(const q of all)Object.assign(q.p,{x:h.x,z:h.z})
  return {g,all,a,h}
}
