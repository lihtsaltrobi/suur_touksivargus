// B2091: the quay before the submarine yard at Noblessner: the gate, the firm's plate by the small door, the finished ship at its moorings, and
// the two events everybody there sees: a launch and a trial ({yard:{show}}, server/msg/business.mjs). All follows from the server's clock and
// what the server told, so everybody sees the same at the same moment and nothing more is sent.
import {T,group,box,cyl,batch,dispose,pedestrian} from './art.js'
import {yard,at,quay,showLong} from './yard-rules.js'
import {models,clients} from './yard-lines.js'
import {submarine,radius} from './sub-art.js'
import {leaf,gateAt} from './plugins/laevatehas/hall.js'
import {path,launchOf,trialOf,tune,confettiAt} from './yard-launch-rules.js'
import {view,front,event,changed,shown,load,show} from './yard.js'
import {picture,letters} from './business-hall.js'
import {drawSign,colourOf} from './crew-art.js'
import {wardrobe} from './crowd.js'
import {folk} from './folk.js'
import {headingOf,headingTo} from './facing.js'
import {stageBus} from './stage-audio.js'
import {puff} from './puffs.js'
import {ring} from './water-rings.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onFrame,testApi,p,w,phoneApp,net,town,scene,ask,onPrompt} from './game.js'

let set=null,next=0,asked=0
const firm=()=>view||front,A=yard.a,C=Math.cos(A),S=Math.sin(A)
// The harbour's water, asked for now and then: a finer tile may know it better.
let sea=-14.3
const seaLevel=()=>sea
function level(){const q=at(0,quay+14),y=town.waterAt(q.x,q.z);if(y!=null)sea=y}
const metres=()=>p.room==='city'?Math.hypot(p.x-yard.x,p.z-yard.z):1e9
const bus=stageBus('yard',.5)
// The event of this moment, or null.
const running=()=>event&&net.now()<event.at+showLong[event.kind]*1000?event:null

function build(){
  const y=town.height(yard.x,yard.z),g=group(scene,yard.x,y,yard.z,A),leaves=[-1,1].map(d=>{const o=leaf(g,d);o.position.set(d*gateAt.u,0,gateAt.v);return o})
  const pic=picture(512,256),q=(yard.door.x-yard.x)*C-(yard.door.z-yard.z)*S,s=Math.sign(q)
  const plate=new T.Mesh(new T.PlaneGeometry(2.3,1.15),new T.MeshStandardMaterial({map:pic.map,roughness:.8,emissive:0xffffff,emissiveMap:pic.map,emissiveIntensity:.35}))
  plate.position.set(q+s*2.95,1.75,-.05);plate.userData.own=true;g.add(plate);box(g,0x232a31,q+s*2.95,1.75,-.22,2.46,1.3,.3)
  set={g,y,leaves,pic,plate,key:'',ship:null,shipKey:'',people:[],show:null,bits:null,cradle:null,bottle:null,swung:0,t:0,was:0}
  level();look()
}
function drop(){end();if(set.ship)dispose(set.ship);set.plate.material.dispose();set.pic.map.dispose();dispose(set.g);set=null;bus.quiet()}
function paint(){
  const {c,map,W,H}=set.pic,b=firm();c.fillStyle='#173a52';c.fillRect(0,0,W,H);c.strokeStyle=b?colourOf(b.colour):'#ffc62b';c.lineWidth=12;c.strokeRect(6,6,W-12,H-12)
  if(b){drawSign(c,b.sign,b.colour,W/2,84,56);letters(c,b.name,W/2,194,W-70,62,'#ffffff','center')}else{letters(c,'LAEVATEHAS',W/2,100,W-70,72,'#ffd45a','center');letters(c,'Otsib omanikku',W/2,180,W-90,44,'#ffffff','center')}
  map.needsUpdate=true
}
function ship(model){
  const key=model||'';if(key===set.shipKey)return
  set.shipKey=key;if(set.ship){dispose(set.ship);set.ship=null}
  if(model){set.ship=submarine(model,{hull:1,engine:1,fit:1});set.ship.rotation.y=A;scene.add(set.ship)}
}
function look(){
  if(!set)return
  const b=firm(),k=b?b.name+b.colour+b.sign:'-';if(k!==set.key){set.key=k;paint()}
  const e=running();if(e){if(set.show!==e){end();begin(e)}return}
  if(set.show)end()
  const s=b?.ship;ship(s&&(s.stage==='afloat'||s.stage==='back')?s.model:null)
  if(set.ship)moor()
}
// Its place on the water at (u: 0, v) with a dive d below and a list; the bow looks out to sea.
function place(v,down,pitch,roll,afloat){
  const o=set.ship,R=o.userData.wide,q=afloat?seaLevel()+R*.2-down:set.y+hold(v)+.55+R
  o.position.set(yard.x+v*S,q,yard.z+v*C);o.rotation.set(pitch,A,roll,'YXZ')
}
const hold=v=>v<0?0:town.height(yard.x+Math.min(v,quay)*S,yard.z+Math.min(v,quay)*C)-set.y
function moor(){const t=G.elapsed;place(path.moored(set.ship.userData.long),0,.012*Math.sin(t*.9),.03*Math.sin(t*.7),true);set.ship.position.y+=.05*Math.sin(t*1.1)}

// B2088: at its moorings the ship is solid for swimmers, whoever walks on it and every boat (boats.js water, rides.js vehicleSolids). In the
// two events it is not: nobody is run over by a ship that goes by itself. Whoever is where it comes to lie gets away first (loose).
const pieces=Array.from({length:7},(_,i)=>({ship:true,ref:'sub',slot:i,stand:true,x:0,z:0,w:0,d:0,h:0,base:0,a:A,c:C,s:S}))
let laid='',loose=false
const across=(x,z)=>(x-yard.x)*C-(z-yard.z)*S,along=(x,z)=>(x-yard.x)*S+(z-yard.z)*C
const close=(q,m)=>{const L=set.ship.userData.long;return Math.abs(across(q.x,q.z))<set.ship.userData.wide+m&&Math.abs(along(q.x,q.z)-path.moored(L))<L/2+m}
function lies(){
  if(!set?.ship||set.show||p.room!=='city'){laid='';return false}
  if(laid!==set.shipKey){
    laid=set.shipKey;loose=!!G.boat&&close(G.boat,3)||close(p,.6)
    const L=set.ship.userData.long,R=set.ship.userData.wide,n=pieces.length
    for(let i=0;i<n;i++){const o=pieces[i],v=path.moored(L)+((i+.5)/n-.5)*L,r=radius((i+.5)/n,R);o.x=yard.x+v*S;o.z=yard.z+v*C;o.w=r*1.7;o.d=L/n;o.top=r}
  }
  if(loose&&!(G.boat&&close(G.boat,3))&&!close(p,.6))loose=false
  return !loose
}
G.subIn=(x,z)=>{
  if(!lies()||!close({x,z},.2))return false
  const L=set.ship.userData.long;return Math.abs(across(x,z))<radius(Math.max(0,Math.min(1,(along(x,z)-path.moored(L))/L+.5)),set.ship.userData.wide)
}
G.subSolids=out=>{
  if(metres()>60||!lies())return
  const y=seaLevel()+set.ship.userData.wide*.2
  for(const o of pieces){o.base=y-o.top;o.h=y+o.top;out.push(o)}
}

function begin(e){
  set.show=e;set.t=set.was=(net.now()-e.at)/1000;ship(e.model)
  const launch=e.kind==='launch',n=launch?e.party?14:5:e.party?6:5
  set.waits=Array.from({length:n},(_,i)=>i)
  if(launch){
    const g=group(scene);set.cradle=g;for(const d of [-1.35,1.35])box(g,0x48545e,d,.32,0,.3,.34,models[e.model].long*.55);for(const z of [-3.4,0,3.4])box(g,0x6d5236,0,.5,z,3,.24,.5);for(const z of [-3.4,3.4])for(const d of [-1,1])box(g,0xffc62b,d*1.4,1,z,.16,1.1,.3).rotation.z=-d*.35
    batch(g)
    if(e.party){
      const b=group(scene);cyl(b,0x2f7a4a,0,0,0,.2,.5,.2);cyl(b,0x2f7a4a,0,.36,0,.08,.26,.08);cyl(b,0xffd45a,0,.5,0,.09,.1,.09);cyl(b,0xe9eef0,0,1.9,0,.02,2.8,.02);batch(b);set.bottle=b;set.broken=false
      const m=new T.InstancedMesh(new T.PlaneGeometry(.13,.2),new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}),140),k=new T.Color(),hues=[0xffc62b,0xff5d73,0x44d7ff,0x7ff0b0,0xffffff]
      for(let i=0;i<140;i++)m.setColorAt(i,k.setHex(hues[i%5]));m.userData.own=true;m.frustumCulled=false;m.visible=false;m.name='Paberlilled';scene.add(m);set.bits=m
    }
  }
}
// One of the crowd a picture: they come from both sides of the slip along the quay.
function gather(e){
  const i=set.waits.shift(),staff=e.kind==='trial'||!e.party||i<3,side=i%2?1:-1,row=Math.floor(i/2),u=side*(6.3+(row%4)*1.05+(i%3)*.2),v=e.kind==='trial'?quay-2.4+(row%2)*.9:6.8+Math.floor(row/4)*1.3+(row%4)*1.7
  const o=pedestrian(scene,i%4,wardrobe(e.at/1000%997*13+i*37|0),true),q=at(u,v),far=at(u+side*9,v)
  o.position.set(far.x,town.height(far.x,far.z),far.z);folk(o,{name:staff?'Laevaehitaja':clients[e.client]?.name||'Külaline'})
  set.people.push({o,q,far,i,turn:headingTo(q,at(0,quay+6)),seed:i*1.7})
}
function end(){
  if(!set?.show)return
  for(const c of set.people)dispose(c.o);set.people.length=0
  if(set.cradle)dispose(set.cradle);if(set.bottle)dispose(set.bottle);if(set.bits)dispose(set.bits)
  set.cradle=set.bottle=set.bits=set.show=null;for(const o of set.leaves)o.rotation.y=0
  bus.quiet();next=0
}
const m4=new T.Matrix4(),euler=new T.Euler(),bit={x:0,y:0,z:0,a:0,b:0}
function crowd(t,dt,long){
  for(let i=0;i<set.people.length;i++){
    const c=set.people[i],j=c.o.userData.joints,leave=t>long-7,to=leave?c.far:c.q,o=c.o.position,dx=to.x-o.x,dz=to.z-o.z,d=Math.hypot(dx,dz)
    if(d>.12){const v=Math.min(d,2.6*dt);o.x+=dx/d*v;o.z+=dz/d*v;o.y=town.height(o.x,o.z);c.o.rotation.y=headingOf(dx,dz);const s=Math.sin(G.elapsed*8+c.seed)*.6;j.legs[0].rotation.x=s;j.legs[1].rotation.x=-s;j.arms[0].rotation.set(-s*.8,0,.05);j.arms[1].rotation.set(s*.8,0,-.05);continue}
    c.o.rotation.y=c.turn;const joy=set.joy,k=Math.sin(G.elapsed*7+c.seed)
    j.legs[0].rotation.x=j.legs[1].rotation.x=0;o.y=town.height(o.x,o.z)+(joy>.5&&c.i%3!==1?Math.max(0,k)*.16:0)
    // Clapping, waving with one arm or both arms up, by who they are.
    if(joy>.2){if(c.i%3===0){j.arms[0].rotation.set(2.7,0,.25+.15*k);j.arms[1].rotation.set(2.7,0,-.25-.15*k)}else if(c.i%3===1){j.arms[0].rotation.set(1.15,0,-.18-.12*k);j.arms[1].rotation.set(1.15,0,.18+.12*k)}else{j.arms[0].rotation.set(.1,0,.1);j.arms[1].rotation.set(2.8,0,-.2-.4*k)}}
    else{j.arms[0].rotation.set(.05,0,.06);j.arms[1].rotation.set(.05,0,-.06)}
    c.o.userData.eyes?.blink(G.elapsed)
  }
}
const heard=()=>{const d=Math.hypot(p.x-yard.x,p.z-yard.z);return Math.max(0,1-Math.max(0,d-25)/110)}
const spot={x:0,z:0}
const out=v=>{spot.x=yard.x+v*S;spot.z=yard.z+v*C;return spot}
const song={key:'',from:0,step:.15,events:tune}
// What happens once at its moment: true in the picture in which t passes k.
const once=k=>set.was<k&&set.t>=k&&set.t-set.was<2
function launch(e,t,dt){
  const L=set.ship.userData.long,R=set.ship.userData.wide,q=launchOf(t,L,quay,e.party),open=q.open*1.75
  set.leaves[0].rotation.y=-open;set.leaves[1].rotation.y=open
  place(q.v,0,q.pitch,q.roll,q.wet>=1)
  if(q.wet>0&&q.wet<1){const y=set.ship.position.y;place(q.v,0,q.pitch,q.roll,true);set.ship.position.y=y+(set.ship.position.y-y)*q.wet}
  set.ship.position.y+=q.bob;set.joy=q.joy
  const g=set.cradle,cv=Math.min(q.v,quay+4);g.position.set(yard.x+cv*S,q.v>quay?seaLevel()-1.6:set.y+hold(cv),yard.z+cv*C);g.rotation.set(q.v>quay?.17:q.pitch,A,0,'YXZ')
  const d=metres()
  if(once(1))sound.foghorn(d*.4);if(once(6))sound.clang(d);if(once(q.slide))sound.foghorn(d*.3)
  if(set.bottle){
    const b=set.bottle,s=out(q.v+L/2+.25);b.visible=!set.broken&&t>q.swing-7&&t<q.swing+.1
    const back=Math.max(0,1-Math.max(0,t-(q.swing-1.1))/1.1);b.position.set(s.x+S*back*1.9,set.ship.position.y-.1+back*.7,s.z+C*back*1.9);b.rotation.set(-back*.8,A,0,'YXZ')
    if(once(q.swing)){set.broken=true;sound.shatter(d*.5,{x:s.x,z:s.z});for(let i=0;i<9;i++)puff('spray',s.x,set.ship.position.y,s.z,S*1.2,C*1.2,.7)}
    const since=t-q.swing;set.bits.visible=since>0&&since<13
    if(set.bits.visible){for(let i=0;i<140;i++){confettiAt(i,since,bit);euler.set(bit.a,bit.b,bit.a*.6);m4.makeRotationFromEuler(euler);m4.setPosition(yard.x+bit.x*C+(bit.z+9)*S,set.y+bit.y,yard.z-bit.x*S+(bit.z+9)*C);set.bits.setMatrixAt(i,m4)}set.bits.instanceMatrix.needsUpdate=true}
    song.key='launch'+e.at;song.from=e.at/1000+7;bus.play(t>7&&t<showLong.launch-4?song:null,heard()*Math.min(1,(showLong.launch-4-t)/3),net.now()/1000)
  }
  // The bow goes in: a wall of water to both sides, then rings to the jetties.
  if(q.splash>0){
    const s=out(Math.max(quay+.8,Math.min(q.v+L/2-1.5,quay+7))),n=2
    for(let i=0;i<n;i++)for(const u of [-1,1])puff('spray',s.x+u*C*R*.8,seaLevel()+.2,s.z-u*S*R*.8,u*C*4.5*q.splash+S*2,-u*S*4.5*q.splash+C*2,1.2+3.6*q.splash)
    if((set.rings=(set.rings||0)-dt)<0){set.rings=.35;ring(s.x,s.z,1);ring(s.x+C*2.5,s.z-S*2.5,.8)}
    if(once(q.slide+q.wetFrom)){ring(s.x,s.z,1)}
  }
}
function trial(e,t,dt){
  const L=set.ship.userData.long,R=set.ship.userData.wide,q=trialOf(t,path.moored(L),e.leaks,e.motor),y=q.down*(R*2.1)
  place(q.v,y,q.pitch,q.roll,true);set.ship.position.y+=.05*Math.sin(G.elapsed*1.2);set.joy=q.joy
  const s=out(q.v),d=metres();if(once(1.2))sound.foghorn(d*.4)
  if((set.rings=(set.rings||0)-dt)<0){
    set.rings=q.down>.6?.5:.4;ring(s.x+S*L*.3*(q.back?-1:1),s.z+C*L*.3*(q.back?-1:1),q.down>.9?.4:.8)
    if(q.down>.3)for(let i=0;i<3;i++)puff('spray',s.x+S*(i-1)*3,seaLevel(),s.z+C*(i-1)*3,0,0,.7) // air on its way up
    // Water runs out where it leaked, all along the hull; a tired engine smokes and stops.
    if(q.leak>0)for(let i=0;i<Math.min(6,e.leaks);i++){const k=(i/(Math.min(6,e.leaks))-.45)*L*.7,u=i%2?1:-1;puff('spray',s.x+S*k+u*C*R*.8,set.ship.position.y+.5,s.z+C*k-u*S*R*.8,u*C*2.6,-u*S*2.6,1.1)}
    if(q.smoke)for(let i=0;i<2;i++)puff('fume',s.x-S*L*.3,set.ship.position.y+R,s.z-C*L*.3,0,0,1.6)
  }
  if(q.smoke&&once(q.stop))sound.thud(1)
}
onFrame(304.9,dt=>{
  const ms=performance.now()
  if(ms>next){
    next=ms+400;const d=metres()
    if(d<260&&!set&&town.current?.(yard.x,yard.z)?.built)build();else if(d>300&&set)drop()
    if(set){level();const y=town.height(yard.x,yard.z);if(y!==set.y){set.y=y;set.g.position.y=y}look();if(!view&&ms>asked){asked=ms+30000;load(true)}}
  }
  if(!set)return
  if(!set.show){if(set.ship)moor();return}
  const e=set.show,long=showLong[e.kind];set.was=set.t;set.t=(net.now()-e.at)/1000
  if(set.t>=long){end();return look()}
  if(set.waits.length&&set.t<long-12)gather(e)
  if(e.kind==='launch')launch(e,set.t,dt);else trial(e,set.t,dt)
  crowd(set.t,dt,long)
})
onPrompt(174.36,()=>{
  if(!set?.ship&&view?.ship?.stage!=='ready'||!view||set?.show||p.room!=='city'||w.game||p.ride||p.seat||p.dead||Math.hypot(p.x-yard.x,p.z-yard.z)>14)return
  const k=view.ship?.stage,t=k==='ready'?'Laev on valmis · lase vette':k==='afloat'?'Laev on vees · proovisõit':k==='back'?'Laev on tagasi · anna üle':''
  if(t)return ask('E',t,()=>show('ship'))
})
changed.push(look)
shown.push((e,mine)=>{
  look();if(metres()<220||mine)toast(e.kind==='launch'?e.name+' laseb laeva vette!':e.name+' · proovisõit algab')
  if(mine)phoneApp?.close?.()
})
testApi({yardQuay:{get set(){return set&&{sea,ship:set.shipKey,show:set.show?.kind,t:set.t,people:set.people.length,open:set.leaves[1].rotation.y,at:set.ship&&[set.ship.position.x,set.ship.position.y,set.ship.position.z]}}}})
