// B2417: the strays of Sääretirp as the server has them (server/hiiu-sheep.mjs, hiiu-sheep-rules.js): between what it says twice and a half a second each goes on by its own
// speed. Drawn with the poses of the herds (herds-art.js) in a few instances of their own; nothing of it is there while one is far.
import {G,w,p,net,town,scene,down,outside,onFrame,onPrompt,onSetup,ask,testApi,seldom} from './game.js'
import {dispose} from './art.js'
import {toast,mapMarks} from './hud.js'
import {ping,tick} from './sound.js'
import {calls} from './horse-sound.js'
import {releaseMouse} from './input.js'
import {windowFrame,note} from './window-ui.js'
import {track} from './job-registry.js'
import {about} from './goal-rules.js'
import {pools,ready,step} from './herds-art.js'
import {headingOf} from './facing.js'
import {gate} from './hiiu-tasks-art.js'
import * as S from './hiiu-sheep-rules.js'

let sheep=null,art=null,leaf=null,state={shut:false,began:0},asked=-99,bleat=0,left=false,inside=-1,line='',put=false
const far=()=>p.room==='city'&&!w.game?Math.hypot(p.x-S.middle[0],p.z-S.middle[1]):Infinity
const time=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const told=['Ulla on sees. Ta tegi näo, et see oli tema mõte.','Maali on sees ja juba sööb.','Vaike on sees. Ta oli ka väljas vaikne.','Kiki on sees. Pidu sai läbi.','Manni on sees.','Põikpea on sees. Ise läks, vähemalt tema arvates.']
function receive(o){
  if(o.s){
    sheep??=o.s.map(([x,z,a])=>({x,z,a,tx:x,tz:z,ta:a,v:0,way:Math.random()*2,y:null,in:0}))
    o.s.forEach(([x,z,a,v,on],i)=>{const q=sheep[i];if(!q)return;if(Math.hypot(x-q.x,z-q.z)>9||o.again){q.x=x;q.z=z;q.a=a}q.tx=x;q.tz=z;q.ta=a;q.v=v;if(on&&!q.in&&!o.done&&state.began&&far()<150)toast(told[i],3200);q.in=on})
    state.shut=!!o.shut;state.began=o.began;let n=0;for(const q of sheep)n+=q.in;if(n!==inside){inside=n;line=n?'Aja lambad aeda, '+n+' on juba sees':'Aja lambad mööda sääre äärt aeda'}
    if(o.start){left=false;if(far()<120)toast('Lambad hoiavad inimesest eemale ja üksteise juurde. Kõnni, ära jookse.')}
    if(o.done){if(far()<200){toast('Kõik kuus on aias, aeg '+time(o.done.ms)+'. Värav läks kinni. Kauaks, seda ei tea keegi.',6000);tick()}}
  }
  if(o.paid!==undefined)setTimeout(()=>{toast(o.paid?'Lambad aias · +€'+o.paid:'Lambad aias. Selle tunni saareraha on juba käes.');ping()},2600)
}
onSetup(()=>{net.onSheep=receive;if(ready())art=pools(S.many+2,S.many+2)})
mapMarks.push({x:S.fold.x,z:S.fold.z,color:0x3f8f7a,icon:'🐑',kind:'sight',label:'Sääretirbi lambad'})
const on=()=>!!sheep&&!state.shut&&state.began&&!left&&far()<S.hear
about('lambad',{quit:()=>{left=true;toast('Lambad jäid lambaks.')},can:on})
onFrame(304.12,()=>{if(!sheep||!state.began)return seldom;if(on()&&!w.game&&!G.objective&&!p.ride)G.goal('lambad',line)})
function read(){
  releaseMouse();const d=windowFrame({title:'Lambaaed',id:'lambaaed',small:true,draw:()=>[
    note('Kuus lammast läks Sääretirbi otsa merd vaatama ja unustas tagasi tulla. Aja nad aeda.'),
    note('Lammas läheb sinust eemale ja teiste lammaste juurde. Kõnni nende taga. Kui jooksed otsa, jookseb igaüks ise suunas.'),
    note('Kahekesi on lihtsam. Jäära nimi on Põikpea, ja see ei ole juhus.'),
    note(state.shut?'Praegu on kõik sees ja värav kinni. Mõne aja pärast jätab keegi selle jälle lahti.':'Praegu on sees '+Math.max(0,inside)+' ja väljas '+(S.many-Math.max(0,inside))+'.')],onShut:()=>d.remove()});d.win.open()
}
onPrompt(227.452,()=>Math.abs(p.x-S.sign.x)<2.4&&Math.abs(p.z-S.sign.z)<2.4&&p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!down()&&ask('E','Loe silti: Lambaaed',read))
const swing=headingOf(S.shut[2]-S.shut[0],S.shut[3]-S.shut[1])+Math.PI/2
onFrame(493.882,dt=>{
  const d=far()
  if(!art||d>S.hear+40){if(sheep){sheep=null;inside=-1;state.began=0;art.clear();art.done();if(leaf){dispose(leaf);leaf=null}art.group.removeFromParent();put=false}return seldom}
  if(!sheep){if(G.elapsed-asked>6&&d<S.hear){asked=G.elapsed;net.send({hiiu:{o:'near'}})}return seldom}
  if(!put){scene.add(art.group);put=true}
  if(!leaf&&town.current(S.shut[0],S.shut[1])?.built){leaf=gate(outside);leaf.position.set(S.shut[0],town.height(S.shut[0],S.shut[1]),S.shut[1]);leaf.rotation.y=swing+(state.shut?0:1.9)}
  if(leaf){const want=swing+(state.shut?0:1.9);leaf.rotation.y+=(want-leaf.rotation.y)*Math.min(1,dt*2.5)}
  art.clear();const k=1-Math.exp(-5*dt);let close=99
  for(let i=0;i<sheep.length;i++){
    const q=sheep[i];if(q.v>0){q.tx-=Math.sin(q.ta)*q.v*dt;q.tz-=Math.cos(q.ta)*q.v*dt}
    const x=q.x,z=q.z;q.x+=(q.tx-q.x)*k;q.z+=(q.tz-q.z)*k;const gone=Math.hypot(q.x-x,q.z-z);q.way+=gone;q.a+=Math.atan2(Math.sin(q.ta-q.a),Math.cos(q.ta-q.a))*k
    const t=town.current(q.x,q.z);if(!t?.built)continue
    const y=town.height(q.x,q.z);q.y=q.y===null?y:q.y+(y-q.y)*Math.min(1,dt*12);const m=Math.hypot(q.x-p.x,q.z-p.z);if(m<close)close=m
    const walks=q.v>.12&&gone>.02*dt;art.add('lammas',m>140?'far':walks?step('lammas',q.way,q.v):(i+Math.floor(G.elapsed/7))%3?'graze':'stand',q.x,q.y,q.z,q.a,i===S.ram?1.16:.94+i*.02,i)
  }
  art.done()
  if((bleat-=dt)<0){bleat=4+Math.random()*9;if(close<60)calls.lammas(close)}
})
track('lambad',{at:()=>{const q=sheep?.find(q=>!q.in);return q&&!state.shut?{x:q.x,z:q.z,label:'Eksinud lambad'}:{x:S.fold.x,z:S.fold.z,label:'Sääretirbi lambaaed'}},step:()=>on()?{i:1}:null,note:()=>sheep&&state.shut?'Lambad on praegu aias':''})
testApi({lambad:{rules:S,get sheep(){return sheep},get state(){return {...state,inside,left}},get art(){return art},read}})
