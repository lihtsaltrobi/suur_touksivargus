// B1967: somebody in the world asks and the player answers there: no card over the game. The words stand over the
// speaker, the answers in a small list low on the screen, and the city goes on: one may walk and look round. Keys 1-9, E
// for the marked answer, the arrows or the wheel for another, a click or a tap; X, Escape or walking off is a no. ui.choose
// (hud.js) comes here by itself when it finds who asks; the rules are in question-rules.js.
import {T} from './art.js'
import {all as people,entryOf} from './folk.js'
import {headingOf} from './facing.js'
import {keepMouse,locked} from './pointer.js'
import {speak} from './voice-rules.js'
import {pad} from './rumble.js'
import {B,mark as padMark} from './pad-buttons.js'
import {G,p,w,ui,camera,canvas,outside,down,onFrame,onDrawn,onPrompt,onSetup,testApi,seldom} from './game.js'
import {begin,press,step,leash,place,words,nameOf,named,formOf,most} from './question-rules.js'
import {show as onScreen,over} from './screen.js'

const says=document.createElement('div'),menu=document.createElement('div'),v=new T.Vector3()
says.id='askSays';menu.id='askMenu';says.hidden=menu.hidden=true
says.lang=menu.lang='et';says.setAttribute('role','status');menu.setAttribute('role','group')
let q=null
// B2071: a room's button on a phone acts as the finger goes down; the same tap must not answer what came up under it. Only a
// tap that began on the list counts (a click made by a key has no detail).
let begun=false
menu.addEventListener('pointerdown',()=>{begun=true})
const strayed=e=>e?.isTrusted&&e.detail>0&&!begun
export const asking=()=>!!q
const clock=()=>performance.now()
const mark_=i=>padMark(i,pad.xbox) // B2140
// Where the speaker is now: a figure, a place {x,y,z} (y: the height of the feet) or a function that gives one of them.
function at(who){
  const o=typeof who==='function'?who():who
  if(!o)return null
  if(!o.isObject3D)return {x:o.x,y:o.y??p.y,z:o.z,h:o.h??2.05}
  let k=o;while(k.parent){if(!k.visible)return null;k=k.parent}
  if(!k.isScene||!o.visible)return null
  o.getWorldPosition(v);const r={x:v.x,y:v.y,z:v.z,h:2.05}
  // B1972: over the head itself of one who sits, leans or lies on a wall.
  const head=(o.userData.joints||entryOf.get(o)?.model?.userData.joints||o.userData.model?.userData.joints)?.head
  if(head){head.updateWorldMatrix(true,false);v.set(0,1.65,0).applyMatrix4(head.matrixWorld);r.top={x:v.x,y:v.y+.4,z:v.z}}
  return r
}
// B1312: where the one who asks stands (talk-focus.js); null when nobody does (a ticket, a tale).
export const asked=()=>q&&!says.hidden?at(q.who):null
// B1972: what floats over the speaker already (their name, their last remark) steps aside for the bubble; the sprites keep
// their own visible flag, which their makers go on setting.
const aside=new Map()
function hush(o){
  let root=q.fig;if(!root)return
  for(let i=0;i<2&&root.parent&&root.parent!==outside&&!root.parent.isScene;i++)root=root.parent
  root.traverse(k=>{
    if(!k.isSprite||aside.has(k))return
    k.getWorldPosition(v)
    if(Math.hypot(v.x-o.x,v.z-o.z)<1.3&&v.y>o.y+.9){aside.set(k,k.layers.mask);k.layers.mask=0}
  })
}
function back(){for(const [k,m] of aside)k.layers.mask=m;aside.clear()}
// Is there anybody or anything at who? Else ui.choose shows its card.
export const placed=who=>!!at(who)
// Who asks when nobody is told: the figure near by whose name stands in the title (folk.js).
export function whoIs(title){
  const list=[];for(const e of people)if(!e.down){const o=at(e.body);if(o)list.push({name:e.name,x:o.x,z:o.z,e})}
  const e=named(title,list,p)?.e
  return e?e.body:null
}
function mark(i){if(!q)return;q.s.on=i;q.buttons.forEach((b,k)=>b.classList.toggle('on',k===i));q.buttons[i]?.scrollIntoView?.({block:'nearest'})}
// Shut without an answer. Whoever asked sees it as before: ui.modal is false again and nothing was called.
export function shut(){
  if(!q)return
  back();q=null;says.hidden=menu.hidden=true;menu.replaceChildren();document.body.classList.remove('asking')
}
// B2421: the spot where something at hand was asked goes along with the deck under it (ferry.js, yacht.js).
let spot=null
export const carry=go=>{if(q&&spot)go(spot)}
// Returns the buttons, as ui.choose does.
// here: nobody asks, it is something at hand (a ticket, a counter): the answers alone, and one step away is a no.
export function ask(title,text,answers,{who,tale=false,sudden=false,here:mine=false,told=false}={}){
  shut();begun=false
  if(mine){const o=spot={x:p.x,z:p.z};who=()=>G.passenger||p.seat||p.ride||G.boat||G.heli?p:{x:o.x,y:p.y,z:o.z};tale=true}
  const here=at(who),name=nameOf(title),long=formOf(text,{tale})==='long',said=words(text,name)
  const rows=answers.map(([label,,off])=>({label,off:!!off}))
  const list=document.createElement('ol');list.id='choose'
  const buttons=answers.map(([label,run,off],i)=>{
    const li=document.createElement('li'),b=document.createElement('button')
    if(i<9){const k=document.createElement('kbd');k.textContent=i+1;b.append(k)}
    b.append(label);b.type='button';b.disabled=!!off
    b.onclick=e=>{if(strayed(e))return;b.blur();shut();run()}
    li.append(b);list.append(li);return b
  })
  const head=document.createElement('b');head.textContent=title
  const line=document.createElement('p');line.textContent=said
  says.replaceChildren(head,...long?[]:[line])
  const foot=document.createElement('small'),no=document.createElement('button')
  no.type='button';no.className='no';no.textContent='×';no.setAttribute('aria-label','Sulge');no.onclick=e=>{if(!strayed(e))shut()}
  foot.textContent=pad.on?mark_(B.up)+' '+mark_(B.down)+' valib · '+mark_(B.cross)+' või '+mark_(B.square)+' vastab · '+mark_(B.circle)+' või kõnni eemale':(answers.length>1?'1–'+Math.min(9,answers.length):'1')+' või E vastab · X või kõnni eemale'
  const top=document.createElement('h3');top.textContent=title
  menu.replaceChildren(no,...tale?[top]:[],...long?[Object.assign(document.createElement('p'),{textContent:said})]:[],list,foot)
  menu.setAttribute('aria-label',title)
  menu.classList.toggle('many',answers.length>most);menu.classList.toggle('long',long)
  if(!says.isConnected){over(says);onScreen(menu,'window')}
  says.hidden=tale;menu.hidden=false;document.body.classList.add('asking')
  const d=here?Math.hypot(here.x-p.x,here.z-p.z):0
  q={who,title,text,buttons,s:begin(rows,clock(),{sudden}),far:mine?4.5:leash(d),room:p.room,game:w.game,fig:who?.isObject3D?who:null,box:null}
  watching();mark(q.s.on);keepMouse()
  document.documentElement.style.setProperty('--asked',menu.offsetHeight+'px') // the toast stands over the answers
  if(!told)speak(text,q.fig?entryOf.get(q.fig)?.model||q.fig:here||undefined)
  return buttons
}
// A key while a question is open; true: it stops here.
export function key(code){
  if(!q)return false
  const r=press(q.s,code,clock())
  if(r.walk){if(w.game||p.seat)G.keys.add(code);else G.keys.press(code,p.ride)}
  else if(r.shut)shut()
  else if(r.on!==undefined)mark(r.on)
  else if(r.take!==undefined)q.buttons[r.take].click()
  return true
}
export const move=way=>{if(q)mark(step(q.s,way))}
onSetup(()=>canvas.addEventListener('wheel',e=>{if(q&&locked()&&e.deltaY)move(Math.sign(e.deltaY))},{passive:true}))
onPrompt(-1,()=>!!q) // no other E, and no button of it on a phone, while one is asked
// Is it still a talk?
const watching=onFrame(504,dt=>{
  if(!q)return seldom
  const o=at(q.who)
  q.lost=o?0:(q.lost||0)+dt // a figure rebuilt or hidden for a moment has not gone away
  if(q.lost>.7||ui.still||down()||p.room!==q.room||w.game!==q.game||o&&Math.hypot(o.x-p.x,o.z-p.z)>q.far)return shut()
  if(!o)return
  if((q.look=(q.look||0)-dt)<=0){q.look=.25;hush(o)}
  // The one asked for turns to the player, as far as whoever poses the figure leaves it alone.
  const f=q.fig
  if(f&&!f.userData.still){
    let base=0;for(let k=f.parent;k;k=k.parent)base+=k.rotation.y
    const to=headingOf(p.x-o.x,p.z-o.z)-base,by=Math.atan2(Math.sin(to-f.rotation.y),Math.cos(to-f.rotation.y))
    if(q.turned===undefined)q.turned=f.rotation.y
    f.rotation.y+=by*Math.min(1,dt*7)
  }
})
onDrawn(20,()=>{
  if(!q)return
  if(says.hidden)return
  const o=at(q.who);if(!o)return
  o.top?v.copy(o.top):v.set(o.x,o.y+o.h,o.z);v.project(camera)
  // The answers get their place on the screen a moment later (screen.js): measured before, the bubble would hang over the top edge.
  if((!q.box||q.wide!==innerWidth)&&menu.offsetHeight){q.wide=innerWidth;q.box={w:says.offsetWidth,h:says.offsetHeight+10};q.top=menu.getBoundingClientRect().top;q.corners=[...document.querySelectorAll('#state,#tasks,#mapButton,#menuButton')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.width<innerWidth*.6&&r.top<120)}
  if(!q.box)return
  const x=(v.x+1)/2*innerWidth,to=place({x,y:(1-v.y)/2*innerHeight,front:v.z<1},q.box,{w:innerWidth,top:document.body.classList.contains('touch')&&innerHeight>innerWidth?56:4,bottom:q.top,corners:q.corners})
  says.style.transform='translate('+to.x.toFixed(1)+'px,'+to.y.toFixed(1)+'px) translate(-50%,-100%)'
  // The tip stays on the head when the bubble had to step aside.
  const most=q.box.w/2-20,tip=Math.round(Math.max(-most,Math.min(most,x-to.x)))
  if(tip!==q.tip){q.tip=tip;says.style.setProperty('--tip',tip+'px')}
  if(says.classList.contains('off')!==to.off)says.classList.toggle('off',to.off)
})
testApi({question:{get open(){return q&&{title:q.title,text:q.text,on:q.s.on,answers:q.s.rows.map(r=>r.label),off:q.s.rows.map(r=>r.off),who:(o=>o&&(o.top||{x:o.x,y:o.y+o.h,z:o.z}))(at(q.who)),bubble:!says.hidden}},shut,key,whoIs}})
