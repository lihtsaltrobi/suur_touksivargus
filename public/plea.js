// B2433: a person in need, seen and understood without a word over the head (plea-rules.js): they stand in a scene that shows what is
// wrong, notice the player, wave, and near by say one line. For chores.js now, and for whoever else has somebody waiting (docs/chores.md).
//   const c=yield* raising({key,x,z,a,who,look,at,does,sits,left,says,set,solids})   in steps (build-steps.js), or finish(raising(…))
//   c.fill(key,draw): the one mesh that shows how far the work is · c.live(dt,{asks,aim}): each picture while the player is near ·
//   c.say(text) · c.thank(text) · c.turn: they are pleased from now on · c.clear()
// Costs: the person, the scene, what was brought and by night the lantern are a draw each. Nothing happens beyond `far` metres.
import {T,group,box,walkerSteps,bakedGeometry,wear,painted,litLevel,dispose} from './art.js'
import {posed} from './plea-pose.js'
import {towards,step as turnHead} from './head-turn-rules.js'
import {headingTo} from './facing.js'
import {folk,isDown} from './folk.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {setExtras,slab,toWorld} from './props-rules.js'
import {gestures,mirrored,blend,idleAt,mind,notice,line,far,SAY,SEAT} from './plea-rules.js'
import {G,p,w,town,outside,distance} from './game.js'

// What a drawing makes, as one mesh in o; worn like every baked shape (prims-art.js), so equal scenes share it.
export function baked(o,key,draw){
  const shape=wear('plea:'+key,()=>{const g=new T.Group();draw(g);return bakedGeometry([g])}),m=new T.Mesh(shape,painted)
  m.userData.model=shape;m.castShadow=m.receiveShadow=true;o.add(m);return m
}
// A thing on the ground at q, leaning with the slope as far as such a thing can stand.
const most=.17
export function settle(o,q,span=1.4){
  const h=(u,v)=>{const s=toWorld(q.x,q.z,q.a||0,u,v);return town.height(s.x,s.z)},lean=(a,b)=>Math.max(-most,Math.min(most,Math.atan((a-b)/(2*span))))
  o.position.set(q.x,town.height(q.x,q.z),q.z);o.rotation.set(-lean(h(0,span),h(0,-span)),q.a||0,lean(h(span,0),h(-span,0)),'YXZ')
}
export const solidsAt=(q,list=[])=>{const y=town.height(q.x,q.z);return list.map(([u,v,wide,deep,high])=>{const s=toWorld(q.x,q.z,q.a||0,u,v);return slab(s.x,s.z,wide,deep,y+high,q.a||0)})}
// B2433: a lantern beside whoever waits, so that they are found in the dark too: its iron is in the scene's mesh, its light a mesh of its
// own, all of them alike, that shows at night: the flame and a soft ring of light on the ground.
const lantern=(g,[u,v,y=0])=>{const c=0x2e333b;box(g,c,u,y+.02,v,.24,.05,.24);box(g,c,u,y+.4,v,.26,.05,.26);box(g,c,u,y+.45,v,.14,.07,.14);for(const a of [-1,1])for(const b of [-1,1])box(g,c,u+a*.1,y+.2,v+b*.1,.025,.36,.025);box(g,0xffe3ac,u,y+.2,v,.13,.26,.13)}
const glow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
let glowing=null
function light(g,[u,v,y=0]){
  if(!glowing){
    const pos=[],colour=[],index=[],put=(x,y,z,a)=>{pos.push(x,y,z);colour.push(1,.72,.34,a);return pos.length/3-1}
    for(const [r,low,high] of [[.075,.06,.35],[.13,.03,.38]])for(let i=0;i<4;i++){const q=k=>[Math.sin(k*Math.PI/2+.785)*r*1.41,Math.cos(k*Math.PI/2+.785)*r*1.41],[a,b]=q(i),[c,d]=q(i+1),k=r<.1?1:.35,n=put(a,low,b,k);put(c,low,d,k);put(c,high,d,k);put(a,high,b,k);index.push(n,n+1,n+2,n,n+2,n+3)}
    const mid=put(0,.05,0,.34),N=20;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;put(Math.sin(a)*.8,.05,Math.cos(a)*.8,.2);put(Math.sin(a)*2.2,.05,Math.cos(a)*2.2,0)}
    for(let i=0;i<N;i++){const a=mid+1+i*2,b=mid+1+(i+1)%N*2;index.push(mid,a,b,a,a+1,b,b,a+1,b+1)}
    glowing=new T.BufferGeometry();glowing.setAttribute('position',new T.Float32BufferAttribute(pos,3));glowing.setAttribute('color',new T.Float32BufferAttribute(colour,4));glowing.setIndex(index);glowing.computeVertexNormals()
  }
  const m=new T.Mesh(glowing,glow);m.userData.model=glowing;m.position.set(u,y,v);m.visible=false;m.name='latern';g.add(m);return m
}
// The same lantern beside somebody who has no scene of their own (calling.js), lit: for the dark only.
export function lanternAt(fig,at=[-.6,.1]){
  const o=group(outside,fig.position.x,fig.position.y,fig.position.z,fig.rotation.y);o.name='Latern'
  baked(o,'latern'+at.join(),g=>lantern(g,at));light(o,at).visible=true;return o
}
const seen=new T.Vector3()
export function* raising(o){
  const {key,x,z,a,who,look,at=[0,0],does=['stand'],sits=false,says=[],seed=0}=o,home={x,z,a}
  const body=yield* walkerSteps(new T.Group(),1,look);yield
  const g=group(outside,x,0,z,a);g.name=who;settle(g,home)
  const lamp=o.lamp||[at[0]-.55,at[1]+.1]
  if(o.set){baked(g,o.set[0],g=>{o.set[1](g);lantern(g,lamp)});yield}
  const shine=light(g,lamp)
  const spot=toWorld(x,z,a,...at),fig=group(outside,spot.x,town.height(spot.x,spot.z),spot.z,a)
  fig.add(body);body.name=who;fig.name=who;fig.userData.joints=body.userData.joints
  const now=gestures[sits?'sit':'stand'](0),s=mind(),head={yaw:0,pitch:0},scale=body.scale.y
  let stock=null,stockKey='',t=seed%20,pleased=0,placed=0,says2=null
  const place=()=>{
    settle(g,home)
    fig.position.set(spot.x,sits?g.localToWorld(seen.set(at[0],0,at[1])).y+SEAT+.1-.91*scale:town.height(spot.x,spot.z),spot.z)
    if(o.solids)setExtras('plea:'+key,solidsAt(home,o.solids))
  }
  const pose=(name,time,dt)=>{
    const to=gestures[name](time);if(sits)to[17]=1 // whoever sits cheers and bows sitting
    posed(body.userData.joints,blend(now,o.left?mirrored(to):to,dt),G.elapsed,head)
  }
  folk(fig,{name:who,model:body,role:true,talk:false,lines:says,off:sits?[0,.75]:undefined})
  place();pose(sits?does[0]:'stand',0,9);outside.updateMatrixWorld()
  const c={
    key,g,fig,home,spot,mind:s,who,
    // How much of the work shows: drawn anew only when the key is another.
    fill(k,draw){if(k===stockKey)return false;stockKey=k;if(stock)dispose(stock);stock=k?baked(g,k,draw):null;return true},
    down:()=>isDown(fig),
    say(text,long=SAY(text)){clearBubbles(fig);return bubble(fig,text,long,fig,true)},
    thank(text){pleased=G.elapsed;says2=text&&{text,until:G.elapsed+4}},
    get pleased(){return pleased},
    // asks: whether they still wait for somebody · aim: what they point at · shows: a gesture for now · free: whether they speak.
    live(dt,{asks=true,aim=null,shows='',free=true}={}){
      const d=distance(spot)
      shine.visible=litLevel.value>.25
      if(d>far||isDown(fig))return
      t+=dt
      if(G.elapsed>placed){placed=G.elapsed+2;place()} // the ground may come later than they do
      const n=asks?notice(s,d,t,{sits}):null;let name=idleAt(does,t),face=n?.face
      if(pleased){const k=G.elapsed-pleased;name=k<2.2?'cheer':k<6.5?'thanks':'stand';face=d<25;if(says2&&c.say(says2.text)||says2&&G.elapsed>says2.until)says2=null}
      else if(shows&&!sits)name=shows
      else if(n?.does)name=n.does
      else if(!asks)name=sits?'sit':'stand'
      if(n?.says&&free){const was=s.n,text=line(s,says,t,seed);if(!c.say(text)){s.n=was;s.quiet=t+1}}
      // One who points looks back at the player; whoever sits only turns the head.
      const point=name==='point'&&aim,to=point?headingTo(spot,aim):face?headingTo(spot,p):a
      if(!sits){const by=Math.atan2(Math.sin(to-fig.rotation.y),Math.cos(to-fig.rotation.y));fig.rotation.y+=by*Math.min(1,dt*5)}
      const dx=p.x-spot.x,dz=p.z-spot.z,y=fig.rotation.y,sn=Math.sin(y),cs=Math.cos(y)
      turnHead(head,face&&d<12&&name!=='map'?towards(dx*cs-dz*sn,p.y-fig.position.y+(p.ride?0:sits?.3:0),-dx*sn-dz*cs,true):null,dt)
      pose(name,t,dt);body.userData.eyes.blink(G.elapsed)
    },
    clear(){clearBubbles(fig);dispose(g);dispose(fig);if(o.solids)setExtras('plea:'+key,[])},
  }
  return c
}
// The soft shine round what may be picked up now: a ring on the ground at each place, as in the missions, all of them one mesh.
const shine=new T.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide})
export function glints(list,r=.62){
  const N=28,pos=[],index=[]
  for(const q of list){
    const from=pos.length/3
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2;for(const k of [r-.1,r]){const x=q.x+Math.sin(a)*k,z=q.z+Math.cos(a)*k;pos.push(x-list[0].x,town.height(x,z)+.07-town.height(list[0].x,list[0].z),z-list[0].z)}}
    for(let i=0;i<N;i++){const a=from+i*2,b=from+(i+1)%N*2;index.push(a,a+1,b,b,a+1,b+1)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals()
  const m=new T.Mesh(geo,shine);m.userData.tileGeometry=true;m.name='sära';const o=group(outside,list[0].x,town.height(list[0].x,list[0].z),list[0].z);o.name='sära';o.add(m);return o
}
// The same ring as a part of o, for a thing that is moved or taken with o.
export function halo(o,r=.7){const m=new T.Mesh(round(r),shine);m.userData.model=m.geometry;m.position.y=.07;m.name='sära';o.add(m);return m}
const rounds=new Map(),round=r=>{let g=rounds.get(r);if(!g){rounds.set(r,g=new T.RingGeometry(r-.1,r,28));g.rotateX(-Math.PI/2)}return g}
export const shimmer=time=>{shine.opacity=.5+.3*Math.sin(time*3.2)}
// A thing the player carries, on foot, once the figure has its pose: with a handle `hang` metres over its foot in the right hand, else
// before the chest on both arms.
const palm=new T.Vector3()
export function inHands(o,hang=0){
  const j=G.actors.get('me')?.body?.userData.joints
  o.visible=!!j?.body&&!p.ride&&!w.game&&!p.swimming
  if(!o.visible)return
  if(hang){j.forearms[1].updateWorldMatrix(true,false);j.forearms[1].localToWorld(palm.set(0,-.4,-.04));palm.y-=hang}
  else{
    for(const i of [0,1]){const k=i?1:-1;j.arms[i].rotation.set(.66,0,k*-.02);j.forearms[i].rotation.set(.92,0,k*-.12)}
    j.body.updateWorldMatrix(true,false);j.body.localToWorld(palm.set(0,1.13,-.5))
  }
  o.position.copy(palm);o.rotation.y=p.a
}
