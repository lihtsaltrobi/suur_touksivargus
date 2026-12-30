// B1802: the lesson at Kuie school (vabaohu-rules.js lesson(), the words in vabaohu-talk.js): a room of its own (rooms.js) with the
// master's desk, the stove, long benches, the blackboard, and the corner. Three questions; for a wrong answer one stands in the
// corner for a while, facing the wall. At the end a mark, which is kept.
import {way} from './room-door.js'
import {group,box,cyl,orb,sign,figure} from './art.js'
import {solid} from './shapes.js'
import {stand} from './bystanders.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {enter,exit} from './rooms.js'
import {releaseMouse} from './input.js'
import {poseNpc} from './npc-motion.js'
import {G,ui,w,stats} from './game.js'
import {looks} from './vargamae-people.js'
import * as Talk from './vabaohu-talk.js'
import * as R from './vabaohu-rules.js'
import {speak} from './voice-rules.js' // B2308: the master speaks from where he stands

export const seat={x:1.35,z:1.1},nook={x:-4.45,z:-4.2,a:Math.PI/4}
export const live={l:null,stage:'',said:''} // for the checks
let v=null,save=null,state=null,master=null,pupils=[],board=null,wait=0
const wood=0x7a5a3e,wall=0xd8d3c2
function slate(text){if(board)board.removeFromParent();board=sign(v.root,text,0,2.05,-4.85,Math.min(4.2,.17*text.length+.8),.55,'#23302b','#e9efe6')}
function build(){
  const g=v.root;box(g,0x9a7a58,0,-.1,0,10.4,.2,10.4);for(let i=-5;i<5;i++)box(g,0x86684a,i+.5,.004,0,.03,.01,10)
  for(const d of [-1,1]){v.wall(d*5.1,0,.3,10.4,3.2,wall);v.wall(0,d*5.1,10.4,.3,3.2,wall)}box(g,0xb9a88a,0,3.25,0,10.4,.12,10.4);for(let i=-2;i<=2;i++)box(g,wood,0,3.1,i*2,10.2,.2,.22)
  for(const d of [-1,1])for(const z of [-2.4,.6,3]){box(g,0xf0ebe0,d*4.93,1.75,z,.06,1.6,1.15);box(g,0xbfdcec,d*4.9,1.75,z,.04,1.44,1);box(g,0xf0ebe0,d*4.87,1.75,z,.05,1.44,.05);box(g,0xf0ebe0,d*4.87,1.85,z,.05,.05,1)}
  // The blackboard, the master's desk with the bell and the globe, the stove, the map of the parish.
  box(g,wood,0,1.95,-4.94,4.8,1.6,.05);box(g,0x23302b,0,1.95,-4.9,4.5,1.35,.05);box(g,0xf2f2ee,.8,1.24,-4.82,.16,.03,.03)
  v.wall(2.6,-3.4,1.7,.8,.9,null);box(g,wood,2.6,.86,-3.4,1.8,.08,.9);box(g,0x6a4a30,2.6,.42,-3.4,1.6,.84,.7);orb(g,0x4d86a8,3.15,1.16,-3.4,.4,.4,.4);cyl(g,0x3a2a1e,3.15,.95,-3.4,.2,.1,.2);cyl(g,0xb8923a,2.2,.97,-3.3,.16,.14,.16)
  v.wall(4.2,-4.3,1.3,1.1,2.4,null);box(g,0xe9e6dc,4.2,1.25,-4.3,1.3,2.5,1.1);box(g,0x3a3430,4.2,.55,-3.73,.4,.4,.05);cyl(g,0x3a3430,4.2,2.9,-4.3,.25,.9,.25)
  box(g,0xe5d9b4,-3.1,1.95,-4.92,1.3,1,.03);box(g,0x7fa36a,-3.15,1.95,-4.9,.8,.6,.02);box(g,0x7aa3b8,-2.85,2.15,-4.89,.4,.3,.02)
  for(let r=0;r<3;r++)for(const e of [-1,1]){const x=e*1.35,z=.2+r*1.5;if(!(r===0&&e===1))v.wall(x,z,1.9,.5,.75,null);box(g,wood,x,.74,z,1.9,.06,.5).rotation.x=.08;box(g,0x6a4a30,x,.37,z-.15,1.8,.72,.06);box(g,wood,x,.44,z+.85,1.9,.06,.32);for(const q of [-.8,.8])box(g,0x6a4a30,x+q,.22,z+.85,.07,.42,.28);box(g,0x2a322e,x+.3,.79,z,.32,.02,.24)}
  sign(g,'NURK',-4.1,2.35,-4.92,.7,.24,'#4a4036','#efe9dc');sign(g,'KOJU',0,2.6,4.93,1.8,.4,'#4a4036','#efe9dc').rotation.y=Math.PI;box(g,0x5b3a28,0,1.05,4.94,1.1,2.1,.06)
  const q=looks.villem;master=stand(group(g,1.1,0,-3.7,Math.PI),true);const body=figure(master,q.look,q.at),j=body.userData.joints;q.dress({head:group(j.head||j.body),body:group(j.body),forearms:j.forearms},master);master.j=j
  pupils=[[-1.7,1.15],[-.9,2.65],[1.7,2.65]].map(([x,z],i)=>{const o=stand(group(g,x,-.42,z),true),b=figure(o,i,{model:i%2,hair:1+i,hairColor:i,skin:0,gear:0,bag:3,tall:0,mass:2,fit:[2+i,3,1,3,2,10]});o.j=b.userData.joints;return o})
  slate('Tere, lapsed!')
}
function ask(){
  const l=live.l,q=Talk.questions[R.asked(l)];if(!q||!v)return
  live.stage='ask';slate(q.q.length>34?'Küsimus '+(l.i+1)+' / 3':q.q);releaseMouse();live.said=q.q
  ui.choose('Koolmeister Villem · küsimus '+(l.i+1)+'/3',q.q,q.a.map((a,k)=>[a,()=>reply(k)]),{who:master,sudden:true})
}
function reply(k){
  if(!v)return;const l=live.l,q=Talk.questions[R.asked(l)],r=R.answer(l,Talk.questions,k,G.elapsed)
  if(r==='corner'){live.stage='corner';speak(q.no[k],master);toast(q.no[k]);sound.beep(false);Object.assign(v.p,nook,{y:0});slate('Vale!');live.said=q.no[k];return}
  if(r==='right'){sound.ping();speak(Talk.slate.right[l.i%2],master);toast(Talk.slate.right[l.i%2]);live.stage='pause';wait=G.elapsed+2.4;return}
  if(r==='done'){const m=R.marked(state,l);save();sound.ping();live.stage='end';slate('Hinne: '+m);live.said=Talk.verdict[m];releaseMouse();ui.choose('Hinne '+m,Talk.verdict[m],[['Aitäh, õpetaja',()=>{if(v)exit()}],['Veel üks tund',()=>begin()]],{who:master,sudden:true})}
}
function begin(){if(!v)return;live.l=R.lesson(Talk.questions);live.stage='pause';wait=G.elapsed+1.8;speak('Tere, lapsed!',master);Object.assign(v.p,seat,{a:0,y:0});sound.clang(1)}
const room={id:'kuie-kool',manifest:{name:'Kuie koolimaja',peaceful:true},
  enter(o){v=o;live.stage='';live.l=null;v.warp(0,3.7);build();way(v,0,4.95,Math.PI,{half:.6,draw:false})},
  tick(){
    const {x,z}=v.p,t=G.elapsed
    if(master){poseNpc(master.j,0,0,t);if(live.stage==='ask'||live.stage==='corner'){master.j.arms[1].rotation.set(1.3+.1*Math.sin(t*4),0,.1)}for(const [i,o] of pupils.entries()){poseNpc(o.j,0,0,t+i);o.j.body.rotation.x=live.stage==='corner'?0:-.1;o.rotation.y=live.stage==='corner'?.7+.15*Math.sin(t*5+i):0;for(const k of o.j.legs||[])k.rotation.x=1.45}}
    if(live.stage==='pause'&&t>wait)ask()
    if(live.stage==='corner'){
      Object.assign(v.p,nook);const left=Math.ceil(live.l.until-t);if(left<=0){Object.assign(v.p,seat,{a:0});live.stage='pause';wait=t+.4}else return Talk.slate.corner+' · veel '+left+' s'
    }else if(live.stage){Object.assign(v.p,{x:seat.x,z:seat.z,a:0});if(live.stage==='ask'&&!ui.modal)v.prompt('E','Vasta küsimusele',ask);if(live.stage==='end'&&!ui.modal)v.prompt('E','Mine koju',exit)}
    else if(z<4.1)v.prompt('E','Istu pinki · tund algab',begin)
    return 'Kuie koolimaja · '+(live.stage?'tund käib':'istu pinki E')+' · uks viib õue · X lahku'
  },
  exit(){v=null;master=null;pupils=[];board=null;live.stage='';live.l=null}
}
export function lesson(s,store){state=s;save=store;enter(room)}
