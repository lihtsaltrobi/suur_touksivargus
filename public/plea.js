// B2433: a person in need, seen and understood without a word over the head (plea-rules.js): they stand in a scene that shows what is
// wrong, notice the player, wave, and near by say one line. For chores.js now, and for whoever else has somebody waiting (docs/chores.md).
//   const c=yield* raising({key,x,z,a,who,look,at,does,sits,left,says,set,solids})   in steps (build-steps.js), or finish(raising(…))
//   c.fill(key,draw): the one mesh that shows how far the work is · c.live(dt,{asks,aim}): each picture while the player is near ·
//   c.say(text) · c.thank(text) · c.turn: they are pleased from now on · c.clear()
// Costs: the person, the scene and what was brought are a draw each. Nothing happens beyond `far` metres.
import {T,group,walkerSteps,bakedGeometry,wear,painted,dispose} from './art.js'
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
const seen=new T.Vector3()
export function* raising(o){
  const {key,x,z,a,who,look,at=[0,0],does=['stand'],sits=false,says=[],seed=0}=o,home={x,z,a}
  const body=yield* walkerSteps(new T.Group(),1,look);yield
  const g=group(outside,x,0,z,a);g.name=who;settle(g,home)
  if(o.set){baked(g,o.set[0],o.set[1]);yield}
  const spot=toWorld(x,z,a,...at),fig=group(outside,spot.x,town.height(spot.x,spot.z),spot.z,a)
  fig.add(body);body.name=who;fig.name=who;fig.userData.joints=body.userData.joints
  const now=gestures[sits?'sit':'stand'](0),s=mind(),head={yaw:0,pitch:0},scale=body.scale.y
  let stock=null,stockKey='',t=seed%20,pleased=0,placed=0,says2=null
  const place=()=>{
    settle(g,home)
    fig.position.set(spot.x,sits?g.localToWorld(seen.set(at[0],0,at[1])).y+SEAT+.1-.91*scale:town.height(spot.x,spot.z),spot.z)
    if(o.solids)setExtras('plea:'+key,solidsAt(home,o.solids))
  }
  const pose=(name,time,dt)=>posed(body.userData.joints,blend(now,o.left?mirrored(gestures[name](time)):gestures[name](time),dt),G.elapsed,head)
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
export const shimmer=time=>{shine.opacity=.5+.3*Math.sin(time*3.2)}
// A thing in the player's hands, before the chest (on foot).
const palm=new T.Vector3()
export function inHands(o,low=.1,ahead=.42){
  const j=G.actors.get('me')?.body?.userData.joints
  if(j?.body){palm.set(0,1.05-low,-ahead);j.body.localToWorld(palm)}else palm.set(p.x-Math.sin(p.a)*ahead,p.y+.95-low,p.z-Math.cos(p.a)*ahead)
  o.position.copy(palm);o.rotation.y=p.a;o.visible=!p.ride&&!w.game
}
