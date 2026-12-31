// B2213: what goes on in the bar (index.js is the room). One sees one's own; whoever has none, or has asked for another at the board by the door,
// sees that one ({baar:{front}}). The curtains, the stage, the taps, the light and the staff follow from the server's state (bar.js), the guests
// from the clock (room-rules.js), who performs from the plan, and the music from the clock and the owner's sound desk. E: at the counter something
// to drink; the owner opens the evening at the microphone, turns the sound up or down at the desk, and settles what has gone wrong.
import {fit} from '../../goal-rules.js'
import {T,box,cyl,orb,lit,group,batch,dispose} from '../../art.js'
import {LAMP} from '../../lit-rules.js'
import {stepNpc} from '../../npc-motion.js'
import {headingOf,headingTo} from '../../facing.js'
import {looks as food,serve} from '../../food-art.js'
import {place} from '../../furniture-model.js'
import {sway,hinge} from '../../hinge.js'
import {stageBus} from '../../stage-audio.js'
import {songs,songAt} from '../../bar-music.js'
import * as rules from '../../bar-rules.js'
import {surprises,chanceLooks,said,stage as stageLines,boards,intros,louds} from '../../bar-lines.js'
import {hourOf} from '../../business-staff.js'
import {dayOf} from '../../firm-rules.js'
import {crowd,talks,swing,seated,near as step} from '../../venue-people.js'
import {picture,letters} from '../../business-hall.js'
import {firm,live,send,show,load,changed} from '../../bar.js'
import {drawSign,colourOf} from '../../crew-art.js'
import {dance} from '../bar/party.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import {G,ui,net,touch,testApi} from '../../game.js'
import {fill,manifest} from './index.js'
import {chair,table,plum,brass,dark,wood} from './room.js'
import {hall,tables,placesOf,staffAt,stageAt,turnOf,cycle,guestOf,stateAt} from './room-rules.js'

const {R,drinks,nights,artists,eveOf,plays,isOpen,inTrouble,dayNumber,inside,todo,room}=rules
let w=null,b=null,next=0,asked=0,line='',things=null,thingsKey='',screen=null,screenKey='',blocks=[],act='',eve=null,open=false,odd='',high=.3
const parked={x:0,z:hall.Z+6},folk=crowd(parked),{pool,seen,want}=folk,bus=stageBus('nurk',.5)
const talk_=talks(firm,folk,{rules,goods:drinks,said,surprises,food:'nurk',words:{shut:'Baar on praegu kinni',none:'Kraanid on tühjad',list:'Baarid',own:'Tahan oma baari'}}),{own,others}=talk_

function look(){
  b=firm.front||live();const now=net.now(),ms=performance.now()
  if(firm.front&&ms>asked){asked=ms+12000;load(true)} // another's bar: what goes wrong or changes there is seen too
  open=!!b&&isOpen(b,now);eve=b&&eveOf(b,dayNumber(dayOf(now)));odd=b&&inTrouble(b,now)?.id||''
  act=open&&odd!=='kapp'&&odd!=='kork'?plays(b,now):'';furnish();people(now)
  line=!b?'Osta see baar endale, omanikku ei ole':own()?fit('Juhi oma baari · ',todo(b,now).text):open?fit('Telli baarist või tantsi · ',nights[eve.night].name.toLowerCase()+(act?', laval '+artists[act].name:'')):'Tule tagasi kell '+R.open+', siis on avatud'
}
// What the owner has bought and what the evening asks for: tables or a free floor, curtains, the stage, the taps, the walls.
function furnish(){
  const kit=b?.kit||[],more=b?.more||0,free=open&&eve.night==='tants',k=[more,free,kit.join()].join('|');if(k===thingsKey)return
  thingsKey=k;if(things)dispose(things);things=group(w.root)
  for(let i=w.solids.length-1;i>=0;i--)if(blocks.includes(w.solids[i]))w.solids.splice(i,1)
  const from=w.solids.length,g=things,{stage,alcove,counter:c}=hall
  const seats=placesOf(free?'tants':'jutt',more);for(const s of seats)if(s.kind==='seat')chair(g,s)
  for(const [x,z] of [...tables.always,...free?[]:tables.calm,...alcove.z.slice(0,more).map(z=>[alcove.x,z])]){table(g,{x,z});w.wall(x,z,.6,.6,.75,null)}
  alcove.z.forEach((z,i)=>{const shut=i>=more,n=9,wide=alcove.d-.3;for(let j=0;j<n;j++){const u=shut?(j+.5)*wide/n:(j<n/2?j*.09+.05:wide-(n-j)*.09+.04);box(g,j%2?plum:0x561d34,hall.X+.02+(j%2)*.05,1.25,z-wide/2+u,.09,2.46,shut?wide/n+.01:.1)}if(shut)w.wall(hall.X+.1,z,.3,wide,2.4,null)})
  const big=kit.includes('lava'),W=stage.w+(big?.6:0);high=big?.46:stage.h
  box(g,dark,stage.x,high/2-.02,stage.z,W,high,stage.d);for(let i=0;i<7;i++)box(g,i%2?0x7a4a2a:0x6b3f26,stage.x-W/2+(i+.5)*W/7,high,stage.z,W/7-.01,.03,stage.d);box(g,brass,stage.x,high,stage.z+stage.d/2,W,.05,.05);w.wall(stage.x,stage.z,W,stage.d,high,null)
  if(big)for(let i=0;i<9;i++)lit(g,0xffd98f,LAMP,stage.x-W/2+.35+i*(W-.7)/8,high-.16,stage.z+stage.d/2+.02,.09,.09,.05)
  cyl(g,0x8a8f99,hall.mic.x,high+.65,hall.mic.z,.03,1.3,.03);cyl(g,dark,hall.mic.x,high+.03,hall.mic.z,.36,.04,.36);orb(g,0x2b2e35,hall.mic.x,high+1.36,hall.mic.z,.09,.12,.09)
  // The taps: two on a post, or a whole bridge of six.
  const taps=kit.includes('kraanid')?6:2,z0=-1.1;for(const s of [-1,1])cyl(g,brass,c.x,c.h+.16,z0+s*(taps*.09),.07,.32,.07);cyl(g,brass,c.x,c.h+.34,z0,.09,taps*.2+.12,.09).rotation.x=Math.PI/2
  for(let i=0;i<taps;i++){const z=z0+(i-(taps-1)/2)*.2;cyl(g,0xd8dde0,c.x-.09,c.h+.26,z,.035,.13,.035);cyl(g,[plum,0x1f4a3c,0xf2c14e][i%3],c.x-.02,c.h+.46,z,.05,.17,.05)}
  if(kit.includes('isol')){for(let i=0;i<10;i++)for(let j=0;j<2;j++){const x=-7.2+i*.92;if(x<-1.4||x>6.8)box(g,(i+j)%2?0x5a2a3c:0x4a2434,x,1.75+j*.86,-hall.Z+.1,.88,.82,.14)}for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?0x5a2a3c:0x4a2434,hall.X-.08,1.75+j*.86,4.2+i*.48,.14,.82,.47);for(let i=0;i<5;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?0x5a2a3c:0x4a2434,-hall.X+.08,1.75+j*.86,3+i*.62,.14,.82,.6);for(const s of [-1,1])for(let i=0;i<3;i++)box(g,i%2?plum:0x561d34,s*(1.02+i*.12),1.25,hall.Z-.12-(i%2)*.05,.12,2.5,.08)}
  if(kit.includes('corner')){place(g,'sofa',{x:-4.4,z:-5.45,colours:{leg:dark,frame:0x1f4a3c,seam:0x14332a,soft:0x2f6b56,pillow:0xf2c14e}});cyl(g,wood,-3.1,.24,-5.3,.42,.48,.42);place(g,'mug',{x:-3.1,y:.5,z:-5.3});w.wall(-4.4,-5.45,1.9,.85,.8,null)}
  blocks=w.solids.slice(from);batch(g)
}
// The sign over the stage: whose bar it is and what goes on; for a quiz the questions, for a poet the lines.
function write(t){
  const l=act&&boards[act],i=Math.floor(t/18),q=l&&l[i%l.length],k=!b?'none':[b.name,b.colour,b.sign,open,eve.night,eve.act,act,odd,l?i+'.'+(t%18>9):''].join('|');if(k===screenKey)return
  screenKey=k;const {c,map,W,H}=screen;c.fillStyle='#120d18';c.fillRect(0,0,W,H);c.strokeStyle='#c99a4b';c.lineWidth=10;c.strokeRect(5,5,W-10,H-10)
  if(!b){letters(c,'BAAR VAIKNE NURK',W/2,H*.36,W*.84,72,'#f6e7c6','center');letters(c,'Siin võiks olla sinu nimi ja sinu õhtu',W/2,H*.74,W*.8,40,'#f2c14e','center')}
  else{
    drawSign(c,b.sign,b.colour,56,46,28);letters(c,b.name,98,46,W-150,44,'#f6e7c6');c.fillStyle=colourOf(b.colour);c.fillRect(28,78,W-56,4)
    const [big,small]=q?[q[0],t%18>9?q[1]:'…']:odd==='kork'?['Kork lendas','Istuge rahulikult. Tool on seal, kus ta oli.']:odd==='kapp'?['Kohe algab!','Esineja otsib kapist välja teed.']:open?act?[artists[act].name,artists[act].what]:[nights[eve.night].name,eve.act&&hourOf(net.now())<R.show[0]?'kell '+R.show[0]+' · '+artists[eve.act].name:'plaadid mängivad']:['Avame kell '+R.open,'täna: '+nights[eve.night].name.toLowerCase()+(eve.act?' · '+artists[eve.act].name:'')]
    letters(c,big,W/2,126,W-70,58,'#ffd98f','center');letters(c,small,W/2,184,W-70,38,'#ffffff','center')
  }
  map.needsUpdate=true
}

// ---- Who is there besides the guests: the staff, whoever performs, whoever something has gone wrong for.
function people(now){
  want.clear();if(!b)return folk.prune()
  const n=b.people.length;folk.firm(b,own(),firm,now,{staffAt:i=>staffAt(i,n,open&&b.door==='viis'),guestAt:hall.guest,looks:chanceLooks})
  if(!own()&&odd)want.set('c'+odd,{n:0,how:'guest',at:hall.guest,name:surprises[odd].who,profile:chanceLooks[odd],colour:null})
  if(act)artists[act].cast.forEach(([what,profile],i,l)=>want.set('p'+act+i,{n:i,how:'act',what,at:stageAt(i,l.length,high),name:artists[act].name,profile,colour:null}))
  folk.prune()
}
// What the performers hold, and what somebody has brought along.
function dress(c){
  const j=c.o.userData.joints
  if(c.how==='act'){
    if(c.what==='kitarr'){const g=group(j.body,0,1.05,-.22,0);box(g,0x9a5a2a,.05,0,0,.42,.5,.12);cyl(g,dark,.05,.02,-.07,.12,.02,.12).rotation.x=Math.PI/2;box(g,0x5a3416,-.35,.18,0,.55,.06,.05).rotation.z=.35;batch(g)}
    if(c.what==='lõõts'){c.bag=group(j.body,0,1.12,-.34);c.folds=box(c.bag,0x2a1a1e,0,0,0,.4,.42,.22);for(const d of [-1,1])box(c.bag,0xb1263f,d*.24,0,0,.14,.48,.28);box(c.bag,0xffffff,-.32,0,-.02,.05,.42,.18)}
    if(c.what==='trumm'){const g=group(c.o,0,0,-.75),d=cyl(g,0xb1263f,0,.42,0,.7,.4,.7);d.rotation.x=Math.PI/2;cyl(g,0xfff1c9,0,.42,-.21,.62,.02,.62).rotation.x=Math.PI/2;for(const s of [-1,1]){cyl(g,0xefe8da,s*.5,.74,.1,.42,.2,.42);cyl(g,brass,s*.78,1.15,0,.5,.02,.5);cyl(g,0x9aa3ad,s*.78,.58,0,.035,1.15,.035)}batch(g)}
    if(c.what==='pult'){const g=group(c.o,0,0,-.62);box(g,0xe9eef0,0,.5,0,1.5,1,.55);box(g,0x9fd3e0,0,.62,-.29,1.2,.5,.02);for(const s of [-1,1]){cyl(g,dark,s*.42,1.02,0,.44,.03,.44);cyl(g,0x4fa8ff,s*.42,1.04,0,.15,.03,.15)}box(g,0x8a8f99,0,1.02,0,.3,.04,.4);batch(g);for(const f of j.forearms)orb(f,0x3f7fc4,0,-.42,0,.17,.2,.17)}
    if(c.what==='kaardid'||c.what==='raamat'){const g=group(j.forearms[0],0,-.42,-.06);box(g,c.what==='raamat'?0x7a2a3a:0xf2c14e,0,0,0,.26,.03,.34).rotation.x=.9;box(g,0xfffaf0,0,.02,-.01,.23,.03,.3).rotation.x=.9;batch(g)}
    if(c.what==='kübar'){const g=group(c.o,.62,0,-.35);cyl(g,wood,0,.42,0,.5,.84,.5);cyl(g,0x15161a,0,.98,0,.34,.28,.34);cyl(g,0x15161a,0,1.12,0,.52,.02,.52);for(const s of [-1,1])box(g,0xffffff,s*.05,1.26,0,.05,.26,.04);orb(g,0xffffff,0,1.13,0,.17,.14,.15);batch(g)}
    if(c.what==='mikrofon'){const g=group(j.forearms[1],0,-.42,-.03);cyl(g,dark,0,0,-.05,.04,.2,.04).rotation.x=Math.PI/2;orb(g,0x8a8f99,0,0,-.17,.08,.08,.1);batch(g)}
  }else if(c.k.startsWith('cnaaber'))box(j.body,0xf6e7c6,-.34,1.05,-.05,.2,.5,.42).rotation.z=.15
  else if(c.k.startsWith('cpoder')){
    // The inflatable moose, taller than its owner.
    const g=group(c.o,.95,0,.1),m=0xa8703c;orb(g,m,0,1.05,0,.72,.7,1.3);for(const x of [-.2,.2])for(const z of [-.4,.4])cyl(g,m,x,.38,z,.2,.78,.2);cyl(g,m,0,1.5,-.58,.34,.6,.34);orb(g,0xb87f48,0,1.85,-.75,.42,.42,.66);orb(g,0x5a3a20,0,1.76,-1.05,.3,.24,.2);for(const s of [-1,1]){orb(g,0xffffff,s*.17,1.95,-.95,.12,.14,.08);orb(g,dark,s*.17,1.95,-1,.05,.07,.04);orb(g,0xf0dfc0,s*.42,2.18,-.66,.6,.12,.32);for(let i=0;i<3;i++)orb(g,0xf0dfc0,s*(.3+i*.16),2.3,-.66,.1,.24,.1)}batch(g)
  }
}
function workers(t,dt,beat,on){
  for(let i=0;i<seen.length;i++){
    const c=seen[i],o=c.o,pos=o.position,close=Math.hypot(w.p.x-pos.x,w.p.z-pos.z)<2.2
    if(c.how==='staff'){
      const at=c.at,door=at.x>-3,trip=!door&&open&&(t+c.i*4)%10<3.6,z=door||!trip?at.z:at.z+((c.i+Math.floor((t+c.i*4)/10))%2?.75:-.75),d=step(pos,trip?-7.05:at.x,z,1.7*dt)
      swing(o,d>.08?headingOf(-.001+(trip?-7.05:at.x)-pos.x,z-pos.z):close&&!trip?headingTo(pos,w.p):trip?-at.a:at.a,dt*7)
      if(!stepNpc(o,G.elapsed))continue
      o.userData.eyes?.blink(G.elapsed);if(d>.08||close&&!trip||!open)continue
      const j=o.userData.joints,k=Math.sin(t*5+i*2)*.16
      if(door){j.arms[0].rotation.set(.75,0,.62);j.forearms[0].rotation.set(1.5,0,0);j.arms[1].rotation.set(.75,0,-.62);j.forearms[1].rotation.set(1.5,0,0)} // arms crossed
      else{j.arms[0].rotation.set(trip?1.5+k:.75+k,0,.12);j.forearms[0].rotation.set(.7-k,0,0);j.arms[1].rotation.set(.75-k,0,-.12);j.forearms[1].rotation.set(.7+k,0,0)}
    }else if(c.how==='act'){pos.y=high;if(stepNpc(o,G.elapsed)){o.userData.eyes?.blink(G.elapsed);perform(c,o.userData.joints,on?beat:null,t)}}
    else{swing(o,close?headingTo(pos,w.p):c.at.a,dt*5);if(stepNpc(o,G.elapsed)){o.userData.eyes?.blink(G.elapsed);if(!close){const j=o.userData.joints,k=Math.sin(t*3);j.arms[1].rotation.set(1+.4*k,0,-.2);j.forearms[1].rotation.set(.8,0,0)}}}
  }
}
// How each plays. beat null: between two songs they bow.
function perform(c,j,beat,t){
  const a=j.arms,f=j.forearms,on=beat!==null,s=on?Math.sin(beat*Math.PI):0;sway(j.body,on?.05*Math.sin(beat*Math.PI/2+c.n):0);j.body.rotation.x=on?0:-.35*Math.max(0,Math.sin(t*1.2));if(!on)hinge(j.body)
  switch(c.what){
    case 'kitarr':a[0].rotation.set(1.1,0,.5);f[0].rotation.set(.5,0,0);a[1].rotation.set(.9+(on?.25*Math.abs(Math.sin(beat*Math.PI*2)):0),0,-.3);f[1].rotation.set(.55,0,0);break
    case 'lõõts':{const k=on?.5+.5*Math.sin(beat*Math.PI/2):.15;c.folds.scale.x=.4*(.7+k*.8);for(let i=0;i<2;i++){a[i].rotation.set(.75,0,(i?1:-1)*(.12+.25*k));f[i].rotation.set(1.25,0,0)}break}
    case 'trumm':for(let i=0;i<2;i++){a[i].rotation.set(on?.8+.35*Math.max(0,Math.cos(beat*Math.PI*2+i*Math.PI)):.6,0,0);f[i].rotation.set(.8,0,0)}break
    case 'pult':a[0].rotation.set(1.1,0,0);f[0].rotation.set(.5+.1*s,0,0);a[1].rotation.set(on&&beat%16<4?2.7+.2*s:1.1,0,0);f[1].rotation.set(.4,0,0);break
    case 'mikrofon':a[1].rotation.set(1.15,0,-.25);f[1].rotation.set(1.45,0,0);a[0].rotation.set(on?1.4+.6*s:.2,0,-.4);f[0].rotation.set(.5,0,0);break
    case 'vile':a[0].rotation.set(.5,0,-.3);f[0].rotation.set(1.7,0,0);a[1].rotation.set(.9+.4*s,0,.3);f[1].rotation.set(.6,0,0);break
    case 'kübar':a[1].rotation.set(1.2+.5*Math.sin(t*2.2),0,.5);f[1].rotation.set(.4+.3*Math.sin(t*5),0,0);a[0].rotation.set(.6,0,-.7);f[0].rotation.set(.3,0,0);break
    default:a[0].rotation.set(.75,0,.1);f[0].rotation.set(1.05,0,0);a[1].rotation.set(.5+.5*Math.max(0,Math.sin(t*.8)),0,.35);f[1].rotation.set(.8+.3*Math.sin(t*2),0,0) // cards, a book: they talk
  }
}

// ---- The guests. spots: the places of the evening; now_: the guest each has at the moment, by the number of their turn.
const st={x:0,z:0,a:0,dx:0,dz:1,how:'',holds:false,end:false};let spots=[],turns=[],now_=[],plan=''
function invite(t){
  const k=!b||!open?'':[b.seed,eve.night,b.more].join('|');if(k!==plan){plan=k;spots=k?placesOf(eve.night,b.more):[];turns=spots.map(()=>null);now_=spots.map(()=>null)}
  for(let i=0;i<spots.length;i++){
    const p=spots[i],c=turnOf(p,t);if(turns[i]===c)continue
    turns[i]=c;const from=(p.i*97+c*cycle(p))*1000,h=hourOf(from),n=dayNumber(dayOf(from)),shut=(Math.floor(from/3600e3)+R.shut-h)*3600
    now_[i]=h<R.open?null:guestOf(p,c,b.seed,inside({...b,fame:Math.round(b.fame/10)*10},n,h)/rules.placesOf(b),shut-30,b.taps,spots.length)
  }
}
function take(f,q){
  if(f.dish){dispose(f.dish);f.dish=null}if(f.plate){dispose(f.plate);f.plate=null}
  const k=drinks[q.drink].look,p=q.p;f.dish=serve(f.o.userData.joints,k,.8,0,1.1)||null
  if(p.kind!=='dance'){const g=f.plate=p.table?group(w.root,p.table.x+Math.sign(p.x-p.table.x)*.18,.76,p.table.z+Math.sign(p.z-p.table.z)*.18):group(w.root,p.x-.55,hall.counter.h,p.z);cyl(g,0xe9d9bb,0,.006,0,.13,.012,.13);const s=group(g,0,.1,0);food[k](s,.8);s.scale.setScalar(.8);batch(g)}
}
function guests(t,dt,beat,clap){
  for(const f of pool)f.on=false
  for(let i=0;i<now_.length;i++){
    const q=now_[i];if(!q||!stateAt(q,t,st))continue
    const f=folk.figure(q,take);if(!f)continue
    f.on=true;const o=f.o,pos=o.position,dx=st.x-pos.x,dz=st.z-pos.z,far=Math.hypot(dx,dz)
    if(f.fresh||far>2.5){pos.x=st.x;pos.z=st.z;f.fresh=false;o.visible=true;o.rotation.y=st.how==='walk'?headingOf(st.dx,st.dz):st.a}
    else if(step(pos,st.x,st.z,2.3*dt)>.03)swing(o,headingOf(dx,dz),dt*8)
    const still=far<.05&&st.how!=='walk',how=still?st.how:'walk',sits=how==='seat'||how==='stool';if(still)swing(o,st.a,dt*7)
    pos.y=sits?q.p.y:0;f.how=how;if(f.dish)f.dish.visible=st.holds&&!still;if(f.plate)f.plate.visible=sits
    if(!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed);const j=o.userData.joints
    if(how==='dance'&&beat!==null)dance(j,1+(q.p.move+Math.floor((beat+f.seed)/16))%3,beat+(q.seed%5)*.04)
    else{
      j.legs[0].rotation.y=j.legs[1].rotation.y=j.body.rotation.y=0
      if(sits)seated(j,f.seed,t);if(how==='stool')for(let n=0;n<2;n++){j.legs[n].rotation.x=1.25;j.shins[n].rotation.x=-1.05}
      if(clap&&(sits||how==='dance')&&q.seed%5){const k=Math.sin(t*(13+q.seed%4)+q.seed)>0?.34:.05;for(let n=0;n<2;n++){j.arms[n].rotation.set(1,0,(n?-1:1)*k);j.forearms[n].rotation.set(.75,0,0)}}
      else if(st.holds&&!sits&&how!=='dance'){j.arms[1].rotation.set(.5,0,0);j.forearms[1].rotation.set(1,0,0)}
      else if(how==='order'){j.arms[1].rotation.set(.9,0,-.1);j.forearms[1].rotation.set(.6+.2*Math.sin(t*4),0,0)}
    }
  }
  for(const f of pool)if(!f.on&&f.id>=0)folk.free(f)
}

// ---- Light: a mirror ball and its specks on a dance night, coloured beams from the great stage, and the dark when the fuse has blown.
let ball=null,specks=null,beams=[],gloom=null
const tints=[0xff9d5e,0x8ec9e8,0xf2c14e],tint=new T.Color()
function lights(){
  ball=new T.Mesh(new T.SphereGeometry(.3,18,12),new T.MeshStandardMaterial({color:0xb9c4d0,metalness:.6,roughness:.3,flatShading:true,emissive:0x20242c}));ball.userData.own=true;ball.position.set(-.3,hall.H-.7,-1.5);w.root.add(ball)
  const pts=[];for(let i=0;i<70;i++){const a=i*2.39996,r=2+((i*37)%50)/11;pts.push(Math.cos(a)*r,-(1+((i*17)%50)/27),Math.sin(a)*r*.7)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));specks=new T.Points(geo,new T.PointsMaterial({color:0xffe9c0,size:.07,transparent:true,opacity:.8,fog:false}));specks.userData.own=true;specks.position.copy(ball.position);w.root.add(specks)
  beams=[-1,0,1].map(i=>{const m=new T.Mesh(new T.ConeGeometry(.8,3.3,18,1,true).translate(0,-1.65,0),new T.MeshBasicMaterial({color:tints[i+1],transparent:true,opacity:.17,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.userData.own=true;m.position.set(hall.stage.x+i*2,hall.H-.1,hall.stage.z+1.2);w.root.add(m);return m})
  gloom=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0x05060c,transparent:true,opacity:.62,depthTest:false,depthWrite:false,side:T.BackSide,fog:false}));gloom.userData.own=true;gloom.renderOrder=900;gloom.frustumCulled=false;gloom.visible=false;w.root.add(gloom)
}
function shine(t,beat){
  const party=open&&eve.night==='tants'&&odd!=='kork',big=!!act&&b.kit.includes('lava');ball.visible=specks.visible=party;gloom.visible=odd==='kork'
  if(party)ball.rotation.y=specks.rotation.y=t*.5
  for(let i=0;i<beams.length;i++){const m=beams[i];m.visible=big;if(big){m.rotation.x=.35+.2*Math.sin(t*.9+i*2);m.rotation.z=.3*Math.cos(t*.7+i*2.1);m.material.color.copy(tint.setHex(tints[(i+Math.floor((beat||0)/8))%3]))}}
}
const view=camera=>{if(gloom?.visible)gloom.position.copy(camera.position);return false}

// ---- The sound of the evening: whoever performs, else the record that suits the evening.
const track={song:null,key:'',from:0,step:0,events:null,clap:false}
function music(t){
  const live_=act&&artists[act].song,k=live_||(open&&odd!=='kork'?eve.night:'');if(!k){bus.quiet();return null}
  songAt(k,t,track);if(!live_){track.from=Math.floor(t/3600)*3600;track.key=k+track.from;track.clap=false}
  bus.play(track.clap?null:track,[.35,.68,1][b.loud]*(live_?1:act?.45:.75),t);return track.clap?null:(t-track.from)*songs[k].bpm/60
}
let words=null // the owner has just opened the evening: {till}
const heard=m=>{next=0;if(m?.intro&&intros[m.intro]&&w){toast(w.name(m.by)+' laval: „'+intros[m.intro]+'“');words={till:performance.now()+5000}}}

// ---- E.
const near=(o,r)=>Math.hypot(w.p.x-o.x,w.p.z-o.z)<r
const speak=()=>{releaseMouse();ui.choose('Lava','Kuidas õhtu avad?',[['Rahulikult: „Täna ei kiirusta keegi.“','jutt'],['Kavalalt: „Telefonid taskusse!“','mang'],['Kõva häälega: „Kas jalad on valmis?“','tants']].map(([text,k])=>[text,()=>send('intro',{k},()=>{if(w){toast('„'+intros[k]+'“');words={till:performance.now()+5000}}})]).concat([['Lähen lavalt maha',()=>{}]]),{here:true})}
const sound_=()=>{releaseMouse();ui.choose('Helipult','Praegu: '+louds[b.loud].name.toLowerCase(),[...louds.map((l,i)=>[l.name+(i===b.loud?' · nii on praegu':' · '+l.line.toLowerCase()),()=>{if(i!==b.loud)send('loud',{to:i})}]),['Las jääb',()=>{}]],{here:true})}
function prompts(){
  const p=w.p,mine=own(),now=net.now()
  let best=null,d=1.75;for(let i=0;i<seen.length;i++){const c=seen[i],q=c.o.position,n=Math.hypot(p.x-q.x,p.z-q.z)+(c.how==='staff'&&!mine?.35:0);if(n<d){d=n;best=c}}
  if(best&&best.how!=='act'&&!(best.how==='guest'&&folk.hold>performance.now()))return w.prompt('E','Räägi · '+best.name,()=>talk(best))
  if(mine&&open&&b.opened!==b.day&&hourOf(now)<R.hush&&near(hall.mic,1.5))return w.prompt('E','Ava õhtu',speak)
  if(mine&&near(hall.desk,1.5))return w.prompt('E','Heli · '+louds[b.loud].name.toLowerCase(),sound_)
  if(best)return w.prompt('E','Räägi · '+best.name,()=>talk(best))
  if(firm.shops.length>(firm.view?1:0)&&near(hall.list,1.3))return w.prompt('E',firm.view?'Vaata teisi baare':'Kelle baar see on?',others)
  const bar=p.x<-4.1&&p.x>-5.6&&p.z>hall.buy.from&&p.z<hall.buy.to+.4
  if(!b)return bar?w.prompt('E','Osta baar',()=>{load(true);show('now')}):undefined
  if(bar)return mine?w.prompt('E','Juhi baari',()=>{load(true);show(open||b.eve[dayNumber(b.day)]?'now':'night')}):w.prompt('E','Osta juua',()=>talk_.shop(b,b.taps))
}
function talk(c){
  if(c.how==='act'){releaseMouse();return ui.choose(c.name,stageLines[act],[['Hoian pöialt!',()=>{}]],{who:c.o})}
  if(c.how==='guest'){if(own())return talk_.guest(c,b);releaseMouse();return ui.choose(c.name,surprises[odd]?.line||'Juba korras.',[['Omanik tegeleb sellega',()=>{}]],{who:c.o})}
  talk_.staff(c,b,!open?'shut':b.in>12||!own()?'serve':'idle')
}

function enter(world){
  w=world;load(true);screen=picture(1216,216);things=null;thingsKey=screenKey=plan='';blocks=[];spots=[];turns=[];now_=[];next=asked=0;words=null
  const m=new T.Mesh(new T.PlaneGeometry(5.6,.99),new T.MeshBasicMaterial({map:screen.map,fog:false}));m.userData.own=true;m.position.set(hall.stage.x,2.86,-hall.Z+.24);w.root.add(m)
  const l=group(w.root,hall.list.x,0,hall.list.z);box(l,wood,0,.62,0,.72,1.2,.06).rotation.x=-.12;box(l,0x14332a,0,.68,-.05,.6,.92,.04).rotation.x=-.12;for(let i=0;i<4;i++)box(l,[0xf2c14e,0xf6e7c6,plum,0xf6e7c6][i],-.04,.98-i*.17,-.1+i*.02,.4-(i%2)*.1,.05,.02);batch(l);w.wall(hall.list.x,hall.list.z,.7,.3,1.2,null)
  lights();look();changed.push(heard)
}
function tick(dt){
  const t=net.now()/1000,ms=performance.now();if(ms>next){next=ms+500;look()}
  folk.build(w.root,touch.on?14:18,dress);invite(t);write(t);const beat=music(t),clap=words&&ms<words.till||!!act&&!!artists[act].song&&track.clap
  guests(t,dt,beat,clap);workers(t,dt,beat??t*1.5,beat!==null);shine(t,beat);prompts();return line
}
function exit(){
  const i=changed.indexOf(heard);if(i>=0)changed.splice(i,1)
  bus.quiet();folk.clear();if(firm.front&&firm.view)load(true,null)
  w=b=things=screen=ball=specks=gloom=null;beams=[];now_=[];act=odd='';open=false
}
fill({enter,tick,exit,view})
testApi({nurk:{get cast(){return seen.map(c=>({k:c.k,how:c.how,name:c.name,x:c.o.position.x,z:c.o.position.z}))},get guests(){return pool.filter(f=>f.on).map(f=>({id:f.id,how:f.how,x:f.o.position.x,z:f.o.position.z}))},get b(){return b},get act(){return act},get odd(){return odd},get open(){return open},get gain(){return bus.gain},get made(){return pool.length},talk:i=>talk(seen[i]),room,hall}})
