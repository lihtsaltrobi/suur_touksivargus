import {way} from '../../room-door.js'
import {T,box,cyl,group,sign,batch,figure,dispose,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {kits,TRAINING,gymFields,brawn} from '../../appearance.js'
import {gymRecord,saveGym} from '../../hair.js'
import {headingTo} from '../../facing.js'
import {shown as valueText} from '../../scores-rules.js'
import * as sound from '../../sound.js'
import {machines,start,advance,input,result,fill,share,keys,loadText,LEVELS,STEP} from './train.js'
import {people,talker} from './talk.js'
import {speak} from '../../voice-rules.js'
import {show as onScreen,over as overGame} from '../../screen.js'
// Jõusaal (B863, B1940): a gym on the pavement by the station end of Balti Jaama Turg, Kopli side. A series at a machine
// is set after set, each heavier and faster, until it is racked or fails; the rules are in train.js, the judge and the
// boards on the server (server/gym.mjs).
export const manifest={name:'Jõusaal',at:along(134.5,-263.2),icon:'⊶',color:0x9be22d,peaceful:true}
const READY=1500,FAIL=2600
let w,S,k,tilt,arms2,rec,hud,pads,card,boards,signs,gear,crew,say,bubble,cheers,paper,pending,held,lastBody,greet=0
const now=()=>performance.now(),rubber=0x2b2f36,steel=0x9aa3ad,red=0xd8343a
const near=([x,z],r=1.4)=>Math.hypot(w.p.x-x,w.p.z-z)<r
// A sign by the marker so the gym reads from the street.
export function scenery(t){
  const x=136.5,z=-263.2,g=group(t.g,x,t.height(x,z),z,-.53)
  for(const d of [-1,1])box(g,ink,d*.9,1,0,.08,2,.08)
  sign(g,'JÕUSAAL',0,1.75,.05,2,.5,'#1d2a1a','#b6ff4a')
  t.keep.push([x,z,1.5])
}

function block(g,x,z,width,depth,h,c,y=0){box(g,c,x,y+h/2,z,width,h,depth);w.solids.push(solid(x,z,width,depth,y+h))}
// The room: 16 × 18 m, rubber floor, mirror wall at the back, machines along it.
function room(){
  const g=group(w.root),wall=0xe6e2da
  box(g,rubber,0,-.12,0,16,.24,18)
  block(g,0,-9.25,16.5,.5,4.4,wall);block(g,0,9.25,16.5,.5,4.4,wall)
  for(const d of [-1,1])block(g,d*8.25,0,.5,19,4.4,wall)
  box(g,0xd9dde2,0,4.45,0,17,.2,19)
  for(let z=-7;z<=7;z+=3.5)box(g,white,0,4.3,z,12,.08,.5)
  box(g,0xbcd3dc,0,1.6,-8.97,13,2.2,.04)
  box(g,0x7fbf2a,0,.3,-8.98,16,.12,.03)
  way(w,0,9,Math.PI,{half:.9,high:2.4,leaf:0x2a2f22,bg:'#1d2a1a',fg:'#b6ff4a'})
  // Kükk: a squat rack with the bar across its hooks.
  const [qx,qz]=machines[0].at
  for(const d of [-1,1])for(const e of [-1,1])block(g,qx+d*1,qz-.6+e*.55,.12,.12,2.3,ink)
  for(const z of [qz-1.15,qz-.05])box(g,steel,qx,2.28,z,2.11,.079,.077)
  for(const d of [-1,1]){
    box(g,red,qx+d*.98,1.394,qz-.59,.111,.084,1.159)
    box(g,red,qx+d*.837,1.394,qz-.45,.299,.084,.093)
    box(g,steel,qx+d,.091,qz-.595,.176,.129,1.678)
  }
  box(g,0x3b4048,qx,.02,qz+.1,2.4,.04,2)
  // Rinnalt surumine: a flat bench with uprights at the head end.
  const [bx,bz]=machines[1].at
  block(g,bx,bz+1.1,.4,1.8,.45,0x1f2329)
  for(const d of [-1,1])block(g,bx+d*.55,bz+1.9,.08,.08,1.15,steel)
  // Biitsepsikõverdus: hand weights on a two-tier rack.
  const [cx,cz]=machines[2].at
  // Retain the same collision footprint, but leave the lower shelf visible.
  w.solids.push(solid(cx,cz-1,2.4,.6,.75))
  for(const d of [-1,1]){
    box(g,ink,cx+d*1.173,.391,cz-1,.073,.782,.572)
    box(g,steel,cx+d*1.173,.047,cz-1,.102,.094,.595)
  }
  for(const y of [.35,.65]){
    box(g,ink,cx,y,cz-1,2.391,.057,.558)
    box(g,red,cx,y,cz-.714,2.39,.042,.023)
  }
  for(let i=0;i<5;i++)for(const y of [.5,.8]){
    const r=.09+i*.012,h=group(g,cx-.95+i*.48,y-.122+r,cz-1)
    cyl(h,steel,0,0,0,.035,.32,.035).rotation.z=Math.PI/2
    for(const d of [-1,1])cyl(h,i%2?red:ink,d*.13,0,0,r*2,.08,r*2).rotation.z=Math.PI/2
  }
  // Jooksulint: the belt runs along x, the runner faces the console to the west.
  const [tx,tz]=machines[3].at
  block(g,tx+.2,tz,2,.85,.18,ink)
  box(g,0x14171b,tx+.2,.19,tz,1.8,.02,.6)
  for(const d of [-1,1])box(g,steel,tx-.75,.7,tz+d*.38,.06,1.1,.06)
  const consolePanel=group(g,tx-.78,1.28,tz)
  consolePanel.rotation.z=.38
  box(consolePanel,0x30363e,0,0,0,.12,.32,.75)
  box(consolePanel,0x60cfc8,.066,.049,0,.017,.155,.477)
  for(let i=0;i<6;i++)box(consolePanel,ink,.079,.028,-.16+i*.057,.011,.036+.016*(i%3),.038)
  for(const d of [-1,1]){
    box(consolePanel,d<0?red:0x9be650,.068,-.087,d*.144,.026,.057,.182)
    box(g,ink,tx-.455,1.065,tz+d*.38,.642,.077,.071)
    box(g,steel,tx+.2,.19,tz+d*.348,1.961,.051,.081)
    box(g,red,tx+1.168,.171,tz+d*.344,.154,.086,.129)
  }
  for(let i=0;i<11;i++)box(g,0x363b43,tx-.52+i*.146,.201,tz,.014,.005,.562)
  // Lockers for the gym clothes, by the west wall.
  for(let i=0;i<5;i++){
    block(g,-7.7,1+i*.62,.6,.58,2,[0x3b78c4,0x2e5f9e][i%2])
    box(g,steel,-7.39,1.1,1+i*.62,.02,.05,.15)
    for(let j=0;j<3;j++)box(g,ink,-7.397,1.711+j*.061,1+i*.62,.02,.022,.337)
    box(g,white,-7.391,1.354,1+i*.62,.021,.131,.219)
  }
  box(g,0x8a6a45,-6.6,.22,2.2,.4,.44,2.4)
  batch(g)
  sign(w.root,'JÕUSAAL',0,3.4,-8.9,4,.9,'#1d2a1a','#b6ff4a')
  machines.forEach(({name,at:[x,z]},i)=>{
    const l=sign(w.root,(i+1)+' · '+name,x,2.7,z-1.6,2.6,.42,'#172537','#ffffff')
    if(i===3){l.position.set(x+1.4,2.3,z);l.rotation.y=-Math.PI/2}
  })
  sign(w.root,'RIIDED',-7.9,2.6,2.2,1.6,.42,'#172537','#ffffff').rotation.y=Math.PI/2
}

// ---- What moves: the two bars and the hand weights, which go where the hands of whoever trains there are.
function equipment(){
  const bar=(x,y,z)=>{
    const g=group(w.root,x,y,z),plates=[];cyl(g,steel,0,0,0,.04,1.9,.04).rotation.z=Math.PI/2
    for(let n=0;n<5;n++)plates.push([-1,1].map(d=>{const c=cyl(g,n%2?ink:red,d*(.66+n*.065),0,0,.44-n*.035,.055,.44-n*.035);c.rotation.z=Math.PI/2;return c}))
    return {g,home:[x,y,z],plates}
  }
  const hand=x=>{
    const g=group(w.root,x,.93,-5.6);cyl(g,steel,0,0,0,.035,.32,.035).rotation.z=Math.PI/2
    const ends=[-1,1].map(d=>{const c=cyl(g,red,d*.13,0,0,.24,.09,.24);c.rotation.z=Math.PI/2;return c})
    return {g,home:[x,.93,-5.6],ends}
  }
  const [q,b,c]=machines.map(m=>m.at)
  gear=[[bar(q[0],1.45,q[1]-.45)],[bar(b[0],1.15,b[1]+1.85)],[hand(c[0]-.3),hand(c[0]+.3)],[]]
  gear.used=machines.map(()=>0);gear.forEach((l,i)=>{if(Array.isArray(l))weigh(i,0)})
}
function weigh(i,level){
  for(const o of gear[i]){
    o.plates?.forEach((p,n)=>p.forEach(c=>{c.visible=n<=1+Math.floor(level/2)}))
    if(o.ends){const r=.2+Math.min(.16,level*.02);o.ends.forEach(c=>c.scale.set(r,.09,r))}
  }
}
const at=new T.Vector3(),other=new T.Vector3()
const palm=(j,n,out)=>{j.forearms[n].updateWorldMatrix(true,false);return w.root.worldToLocal(j.forearms[n].localToWorld(out.set(0,-.36,0)))}
function carry(i,j,lean=0){
  gear.used[i]=now()
  if(i>2)return
  palm(j,0,at);palm(j,1,other)
  if(i===2){gear[2][0].g.position.copy(at);gear[2][1].g.position.copy(other);return}
  const {g}=gear[i][0];g.position.lerpVectors(at,other,.5);g.rotation.z=lean
}
function putBack(){
  gear.forEach((l,i)=>{if(!Array.isArray(l)||now()-gear.used[i]<250)return;for(const o of l){o.g.position.set(...o.home);o.g.rotation.z=0}})
}

// ---- The people: Urve the trainer comes to help, Raivo and Kevin have opinions.
const posts=[[-6,3.4],[-1.7,-7],[1.7,-7.1]]
// Where Urve stands to help at each machine.
const spots=[[-2.9,-4.1],[0,-1.75],[6.1,-3.7],[5,.8]]
function staff(){
  crew=people.map(({look,profile},n)=>{
    const g=group(w.root,posts[n][0],0,posts[n][1]),actor=figure(g,look,profile)
    return {g,actor,j:actor.userData.joints,step:0}
  })
}
function utter(kind,seconds=4){
  const {who,text}=say(kind);if(bubble)dispose(bubble.o)
  speak(text,crew[who].g) // B2308: from where they stand; the plate below has the middle of the room
  const wide=Math.min(4.2,.1*text.length+.5),o=sign(w.root,text,0,2.3,0,wide,.34,'#ffffff','#1d2a1a',true)
  o.onBeforeRender=(r,s,camera)=>{const f=Math.min(1,Math.max(.15,camera.position.distanceTo(o.position)/9));o.scale.set(wide*f,.34*f,1)}
  bubble={o,who,until:now()+seconds*1000};return text
}
function crowd(dt){
  if(greet&&now()>greet){greet=0;utter('hello')}
  const t=now()/1000,cheering=now()<cheers,helping=S?.phase==='fail'
  crew.forEach((c,n)=>{
    const goal=n===0&&S?spots[S.i]:posts[n],x=goal[0]-c.g.position.x,z=goal[1]-c.g.position.z,far=Math.hypot(x,z),walk=far>.05
    const to=S?{x:machines[S.i].at[0],z:machines[S.i].at[1]+(S.i===1&&n===0?.6:0)}:w.p
    if(walk){const q=Math.min(1,(helping?6:2.6)*dt/far);c.g.rotation.y=headingTo(c.g.position,{x:goal[0],z:goal[1]});c.g.position.x+=x*q;c.g.position.z+=z*q;c.step+=dt}
    else c.g.rotation.y=headingTo(c.g.position,to)
    c.actor.userData.animate(walk?c.step:t+n*2,walk)
    if(walk)return
    const {arms,forearms}=c.j,up=cheering?2.5+.35*Math.sin(t*11+n):0
    c.g.position.y=cheering?Math.abs(Math.sin(t*8+n))*.12:0
    arms.forEach((a,s)=>{a.rotation.x=up||(n===0&&helping?1.35:n===2?.55:.1+.04*Math.sin(t*1.3+s));a.rotation.z=cheering?(s?.25:-.25):0})
    forearms.forEach((f,s)=>{f.rotation.x=cheering?.2:n===0&&helping?.35:n===2?1.5:n===1&&s?1.4+.1*Math.sin(t*2):.25})
  })
  if(bubble){const c=crew[bubble.who].g.position;bubble.o.position.set(c.x*.97,2.25,c.z+.1);if(now()>bubble.until){dispose(bubble.o);bubble=null}}
  if(paper){
    paper.bits.forEach(b=>{b.position.y-=b.userData.v*dt;b.rotation.x+=dt*5;b.rotation.y+=dt*3})
    if(now()>paper.until){dispose(paper.g);paper=null}
  }
}
function celebrate(i,big){
  cheers=now()+(big?5500:4000);utter('record',5);sound.ping();setTimeout(()=>sound.ping(),170);if(big)setTimeout(()=>sound.ping(),340)
  if(paper)dispose(paper.g)
  const g=group(w.root,machines[i].at[0],0,machines[i].at[1]),bits=[]
  for(let n=0;n<(big?46:24);n++){const b=box(g,[0xb6ff4a,0xffca28,0x5cf5ff,0xff5fa2][n%4],Math.sin(n*7.3)*1.7,2.6+(n%9)*.28,Math.cos(n*3.1)*1.7,.07,.01,.05);b.userData.v=.75+(n%5)*.12;bits.push(b)}
  paper={g,bits,until:now()+5000}
}
// The records by each machine: the best of all and one's own.
function records(){
  for(const o of signs)dispose(o)
  signs=[]
  machines.forEach((m,i)=>{
    const b=boards?.[i],[x,z]=m.at,wall=i===3
    const rows=[['REKORD','#b6ff4a','#1d2a1a',.24],[b?.top?valueText(m.game,b.top.value).split(' · ')[0]+' · '+b.top.name:'veel tegemata','#ffffff','#1d2a1a',.24],
      ['Sinu parim · '+(b?.mine?valueText(m.game,b.mine).split(' · ')[0]:'–'),'#172537','#d6e4f5',.2]]
    let y=wall?2.35:1.75
    for(const [text,fg,bg,h] of rows){
      const o=wall?sign(w.root,text,7.94,y,z-1.9,1.7,h,bg,fg):sign(w.root,text,x+1.85,y,z-1.3,1.5,h,bg,fg)
      if(wall)o.rotation.y=-Math.PI/2
      signs.push(o);y-=h+.03
    }
  })
}

// ---- The panel: the machine, the load, how far the set is, and the picture of what to do.
function panel(){
  const d=document.createElement('div')
  d.id='gym';d.lang='et';d.hidden=true
  d.innerHTML='<b></b><span class="kg"></span><div class="far"><i></i></div><canvas width="640" height="116"></canvas><p></p>'
  onScreen(d,'panel');return d
}
// The big buttons of a phone. They press the same keys as the keyboard.
function touchPads(){
  const d=document.createElement('div');d.id='gymPads';d.lang='et';d.hidden=true
  d.innerHTML='<button data-key="KeyA">A<small>vasak</small></button><button data-key="KeyD">D<small>parem</small></button><button data-key="KeyF"></button>'
  const send=(b,type)=>document.body.dispatchEvent(new KeyboardEvent(type,{code:b.dataset.key,key:'',bubbles:true}))
  for(const b of d.children){
    const up=()=>{if(b.classList.contains('on')){b.classList.remove('on');send(b,'keyup')}}
    b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{};b.classList.add('on');send(b,'keydown')})
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('contextmenu',e=>e.preventDefault())
  }
  overGame(d);return d
}
const words={good:'Hea!',short:'Liiga vara',drop:'Liiga kaua, kukkus!',late:'Hiljaks jäi',miss:'Rütmist väljas',hand:'Vale käsi'}
function picture(c){
  const {width:W,height:H}=c.canvas,{s}=S,q=s.plan,fresh=s.at&&s.n-s.at<25
  c.clearRect(0,0,W,H);c.fillStyle='#2b3b52';c.beginPath();c.roundRect(0,14,W,H-28,14);c.fill()
  c.textAlign='center';c.textBaseline='middle';c.font='900 40px DM,system-ui,sans-serif'
  if(s.kind==='lift'){
    c.fillStyle='#3c9a2b';c.fillRect(q.low*W*.94,14,(1-q.low)*W*.94,H-28);c.fillStyle='#d8343a';c.fillRect(W*.94,14,W*.06,H-28)
    c.fillStyle=s.hold!=null&&fill(s)>=q.low?'#ffffff':'#b6ff4a';c.fillRect(0,34,fill(s)*W*.94,H-68)
  }else if(s.kind==='balance'){
    const mid=W/2,r=W/2-20;c.fillStyle='#3c9a2b';c.fillRect(mid-q.zone*r,14,2*q.zone*r,H-28)
    c.fillStyle='#d8343a';c.fillRect(0,14,24,H-28);c.fillRect(W-24,14,24,H-28)
    c.save();c.translate(mid+s.x*r,H/2);c.rotate(s.x*.5);c.fillStyle='#ffffff';c.fillRect(-62,-5,124,10);c.fillStyle=Math.abs(s.x)<q.zone?'#b6ff4a':'#ffca28'
    for(const d of [-1,1])c.fillRect(d*56-9,-30,18,60);c.restore()
  }else{
    // What is due comes from the right to the line on the left.
    const line=120,speed=s.kind==='beat'?3.4:3.1,wide=q.window*speed
    c.fillStyle='#3c9a2b';c.fillRect(line-wide,14,2*wide,H-28);c.fillStyle='#ffffff';c.fillRect(line-2,8,4,H-16)
    for(let n=s.p;n<q.notes.length;n++){
      const o=q.notes[n],x=line+(o.t-s.n)*speed;if(x>W+40)break
      c.fillStyle=o.side===1?'#5cf5ff':o.side===2?'#ffca28':'#b6ff4a';c.beginPath();c.arc(x,H/2,30,0,7);c.fill()
      c.fillStyle='#172233';c.fillText(o.side===1?'A':o.side===2?'D':'F',x,H/2+3)
    }
  }
  if(fresh&&s.last){c.fillStyle=s.last==='good'?'#b6ff4a':'#ff8f9b';c.font='900 34px DM,system-ui,sans-serif';c.textAlign='right';c.fillText(words[s.last]||'',W-34,H/2+2)}
}
function draw(){
  const on=!!S&&S.phase!=='ask'||card&&now()<card.until;hud.hidden=!on
  const touch=document.body.classList.contains('touch'),kind=S&&machines[S.i].kind,two=kind==='balance'||kind==='hands',lift=S?.phase==='ready'||S?.phase==='set',pick=S?.phase==='choice'
  document.body.classList.toggle('gym-on',!!S);pads.hidden=!(touch&&(lift||pick))
  if(!pads.hidden){
    const [a,d,f]=pads.children;a.hidden=d.hidden=!(lift&&two);f.hidden=lift&&two
    const text=pick?'Veel üks':kind==='lift'?'Hoia':'Samm';if(f.textContent!==text)f.textContent=text
  }
  if(!on)return
  const [name,kg,far,canvas,p]=hud.children
  let title,right='',text='',part=1
  canvas.hidden=!lift
  if(!S){title=card.title;right=card.right;text=card.text}
  else{
    const m=machines[S.i];title=m.name;right=loadText(S.i,S.level)
    if(lift){
      part=S.phase==='ready'?0:share(S.s)
      text=S.phase==='ready'?'Valmis… '+Math.max(1,Math.ceil((S.t0-now())/500)):m.how+(S.s.kind==='balance'?'':' · '+S.s.good+' ✓ '+S.s.bad+' ✗')
      picture(canvas.getContext('2d'))
    }else if(S.phase==='fail'){right='Ebaõnnestus';text=S.why}
    else{title=m.name+' · puhas sari!';text='Täpsus '+S.accuracy+' %'+(pick?S.level+1<LEVELS?touch?' · kollane nupp: kirja · Veel üks: '+loadText(S.i,S.level+1)+', kiirem':' · E: '+right+' kirja · F: veel üks, '+loadText(S.i,S.level+1)+' ja kiirem':'':' …')}
  }
  if(!touch&&w.plain)text=w.plain(text) // B2140: the controller's own marks
  if(name.textContent!==title)name.textContent=title
  if(kg.textContent!==right)kg.textContent=right
  if(p.textContent!==text)p.textContent=text
  far.firstChild.style.width=part*100+'%'
}

function dress(kit){
  // A new profile object, so the engine and the other players rebuild the character.
  const {gym,kit:_,...rest}=w.p.profile||{}
  w.p.profile={...rest,...gymFields({gym:rec.n,kit})}
  w.net.update?.()
}
// ---- A series. phase: ask (the server's word is awaited), ready, set, wait (the judge), choice, fail.
const send=o=>w.net.send({gym:o})
const busy=i=>w.others.find(q=>w.state['gym:'+q.id]===i+1)
function begin(i){
  const o=busy(i);if(o)return w.toast(machines[i].name+' on kinni · '+(o.name||'keegi')+' teeb sarja')
  const [x,z]=machines[i].at
  w.warp(x,z,machines[i].a);held.clear()
  S={i,level:0,phase:'ask',at:now(),judge:true,trained:false};k=0;tilt=0;card=null;arms2=[0,0]
  send({begin:i})
}
function set(q){
  Object.assign(S,{id:q.id,level:q.level,s:start(q.i,q.level,q.seed),phase:'ready',at:now(),t0:now()+READY});weigh(S.i,S.level);held.clear();k=0;tilt=0
}
// Without a judge (no connection, an older server) one still trains, but nothing goes on the boards.
function alone(level){
  if(S.judge){S.judge=false;w.toast('Kohtunikku pole · trenn läheb kirja, rekord mitte')}
  set({id:0,i:S.i,level,seed:Math.floor(Math.random()*0x7fffffff)})
}
function finished(){
  const r=result(S.s);S.accuracy=r.accuracy
  if(S.judge)send({done:S.id,ev:S.s.ev})
  if(!r.pass)return fail(r)
  // One training a series, as one workout was: the body grows as before (appearance.js brawn).
  if(!S.trained){S.trained=true;rec.n++;saveGym(w.p.name,rec);dress(rec.kit)}
  S.phase=S.judge?'wait':'choice';S.at=now();sound.beep();utter('pass')
}
function fail(r){
  S.phase='fail';S.at=now();S.x=S.s.x;sound.thud(5);sound.clang()
  S.why=(r.fell?'Kang läks viltu':'Täpsus '+r.accuracy+' %, vaja 50 %')+' · '+utter('fail',5)
}
function rack(){
  if(S.judge){send({rack:S.id});S.phase='wait';S.at=now()}
  else over('Treening kirjas',loadText(S.i,S.level),'Täpsus '+S.accuracy+' % · treeninguid kokku '+rec.n)
}
function more(){
  if(S.level+1>=LEVELS)return
  if(S.judge){send({more:S.id});S.phase='wait';S.at=now()}else alone(S.level+1)
}
function over(title,right,text){card={title,right,text,until:now()+6500};S=null;k=0}
const muscle=()=>'treeninguid '+rec.n+' · jõudu +'+Math.round((brawn(rec.n)-1)*100)+' %'
function quit(){
  // The button may still say so for a moment after the last lift: a clean set is not thrown away by it.
  if(S?.phase==='choice')return rack()
  if(S?.phase!=='ready'&&S?.phase!=='set')return
  send({leave:true});const m=machines[S.i].name;utter('quit');over(m+' · pooleli','','Pooleli jäänud sarja kirja ei panda')
}
function told(m){
  if(!w)return
  if(m.boards){boards=m.boards;records()}
  if(m.cheer&&machines[m.cheer.i]){const c=m.cheer;w.toast((c.first?'🏆 '+c.name+' tegi saali rekordi: ':c.name+' tegi oma rekordi: ')+machines[c.i].name+' '+valueText(machines[c.i].game,c.value).split(' · ')[0]);celebrate(c.i,c.first)}
  if(!S?.judge)return
  if(m.busy){const i=S.i;S=null;return w.toast(machines[i].name+' on kinni · '+m.busy+' teeb sarja')}
  if(m.set&&m.set.i===S.i&&(S.phase==='ask'||S.phase==='wait'))set(m.set)
  if(m.judged&&m.judged.id===S.id){
    if(m.judged.no)over(machines[S.i].name,'','Kohtunik ei näinud seda sarja · proovi uuesti')
    else if(m.judged.pass&&S.phase==='wait'){S.phase='choice';S.at=now()}
  }
  if(m.racked){
    const r=m.racked,name=machines[r.i].name,kg=loadText(r.i,r.level)
    over(name+(r.first?' · SAALI REKORD!':r.record?' · uus rekord!':' · kirjas'),kg,'Täpsus '+r.accuracy+' % · '+(r.record&&r.before!=null?'enne '+valueText(machines[r.i].game,r.before)+' · ':'')+muscle())
    if(r.record)celebrate(r.i,r.first);else utter('rack')
  }
}
export function enter(world){
  w=world;S=null;card=null;k=0;tilt=0;arms2=[0,0];pending=false;held=new Set();boards=null;signs=[];cheers=0;paper=bubble=null;say=talker();rec=gymRecord(w.p.name)
  w.warp(0,7,0)
  room();equipment();staff();records();hud=panel();pads=touchPads()
  w.net.onGym=told;send({look:true});greet=now()+500 // B2308: by then the camera has come in too, or they are out of earshot
  if(rec.kit)dress(rec.kit)
}
const codes={KeyF:'f',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d'}
function hand(c,down){
  const key=codes[c];if(!key||!S)return
  const id=keys[key+(down?'Down':'Up')]
  if(S.phase!=='set'){if(!down)held.delete(c);return}
  if(down===held.has(c))return
  down?held.add(c):held.delete(c)
  advance(S.s,Math.floor((now()-S.t0)/STEP))
  const n=S.s.good+S.s.bad,why=input(S.s,id)
  if(S.s.good+S.s.bad!==n){why==='good'?sound.blip():sound.thud(1);if(why==='good'){if(key==='a')arms2[0]=1;if(key==='d')arms2[1]=1}}
}
export function key(c){
  // Whoever still taps the last steps does not choose with them.
  if(c==='KeyF'&&S?.phase==='choice'){if(now()-S.at>900)more();return}
  if(c==='KeyE'&&S?.phase==='choice')return rack() // before the prompt is up
  hand(c,true)
  const n=/^Digit[1-4]$/.test(c)&&+c[5]
  if(n&&!S)begin(n-1)
  if(c==='KeyT'){rec.keep=!rec.keep;saveGym(w.p.name,rec);w.toast(rec.keep?'Trenniriided jäävad ka linnas selga':'Linnas oma riided')}
}
export function release(c){hand(c,false)}

// The engine poses each character after its walk cycle: the lift follows the set for the player, and a steady rhythm for
// the others in the room; the bar goes where the hands are.
const mix=(a,b,f)=>a+(b-a)*f
export function pose(body,id,q,t){
  const j=body.userData.joints,mine=id===w.net.id
  const i=mine?(S?S.i:-1):(w.state['gym:'+id]||0)-1,m=machines[i]
  body.position.y=0;body.position.z=0;body.rotation.x=0
  if(mine)lastBody=body
  if(!m)return
  const {legs,shins,arms,forearms}=j,failing=mine&&S.phase==='fail',f=failing?Math.min(1,(now()-S.at)/FAIL):0
  // Down under the weight first, then up again with Urve's help.
  const lift=mine?failing?f<.25?mix(k,m.id==='squat'?1:0,f*4):f<.6?(m.id==='squat'?1:0):mix(m.id==='squat'?1:0,m.id==='squat'?0:1,(f-.6)/.4):k:.5-.5*Math.cos(t*3.2)
  const lean=mine?failing?S.x*mix(1,0,Math.max(0,(f-.5)*2)):tilt:0
  if(m.id==='squat'){
    body.position.y=-.4*lift;j.body.rotation.x=-.2*lift;j.body.rotation.z=-lean*.22
    legs.forEach((l,n)=>{l.rotation.x=1.2*lift;shins[n].rotation.x=-2*lift})
    arms.forEach((a,n)=>{a.rotation.x=.75;a.rotation.z=n?.2:-.2;forearms[n].rotation.x=2.15})
    carry(0,j,-lean*.5)
  }else if(m.id==='bench'){
    // Lying face up along the bench, the head at the uprights.
    body.rotation.x=Math.PI/2;body.position.y=.62
    legs.forEach(l=>l.rotation.x=0);shins.forEach(l=>l.rotation.x=-.9)
    arms.forEach((a,n)=>{a.rotation.x=.75+.82*lift;a.rotation.z=n?.12:-.12;forearms[n].rotation.x=1.55*(1-lift)})
    carry(1,j)
  }else if(m.id==='curl'){
    arms.forEach((a,n)=>{const up=failing?0:mine?arms2[n]:.5-.5*Math.cos(t*3.2+n*Math.PI);a.rotation.x=.12+(failing?.5*Math.sin(f*Math.PI):0);a.rotation.z=n?.1:-.1;forearms[n].rotation.x=.25+1.9*up})
    carry(2,j)
    if(failing)gear[2].forEach((o,n)=>{const d=Math.min(1,f*4);o.g.position.y=Math.max(.13,o.g.position.y*(1-d*d));o.g.position.x+=(n?.75:-.15)*d;o.g.position.z+=(n?.25:.75)*d})
  }else{
    const pace=mine?6+S.level*1.1+(S.phase==='set'?2:0):9,p=t*pace
    if(failing){const d=Math.min(1,f*3);body.rotation.x=-1.4*d*(f>.75?(1-f)*4:1);body.position.z=1.3*d;body.position.y=.12*d;arms.forEach(a=>{a.rotation.x=2.4*d});return}
    if(mine&&S.phase!=='set'&&S.phase!=='ready')return
    body.position.y=.18+.04*Math.abs(Math.cos(p))
    legs.forEach((l,n)=>{l.rotation.x=.7*Math.sin(p+n*Math.PI)+.1;shins[n].rotation.x=-1.1*Math.max(0,Math.cos(p+n*Math.PI))})
    arms.forEach((a,n)=>{a.rotation.x=-.6*Math.sin(p+n*Math.PI);forearms[n].rotation.x=1.3})
  }
}
// Each machine from its own side, near enough to see the bar and the face; further off on a tall screen.
const views=[{from:[1.5,2.35,4.1],to:[.15,1.3,-.3]},{from:[2.9,2.1,3.1],to:[0,.95,.9]},{from:[-2.3,1.95,-2.1],to:[.1,1.2,0]},{from:[-2.7,1.95,2.7],to:[.2,1.3,-.1]}]
export function view(camera){
  if(!S)return false
  const {from,to}=views[S.i],[x,z]=machines[S.i].at,far=camera.aspect<1?1.3:1
  camera.position.set(Math.max(-7.7,Math.min(7.7,x+from[0]*far)),Math.min(4,from[1]*far),Math.max(-8.6,z+from[2]*far));camera.lookAt(x+to[0],to[1],z+to[2])
  return true
}
export function tick(dt=.016){
  const t=now()
  if(S){
    const [x,z]=machines[S.i].at,m=machines[S.i]
    Object.assign(w.p,{x,z,a:m.a,moving:false})
    // A key whose release never came (the window lost the focus).
    for(const c of [...held])if(!w.keys.has(c))hand(c,false)
    if(S.phase==='ask'&&t-S.at>1500)alone(0)
    else if(S.phase==='ready'&&t>=S.t0){S.phase='set';sound.beep()}
    else if(S.phase==='set'){
      advance(S.s,Math.floor((t-S.t0)/STEP))
      const s=S.s
      if(m.kind==='lift')k=s.hold!=null?Math.min(1,fill(s)):Math.max(0,k-dt*4)
      else if(m.kind==='balance'){k=.5-.5*Math.cos(s.n/100*2.6*(1+.05*S.level));tilt=s.x}
      if(s.over)finished()
    }else if(S.phase==='wait'){k=Math.max(0,k-dt*2);tilt*=.9;if(t-S.at>4000){S.judge=false;S.phase='choice';S.at=t;w.toast('Kohtunik ei vasta · rekordit kirja ei saa')}}
    else if(S.phase==='choice'){k=Math.max(0,k-dt*2);tilt*=.9;if(t-S.at>15000)rack()}
    else if(S.phase==='fail'&&t-S.at>FAIL)over(m.name+' · ebaõnnestus','',S.why+(S.trained?' · trenn läks kirja':''))
    if(S)arms2=arms2.map(a=>Math.max(0,a-dt*3))
    if(S?.phase==='choice')w.prompt('E',loadText(S.i,S.level)+' kirja',rack)
    else if(S&&(S.phase==='ready'||S.phase==='set'))w.prompt('E','Lõpeta sari',quit)
  }else{
    const i=machines.findIndex(e=>near(e.at))
    if(i>=0)w.prompt('E',(busy(i)?'Kinni · ':'Alusta · ')+machines[i].name,()=>begin(i))
    else if(near([-6.6,2.2],1.8)){
      const next=(rec.kit+1)%TRAINING
      w.prompt('E','Riided · '+kits[next][0],()=>{rec.kit=next;saveGym(w.p.name,rec);dress(next)})
    }
  }
  // Others see which machine is busy through the room state.
  const at='gym:'+w.net.id,want=S?S.i+1:0
  if(!pending&&(w.state[at]||0)!==want){pending=true;w.change({[at]:want},()=>{pending=false},()=>{pending=false})}
  putBack();crowd(Math.min(.1,dt||.016));draw()
  return S?(S.phase==='choice'?'Tee veel üks või pane kirja · ':'Tee sari lõpuni · ')+machines[S.i].name+' · '+loadText(S.i,S.level)+(S.phase==='choice'?' · E kirja või F veel üks':' · E lõpeta')
    :'Treeninguid '+rec.n+' · masinal E alusta või 1–4 · kapist E riided · T riided linnas: '+(rec.keep?'jah':'ei')+' · uks viib välja · X lahku'
}
// For the browser check (dev/gym-check.mjs).
export const series=()=>S
export function exit(){
  if(w){
    // A clean set that waited for the choice is racked by the server.
    send({leave:true});if(w.net.onGym===told)w.net.onGym=null
    if(!rec.keep&&w.p.profile?.kit)dress(0)
    if(S||w.state['gym:'+w.net.id])w.change({['gym:'+w.net.id]:0})
  }
  if(lastBody)lastBody.position.z=0
  document.body.classList.remove('gym-on');hud?.remove();pads?.remove()
  w=S=hud=pads=card=lastBody=bubble=paper=null
}
