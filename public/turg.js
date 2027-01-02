// B2324: the smugglers' markets in the towns: a van with its back open by a quiet street, somebody beside it, and the phone for the trading
// (turg-app.js in the app "Kohver"). What one carries, the prices and whom one meets on the way are the server's (server/turg.mjs).
import {group,box,bake,dispose,vehicle} from './art.js'
import {toast,mapMarks} from './hud.js'
import {clearings} from './clearings.js'
import {setExtras,slab} from './props-rules.js'
import {isDown} from './folk.js'
import {looks,person,drop as gone,live} from './vargamae-people.js'
import {releaseMouse} from './input.js'
import {offend} from './police-play.js'
import {crimes} from './chase.js'
import {track} from './job-registry.js'
import {loading} from './loading.js'
import {G,w,p,net,town,outside,onSetup,onFrame,onPrompt,ask,ui,down,testApi,distance,seldom,phoneApp} from './game.js'
import * as R from './turg-rules.js'
import {spots} from './turg-places.js'
import * as L from './turg-lines.js'
import {ping,thud} from './sound.js'

export let me=null
const changed=[],paints=[0xf1f1ec,0x3a3f47,0xc3c9cf]
export const onTurg=f=>changed.push(f),send=o=>net.send({turg:o})
for(const m of R.M){const s=spots[m];if(s)clearings.push([s.x,s.z,5.5])}
// The sellers: dressed to be forgotten, each a little differently.
const coats=[[9,2,1,2,1,2],[6,10,0,1,0,2],[7,5,1,2,2,10],[9,10,1,5,2,2],[6,3,1,3,0,5],[9,3,1,2,2,2],[6,8,0,1,2,10]],caps=[3,2,1,5,4]
R.M.forEach((m,n)=>{const [name,k]=L.sellers[m],woman=k==='w';looks['turg-'+m]={look:n%6,name,at:{model:woman?1:0,hair:n%4,hairColor:n%5,skin:0,gear:caps[n%5],bag:n%3?3:2,jewel:0,tall:3+n%4,mass:4+n%6,fit:coats[n%7]},dress:()=>({})}})
// The van, its back to the seller, and what has been lifted out of it: crates, a folding table with a cloth over something.
function van(g,n){
  vehicle(g,'Van',paints[n%3]);const k=[0x9a7146,0x86633d,0xa47d50],h=group(g,0,0,0)
  for(const [x,y,z,a,c] of [[-1.25,.25,2.9,.2,0],[-1.2,.74,2.85,-.15,1],[-.55,.25,3.25,.5,2]]){const q=group(h,x,y,z,a);box(q,k[c],0,0,0,.66,.48,.5);for(const v of [-.14,.14])box(q,0x5f4529,0,v,0,.69,.05,.53)}
  const t=group(h,1.15,0,3,.1);box(t,0x4a4f55,0,.74,0,1.1,.05,.6);for(const x of [-.48,.48])for(const z of [-.24,.24])box(t,0x33373c,x,.37,z,.04,.74,.04)
  box(t,0x54606b,0,.87,0,.8,.2,.42);box(t,0x54606b,0,.5,.31,.8,.5,.02);bake(h)
}
let here=null,scan=9,meeting=null
const place=m=>{const s=spots[m],a=Math.atan2(s.out[0],s.out[1]);return {s,a,x:s.x+s.out[0]*1.2,z:s.z+s.out[1]*1.2}} // the seller, on the street's side
function raise(m){
  const {s,a}=place(m),along=[Math.cos(a),-Math.sin(a)],n=R.M.indexOf(m),g=group(outside,s.x+along[0]*4.4,town.height(s.x+along[0]*4.4,s.z+along[1]*4.4),s.z+along[1]*4.4,a-Math.PI/2)
  van(g,n);g.name='Kaubik '+R.markets[m].name;here={m,g,man:null,tile:town.current?.(s.x,s.z)}
  setExtras('turg',[slab(g.position.x,g.position.z,2,4.8,g.position.y+2.1,a+Math.PI/2)])
}
function lower(){if(!here)return;if(here.man)gone(here.man);dispose(here.g);here=null;setExtras('turg',[])}
function look(){
  let best=null,d=180;if(p.room==='city'&&!w.game)for(const m of R.M)if(spots[m]){const l=distance(spots[m]);if(l<d){d=l;best=m}}
  const t=here&&town.current?.(spots[here.m].x,spots[here.m].z)
  if(here&&(best!==here.m||t?.built&&t!==here.tile))lower()
  if(best&&!here&&town.current?.(spots[best].x,spots[best].z)?.built)raise(best)
  if(here){const q=place(here.m);if(d<70&&!here.man)here.man=person('turg-'+here.m,{x:q.x,z:q.z,a:q.a+Math.PI},{role:true,talk:false});if(d>=70&&here.man){gone(here.man);here.man=null}}
}
const at=()=>here?.man&&!isDown(here.man.g)&&distance(here.man.g.position)<R.REACH?here.m:''
export const near=()=>!!here // a market's seller within sight
export const open=()=>{if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('kohver')}
export const guideTo=m=>{w.destination={x:spots[m].x,z:spots[m].z,label:'Salaturg · '+R.markets[m].name};toast('Kaardil: '+R.markets[m].name)}
let tab=null;export const setTab=f=>{tab=f}
function talk(){releaseMouse();send({look:true});tab?.('turg');open()}
onPrompt(227.4,()=>{if(p.room!=='city'||w.game||p.ride||p.seat||p.carry||!at())return false;return ask('E','Kauple · '+L.sellers[here.m][0],talk)})
const plan={see:null,pose:'hips',talk:false}
onFrame(490.4,dt=>{
  if((scan+=dt)>.7){scan=0;look()}
  const man=here?.man;if(man&&!isDown(man.g)){const d=distance(man.g.position);plan.see=d<16?p:null;plan.talk=d<4;live(man,dt,plan)}
  meet(dt)
  if(!here&&!me?.meet)return seldom
})
// Whom one meets on the way. In a car they wave one aside first: stop and answer; to drive on, or away from the question, is to run for it.
const flee=k=>R.meetings[k].includes('jookse')?'jookse':'kohku'
function reply(how){meeting=null;me.meet=null;send({answer:how})}
function meet(dt){
  const q=me?.meet;if(!q){meeting=null;return}
  if(w.game||loading()||down()||p.room!=='city'||p.swimming||G.boat||G.heli)return // they wait on dry land
  if(!meeting){meeting={k:q.k,t:0,x:p.x,z:p.z,v:0,asked:false};thud(1);if(p.ride)toast(L.meets[q.k].wave)}
  const o=meeting;o.t+=dt;o.v+=(Math.hypot(p.x-o.x,p.z-o.z)/Math.max(dt,.001)-o.v)*Math.min(1,dt*4);o.x=p.x;o.z=p.z
  if(o.asked){if(!ui.modal&&o.t>o.asked+.5)reply(flee(q.k));return}
  if(p.ride&&o.v>1.5){if(!G.objective)G.goal('salakaup','Peata auto: '+L.meets[q.k].title+' · '+Math.max(0,Math.ceil(R.WAVE-o.t))+' s');if(o.t>R.WAVE)reply(flee(q.k));return}
  if(ui.modal)return
  const c=L.meets[q.k];o.asked=o.t;releaseMouse()
  ui.choose(c.title,c.text,R.meetings[q.k].map(how=>[c.how[how]+(how==='maksa'&&q.cost?' · €'+q.cost:''),()=>reply(how)]),{here:true,sudden:true})
}
function heard(m){
  if(m.me)me=m.me
  if(m.did==='vastus'){toast(L.ends[m.end]+(m.fine?' (−€'+m.fine+')':''));if(m.wanted)offend(crimes.smuggling,true)}
  else if(L.told[m.did])toast(L.told[m.did]+(m.m?' · '+R.markets[m.m].name:''))
  else if(m.did==='muuk')ping()
  for(const f of changed)f(m)
}
onSetup(()=>{net.onTurg=heard;for(const m of R.M)if(spots[m])mapMarks.push({x:spots[m].x,z:spots[m].z,color:0xf0a35c,icon:'€',label:'Salaturg · '+R.markets[m].name,far:true})})
// The job book: the nearest market, or with goods in the bag the nearest other one.
const next=()=>R.M.filter(m=>spots[m]&&(!me||!R.size(me.bag)||distance(spots[m])>600)).sort((a,b)=>distance(spots[a])-distance(spots[b]))[0]
track('salakaup',{at:()=>{const m=next();return m&&{x:spots[m].x,z:spots[m].z,label:'Salaturg · '+R.markets[m].name}},
  step(){const m=next(),has=me&&R.size(me.bag)>0;return {i:has?1:0,at:m&&{x:spots[m].x,z:spots[m].z,label:'Salaturg · '+R.markets[m].name},text:has?'Vii kaup teisele turule':'Osta müüja käest kaupa'}},stop(){}})
testApi({turg:{R,spots,place,send,open,state:()=>me,get here(){return here},get meeting(){return meeting},heard}})
