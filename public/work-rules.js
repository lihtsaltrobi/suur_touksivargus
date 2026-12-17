// B911: the phone's "Tööd" board. Repeatable jobs at different places with their own way of
// working, the pay with the bought upgrade, and per-job upgrades (two tiers) that make the next
// run easier. Pure rules so node tests and other job modules (jobs.js, fares.js, care.js) can
// import them. Tiers live in `tiers`, set by work.js from the player's saved board.
import {project} from './projection.js'
import {jobPost} from './market-front.js'

const at=(name,lon,lat)=>{const [x,z]=project([lon,lat]);return {name,x,z}}
// Each tier holds the full effect at that tier (not a step): secs = more time, mult = pay share,
// tip = euros on top, wipe = seconds per shop window, slots = extra mailboxes per round.
export const jobs=[
  {id:'courier',title:'Kuller',where:'Industry62 kontor',how:'J · võta pakk ja vii kohale enne aja lõppu',pay:[45,110],cool:0,
    ups:[{name:'Suurem kott',cost:80,secs:30,mult:.15},{name:'Termokott',cost:180,secs:60,mult:.3}]},
  {id:'taxi',title:'Taksojuht',where:'Roheline Takso liikluses',how:'Võta roheline takso, L · korja tänavalt sõitjaid',pay:[6,27],cool:0,
    ups:[{name:'Navigaator',cost:90,mult:.2},{name:'Nahkistmed',cost:200,mult:.4}]},
  {id:'care',title:'Abistaja',where:'„?“ elanik tänaval',how:'E · aita hätta jäänud elanikku',pay:[5,14],cool:0,
    ups:[{name:'Esmaabikott',cost:50,tip:3},{name:'Termos teega',cost:120,tip:6}]},
  {id:'windows',title:'Aknapesija',where:'Balti Jaama Turg · sisehoov',how:'Seisa iga vitriini ees, kuni see on puhas',pay:[30],cool:180,wipe:3,n:4,
    ups:[{name:'Kummilabidas',cost:60,wipe:1.8,mult:.1},{name:'Teleskoopvarras',cost:150,wipe:1,mult:.25}]},
  {id:'leaflets',title:'Flaierijagaja',where:'Kalamaja park',how:'Vii flaierid postkastidesse enne aja lõppu',pay:[25],cool:150,secs:70,n:5,
    ups:[{name:'Õlakott',cost:60,secs:25},{name:'Rulluisud',cost:150,secs:50,mult:.2}]},
]
export const byId=Object.fromEntries(jobs.map(j=>[j.id,j]))
export const posts={windows:{name:byId.windows.where,...jobPost},leaflets:at('Kalamaja park',24.7392,59.4434)}
export const tiers={} // the live player's tiers, read by the job modules
export const tierOf=id=>tiers[id]|0

// The effect of a job at a tier: what the next run gets.
export function effect(id,tier=tierOf(id)){
  const j=byId[id],u=tier>0?j.ups[tier-1]:{}
  return {secs:(j.secs||0)+(u.secs||0),extra:u.secs||0,mult:u.mult||0,tip:u.tip||0,wipe:u.wipe??j.wipe??0,name:u.name||''}
}
export const payFor=(id,base,tier=tierOf(id))=>{const e=effect(id,tier);return Math.round(base*(1+e.mult))+e.tip}
export const eur=n=>'€'+n
export function payText(id,tier=tierOf(id)){
  const [a,b]=byId[id].pay.map(n=>payFor(id,n,tier))
  return b==null||a===b?eur(a):eur(a)+'–'+eur(b)
}
// What an upgrade does, in a few words: "+30 s, +15%".
export function perkText(id,tier){
  const j=byId[id],e=effect(id,tier),base=effect(id,0),bits=[]
  if(e.extra)bits.push('+'+e.extra+' s')
  if(j.wipe&&e.wipe!==base.wipe)bits.push(e.wipe+' s/aken')
  if(e.mult)bits.push('+'+Math.round(e.mult*100)+'%')
  if(e.tip)bits.push('+€'+e.tip+' jootraha')
  return bits.join(', ')
}
// The HUD line during a run: shows that the bought upgrade is in use.
export const perkLine=(id,tier=tierOf(id))=>tier>0?' · Uuendus: '+effect(id,tier).name+' ('+perkText(id,tier)+')':''

// The saved board: {tiers:{id:n},until:{id:ms}}. Anything odd is dropped.
export const fresh=()=>({tiers:{},until:{}})
export function revive(s){
  const out=fresh()
  if(!s||typeof s!=='object')return out
  for(const j of jobs){
    const t=s.tiers?.[j.id],u=s.until?.[j.id]
    if(Number.isInteger(t)&&t>0&&t<=j.ups.length)out.tiers[j.id]=t
    if(Number.isFinite(u)&&u>0)out.until[j.id]=u
  }
  return out
}
// Buying the next tier: one tier at a time, never more than the money there is.
export function buy(s,id,money){
  const j=byId[id],t=s.tiers[id]|0,u=j?.ups[t]
  if(!u)return {error:j?'Kõik uuendused on juba ostetud':'Tundmatu töö'}
  if(!(Number.isFinite(money)&&money>=u.cost))return {error:u.name+' maksab '+eur(u.cost)}
  return {state:{...s,tiers:{...s.tiers,[id]:t+1}},cost:u.cost,name:u.name}
}
export const next=(s,id)=>byId[id].ups[s.tiers[id]|0]||null
export const wait=(s,id,now)=>Math.max(0,Math.ceil(((s.until[id]||0)-now)/1000))
export const rested=(s,id,now)=>!wait(s,id,now)
export const done=(s,id,now)=>({...s,until:{...s.until,[id]:now+byId[id].cool*1000}})
export const waitText=sec=>sec>=60?Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s':sec+' s'

// Courier routes (jobs.js) with the bag: more seconds and more pay.
export function courierJob(job,tier=tierOf('courier')){
  const e=effect('courier',tier)
  return {...job,seconds:job.seconds+e.extra,pay:payFor('courier',job.pay,tier)}
}

// The two new jobs: points to work through. windows: stand still at each window for e.wipe
// seconds; leaflets: touch each mailbox before the clock runs out.
export const reach=2.2
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const washing=(pt,q)=>gap(pt,q)<=reach&&(!pt.pane||(!q.ride&&!q.seat&&!q.moving&&Math.abs(q.y-pt.y)<=1.1))
export function begin(id,points,tier=tierOf(id)){
  const e=effect(id,tier)
  return {id,tier,points,got:points.map(()=>0),wipe:e.wipe,left:byId[id].secs?e.secs:0,pay:payFor(id,byId[id].pay[0],tier),phase:'go'}
}
export function step(r,q,dt){
  if(r.phase!=='go')return r
  const got=r.got.slice()
  r.points.forEach((pt,n)=>{
    if(got[n]>=1||(r.id==='windows'?!washing(pt,q):gap(pt,q)>reach))return
    got[n]=r.id==='windows'?Math.min(1,got[n]+dt/r.wipe):1
  })
  const left=r.left?r.left-dt:0
  return {...r,got,left,phase:got.every(g=>g>=1)?'done':r.left&&left<=0?'late':'go'}
}
export const count=r=>r.got.filter(g=>g>=1).length
export function target(r,q){
  let best=null,d=Infinity
  r.points.forEach((pt,n)=>{if(r.got[n]<1&&gap(pt,q)<d){d=gap(pt,q);best=pt}})
  return best
}
export function status(r,q){
  const j=byId[r.id],t=target(r,q),far=t?Math.round(gap(t,q)):0
  const near=r.id==='windows'&&t&&washing(t,q)?' · pesen '+Math.round(r.got[r.points.indexOf(t)]*100)+'%':''
  const clock=r.left?' · '+Math.max(0,Math.ceil(r.left))+' s':r.id==='windows'?' · '+r.wipe+' s/aken':''
  return j.title+' · '+count(r)+'/'+r.points.length+(t?' · '+far+' m':'')+near+clock+' · '+eur(r.pay)+perkLine(r.id,r.tier)+' · X loobu'
}
// n points on a ring min..max metres round the post, spaced by the golden angle; ok() drops
// spots inside buildings or water. Deterministic so the same post gives the same round.
export function ring(post,n,min,max,ok=()=>true){
  const out=[]
  for(let k=0;k<n*12&&out.length<n;k++){
    const a=k*2.39996,d=min+(max-min)*((k*.618)%1)
    const pt={x:Math.round((post.x+Math.cos(a)*d)*10)/10,z:Math.round((post.z+Math.sin(a)*d)*10)/10}
    if(ok(pt.x,pt.z)&&out.every(o=>gap(o,pt)>=5))out.push(pt)
  }
  return out
}
