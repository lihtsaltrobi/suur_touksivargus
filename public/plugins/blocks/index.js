import {way} from '../../room-door.js'
import {T,box,cyl,sign,group,batch,bake,ink,white,figure,yellow} from '../../art.js'
import {flag} from '../../cloth-flags.js' // B2386
import {solid,aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {earned} from '../../earn.js'
import {toward} from '../../frame-rules.js'
import * as sound from '../../sound.js'
import * as R from './rules.js'
import {show} from '../../screen.js'
// Balti Jaama Turg, in the courtyard in front of the market stalls. B1941: a canal divides the yard, and the blocks are the
// bridge, the wall and the ram. The rules are in rules.js; the server keeps the match (server/blocks.mjs) and plays the
// computer. This page moves its own player, sends the keys and draws.
export const manifest={name:'Klotsisõda',at:along(-3.3,-253.5),icon:'■',color:0xffbc18,peaceful:true}
const {S}=R,HALF=S/2,OFF=1e5,BLUE=0x438ab1,RED=0xdd6048,tones=[BLUE,RED]
let w,st,meshes,rects,dummy,bot,places,mark,arrow,sand,foam,hud,mine,best,streak,done,drops,askAt,fallen,fell,overAt,round,boost,lastState
const now=()=>w.now(),me=()=>w.net.id,myTeam=()=>st?.who.find(q=>q.id===me())?.team??0
const who=id=>st?.who.find(q=>q.id===id)
function cargo(){
  const g=group(w.root)
  box(g,yellow,0,0,0,S,S,S)
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      box(g,ink,d*.537,0,s*HALF,.109,S,.021)
      box(g,ink,d*.537,s*HALF,0,.109,.021,S)
      box(g,ink,d*HALF,0,s*.537,.021,S,.109)
      box(g,ink,0,d*HALF,s*.537,S,.022,.109)
    }
    box(g,0xfdf1c9,0,.061,d*HALF,.525,.328,.022)
    box(g,ink,0,.061,d*.767,.353,.068,.017)
  }
  return bake(g,'blocks-cargo')
}
function yard(){
  const g=group(w.root),{x:ex,z:ez}=R.EDGE,cut=(R.WET[1]-R.WET[0]+1)*S/2,deep=ez-cut
  for(const s of [-1,1]){
    const c=s>0?BLUE:RED
    box(g,0xcdd3d6,0,-.6,s*(cut+deep/2),2*ex,1.2,deep)
    box(g,0x8f989e,0,-.09,s*(cut+.02),2*ex,.18,.1)
    box(g,c,0,.006,s*(ez-2.2),2*ex,.012,4.4)
    for(let i=1;i<R.COLS;i++)box(g,0xb4bcc1,(i-R.COLS/2)*S,.008,s*(cut+(deep-4.4)/2),.04,.012,deep-4.4)
    box(g,c,0,1.5,s*(ez+.25),2*ex+1,3,.5)
    box(g,0xaab3b9,s*(ex+.25),1.5,0,.5,3,2*ez)
    box(g,ink,s*(ex+.25),3.03,0,.56,.1,2*ez)
    // The flag of this side: whoever touches it from over the water has the point.
    const z=R.flag(s>0?0:1).z
    cyl(g,ink,0,.05,z,1.7,.1,1.7);cyl(g,white,0,.08,z,1.3,.1,1.3);cyl(g,white,0,1.6,z,.07,3.1,.07)
    sign(w.root,s>0?'SININE':'PUNANE',0,2.3,s*(ez-.02),4.6,.9).rotation.y=s>0?Math.PI:0
  }
  box(g,0x2a5d74,0,-1.35,0,2*ex,.1,2*cut)
  batch(g)
  w.solids.push(solid(0,ez+.25,2*ex+1,.5,6),solid(0,-ez-.25,2*ex+1,.5,6),solid(ex+.25,0,.5,2*ez,6),solid(-ex-.25,0,.5,2*ez,6))
  box(w.root,0x3a9cc4,0,-.46,0,2*ex,.04,2*cut)
  foam=Array.from({length:14},(_,i)=>box(w.root,0xa9dcee,((i*37)%27)/2-6.5,-.435,((i*53)%22)/22*2*cut-cut+.4,.5+(i%3)*.3,.012,.07))
  sand=[0,1,2].map(n=>[-1,1].map(s=>{const o=box(w.root,0xd9c08a,0,-.75,s*(cut-(n+.5)*S),2*ex,1.5,S);o.visible=false;return o}))
}
function cloth(team){
  const g=group(w.root,0,2.75,R.flag(team).z);flag({on:g,at:[0,.35,0],size:[1.15,.7],mast:.05,look:{key:'blocks'+team,paint(x,w,h){x.fillStyle='#'+tones[team].toString(16).padStart(6,'0');x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(w*.33,h*.4,w*.34,h*.2)}},moves:true,still:true});return g
}
function panel(){
  const d=document.createElement('div');d.id='blocks';d.lang='et'
  d.innerHTML='<span class="us"></span><b></b><span class="them"></span><small></small>'
  show(d,'panel');return d
}
const send=o=>w.net.send({blocks:o})
export function enter(world){
  w=world;st=lastState=null;done=null;best=null;streak=0;round='';fallen=0;overAt=0;askAt=0;drops=[];places=new Map();bot=null
  yard();for(const s of [-1,1])way(w,-R.EDGE.x,s*(R.EDGE.z-2.6),Math.PI/2,{half:.8,high:2.4})
  mine=[cloth(0),cloth(1)]
  rects=R.spots.map(()=>{const b=solid(OFF,OFF,S,S,S);w.solids.push(b);return b})
  meshes=R.spots.map(([c,r])=>{const g=cargo();g.position.set(R.cellX(c),HALF,R.cellZ(r));return g})
  // Where the hand would work: a frame on the floor or round the block.
  mark=group(w.root);for(const d of [-1,1]){box(mark,white,0,0,d*HALF,S+.1,.07,.1);box(mark,white,d*HALF,0,0,.1,.07,S+.1)}
  arrow=group(w.root);const cone=new T.Mesh(new T.ConeGeometry(.32,.6,4),new T.MeshBasicMaterial({color:0xb6ff4a}));cone.rotation.x=Math.PI;arrow.add(cone);arrow.visible=false
  dummy=figure(w.root,1);dummy.visible=false
  sign(dummy,'ARVUTI',0,2.45,0,1.4,.36,'#ad3e36','#fff',true)
  hud=panel()
  // Legs only: a drink's speed waits outside.
  boost=Math.max(0,(w.boostUntil||0)-performance.now());w.boostUntil=0
  w.net.onBlocks=told;goHome();send({join:true});askAt=performance.now()+3000
}
function goHome(){
  const h=R.home(myTeam()),n=st?st.who.filter(q=>q.team===myTeam()).findIndex(q=>q.id===me()):0
  w.warp(h.x+[0,-2.2,2.2,-4.2,4.2][Math.max(0,n)%5],h.z,h.a);fallen=0;overAt=0
}
const unpack=a=>a.map(([c,r,h,by,c0,r0,t,ms],i)=>({i,c,r,h,by,s:t?{c:c0,r:r0,t,ms}:null}))
const louder=(x,z)=>Math.hypot(w.p.x-x,w.p.z-z)<9
function told(m){
  if(!w)return
  if('best' in m){best=m.best;streak=m.streak||0}
  if(m.say)w.toast(m.say)
  if(m.state){
    const was=st,before=who(me())
    st={...m.state,blocks:unpack(m.state.b)};lastState=now()
    // A new round, a new team or the end of a fall: back to one's own flag.
    const k=st.round+':'+myTeam()+':'+(st.phase==='ready')
    if(st.phase==='ready'&&k!==round||before?.out&&!who(me())?.out)goHome()
    round=k
    if(st.phase!=='over')done=null
    if(was)for(const [i,b] of st.blocks.entries())if(b.h===-1&&was.blocks[i].h!==-1)drops.push({b,at:b.s?b.s.t+b.s.ms:now()})
    if(was&&st.dry>was.dry){w.toast('Mõõn: vesi taandub');sound.beep()}
  }
  if(m.bot){const [x,y,z,a,moving]=m.bot;bot??={x,y,z,a};bot.to={x,y,z,a,moving};if(Math.hypot(x-bot.x,z-bot.z)>4)Object.assign(bot,{x,y,z,a})}
  for(const e of m.news||[]){
    if(e.did==='took')sound.blip();else if(e.did)sound.thud(e.did==='shove'||e.did==='kick'?3:1)
    if(e.did==='kick'&&e.id!==me())w.toast('Klots lükati sillast ära')
    if(e.down!==undefined){
      const name=e.down===me()?'':e.down<0?'Arvuti':w.name(e.down)
      if(e.down===me())sound.thud(4)
      else w.toast(name+(e.why==='hit'?' sai klotsiga pihta':' kukkus vette'))
    }
    if(e.point!==undefined){const us=e.point===myTeam();us?sound.ping():sound.thud(2);w.toast((us?'Punkt sulle':'Punkt vastasele')+' · '+score())}
  }
  if(m.done){
    done=m.done;if(done.solo){streak=done.streak;best=done.best}
    if(done.paid)earned(done.paid,'blocks')
    if(done.won){sound.ping();setTimeout(()=>sound.ping(),180)}
  }
}
const score=()=>st.score[myTeam()]+' : '+st.score[1-myTeam()]
const inPlay=()=>st?.phase==='play'&&!who(me())?.out&&!fallen
const carried=()=>st?.blocks.find(b=>b.by===me())
function press(k){
  if(k==='E'&&st?.phase==='over')return send({again:true})
  if(!inPlay())return
  w.net.update();send({key:k})
}
export function key(c){if(c==='KeyF')press('F');if(c==='KeyE')press('E')}

// Whoever carries a block holds it over the head; who fell sinks or lies for a moment.
export function pose(body,id){
  const q=who(id),j=body.userData.joints
  body.position.y=0;body.rotation.x=0;body.visible=true
  places.set(id,body)
  if(!q)return
  const why=id===me()&&fallen?'water':q.out&&q.why
  if(why)fall(body,j,why)
  else if(st.blocks.some(b=>b.by===id))lift(j)
}
function lift(j){j.arms.forEach((a,n)=>{a.rotation.x=2.75;a.rotation.z=n?-.28:.28;j.forearms[n].rotation.x=.2})}
function fall(body,j,why){
  if(why==='water'){body.position.y=-1.25+.1*Math.sin(performance.now()/160);j.arms.forEach((a,n)=>{a.rotation.x=2.6+.4*Math.sin(performance.now()/90+n*2)})}
  else{body.rotation.x=-1.45;body.position.y=.2;j.arms.forEach(a=>{a.rotation.x=1.2})}
}
const v=new T.Vector3()
function over(id){
  if(id<0)return bot?v.set(bot.x,bot.y,bot.z):null
  const b=places.get(id)
  if(b?.parent){b.getWorldPosition(v);return w.root.worldToLocal(v)}
  const q=id===me()?w.p:w.others.find(q=>q.id===id);return q?v.set(q.x,q.y,q.z):null
}
function draw(dt){
  const t=now(),f=toward(20,dt),{p}=w
  st.blocks.forEach((b,i)=>{
    const o=meshes[i],r=rects[i]
    let x=R.cellX(b.c),z=R.cellZ(b.r),y=b.h===-1?-HALF:b.h===1?S+HALF:HALF,solidNow=b.h>=0&&!b.by
    o.visible=b.h>-2
    if(b.by){const q=over(b.by);if(q){o.position.set(q.x,q.y+2.42,q.z);o.scale.setScalar(.5)}r.x=r.z=OFF;return}
    o.scale.setScalar(1)
    if(b.s){
      const u=Math.max(0,Math.min(1,(t-b.s.t)/b.s.ms)),fx=R.cellX(b.s.c),fz=R.cellZ(b.s.r)
      if(u<1){x=fx+(x-fx)*u;z=fz+(z-fz)*u;y=HALF;solidNow=false;o.position.set(x,y,z)}
    }
    if(Math.hypot(o.position.x-x,o.position.z-z)>2.5)o.position.set(x,y,z)
    o.position.x+=(x-o.position.x)*f;o.position.z+=(z-o.position.z)*f;o.position.y+=(y-o.position.y)*f
    if(b.h===-1)o.position.y+=.012*Math.sin(t/500+i)
    Object.assign(r,solidNow?{x,z,h:b.h===1?2*S:S}:{x:OFF,z:OFF})
    // A block put down on somebody pushes them aside, so nobody is shut into it.
    const dx=p.x-x,dz=p.z-z,k=HALF+.33
    if(solidNow&&p.y<r.h-.32&&Math.abs(dx)<k-.02&&Math.abs(dz)<k-.02){if(Math.abs(dx)>Math.abs(dz))p.x=x+(dx<0?-k:k);else p.z=z+(dz<0?-k:k)}
  })
  for(const d of [...drops])if(t>=d.at){drops.splice(drops.indexOf(d),1);if(louder(R.cellX(d.b.c),R.cellZ(d.b.r)))sound.thud(2)}
  sand.forEach((l,n)=>l.forEach(o=>{o.visible=st.dry>n}))
  foam.forEach((o,i)=>{o.position.x+=dt*(.25+(i%4)*.09);if(o.position.x>6.6)o.position.x=-6.6})
  mine.forEach((g,i)=>{g.rotation.y=.18*Math.sin(t/420+i)})
  if(bot?.to&&st.level!==null){
    const g=toward(14,dt);for(const k of ['x','y','z'])bot[k]+=(bot.to[k]-bot[k])*g
    bot.a+=Math.atan2(Math.sin(bot.to.a-bot.a),Math.cos(bot.to.a-bot.a))*g
    const q=st.who.find(q=>q.id<0),j=dummy.userData.joints
    dummy.visible=true;dummy.position.set(bot.x,bot.y,bot.z);dummy.rotation.set(0,bot.a,0)
    dummy.userData.animate(t/1000,!!bot.to.moving&&bot.y<.2)
    if(q?.out){if(q.why==='water'){dummy.position.y=-1.25;lift(j)}else{dummy.rotation.x=-1.45;dummy.position.y=.2}}
    else if(st.blocks.some(b=>b.by===q?.id))lift(j)
  }else dummy.visible=false
}
// What the keys would do now, shown in the yard and on the yellow button; returns what the hint needs.
function hands(){
  const {p}=w,b=carried();mark.visible=false
  if(!inPlay())return {}
  if(b){
    const [c,r]=R.cellAhead(p),h=R.room(st.blocks,c,r,st.dry)
    if(h!==null){mark.visible=true;mark.position.set(R.cellX(c),h===1?S+.05:h?-.02:.05,R.cellZ(r));w.prompt('F',h===-1?'Klots vette':h?'Klots peale':'Klots maha',()=>press('F'))}
    else w.prompt('E','Lükka klots',()=>press('E'))
    return {wall:h===0||h===1}
  }
  const q=R.handy(st.blocks,p)
  if(!q||!R.near(p,q.c,q.r))return {}
  mark.visible=true;mark.position.set(R.cellX(q.c),q.h===-1?.05:q.h*S+S+.04,R.cellZ(q.r))
  w.prompt('F',q.h===-1?'Võta sillast':'Võta klots',()=>press('F'))
  return {handy:q}
}
// In the first matches an arrow hangs over what comes next.
function teach(){
  const {p}=w,t=myTeam();arrow.visible=false
  if(!inPlay()||st.level!==0)return
  const gap=c=>R.gaps(st.blocks,c,st.dry,t),cols=Array.from({length:R.COLS},(_,c)=>c).sort((a,b)=>gap(a).length-gap(b).length||Math.abs(R.cellX(a)-p.x)-Math.abs(R.cellX(b)-p.x))
  let x,z,y=1.2
  if(gap(cols[0]).length===0||R.side(t)*p.z<-6){const f=R.flag(1-t);x=f.x;z=f.z;y=4}
  else if(carried()){x=R.cellX(cols[0]);z=R.cellZ(gap(cols[0])[0])}
  else{
    const b=st.blocks.filter(b=>R.lies(b)&&b.h>=0&&R.topOf(st.blocks,b.c,b.r)===b).sort((a,b)=>Math.hypot(R.cellX(a.c)-p.x,R.cellZ(a.r)-p.z)-Math.hypot(R.cellX(b.c)-p.x,R.cellZ(b.r)-p.z))[0]
    if(!b)return
    x=R.cellX(b.c);z=R.cellZ(b.r);y=2.1+b.h*S
  }
  arrow.visible=true;arrow.position.set(x,y+.15*Math.sin(performance.now()/200),z);arrow.rotation.y=performance.now()/600
}
const clock=ms=>Math.max(0,Math.ceil(ms/1000))
function board(){
  const t=myTeam(),foe=st.level!==null?'ARVUTI':(st.who.find(q=>q.team!==t)?w.name(st.who.find(q=>q.team!==t).id):'VASTANE').toUpperCase().slice(0,12)
  const [us,mid,them,small]=hud.children,put=(e,s)=>{if(e.textContent!==s)e.textContent=s}
  hud.classList.toggle('red',t===1);hud.classList.toggle('end',!!done)
  put(us,'SINA');put(them,foe);put(mid,score())
  const age=st.phase==='play'?st.age+now()-lastState:0,next=R.time.limit[st.dry]
  put(small,done?(done.won?'VÕIT!':'Seekord kaotus')+(done.solo?' · '+(done.won?'võite järjest '+done.streak+(done.first?' · SAALI REKORD!':done.record?' · uus rekord!':' · parim '+(done.best||0)):'parim rida '+(done.best||0)):'')+(done.paid?' · +'+done.paid+' €':'')
    :st.phase==='ready'?'Algab '+Math.max(1,clock(st.left-(now()-lastState)))
    :st.phase==='point'?(st.last===t?'Sinu punkt!':'Vastase punkt')
    :(st.level!==null?'Arvuti tase '+(st.level+1)+' · ':'')+(next&&next-age<30000?'mõõn '+clock(next-age)+' s':'kes jõuab lipuni'))
}
export function tick(dt=.016){
  const p=w.p,t=performance.now()
  // The connection may have been away: joining again only asks how things are.
  if(t>askAt){askAt=t+4000;send({join:true})}
  if(!st){hud.hidden=true;return 'Oota, väljak saab kohe valmis · X välja'}
  hud.hidden=false
  const out=who(me())?.out
  p.x=Math.max(.34-R.EDGE.x,Math.min(R.EDGE.x-.34,p.x));p.z=Math.max(.34-R.EDGE.z,Math.min(R.EDGE.z-.34,p.z))
  if(st.phase==='ready'){const h=R.home(myTeam());if(Math.abs(p.z-h.z)>.4||p.y>.4)goHome();else p.z=h.z;p.moving=false}
  else if(st.phase==='play'&&!out&&!fallen){
    const c=R.colOf(p.x),r=R.rowOf(p.z)
    if(!R.wet(r,st.dry)||R.bridged(st.blocks,c,r))overAt=0;else overAt||=t
    // Slid blocks count once they have arrived.
    if(R.sinks(st.blocks.filter(b=>!b.s||now()>b.s.t+b.s.ms-60),p.x,p.y,p.z,st.dry)||overAt&&t-overAt>1450){fallen=t;overAt=0;fell={x:p.x,z:p.z};sound.thud(3);w.net.update();send({fell:true})}
  }
  if(fallen||out){
    // Held where it happened until the server lets them up again.
    fell??={x:p.x,z:p.z};Object.assign(p,{x:fell.x,z:fell.z,moving:false})
    if(fallen&&!out&&t-fallen>1200){fallen=0;goHome()}
  }else fell=null
  if(fallen&&out)fallen=0
  draw(Math.min(.1,dt||.016))
  const s=hands();teach()
  if(st.phase==='over')w.prompt('E','Revanš',()=>press('E'))
  board()
  const line=st.phase==='over'?(done?.won?'Mängi uuesti, arvuti on nüüd tugevam · E':'Mängi uuesti · E'):R.hint({phase:st.phase,out:fallen?'water':out&&who(me()).why,carry:!!carried(),...s,team:myTeam(),p,blocks:st.blocks,dry:st.dry})
  return (st.phase==='over'&&done&&!done.solo?'Mängi uuesti · E':line)+' · X välja'
}
// For the browser check (dev/blocks-check.mjs).
export const look=()=>st&&{...st,me:me(),team:myTeam(),out:who(me())?.out||0,fallen,carry:carried()?.i??null,done,best,streak,bot}
export const busy=()=>st?.phase==='play'||st?.phase==='ready'
export function exit(){
  if(w){send({leave:true});if(w.net.onBlocks===told)w.net.onBlocks=null;if(boost)w.boostUntil=performance.now()+boost}
  for(const b of places?.values()||[])if(b?.position){b.position.y=0;b.rotation.x=0}
  hud?.remove();w=st=meshes=rects=dummy=hud=places=bot=null
}

// B925: a small stack of the arena's yellow blocks beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const [x,y,z] of [[-.42,.38,0],[.42,.38,.1],[0,1.13,.05]])box(g,yellow,x,y,z,.75,.75,.75).rotation.y=x*.4
}
