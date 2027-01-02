// B1936: the words over the pavement pairs (chats.js), as text of the page instead of a picture in the 3D view. The
// picture was drawn at one size and shrunk with the distance, squeezed to one row and smoothed over several frames with
// the street behind it, so from a few metres it looked speckled; this stays sharp and in rows at any distance. At most `most` at
// once, one a pair, none behind a house, over another bubble or in a cutscene; it never takes a click.
import {T} from './art.js'
import {speak} from './voice-rules.js'
import {heard as through} from './hush.js'
import {p,camera} from './game.js'
import {closed} from './chats-rules.js'
import {over} from './screen.js'
export const most=3,MANY=5
const list=[],spare=[],v=new T.Vector3(),hangs=new T.Vector3()
let made=0
function element(){
  if(spare.length)return spare.pop()
  const el=document.createElement('div');el.className='chatsBubble';over(el);made++
  return el
}
function free(b){b.el.hidden=true;spare.push(b.el);list.splice(list.indexOf(b),1)}
// Those of a room (the broker's in a home, B2071) stay when the street's are cleared.
export function clearBubbles(owner=null){for(const b of [...list])if(owner?b.owner===owner:!b.room)free(b)}
// Over actor for `long` seconds. owner: a pair has one bubble at a time. voiced: voice.js looks for the words' clip.
// loud: shouted after one who drives off, heard in a closed car too (B2426); it takes the place of the farthest.
export function bubble(actor,text,long=2.4,owner=actor,voiced=false,room=false,loud=false){
  if(!actor?.visible||typeof document==='undefined')return false
  clearBubbles(owner)
  if(list.length>=most){const far=loud&&list.filter(b=>!b.loud&&!b.room).sort((a,b)=>(b.d||0)-(a.d||0))[0];if(!far)return false;free(far)}
  list.push({el:written(element(),text),actor,owner,room,loud,until:performance.now()/1000+long,w:0,h:0,at:''})
  if(voiced)speak(text,actor)
  return true
}
function written(el,text){
  el.textContent=text;el.hidden=true
  // As wide as its rows need: about 32 letters to a row, so a short line leaves no empty sides.
  // Rows of its own (the verses of rap.js) stay whole where the screen has room.
  const rows=text.split('\n'),longest=Math.max(...rows.map(r=>r.length))
  el.classList.toggle('rows',rows.length>1)
  el.style.width=rows.length>1?(longest*.57+3.1).toFixed(1)+'em':text.length>30?(text.length/Math.ceil(text.length/32)*.57+3.1).toFixed(1)+'em':''
  return el
}
// B2444: what somebody says while a thing of the picture stands for it: called like sign() of prims-art.js and taken away like it, by
// dispose(). x, y, z: where the middle of that picture hung in g; its tip is a little lower, right over the head. It goes with g, is hidden with it, and is heard in a closed car. far: metres.
export const FAR=30
export function sayOver(g,text,x=0,y=2.3,z=0,far=FAR){
  const o=new T.Object3D();o.position.set(x,y,z);o.userData.says=text;g.add(o)
  if(typeof document==='undefined'||!document.body)return o
  list.push({el:written(element(),text),actor:o,owner:o,room:true,loud:true,hung:true,far,off:0,until:Infinity,w:0,h:0,at:''})
  speak(text,o)
  return o
}
// 2: in the picture; 1: it or something above it is hidden; 0: taken out of it.
function shown(o){let seen=2;for(;;o=o.parent){if(!o.visible)seen=1;if(!o.parent)return o.isScene?seen:0}}
const box=(b,x,y)=>({l:x-b.w/2,r:x+b.w/2,t:y-b.h-12,b:y})
const meet=(a,b)=>a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b
// Every frame, after the camera moved: where each stands on the screen. reach: metres; it fades out over the last five.
export function placeBubbles(reach){
  if(!list.length)return
  const now=performance.now()/1000,taken=[],glass=closed(p.ride)
  for(const b of [...list]){
    if(now>=b.until||!b.actor.parent||!b.hung&&!b.actor.visible){free(b);continue}
    if(!b.hung){b.d=Math.hypot(b.actor.position.x-p.x,b.actor.position.z-p.z);continue}
    const is=shown(b.actor);b.in=is===2
    // Whoever it hung on is gone from the picture for good: it goes too.
    if(is)b.off=0;else if(now-(b.off||=now)>3){free(b);continue}
    if(b.in){b.actor.getWorldPosition(hangs);b.x=hangs.x;b.y=hangs.y-.27;b.z=hangs.z;b.d=Math.hypot(b.x-p.x,b.z-p.z)}else b.d=Infinity
  }
  list.sort((a,b)=>a.d-b.d)
  for(const b of list){
    const q=b.hung?b:b.actor.position,far=b.far||reach // over a player's name (B1908)
    if(b.hung&&(!b.in||b.d>=far||taken.length>=MANY)){if(!b.el.hidden)b.el.hidden=true;continue}
    v.set(q.x,q.y+(b.hung?0:b.actor.tag?.visible?b.actor.tag.position.y+.36:b.actor.userData.over??2.02),q.z).project(camera)
    let show=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1&&b.d<far&&(b.loud||!glass)&&(b.room&&!(b.hung&&p.room==='city')||through('chat-text:'+Math.round(q.x)+','+Math.round(q.z),q.x,q.z).level>.9)
    if(show){
      if(!b.w){b.el.hidden=false;b.w=b.el.offsetWidth;b.h=b.el.offsetHeight}
      // B2433: whole on the screen also over one at its edge, as on a phone; its tip stays over them.
      const at0=(v.x+1)/2*innerWidth,side=b.w/2+6,x=innerWidth>side*2?Math.max(side,Math.min(innerWidth-side,at0)):at0,y=(1-v.y)/2*innerHeight,o=box(b,x,y),tip=Math.round(Math.max(18-b.w/2,Math.min(b.w/2-18,at0-x)))
      if(taken.some(k=>meet(k,o)))show=false
      else{
        taken.push(o)
        const at='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)'
        if(at!==b.at)b.el.style.transform=b.at=at
        if(tip!==b.tip)b.el.style.setProperty('--tip',(b.tip=tip)+'px')
        const see=Math.min(1,(far-b.d)/5).toFixed(2);if(see!==b.see)b.el.style.opacity=b.see=see
      }
    }
    if(b.el.hidden===show)b.el.hidden=!show
  }
}
export const bubbleCount=()=>({now:list.length,made,texts:list.map(b=>({text:b.el.textContent,shown:!b.el.hidden}))})
