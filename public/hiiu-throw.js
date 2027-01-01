// B2417: Kivivise at the end of Sääretirp (hiiu-throw-rules.js; judged by server/hiiu-throw.mjs). E takes a stone, E begins to swing the arm, which points where the stone would
// go, E lets go: the same key on the keyboard, the button of the hint by touch and □ on a controller. Everybody near sees the same flight; the day's best has a float with
// a flag on the sea and stands on the board. Nothing of this exists while nobody is near.
import {T,sign,group,dispose} from './art.js'
import {quits} from './pad-extras.js'
import {G,w,p,net,town,down,outside,onFrame,onPrompt,onKey,onSetup,ask,testApi,seldom,distance} from './game.js'
import {toast} from './hud.js'
import {splash,thud,tick,ping} from './sound.js'
import {puff} from './puffs.js'
import {paper,lettered} from './paper.js'
import {releaseMouse} from './input.js'
import {windowFrame,heading,note,fact} from './window-ui.js'
import {track} from './job-registry.js'
import {about} from './goal-rules.js'
import {waterUnder} from './sea.js'
import {stoneArt,float} from './hiiu-tasks-art.js'
import * as R from './hiiu-throw-rules.js'

const NEAR=380,SHOULDER=1.42,ARM=.74,buoys=[20,40,60]
let best=null,asked=-99,here=null,mine=null,sea=-14.35,said=0
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.ride&&!down()&&!G.passenger&&!p.carry&&!p.swimming
const far=()=>p.room==='city'&&!w.game?Math.hypot(p.x-R.line.x,p.z-R.line.z):Infinity
// ---- The board.
function paint(c){
  const g=c.getContext('2d'),W=c.width,H=c.height;g.fillStyle='#22332b';g.fillRect(0,0,W,H);g.strokeStyle='#8fa596';g.lineWidth=4;g.strokeRect(10,10,W-20,H-20);g.textBaseline='middle';g.textAlign='left'
  g.fillStyle='#f4f1e6';g.font='800 62px DM, Arial, sans-serif';g.fillText('Kivivise',40,64);g.font='600 27px DM, Arial, sans-serif';g.fillStyle='#c6d3c8';g.fillText('Saaremaa poole. Otse edasi, 17,5 km.',42,114)
  g.fillStyle='#ffca28';g.font='700 30px DM, Arial, sans-serif';g.fillText('Täna kõige kaugemale',42,172)
  const l=best||[];if(!l.length){g.fillStyle='#f4f1e6';g.font='600 34px DM, Arial, sans-serif';g.fillText('Täna pole keegi visanud.',42,232);g.fillText('Saaremaa on rahulik.',42,278)}
  l.slice(0,5).forEach((r,i)=>{const y=224+i*46;g.fillStyle=i?'#f4f1e6':'#ffca28';g.font=(i?'600 32px':'800 36px')+' DM, Arial, sans-serif';g.textAlign='left';let n=(i+1)+'. '+r.name;while(g.measureText(n).width>W-260&&n.length>6)n=n.slice(0,-2)+'…';g.fillText(n,42,y);g.textAlign='right';g.fillText(R.comma(r.m)+' m',W-42,y)})
}
function build(){
  const at=waterUnder(town.current(R.line.x,R.line.z+25),R.line.x,R.line.z+25);if(!at)return
  sea=at.level
  const g=group(outside),c=paper();c.width=760;c.height=470;paint(c);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const b=R.board,m=new T.Mesh(new T.PlaneGeometry(1.84,1.138),new T.MeshStandardMaterial({map,roughness:.85}));m.position.set(b.x+Math.sin(b.a)*.03,town.height(b.x,b.z)+1.45,b.z+Math.cos(b.a)*.03);m.rotation.y=b.a;g.add(m)
  const floats=buoys.map(d=>{const f=float(g,0xf4f1e6,false);sign(f,d+' m',0,1.9,0,1.5,.5,'#f4f1e6','#22332b',true);f.position.set(R.line.x-9,sea,R.line.z+d);return f})
  const flag=float(g,0xe0662a,true);flag.visible=false
  here={g,c,map,floats,flag,tag:null,said:'',stones:new Map()};lettered(()=>{if(here?.c===c){paint(c);map.needsUpdate=true}});show()
}
function show(){
  if(!here)return
  paint(here.c);here.map.needsUpdate=true;const r=best?.[0],text=r?R.comma(r.m)+' m · '+r.name:''
  here.flag.visible=!!r;if(!r||text===here.said)return
  here.said=text;if(here.tag)dispose(here.tag);here.tag=sign(here.flag,text,0,3.15,0,Math.min(6,.17*text.length+.6),.55,'#22332b','#ffca28',true);here.flag.position.set(R.line.x,sea,R.line.z+r.m)
}
function drop(){dispose(here.g);here.map.dispose();for(const o of flying)dispose(o.g);for(const a of arms.values())if(a.g)dispose(a.g);flying.length=0;arms.clear();here=null}
// ---- Arms and flights. arms: by player ('me' too), {kind, at: seconds the swing began, thrown, g}.
const arms=new Map(),flying=[],point={far:0,up:0,done:false}
const name=id=>id===net.id?'me':id
const size=k=>k.size
function hold(id,kind){const a=arms.get(id);if(a?.g)dispose(a.g);if(!kind){arms.delete(id);return}arms.set(id,{kind,at:0,thrown:0,g:here?stoneArt(outside,R.stoneOf(kind)):null})}
function thrown(r){
  const id=name(r.who),a=arms.get(id);if(a?.g)dispose(a.g);arms.set(id,{kind:r.kind,at:0,thrown:G.elapsed,g:null,deg:r.deg})
  if(!here)return
  const f=R.flight(r),k=R.stoneOf(r.kind),g=stoneArt(outside,k)
  flying.push({r,f,g,t:0,next:1,dx:-Math.sin(r.a),dz:-Math.cos(r.a),y:town.height(r.x,r.z),own:id==='me',hit:false})
}
const ending={varvas:1.1,pea:2.6}
function water(x,z,strong){for(let i=0;i<(strong?9:4);i++)puff('spray',x+(Math.random()-.5)*.6,sea+.15,z+(Math.random()-.5)*.6,(Math.random()-.5)*1.6,(Math.random()-.5)*1.6,strong?1.6:.8);splash(strong?3:1.2,Math.hypot(x-p.x,z-p.z)*.45)}
function fly(o,dt){
  o.t+=dt;const r=o.r,f=o.f,G0=o.g.position
  if(r.fail==='pea'){ // up, and down again where it came from
    const T=2.4,k=Math.min(1,o.t/T);G0.set(r.x,o.y+1.9+4*k*(1-k)*6.8-(k===1?.1:0),r.z);o.g.rotation.x+=dt*5
    if(k===1&&!o.hit){o.hit=true;thud(4);if(o.own){fall(.9);toast(r.say,5200)}}return o.t>T+1.2
  }
  if(r.fail==='varvas'){const k=Math.min(1,o.t/.32);G0.set(r.x+o.dx*.35,o.y+1.1*(1-k*k)+.12,r.z+o.dz*.35);if(k===1&&!o.hit){o.hit=true;thud(3);if(o.own){fall(.5);toast(r.say,5200)}}return o.t>3}
  R.along(f,o.t,point);const x=r.x+o.dx*point.far,z=r.z+o.dz*point.far,land=town.height(x,z),y=Math.max(sea+point.up,land+.1)
  G0.set(x,y,z);const s=1+Math.hypot(x-p.x,z-p.z)*.035;o.g.scale.setScalar(s);if(r.kind==='lutsukivi')o.g.rotation.y+=dt*22;else o.g.rotation.x-=dt*7
  while(o.next<f.arcs.length&&o.t>=f.arcs[o.next].t){const d=f.arcs[o.next++].a,u=r.x+o.dx*d,v=r.z+o.dz*d;if(waterUnder(town.current(u,v),u,v))water(u,v,false)}
  if(!point.done)return false
  if(!o.hit){
    o.hit=true;if(waterUnder(town.current(x,z),x,z))water(x,z,true);else thud(r.kind==='rahn'?6:3)
    if(o.own){if(r.say)toast(r.say,5200);if(r.record)ping()}else if(r.record)toast(r.name+' viskas kivi '+R.comma(r.m)+' m. Päeva rekord.')
    show()
  }
  return true
}
function fall(d){if(!G.push&&G.grounded)G.push={angle:(p.a||0)+Math.PI,at:net.now(),duration:.45,distance:d,used:0}}
// ---- What the server says.
let order=0
function receive(o){
  if(o.best)best=o.best
  if(o.error){if(mine){mine=null;hold('me',null)}return toast(o.error)}
  if(o.held){mine={kind:o.held,wound:0};hold('me',o.held);thud(1)}
  if(o.wound&&o.wound!==net.id){hold(o.wound,o.kind);arms.get(o.wound).at=G.elapsed}
  if(o.throw){
    const r=o.throw;if(r.who===net.id){
      mine=null;const l=R.mishaps[r.fail];r.say=r.fail?l[order++%l.length]:(r.record?'Päeva rekord! ':r.own&&r.before?'Sinu tänane parim. ':'')+R.word(r.m,r.kind)+(r.kind==='lutsukivi'&&r.hops?' Hüppeid: '+r.hops+'.':'')
    }
    thrown(r)
  }else if(o.best)show()
}
onSetup(()=>{net.onHiiu=receive})
const wound=()=>performance.now()-mine.wound
function put(){if(!mine)return;mine=null;hold('me',null);net.send({hiiu:{o:'drop'}});toast('Kivi jäi randa. Seal on tal sõpru.')}
quits(()=>mine&&!w.game?'Kivivise':'')
onKey(50.514,e=>{if(e.code==='KeyX'&&mine&&!w.game&&!p.ride){put();return true}})
about('kivivise',{quit:put,can:()=>!!mine})
function read(){
  releaseMouse();const d=windowFrame({title:'Kivivise',id:'kivivise',small:true,draw:()=>[
    note('Leiger viskas siit kive Saaremaa poole, kus Tõll talle vastu loopis. Sina ei pea pihta saama.'),
    note('Võta kivi, jookse joone poole, vinnasta käsi ja lase enne joont lahti. Käsi näitab, mis nurga all kivi läheb. Mida kiirem jooks, seda kaugem vise. Õige nurk on natuke alla poole taeva ja iga kraad loeb.'),
    note('Munakas lendab kaarega. Lutsukivi viska madalalt, siis hüppab ta vee peal. Lainega hüppab vähem.'),
    heading('Täna kõige kaugemale'),...best?.length?best.map((r,i)=>fact((i+1)+'. '+r.name,R.comma(r.m)+' m')):[note('Täna pole veel keegi visanud.')]],onShut:()=>d.remove()});d.win.open()
}
// Goes down with the finger: the other thumb is on the stick then, and a phone makes no click of a second finger.
const atOnce=()=>{G.action.held=true;return true}
onPrompt(227.451,()=>{
  if(far()>45||!free())return false
  if(mine){
    if(!mine.wound)return ask('E','Vinnasta käsi',()=>{mine.wound=performance.now();const a=arms.get('me');if(a)a.at=G.elapsed;tick();net.send({hiiu:{o:'wind'}})})&&atOnce()
    return ask('E','Lase lahti  '+R.bar(wound()),()=>{if(mine.sent)return;mine.sent=true;net.send({hiiu:{o:'go',t:Math.round(wound())}})})&&atOnce()
  }
  if(Math.hypot(p.x-R.board.x,p.z-R.board.z)<2.6)return ask('E','Loe tahvlit: Kivivise',read)
  const k=R.heapBy(p.x,p.z);if(!k||flying.some(o=>o.own))return false
  return ask('E','Võta '+k.name.toLowerCase()+' · '+k.hint,()=>{if(G.elapsed-said<.4)return;said=G.elapsed;net.send({hiiu:{o:'take',kind:k.id}})})
})
onFrame(304.11,()=>{if(!mine)return seldom;if(!w.game&&!G.objective)G.goal('kivivise',mine.wound?'Lase kivi lahti enne valget joont':'Jookse valge joone poole ja vinnasta käsi')})
// After the walk has posed everybody (sync.js, 470): the right arm with the stone in it.
onFrame(471.3,()=>{
  if(!arms.size)return seldom
  for(const [id,a] of arms){
    const o=G.actors.get(id),j=o?.body?.userData.joints;if(!j?.arms){if(id!=='me'&&G.elapsed-Math.max(a.at,a.thrown)>8)hold(id,null);continue}
    const arm=j.arms[1];let x
    if(a.thrown){const k=(G.elapsed-a.thrown)/.45;if(k>=1){arms.delete(id);continue}x=(Math.PI/2+(a.deg||30)*Math.PI/180)*(1-k)+.2}
    else if(a.at){if(G.elapsed-a.at>120){hold(id,null);continue}x=Math.PI/2+R.angleAt((id==='me'&&mine?.wound?wound():(G.elapsed-a.at)*1000))*Math.PI/180}
    else x=.5
    arm.rotation.set(x,0,-.06);if(j.forearms?.[1])j.forearms[1].rotation.x=0
    if(a.g){const h=o.rotation.y,f=Math.sin(x)*ARM,c=Math.cos(h),s=Math.sin(h);a.g.position.set(o.position.x+c*.27-s*f,o.position.y+SHOULDER-Math.cos(x)*ARM,o.position.z-s*.27-c*f)}
  }
})
onFrame(493.881,dt=>{
  const d=far();if(d>NEAR){if(here)drop();if(mine)mine=null;best=null;return seldom}
  if(!best&&G.elapsed-asked>6){asked=G.elapsed;net.send({hiiu:{o:'near'}})}
  if(!here){if(town.current(R.line.x,R.line.z+25)?.built)build();return seldom}
  if(mine&&(!R.onField(p.x,p.z)||!free()))put()
  const t=net.now()/1000;for(let i=0;i<here.floats.length;i++)here.floats[i].position.y=sea+.07*Math.sin(t*1.3+i*2)
  if(here.flag.visible){here.flag.position.y=sea+.09*Math.sin(t*1.1);here.flag.rotation.z=.06*Math.sin(t*.9)}
  for(let i=flying.length;i--;)if(fly(flying[i],Math.min(.1,dt))){dispose(flying[i].g);flying.splice(i,1)}
})
track('kivivise',{step:()=>mine?{i:mine.wound?2:1}:null,at:()=>({...R.board,label:'Sääretirbi ots'})})
testApi({kivivise:{rules:R,get best(){return best},get mine(){return mine},get here(){return here},flying,arms,put,read}})
