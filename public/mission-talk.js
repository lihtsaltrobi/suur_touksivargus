// B2013: what a mission's characters say while one walks or drives, and the characters who stand in a step (`stand`).
// The server says when each line is said (queue in scene-rules.js); here it is shown over the speaker's head, if they are in
// sight, and always as a subtitle. Nothing here stops the player. A clip is played when there is one (voice.js).
import {characters,lineOf,personIn} from './scene-rules.js'
import {group,figure,dispose,box as cube,batch} from './art.js'
import {pose} from './cutscene.js'
import {seated} from './venue-people.js' // B2109
import {folk} from './folk.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {towards,step as turnHead,setHead} from './head-turn-rules.js'
import {speak} from './voice-rules.js'
import {loading} from './loading.js'
import {now,told,def,inside,setWhose} from './mission.js'
import {bodyOf,figureOf} from './mission-cast.js'
import {thing} from './mission-art.js' // B2014
import {bonfire} from './mission-isle-art.js' // B2394
import {wearMask} from './mission-mask-art.js' // B2394
import {ghostly} from './mission-rist-art.js'
import {G,p,w,net,outside,floor,distance,seldom,onFrame,onUi,onSetup,testApi} from './game.js'
import {show} from './screen.js'

const FAR=120
// ---- The subtitles: one row each for the summary, the talk and the words of a scene that cannot be watched.
let box=null,until=0,long=0 // long: ms the summary stays once the city is on the screen
const rows={}
export function caption(kind,text,name=''){
  const r=rows[kind];if(!r||r.said===name+text)return
  r.said=name+text;r.el.hidden=!text;r.name.textContent=name;r.text.textContent=text
}
// Two sentences for who comes late or comes back.
export function recall(text){if(text){caption('told',text,'Lugu seni');long=4000+text.length*65;until=0}}

// ---- Whose body says it: those standing here, and whoever else registers (who) => Object3D or null.
export const bodies=[bodyOf,figureOf]
let stood=[],standing=''
const body=who=>{for(const c of stood)if(c.who===who&&(c.part===undefined||c.part===now.view?.part))return c.g;for(const f of bodies){const o=f(who);if(o)return o}return null}
setWhose(body) // B2014
let last=0,talking='',words='',over=false // over: the bubble hangs there
// Tried for as long as the line lasts: the speaker may not stand there yet, or one comes nearer.
// Not on an upright screen: there the line with its name stands right where the bubble would, one over the other (B2394).
function head(q,t){
  if(innerHeight>innerWidth)return
  const o=body(talking)
  if(o?.visible&&p.room==='city'&&distance(o.position)<40)over=bubble(o,words,(q.to-t)/1000,o)
}
onUi(461.8,()=>{
  if(long&&!loading()){until=performance.now()+long;long=0}
  if(until&&performance.now()>until){until=0;caption('told','')}
  const l=inside()&&!w.game?now.view.talk:null,t=net.now();let q=null
  if(l)for(let i=0;i<l.length;i++)if(l[i].at<=t&&t<l[i].to)q=l[i]
  if((q?q.at:0)===last){if(q&&!over)head(q,t);return}
  last=q?q.at:0;talking='';over=false
  const line=q&&lineOf(def(),q)
  if(!line)return caption('talk','')
  talking=line.who;words=line.text;caption('talk',line.text,personIn(def(),line.who).name)
  // B2352: too far to be heard, and yet their words are on the screen: as over a telephone.
  const o=body(line.who);speak(line.text,o&&distance(o.position)<30?o:undefined,'mission')
  head(q,t)
})

// B2014: `up` metres over the street: on a small balcony of a house, a lit window behind.
function balcony(g){const o=group(g);cube(o,0x8d8478,0,-.08,.05,1.7,.12,1);for(const x of [-.82,.82])cube(o,0x5b5347,x,.45,-.4,.05,.95,.05);for(let x=-.7;x<.8;x+=.2)cube(o,0x6f665a,x,.42,-.42,.04,.85,.03);cube(o,0x5b5347,0,.92,-.42,1.75,.06,.08);cube(o,0xffe2a0,0,1.15,.5,1.2,2,.04);cube(o,0xf6f1e6,0,1.15,.53,1.4,2.2,.04);batch(o)}
const legsUnder=j=>{for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)}} // B2109
function clear(){for(const c of stood){clearBubbles(c.g);c.fire?c.fire.clear():dispose(c.g)}stood=[];standing=''}
function stand(d,i){
  clear();standing=now.view.run+'/'+i
  const cast=characters(d)
  for(const o of d.steps[i].show||[])if(!o.when||o.when(now.view.chose)){const g=o.fire?group(outside):thing(o.thing,undefined,o.at),fire=o.fire?bonfire(g):null;g.position.set(o.at.x,floor(o.at.x,o.at.z)+(o.at.up||0),o.at.z);g.rotation.y=o.at.a||0;stood.push({show:true,n:0,up:o.at.up||0,far:o.at.far,g,fire})} // B2014; fire: it burns (B2394)
  for(const {who,at,when,sit,part} of d.steps[i].stand||[]){
    if(when&&!when(now.view.chose))continue // B2109; sit: on a chair
    const g=group(outside,at.x,floor(at.x,at.z)+(at.up||0),at.z,at.a),{look,name,mask,ghost}=cast[who]
    g.name=name
    const model=figure(g,look.index,look.profile);folk(g,{name,model,role:true,talk:false});if(mask)wearMask(model,mask);if(ghost)ghostly(model)
    if(at.up)balcony(g) // B2014
    stood.push({up:sit?-.34:at.up||0,sit,who,part,g,body:model,head:{yaw:0,pitch:0},to:null,n:0})
  }
}
const wake=onFrame(485.6,dt=>{
  const v=now.view,on=v&&!v.result&&inside()&&!w.game&&p.room==='city'&&!!(def().steps[v.step].stand||def().steps[v.step].show)
  if(!on){if(stood.length)clear();return seldom}
  if(standing!==v.run+'/'+v.step)stand(def(),v.step)
  const cast=G.filming?def().steps[v.step].scene?.cast:null
  for(let i=0;i<stood.length;i++){
    const c=stood[i],q=c.g.position,d=distance(q)
    let see=d<(c.far||FAR);if(cast)for(let k=0;k<cast.length;k++)if(cast[k].who===c.who)see=false
    if(c.part!==undefined&&c.part!==v.part)see=false // B2394: only during that part of the step
    c.g.visible=see;c.fire?.draw(G.elapsed);if(!see)continue
    if(c.show){if(c.n++%30===0)q.y=floor(q.x,q.z,q.y-c.up+.5)+c.up;continue}
    pose(c,G.elapsed+i,talking===c.who);if(c.sit&&talking!==c.who)seated(c.body.userData.joints,i+2,G.elapsed);else if(c.sit)legsUnder(c.body.userData.joints)
    if(c.n++%8===0){
      q.y=floor(q.x,q.z,q.y-c.up+.5)+c.up
      const x=p.x-q.x,z=p.z-q.z,s=Math.sin(c.g.rotation.y),k=Math.cos(c.g.rotation.y);c.to=towards(x*k-z*s,p.y-q.y,-x*s-z*k,!!c.to)
    }
    const h=c.body.userData.joints.head;if(h){turnHead(c.head,c.to,dt);setHead(h,c.head.yaw,c.head.pitch)}
  }
})
told.push(()=>wake())
onSetup(()=>{
  box=document.createElement('div');box.id='missionTalk';box.lang='et';box.setAttribute('aria-live','polite')
  for(const k of ['told','scene','talk']){const el=document.createElement('p'),name=document.createElement('b'),text=document.createElement('span');el.className=k;el.hidden=true;el.append(name,text);box.append(el);rows[k]={el,name,text,said:''}}
  show(box,'speech',{home:'notes',wants:()=>!!box.querySelector('p:not([hidden])')})
})
testApi({missionTalk:{get said(){return Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,r.said]))},get stood(){return stood.filter(c=>!c.show).map(c=>({who:c.who,x:c.g.position.x,y:c.g.position.y,z:c.g.position.z,seen:c.g.visible}))}}})
