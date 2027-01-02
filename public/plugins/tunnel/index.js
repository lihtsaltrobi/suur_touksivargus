import {dispose,box,cyl,group,sign,batch,tree,pedestrian,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along as inMarker} from '../../venues.js'
import {play,due} from '../../tunes.js'
import * as sound from '../../sound.js'
import {accordionist,hat,squeeze} from '../../accordion.js'
import {musicVolume} from '../../music.js'
import {arms,nunne,park,jaam,half,height,along,heading,outside,nearestArm,leaving,stairs,stepHeight,walls,players,onStage,loudness,gift,collected,run,course,onCourse,progress,crowd,judge,prize} from './rules.js'
import {earn} from '../../earn.js'
// B885: Balti jaama tunnel. People walk through it from any end to any other, street musicians
// take turns in it and a dodging run goes against the crowd. The entrances are in tunnel.js.
const at=outside(jaam)
export const manifest={named:true,name:'Balti jaama tunnel',at:inMarker(at.x,at.z),icon:'∩',color:0x8fa3b8,peaceful:true}
let w,stage,bus,heard,runs,mine,pools,going,giving,leave
const now=()=>w.now()/1000,near=(q,r)=>Math.hypot(w.p.x-q.x,w.p.z-q.z)<r
const opening=8
const tile=0xd9dcd6,band=0x2f6f8f,floorInk=0x6f7378

function stairway(f,a){
  const {count,rise,depth,start}=stairs,L=a.length,top=count*rise,run=count*depth
  const bottom=L-start,edge=bottom+run
  for(let k=0;k<count;k++){
    const h=(k+1)*rise,d=bottom+k*depth
    box(f,0x93999e,0,h/2,-d-depth/2,half*2,h,depth)
    box(f,0xfac23b,0,h+.006,-d-.035,half*2,.012,.07)
  }
  const mid=along(a,L-start/2)
  w.solids.push({...solid(mid.x,mid.z,half*2,start,top,heading(a)),roofAt:(x,z)=>stepHeight(a,x,z)})
  // Open the roof before the first riser. Beyond the landing give the
  // player a view of pavement, trees and railings before switching rooms.
  box(f,0xb7b5ae,0,top-.12,-edge-6,24,.24,12)
  for(const s of [-1,1]){
    const x=s*(half-.3)
    box(f,0x586776,x,top/2+1,-bottom-run/2,.085,.085,Math.hypot(run,top)).rotation.x=Math.atan2(top,run)
    box(f,0x586776,x,top+1,-edge-.62,.085,.085,1.26)
    for(const k of [0,count/2,count])box(f,0x798692,x,k*rise+.5,-bottom-k*depth,.065,1,.065)
    box(f,0x798692,x,top+.5,-edge-1.2,.065,1,.065)
    box(f,0x434d5b,s*half,height+.04,-L+opening/2,.3,.1,opening)
    box(f,band,s*(half-.12),top+.2,-L+1,.05,.22,2)
    box(f,0x243b43,s*4.5,top+.4,-L-2,.1,.8,4)
    tree(f,s*3.8,top,-L-4.5,.9)
    tree(f,s*6.8,top,-L-8,1.3)
  }
  for(let k=-7;k<=7;k++)box(f,0x344653,k*1.25,top+.48,-L-6.2,.055,.96,.055)
  for(const h of [.4,.96])box(f,0x344653,0,top+h,-L-6.2,17.6,.055,.055)
  sign(f,'↑ '+a.name.toUpperCase(),0,2.95,-L+opening+.1,3.6,.55,'#163c78','#ffffff')
}

function build(){
  const g=group(w.root)
  // Along each arm: -z leads out, +x is on the right of somebody walking out.
  arms.forEach((a,i)=>{
    const f=group(g,0,0,0,heading(a)),L=a.length
    box(f,floorInk,0,-.11-i*.01,-L/2-1,half*2+.3,.2,L-2)
    box(f,0xeceee9,0,height+.1+i*.01,-(L-opening+2)/2,half*2+.3,.2,L-opening-2)
    for(let d=5;d<L-opening-.5;d+=4.5){box(f,white,0,height-.04,-d,1.7,.08,.32);box(f,0x9aa0a3,0,height-.02,-d,2,.05,.6)}
    for(const s of [-1,1])for(let d=6;d<L-3;d+=1.5)box(f,0xc3c8c2,s*(half-.09),1.9,-d,.02,2.7,.03)
    for(const s of [-1,1]){box(f,band,s*(half-.1),1.15,-(L+5.4)/2,.03,.36,L-5.6);box(f,0x4c5156,s*(half-.1),.12,-(L+5.4)/2,.06,.24,L-5.6)}
    for(const s of [-1,1])box(f,0xdda33c,s*1.994,.024,-L/2+1.5,.157,.021,L-5.8)
    stairway(f,a)
  })
  cyl(g,floorInk,0,-.1,0,10.6,.2,10.6);cyl(g,0xeceee9,0,height+.1,0,10.6,.2,10.6)
  for(const [p,r] of walls()){
    const dx=r.x-p.x,dz=r.z-p.z,l=Math.hypot(dx,dz),a=Math.atan2(-dz,dx),x=(p.x+r.x)/2,z=(p.z+r.z)/2
    box(g,tile,x,height/2,z,l+.1,height,.2).rotation.y=a;w.solids.push(solid(x,z,l+.1,.2,height,a))
  }
  for(const a of arms){const q=along(a,a.length+.2);w.solids.push(solid(q.x,q.z,half*2+.6,.4,height,heading(a)))}
  // Painted walls, as tunnels have.
  const paint=(a,d,s,text,wide,bg,fg)=>{const q=along(a,d,s*(half-.13)),m=sign(g,text,q.x,1.95,q.z,wide,.75,bg,fg);m.rotation.y=heading(a)+(s>0?-1:1)*Math.PI/2}
  paint(park,14,1,'TÕUKS ON ELU',4.4,'#2b1d4a','#ff8bd0');paint(park,23,-1,'KES SEE VARASTAS?',5,'#143b2e','#b6ff4a')
  paint(jaam,12,1,'RONG LÄKS · MINA JÄIN',5,'#4a1620','#ffd98a');paint(jaam,21,-1,'SIIN ON HEA KAJA',4.6,'#123a56','#8fe6ff')
  paint(nunne,17,1,'MÄNGI VEEL',3.6,'#503404','#ffe27a')
  for(const a of arms)for(const [i,b] of arms.filter(b=>b!==a).entries()){
    const q=along(a,7.5,(i?1:-1)*(half-.13)),m=sign(g,b.name.toUpperCase(),q.x,2.55,q.z,2.8,.4,'#163c78','#ffffff');m.rotation.y=heading(a)+(i?-1:1)*Math.PI/2
  }
  const q=along(park,run.from-1.5,half-.13);sign(g,'PÕIKLE LÄBI RAHVA · €'+run.clean,q.x,1.95,q.z,3.4,.5,'#ffce36','#202838').rotation.y=heading(park)-Math.PI/2
  batch(g)
}

// The musicians stand by the wall of the Nunne arm, each with an instrument, a hat and a notice.
function band_(){
  stage=players.map((m,i)=>{
    const q=along(m.arm,m.at,m.side*(half-.75)),g=group(w.root,q.x,0,q.z,heading(m.arm)+(m.side>0?1:-1)*Math.PI/2)
    const {body,parts}=i?{body:pedestrian(g,1,{model:1,skin:0,hair:2,hairColor:1,outfit:1}),parts:{}}:accordionist(g)
    if(i){
      const hold=group(body,0,0,0)
      const v=group(hold,-.2,1.4,-.3);v.rotation.set(.06,.35,.2)
      box(v,0x8a4218,0,0,0,.2,.07,.36);box(v,0x2a1710,0,.02,-.32,.04,.04,.32);batch(v)
      parts.bow=box(hold,0xd9c08c,0,1.46,-.36,.66,.02,.025)
    }
    const h=along(m.arm,m.at-1.15,m.side*(half-1.2));hat(w.root,h.x,0,h.z)
    return {...m,spot:along(m.arm,m.at,m.side*(half-1.9)),q,body,parts,notice:null,shown:''}
  })
}
function notice(m){
  const {now:sum}=collected(w.state['jar:'+m.id],m.goal),text=m.cause+' · €'+sum+' / €'+m.goal
  if(text===m.shown)return
  if(m.notice)dispose(m.notice)
  const q=along(m.arm,m.at+1.9,m.side*(half-.13));m.shown=text
  m.notice=sign(w.root,text,q.x,1.5,q.z,2.5,.42,'#c99a5b','#2b1a0c');m.notice.rotation.y=heading(m.arm)+(m.side>0?-1:1)*Math.PI/2
}
function donate(m){
  if(giving)return
  if(w.p.ride||w.stats.money<gift)return w.toast('Annetamiseks on vaja €'+gift)
  const key='jar:'+m.id,before=w.state[key]||0
  giving=true
  w.change({[key]:before+gift},()=>{
    giving=false;w.stats.money-=gift;sound.ping()
    const full=collected(before+gift,m.goal).times>collected(before,m.goal).times
    w.toast(full?m.reached:m.thanks);w.emit({gift:m.id,full})
  },()=>{giving=false;w.toast('Proovi uuesti')})
}
function music(t){
  const live=sound.audio(),{i,at}=onStage(t)
  if(!live){bus=null;heard=0;return i}
  if(bus?.ctx!==live.ctx)bus={ctx:live.ctx,gain:stage.map(()=>{const g=live.ctx.createGain();g.gain.value=0;g.connect(live.master);return g})}
  stage.forEach((m,k)=>bus.gain[k].gain.setTargetAtTime(musicVolume()*loudness(Math.hypot(w.p.x-m.q.x,w.p.z-m.q.z)),live.ctx.currentTime,.12))
  // Notes are booked a quarter of a second ahead on the clock everybody shares.
  if(i>=0){
    const from=Math.max(heard||0,t),to=t+.25,zero=t-at
    for(const n of due(stage[i].tune,from-zero,Math.min(to-zero,39.5)))play(live,bus.gain[i],n.voice,n.n,n.when+zero-t,n.seconds,n.level)
    heard=to
  }
  return i
}
function perform(m,playing,t){
  if(m.id==='accordion')return squeeze(m,playing?t:null)
  const {arms:hands,forearms}=m.body.userData.joints,k=playing?t:0,pull=Math.sin(k*5.2)
  m.parts.bow.position.x=.05+.14*pull;hands.forEach((h,i)=>{h.rotation.x=i?.8+.1*pull:1.05;h.rotation.z=i?.12+.12*pull:.1});forearms.forEach((h,i)=>h.rotation.x=i?.95-.2*pull:.6)
  m.body.rotation.z=playing?.035*Math.sin(t*2.7):0
}

// People with luggage, taken from a pool for each kind.
function figure(kind,n){
  const g=group(w.root),look=n%4;g.userData.walker=pedestrian(g,look,{model:n%2,skin:n%4,hair:n%3,hairColor:(n*5)%4,outfit:n%2?3:0})
  const load=group(g) // B1837: what somebody pushes or pulls, a draw for each shape
  if(kind==='suitcase'){box(load,[0xd2473d,0x2f74c0,0xe3b23c][n%3],.05,.42,-.55,.5,.7,.3);box(load,ink,.05,.95,-.5,.3,.4,.04)}
  else if(kind==='trolley'){box(load,0xb8c1ca,0,.62,-.75,.62,.5,.85);box(load,0x6d7780,0,.2,-.75,.6,.06,.9);box(load,0xe0584a,0,.95,-.36,.62,.06,.06)}
  else if(kind==='pram'){box(load,0x2d3f63,0,.72,-.75,.55,.4,.8);const hood=cyl(load,0x22304d,0,.95,-.95,.56,.55,.56);hood.rotation.z=Math.PI/2;for(const x of [-.28,.28])for(const z of [-.45,-1.05]){const c=cyl(load,ink,x,.18,z,.3,.06,.3);c.rotation.z=Math.PI/2}}
  else{box(load,0x1fa971,0,.12,0,.2,.08,1.2);cyl(load,0x1fa971,0,.65,-.52,.07,1.1,.07);box(load,ink,0,1.2,-.52,.5,.06,.06);g.userData.walker.position.y=.14}
  batch(load);g.visible=false;return g
}
function people(t){
  const used={}
  for(const [id,r] of runs){
    if(t>r.start+run.limit+3||!w.members.includes(id)){runs.delete(id);continue}
    for(const o of crowd(r.seed,t-r.start)){
      if(r.hits.has(o.id)&&id===w.net.id)continue
      const n=used[o.kind]=(used[o.kind]||0)+1,pool=pools[o.kind]||=[]
      if(n>12)continue
      const g=pool[n-1]||(pool[n-1]=figure(o.kind,n*3+o.kind.length)),q=onCourse(o.s,o.off),to=onCourse(o.s-1,o.off)
      g.visible=true;g.position.set(q.x,0,q.z);g.rotation.y=Math.atan2(q.x-to.x,q.z-to.z)
      const {legs,shins,arms:hands,forearms}=g.userData.walker.userData.joints,ride=o.kind==='bike',step=t*8+n
      legs.forEach((l,i)=>{l.rotation.x=ride?0:.55*Math.sin(step+i*Math.PI);shins[i].rotation.x=ride?0:-.6*Math.max(0,Math.cos(step+i*Math.PI))})
      hands.forEach(h=>h.rotation.x=.85);forearms.forEach(h=>h.rotation.x=.45)
    }
  }
  for(const [kind,pool] of Object.entries(pools))pool.forEach((g,i)=>{if(i>=(used[kind]||0))g.visible=false})
}
function begin(){
  const start=now()+3,seed=Math.floor(Math.random()*9000)+1;mine={start,seed,hits:new Set()}
  runs.set(w.net.id,mine);w.emit({dodge:{start,seed}})
  const q=onCourse(0);w.warp(q.x,q.z,heading(park,true));w.toast('Jookse Balti jaama otsa · kolm müksu lõpetab')
}
function end(text){runs.delete(w.net.id);w.emit({dodge:{over:1}});mine=null;if(text)w.toast(text)}
const best=v=>{try{const old=+localStorage.getItem('tunnel:best')||0;if(v&&(!old||v<old)){localStorage.setItem('tunnel:best',v);return v}return old}catch{return v||0}}

export function enter(world){
  w=world;leave=w.leave;bus=null;heard=0;runs=new Map();mine=null;pools={};going=giving=false
  build();band_()
  const a=nearestArm(w.back),q=along(a,a.length-5);w.warp(q.x,q.z,heading(a,true))
}
export function receive(e,by){
  if(by===w.net.id)return
  if(e.dodge)e.dodge.over?runs.delete(by):Number.isFinite(e.dodge.start)&&Number.isFinite(e.dodge.seed)&&runs.set(by,{start:e.dodge.start,seed:e.dodge.seed,hits:new Set()})
  const m=players.find(m=>m.id===e.gift);if(m)w.toast(e.full===true?m.reached:w.name(by)+' annetas muusikule €'+gift)
}
// Let the camera follow the climb once it clears the low ceiling.
export function view({position:p}){
  if(p.y<=height-.35)return
  const clear=Math.max(0,...arms.map(a=>p.x*a.u+p.z*a.v-a.length+opening))
  p.y=Math.min(p.y,height-.35+clear)
}
export function tick(){
  const t=now(),p=w.p,i=music(t)
  for(const [k,m] of stage.entries()){perform(m,k===i,t);notice(m)}
  if(mine){
    if(t<mine.start){const q=onCourse(0);Object.assign(p,{x:q.x,z:q.z})}
    else{
      const r=judge(mine,p,t)
      if(r==='hit'){const q=onCourse(Math.max(0,progress(p)-1.8));p.x=q.x;p.z=q.z;sound.thud(7);w.toast('Müks! '+mine.hits.size+' / '+run.lives)}
      if(r==='lost'){sound.thud(9);end('Rahvas viis su kaasa · proovi uuesti')}
      if(r==='done'){const pay=prize(mine),time=+(t-mine.start).toFixed(1),clean=!mine.hits.size;best(time);w.score?.('tunnel',time);earn(w.stats,pay,'tunnel');sound.ping();end((clean?'Puhas läbimine':'Läbi')+' · '+String(time).replace('.',',')+' s · +€'+pay)}
    }
  }
  people(t)
  const a=leaving(p)
  if(a&&!going){
    // Up the stairs and into the street at this end, once the frame is over.
    going=true;const world=w
    Object.assign(w.back,outside(a));leave().then(ok=>{if(ok)p.y=world.ground(p)+.09})
    return a.name
  }
  if(mine)return t<mine.start?'Valmistu · '+Math.ceil(mine.start-t):'Põikle läbi rahva · '+Math.max(0,Math.round(course-progress(p)))+' m · müksud '+mine.hits.size+' / '+run.lives
  const m=stage.find(m=>near(m.spot,1.7))
  if(m)w.prompt('E','Anneta €'+gift+' · '+m.who,()=>donate(m))
  else if(near(onCourse(1),2.6))w.prompt('E','Põikle läbi rahva · kuni €'+run.clean,begin)
  const record=best()
  return (i>=0?'Kuula, mängib '+stage[i].who:'Oota, muusikud vahetuvad')+(record?' · põiklemise rekord '+String(record).replace('.',',')+' s':'')+' · X tagasi'
}
export function exit(){
  if(mine)w.emit({dodge:{over:1}})
  for(const g of bus?.gain||[])try{g.gain.setTargetAtTime(0,bus.ctx.currentTime,.05);setTimeout(()=>g.disconnect(),600)}catch{}
  w=stage=bus=runs=mine=pools=null
}
