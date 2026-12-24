// B1967: choosing among things that lie there in the world (the jobs on the gang's table, the goods on a counter)
// instead of from a list on a card. While the player stands by them, whoever owns them calls each time it is asked for a
// prompt:
//   offer(key,prompt,list,head)
// key: which set; prompt(key,label,fn): the room's or the city's own; list(): [{id,name,line,at,off,costs,run}], read again
// now and then, so that prices and what is sold out stay true; at: its figure (Object3D, which rises a little while it
// is meant) or a place {x,y,z}; off: cannot be had now, line says why; costs: it takes money, so the first E only asks and
// the second pays; head: {title,text,at}, what stands over them all.
// The one meant is the one looked at or stepped to, its name and line stand over it, E takes it; a finger may tap it, once
// to mean it and again to take it. Nothing is locked: walking away is a no. It costs nothing until offer is called, and
// is gone a moment after the last call.
import {T} from './art.js'
import {G,w,p,ui,camera,onDrawn,testApi} from './game.js'
import {meant,press,rowsOf,settings} from './laid-out-rules.js'

const v=new T.Vector3(),look=new T.Vector3(),clock=()=>performance.now()
const box=document.createElement('div');box.id='laid';box.lang='et';box.hidden=true
let set=null
const where=o=>{if(!o.at.isObject3D)return v.set(o.at.x,o.at.y,o.at.z);o.at.getWorldPosition(v);v.y-=set.up.get(o.at)||0;return v}
export function offer(key,prompt,list,head=null){
  const now=clock()
  if(ui.modal)return false
  if(set?.key!==key){close();set={key,list,head,items:[],tags:new Map(),up:new Map(),read:0,state:{id:null,at:now,armed:0},tapped:0,room:p.room,game:w.game};box.hidden=false;if(!box.isConnected)document.body.append(box)}
  set.list=list;set.head=head;set.seen=now
  if(now>=set.read)read(now)
  if(set.state.id===null)aim(now)
  const o=current()
  if(o)prompt('E',label(o,now),()=>take())
  return !!o
}
const current=()=>set?.items.find(o=>o.id===set.state.id)
const armed=now=>set.state.armed&&now-set.state.armed<settings.arm
const label=(o,now)=>o.off?o.name+' · '+(o.why||o.line):armed(now)?'Jah, maksan · '+o.name:o.name+(o.line?' · '+o.line:'')
function read(now){
  set.read=now+400;set.items=set.list()
  for(const [id,t] of set.tags)if(!set.items.some(o=>o.id===id)){t.b.remove();set.tags.delete(id)}
  for(const o of set.items){
    let t=set.tags.get(o.id)
    if(!t){
      const b=document.createElement('button'),name=document.createElement('b'),line=document.createElement('span');b.type='button';b.append(name,line);b.tabIndex=-1
      b.onclick=()=>{b.blur();tap(o.id)};box.append(b);t={b,name,line,text:''};set.tags.set(o.id,t)
    }
    if(t.text!==o.name+'\n'+o.line){t.text=o.name+'\n'+o.line;t.name.textContent=o.name;t.line.textContent=o.line||'';t.w=0;t.wide=0}
    t.b.classList.toggle('no',!!o.off)
  }
  if(set.head&&!set.top){set.top=document.createElement('p');box.append(set.top)}
  if(set.head){const text=set.head.title+'\n'+(set.head.text||'');if(set.said!==text){set.said=text;const b=document.createElement('b');b.textContent=set.head.title;set.top.replaceChildren(b,set.head.text||'')}}
}
function mean(id,now){if(set.state.id!==id)set.state={id,at:now,armed:0}}
function aim(now){
  if(now-set.tapped<settings.tap)return
  camera.getWorldDirection(look);const l=Math.hypot(look.x,look.z)||1
  mean(meant(set.items.map(o=>{const q=where(o);return {id:o.id,x:q.x,z:q.z}}),{x:p.x,z:p.z,fx:look.x/l,fz:look.z/l},set.state.id),now)
}
function take(){
  const o=current(),now=clock();if(!o)return
  const does=press(o,set.state,now)
  if(does==='arm'){if(!armed(now))set.state.armed=now;G.promptAt=0;return}
  if(does==='take'){set.state.armed=0;set.read=0;o.run()}
}
function tap(id){
  if(!set)return
  const now=clock(),same=set.state.id===id&&now-set.tapped<settings.tap
  set.tapped=now
  if(same)take();else{mean(id,now);G.promptAt=0}
}
function close(){
  if(!set)return
  for(const [o,by] of set.up)o.position.y-=by
  set=null;box.hidden=true;box.replaceChildren()
}
onDrawn(21,()=>{
  if(!set)return
  const now=clock()
  // Not asked for any more (walked off, a car, another room), or a question came between.
  if(now-set.seen>400||ui.modal||p.room!==set.room||w.game!==set.game)return close()
  aim(now)
  const boxes=[],W=innerWidth,H=innerHeight
  for(const o of set.items){
    const on=o.id===set.state.id,t=set.tags.get(o.id);if(!t)continue
    if(t.on!==on){t.on=on;t.b.classList.toggle('on',on);t.b.classList.remove('dot');t.dot=false;t.w=0}
    if(on&&t.armed!==armed(now)){t.armed=armed(now);t.b.classList.toggle('sure',!!t.armed);t.line.textContent=t.armed?'E veel kord · maksan':o.line;t.w=0}
    if(!on&&t.armed){t.armed=false;t.b.classList.remove('sure');t.line.textContent=o.line;t.w=0}
    if(!t.w){t.w=t.b.offsetWidth;t.h=t.b.offsetHeight;if(!t.dot)t.wide=t.w}
    if(o.at.isObject3D&&!o.at.userData.still){ // it rises a little; put back when it is let go
      const had=set.up.get(o.at)||0,to=had+((on?.06:0)-had)*.25
      if(Math.abs(to-had)>1e-4){o.at.position.y+=to-had;set.up.set(o.at,to)}
    }
    const q=where(o);v.set(q.x,q.y+(o.high??.35),q.z).project(camera)
    t.see=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05
    t.b.style.visibility=t.see||on?'':'hidden'
    if(!t.see&&!on)continue
    // The one meant is never off the screen.
    const half=t.wide/2+6,x=(v.x+1)/2*W
    boxes.push({id:o.id,x:on?Math.min(W-half,Math.max(half,x)):x,y:Math.min(H-8,(1-v.y)/2*H),w:t.wide,t,on})
  }
  // The names stand in up to three rows with a stem down to their thing, the one meant over them all.
  const me=boxes.find(b=>b.on),keep=rowsOf(boxes.filter(b=>!b.on),set.state.id,H<500?2:3),up=me?Math.max(-1,...[...keep].map(([id,r])=>{const b=boxes.find(b=>b.id===id);return Math.abs(b.x-me.x)<(b.w+me.w)/2+4?r:-1})):-1
  let top=H
  for(const b of boxes){
    const row=b.on?up+1:keep.get(b.id),dot=row===undefined,lift=b.on?34+up*27+(up>=0?27:0)-(up>=0?14:0):dot?0:row*27
    if(b.t.row!==lift){b.t.row=lift;b.t.b.style.setProperty('--stem',Math.max(0,lift-8)+'px');b.t.b.style.zIndex=b.on?5:dot?4:3-row}
    if(b.t.dot!==dot){b.t.dot=dot;b.t.b.classList.toggle('dot',dot)}
    b.t.b.style.transform='translate('+b.x.toFixed(1)+'px,'+(b.y=Math.max(b.t.h+8,b.y+(dot?26:-lift))).toFixed(1)+'px) translate(-50%,-100%)'
    top=Math.min(top,b.y-b.t.h)
  }
  if(set.top){set.th||=set.top.offsetHeight;set.top.style.transform='translate('+(W/2)+'px,'+Math.max(set.th+4,top-14).toFixed(1)+'px) translate(-50%,-100%)'}
})
testApi({laid:{get open(){return set&&{key:set.key,on:set.state.id,items:set.items.map(o=>({id:o.id,name:o.name,line:o.line,off:!!o.off,costs:!!o.costs})),armed:!!armed(clock())}},tap}})
