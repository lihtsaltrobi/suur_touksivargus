// B2090: the two plots of the big projects in the city (project-rules.js: where; project-art.js: how they look). What stands there follows from what
// the server told everybody and its clock, so it is the same for all and nothing more is sent. Without a project nothing is here, as before. At the
// gate an owner looks the work over once a day, before the door one cuts the ribbon, and the opening is seen and heard by whoever has come.
import {T,group,box,cyl,orb,dispose,pedestrian,batch} from './art.js'
import {R,kinds,ids,stepOf,at,local,spotOf,nearSpot,dayOf} from './project-rules.js'
import {makers,gather,pier} from './project-art.js'
import {sites,siteOf,changed,holds,send,show,now} from './project.js'
import {tune,confettiAt} from './yard-launch-rules.js'
import {slab,setExtras} from './props-rules.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import {wardrobe} from './crowd.js'
import {folk} from './folk.js'
import {headingOf,headingTo} from './facing.js'
import {stageBus} from './stage-audio.js'
import * as sound from './sound.js'
import {mapMarks,toast} from './hud.js'
import {G,onFrame,onPrompt,testApi,p,w,town,scene,ask,seldom} from './game.js'

const SEE=620,DROP=680
for(const id of ids)mapMarks.push({...spotOf(kinds[id],''),color:kinds[id].colour,icon:'Ä',label:kinds[id].name+' · suur projekt'})
// The site manager: a helmet, an orange vest, a sheet of paper in the hand. Made up, one for both.
looks.ehitusjuht={look:3,name:'Ehitusjuht Valdur',at:{model:0,hair:0,hairColor:1,skin:0,gear:0,bag:3,tall:6,mass:9,fit:[6,2,1,5,2,10]},
  dress({head,body,forearms}){
    orb(head,0xffca28,0,1.87,.01,.5,.4,.52);cyl(head,0xffca28,0,1.79,-.05,.5,.035,.56);box(body,0xf07a2a,0,1.24,-.155,.4,.46,.03);box(body,0xf07a2a,0,1.24,.155,.4,.46,.03);box(body,0xeef0ec,0,1.16,-.175,.4,.05,.02)
    const s=group(forearms[1],0,-.36,-.05);box(s,0xeef0ec,0,-.02,-.08,.24,.02,.32);return {sheet:s}}}
const words={
  permit:['Joonised on linnas laual. Hea, et tulid.','Naabritega sain räägitud.'],
  pit:['Vaata, vesi seisab. Panen teise pumba ka.','Põhi on kõva. Võib edasi minna.'],
  frame:['Poldid said üle keeratud. Tuul las tuleb.','Kraana on korras, trossid vahetasin ära.'],
  facade:['Selle nurga lasen uuesti tihendada.','Hea silm! Siit oleks vesi sisse tulnud.']}
const idle='Osanikud käivad siin ehitust üle vaatamas.'

const near=new Map() // kind -> what is built of it
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.dead&&!G.boat&&!G.heli
const far=k=>p.room==='city'&&!w.game?Math.hypot(p.x-k.at.x,p.z-k.at.z):1e9
function base(k){
  if(k.id==='tower'){let y=-1e9;for(const [u,v] of [[0,0],[-10,-8],[10,-8],[-10,8],[10,8]]){const q=at(k,u,v);y=Math.max(y,town.height(q.x,q.z))}return y}
  const q=at(k,0,-6);return town.height(q.x,q.z)
}
// The water's height before the shore. The open sea is drawn a little over its bottom; a harbour basin knows its own level.
function seaOf(k){const q=at(k,0,30);return town.waterAt?.(q.x,q.z)??town.height(q.x,q.z)+.23}
function build(k,q,key){
  const y0=base(k),g=group(scene,k.at.x,y0,k.at.z,k.at.a),moving=group(scene,k.at.x,y0,k.at.z,k.at.a),a=k.at.a,c=Math.cos(a),s=Math.sin(a)
  const props=[],walls=[],hulls=[],xz=(u,v)=>at(k,u,v)
  const low=(u,v)=>{const q=xz(u,v);return town.height(q.x,q.z)-y0}
  const flat=(u,v,w,d,h)=>{const q=xz(u,v),y=y0+h;walls.push({x:q.x,z:q.z,w,d,h:y,a,c,s,roofAt:()=>y,project:true})}
  // Props are looked up by their middle in squares of eight metres, so a long one is laid down in pieces.
  const block=(u,v,w,d,h)=>{const n=Math.max(1,Math.ceil(w/4)),m=Math.max(1,Math.ceil(d/4));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=xz(u+((i+.5)/n-.5)*w,v+((j+.5)/m-.5)*d);props.push(slab(q.x,q.z,w/n,d/m,y0+h,a))}}
  const o={g,moving,low,sea:k.id==='harbour'?seaOf(k)-y0:0,boats:[],arm:null,block,
    wall(u,v,w,d,h){const q=xz(u,v);walls.push({x:q.x,z:q.z,w,d,h:y0+h,a,c,s,project:true})},floor:flat,step:flat,
    ramp(v0,v1,w,h0,h1){const q=xz(0,(v0+v1)/2);walls.push({x:q.x,z:q.z,w,d:v1-v0,h:y0+Math.max(h0,h1),a,c,s,project:true,roofAt:(x,z)=>y0+h0+(h1-h0)*Math.max(0,Math.min(1,(local(k,x,z).v-v0)/(v1-v0)))})},
    hull(u,v,w,d,h){hulls.push({u,v,w,d});if(h>.5)block(u,v,w,d,h)}}
  makers[k.id](o,q,k);gather(o);setExtras('project-'+k.id,props)
  return {k,q,key,y0,g,moving,walls,props,hulls,arm:o.arm,boats:o.boats,man:near.get(k.id)?.man||null,show:null,people:[],waits:[],bits:null,ribbon:null}
}
function drop(b,keep){
  if(!keep&&b.man){gone(b.man);b.man=null}
  end(b);if(b.ribbon)dispose(b.ribbon);dispose(b.g);dispose(b.moving);setExtras('project-'+b.k.id,[]);near.delete(b.k.id)
}
// A gate stands open to nobody: whoever is inside when the hoarding goes up, or where a wall comes, is led out before the gate.
function lead(b){
  if(!free())return
  const {u,v}=local(b.k,p.x,p.z),F=b.k.ground,in_=b.k.id==='tower'?Math.abs(u)<F+.3&&Math.abs(v)<F+.3:Math.abs(u)<F+.3&&v>-22.3&&v<-2
  if(!in_||b.q.at==='raise')return
  const q=spotOf(b.k,b.q.at);p.x=q.x;p.z=q.z;p.y=town.height(q.x,q.z);toast('Siin on nüüd ehitusplats')
}
function look(){
  for(const id of ids){
    const k=kinds[id],s=siteOf(id),b=near.get(id),d=far(k),q=s&&stepOf(k,s,now())
    if(!q||d>(b?DROP:SEE)||!town.current?.(k.at.x,k.at.z)?.built){if(b&&(!q||d>DROP))drop(b);continue}
    const y0=base(k),key=JSON.stringify([q,Math.round(y0*20)]);if(b?.key===key)continue
    const was=b?.q.at;if(b)drop(b,true)
    const n=build(k,q,key);near.set(id,n)
    if(b){n.man=b.man;if(was!==q.at)lead(n)}else lead(n)
  }
}
const stages=new Set(['permit','pit','frame','facade'])
function people(b){
  const on=stages.has(b.q.at)&&far(b.k)<75,dir=Math.sign(b.k.gate.v)
  if(on&&!b.man){const q=at(b.k,b.k.gate.u+3.6,b.k.gate.v-dir*1.7),g=spotOf(b.k,b.q.at);b.man=person('ehitusjuht',{...q,a:headingTo(q,{x:g.x,z:g.z})},{role:true,talk:false});b.man.kind=b.k.id}
  if(!on&&b.man){gone(b.man);b.man=null}
}
changed.push(m=>{
  look()
  if(m.did==='visit'&&m.kind){const b=near.get(m.kind),l=words[b?.q.at];if(b?.man&&l)say(b.man,l[siteOf(m.kind).visits%2],7)}
})

// ---- The opening: people come, the ribbon falls, paper flies, the band plays. s.opened is the server's moment.
const crowdOf=16,far_=9
const showing=s=>s?.phase==='earn'&&now()<s.opened+R.show*1000
const door=b=>at(b.k,b.k.door.u,b.k.door.v),out=k=>k.id==='tower'?1:-1
const buses=Object.fromEntries(ids.map(id=>[id,stageBus('project-'+id,.5)]))
function ribbon(b){
  const on=b.q.at==='wait'&&now()>siteOf(b.k.id).openAt-20*60e3
  if(on&&!b.ribbon){
    const {u,v}=b.k.door,d=out(b.k),g=group(b.moving,u,town.height(door(b).x,door(b).z)-b.y0,v-d*.6);g.name='Lint'
    for(const s of [-1,1]){cyl(g,0xd8dcd6,s*2.4,.55,0,.1,1.1,.1);orb(g,0xffca28,s*2.4,1.15,0,.2,.2,.2)}box(g,0xc9473b,0,.95,0,4.8,.13,.02);orb(g,0xc9473b,0,.95,0,.34,.3,.12);b.ribbon=batch(g)||g
  }
  if(!on&&b.ribbon){dispose(b.ribbon);b.ribbon=null}
}
function begin(b,s){
  b.show=s.opened;b.waits=Array.from({length:crowdOf},(_,i)=>i)
  const m=new T.InstancedMesh(new T.PlaneGeometry(.13,.2),new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}),140),c=new T.Color(),hues=[0xffc62b,0xff5d73,0x44d7ff,0x7ff0b0,0xffffff]
  for(let i=0;i<140;i++)m.setColorAt(i,c.setHex(hues[i%5]));m.userData.own=true;m.frustumCulled=false;m.visible=false;m.name='Paberlilled';scene.add(m);b.bits=m
  if(far(b.k)<120)sound.foghorn(far(b.k)*.4)
}
function gatherOne(b,s){
  const i=b.waits.shift(),side=i%2?1:-1,row=Math.floor(i/2),d=out(b.k),u=b.k.door.u+side*(1.7+(row%4)*1.15),v=b.k.door.v+d*(1.6+Math.floor(row/4)*1.5+(row%2)*.5),q=at(b.k,u,v),from=at(b.k,u+side*far_,v+d*3)
  const o=pedestrian(scene,i%4,wardrobe(s.opened/1000%997*13+i*37|0),true);o.position.set(from.x,town.height(from.x,from.z),from.z);folk(o,{name:'Külaline'})
  b.people.push({o,q,from,i,turn:headingTo(q,at(b.k,b.k.door.u,b.k.door.v-d*3)),seed:i*1.7})
}
function end(b){
  for(const c of b.people)dispose(c.o);b.people.length=0;b.waits.length=0
  if(b.bits){dispose(b.bits);b.bits=null}if(b.show){b.show=null;buses[b.k.id].quiet()}
}
const m4=new T.Matrix4(),euler=new T.Euler(),bit={x:0,y:0,z:0,a:0,b:0},songs=Object.fromEntries(ids.map(id=>[id,{key:'',from:0,step:.15,events:tune}]))
function play(b,s,dt){
  const t=(now()-s.opened)/1000,d=far(b.k),q=door(b),y=town.height(q.x,q.z)
  if(b.waits.length&&t<R.show-20)gatherOne(b,s)
  for(const c of b.people){
    const j=c.o.userData.joints,to=t>R.show-9?c.from:c.q,o=c.o.position,dx=to.x-o.x,dz=to.z-o.z,l=Math.hypot(dx,dz),k=Math.sin(G.elapsed*7+c.seed)
    if(l>.12){const v=Math.min(l,2.6*dt);o.x+=dx/l*v;o.z+=dz/l*v;o.y=town.height(o.x,o.z);c.o.rotation.y=headingOf(dx,dz);const a=Math.sin(G.elapsed*8+c.seed)*.6;j.legs[0].rotation.x=a;j.legs[1].rotation.x=-a;j.arms[0].rotation.set(-a*.8,0,.05);j.arms[1].rotation.set(a*.8,0,-.05);continue}
    c.o.rotation.y=c.turn;j.legs[0].rotation.x=j.legs[1].rotation.x=0;o.y=town.height(o.x,o.z)+(c.i%3!==1?Math.max(0,k)*.14:0)
    if(c.i%3===0){j.arms[0].rotation.set(2.7,0,.25+.15*k);j.arms[1].rotation.set(2.7,0,-.25-.15*k)}else if(c.i%3===1){j.arms[0].rotation.set(1.15,0,-.18-.12*k);j.arms[1].rotation.set(1.15,0,.18+.12*k)}else{j.arms[0].rotation.set(.1,0,.1);j.arms[1].rotation.set(2.6,0,-.2-.3*k)}
    c.o.userData.eyes?.blink(G.elapsed)
  }
  const since=t-2;b.bits.visible=since>0&&since<14
  if(b.bits.visible){for(let i=0;i<140;i++){confettiAt(i,since,bit);euler.set(bit.a,bit.b,bit.a*.6);m4.makeRotationFromEuler(euler);m4.setPosition(q.x+bit.x*.7,y+bit.y,q.z+bit.z*.5);b.bits.setMatrixAt(i,m4)}b.bits.instanceMatrix.needsUpdate=true}
  const song=songs[b.k.id];song.key='project'+s.opened;song.from=s.opened/1000+1
  buses[b.k.id].play(t>1&&t<R.show-4?song:null,Math.max(0,1-Math.max(0,d-25)/110)*Math.min(1,Math.max(0,R.show-4-t)/3),now()/1000)
}

// ---- Frames.
let next=0
const told=new Set()
onFrame(304.95,dt=>{
  const t=performance.now()
  if(t>next){
    next=t+500;look()
    for(const b of near.values()){
      people(b);ribbon(b);const s=siteOf(b.k.id)
      if(showing(s)&&!b.show&&far(b.k)<260)begin(b,s);else if(b.show&&!showing(s))end(b)
    }
    // Whoever is in the city hears of an opening a little before it.
    for(const s of sites)if(s.phase==='wait'&&now()>s.openAt-10*60e3&&now()<s.openAt+60e3&&!told.has(s.run)&&p.room==='city'&&!w.game){told.add(s.run);toast(s.name+' avatakse kell '+R.open+' · '+kinds[s.kind].where)}
  }
  if(!near.size)return seldom
  for(const b of near.values()){
    if(b.arm)b.arm.rotation.y=now()/1000*.045%(2*Math.PI) // the same way for everybody
    for(let i=0;i<b.boats.length;i++){const m=b.boats[i],y=G.elapsed;m.rotation.z=.03*Math.sin(y*.9+i*1.7);m.position.y=(m.userData.y??=m.position.y)+.05*Math.sin(y*1.1+i)}
    if(b.man)live(b.man,dt,{see:distanceOf(b)<9?p:null,pose:'hips'})
    if(b.show)play(b,siteOf(b.k.id),dt)
  }
})
const distanceOf=b=>Math.hypot(p.x-b.man.g.position.x,p.z-b.man.g.position.z)
// After rides.js has gathered the walls of the frame (200).
onFrame(205.1,()=>{
  if(!near.size)return seldom
  if(w.game||p.room!=='city')return
  for(const b of near.values())if(far(b.k)<130)for(const o of b.walls)G.walls.push(o)
})
// No boat sails through the pier, the dredger or a moored boat (boats.js water).
G.projectIn=(x,z)=>{
  const b=near.get('harbour');if(!b)return false
  const {u,v}=local(b.k,x,z);if(v<-6||v>pier.to+3||Math.abs(u)>20)return false
  for(const o of b.walls)if(o.roofAt&&Math.abs((x-o.x)*o.c-(z-o.z)*o.s)<o.w/2+.2&&Math.abs((z-o.z)*o.c+(x-o.x)*o.s)<o.d/2+.2)return true
  for(const h of b.hulls)if(Math.abs(u-h.u)<h.w/2+.2&&Math.abs(v-h.v)<h.d/2+.2)return true
  return false
}
onPrompt(174.37,()=>{
  if(!free())return
  for(const id of ids){
    const k=kinds[id],s=siteOf(id);if(!s||!nearSpot(k,s.phase,p))continue
    if(!s.phase)return ask('E','Vaba krunt · alusta projekti',()=>show(id))
    if(stages.has(s.phase)&&holds(id)&&s.visits<R.most&&s.visitDay!==dayOf(now()))return ask('E','Vaata ehitus üle',()=>send('visit',{kind:id}))
    if(s.phase==='wait'&&holds(id)&&now()>=s.openAt)return ask('E','Lõika lint läbi',()=>send('ribbon',{kind:id}))
    const b=near.get(id)
    return ask('E',s.name+' · vaata projekti',()=>{if(b?.man&&!holds(id))say(b.man,idle,5);show(id)})
  }
})
testApi({projectSite:{get near(){return near},look,state:()=>[...near.values()].map(b=>({kind:b.k.id,at:b.q.at,up:b.q.up,skin:b.q.skin,walls:b.walls.length,y:b.y0,people:b.people.length,show:!!b.show,man:!!b.man}))}})
