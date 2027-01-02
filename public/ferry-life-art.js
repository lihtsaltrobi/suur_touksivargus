// B2421: what moves aboard a ferry that somebody is on or beside: who sells, the captain, the passengers, the gulls, crumbs and coins,
// the balls of the pit and what the glasses show far off. Places and motion: ferry-life-rules.js; who does what: ferry-life.js.
// One mesh a passenger and a gull, one draw for all the balls; a group per ferry, in its frame (x = v, z = -u).
import {T,group,box,cyl,orb,bake,walkerSteps,dispose,hinge} from './art.js'
import {begin} from './build-steps.js'
import {wardrobe} from './crowd.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {looks,dressedOn} from './vargamae-people.js'
import {lay} from './counter-goods.js'
import {serve} from './food-art.js'
import {bird,load as loadBirds,loaded as birdsIn} from './birds-art.js'
import {beast,load as loadBeasts,loaded as beastsIn} from './beasts-art.js'
import {tripKey} from './ferry-rules.js'
import {headingOf} from './facing.js'
import * as R from './ferry-life-rules.js'
import {outside} from './game.js'

const white=0xf2f0e8,navy=0x1d3a6e,gold=0xe0b64a
looks.praamikohvik={look:0,name:'Maire',at:{model:1,hair:3,hairColor:2,skin:0,gear:0,bag:3,jewel:0,tall:6,mass:7,fit:[1,4,4,5,2,2]},
  dress({body}){box(body,0x1f7f78,0,1.02,-.185,.34,.5,.03);box(body,0x1f7f78,0,1.33,-.19,.22,.16,.03);return {}}}
looks.praamipood={look:3,name:'Raivo',at:{model:0,hair:1,hairColor:3,skin:0,gear:0,bag:3,tall:6,mass:5,fit:[1,4,1,2,2,2]},
  dress({body}){box(body,0xa8323c,0,1.13,-.02,.47,.52,.33);box(body,white,.12,1.24,-.195,.12,.05,.01);return {}}}
looks.kapten={look:2,name:'Kapten Leemet',at:{model:0,hair:0,hairColor:6,skin:0,gear:5,bag:3,tall:6,mass:10,fit:[5,3,1,3,2,2]},
  dress({head,body}){
    // Over a beret, which presses the hair as under any hat (as the school cap of reaalkool.js).
    cyl(head,navy,0,1.83,0,.49,.13,.48);cyl(head,white,0,1.935,0,.57,.09,.56);box(head,0x16181d,0,1.765,-.26,.34,.022,.17).rotation.x=-.25;orb(head,gold,0,1.84,-.245,.08,.07,.03)
    orb(head,0xd9d6cd,0,1.575,-.13,.25,.17,.16);for(const s of [-1,1])box(body,gold,s*.17,1.455,0,.11,.02,.16);return {}}}

const ballMat=new T.MeshStandardMaterial({roughness:.5}),crumbMat=new T.MeshStandardMaterial({color:0xe7c98f,roughness:.9}),coinMat=new T.MeshStandardMaterial({color:0xe9bd45,roughness:.35,metalness:.4})
const ballGeo=new T.IcosahedronGeometry(R.ball,1),crumbGeo=new T.IcosahedronGeometry(.055,0),coinGeo=new T.CylinderGeometry(.06,.06,.016,12)
for(const g of [ballGeo,crumbGeo,coinGeo])g.userData.shared=true
const m4=new T.Matrix4(),tint=new T.Color()
// Put at a place of the ship.
const put=(o,u,v,y,a)=>{o.position.set(v,y,-u);if(a!==undefined)o.rotation.y=a}

// ---- The poses. j: the joints, k 0..1 how far into it, age: since the last throw.
const far={lean:{arms:[[1.02,0,.16],[1.02,0,-.16]],fore:[.34,.34],body:-.2},bino:{arms:[[1.45,0,.34],[1.45,0,-.34]],fore:[1.35,1.35],body:-.04}}
export function pose(j,way,t,deed,age){
  const p=far[way];if(!p)return
  for(const i of [0,1]){const [x,y,z]=p.arms[i];j.arms[i].rotation.set(x+.02*Math.sin(t*1.3+i),y,z);j.forearms[i].rotation.set(p.fore[i],0,0)}
  if(way==='lean'){
    j.legs[1].rotation.x=-.16;j.shins[1].rotation.x=-.2;let turn=0
    if((deed==='feed'||deed==='coin')&&age>=0&&age<.95){
      // Back over the shoulder, then out over the rail.
      const back=Math.min(1,age/(R.swing*.7)),go=Math.max(0,Math.min(1,(age-R.swing*.7)/.16)),rest=Math.max(0,(age-.55)/.4)
      const x=1.02+back*1.5*(1-go)+go*.75*(1-rest);j.arms[1].rotation.set(x,0,-.16-.3*back*(1-rest));j.forearms[1].rotation.set(.34+1.2*back*(1-go),0,0);turn=(.32*back*(1-go)-.2*go)*(1-rest)
    }
    j.body.rotation.set(p.body,turn,0)
  }else j.body.rotation.x=p.body
  hinge(j.body)
}
// Where a throw leaves the hand of who leans at l, and where it is now: outwards along the yaw a.
export function flight(l,e,age){const q=R.thrown(e,age);return q&&{x:l.x-Math.sin(l.a)*q.out,y:l.y+q.up,z:l.z-Math.cos(l.a)*q.out,spin:q.spin||0}}

// What only the ferries sell, as it stands on the counter: the little ferry, the lighthouse in a bottle, the rack of postcards.
const own={
  praamike(g){
    box(g,0xc89a62,0,.045,0,.34,.06,.12);box(g,0x2f6fae,0,.02,0,.345,.03,.125);box(g,0xf1ead9,0,.1,0,.2,.05,.1);box(g,0xf1ead9,.03,.145,0,.07,.04,.09);cyl(g,0xd9432a,-.05,.15,0,.03,.06,.03);for(const s of [-1,1])box(g,0xc89a62,s*.165,.085,0,.02,.04,.11)
  },
  majakas(g){ // lying on two blocks, the tower inside at the thick end
    for(const s of [-1,1])box(g,0x6b4a2e,s*.08,.015,0,.03,.03,.12)
    box(g,0x3d8fb5,-.02,.055,0,.2,.03,.09);cyl(g,white,-.05,.115,0,.04,.1,.04);cyl(g,0xd9432a,-.05,.13,0,.043,.025,.043);cyl(g,0xd9432a,-.05,.175,0,.03,.025,.03)
    for(const z of [-1,1])box(g,0xa9d3cf,-.02,.1,z*.06,.24,.012,.008);for(const y of [.045,.19])box(g,0xa9d3cf,-.02,y,0,.24,.008,.1)
    box(g,0xa9d3cf,.13,.115,0,.07,.05,.05);box(g,0xb98a55,.18,.115,0,.035,.04,.04)
  },
  postkaart(g){
    box(g,0x6b4a2e,0,.015,0,.3,.03,.14)
    for(const [x,y,z,t] of [[-.07,.12,.03,-.16],[.07,.12,.03,-.16],[0,.2,-.03,-.16]]){const k=group(g,x,y,z);k.rotation.x=t;box(k,white,0,0,0,.14,.1,.006);box(k,0x8cc7e6,0,.014,.004,.124,.054,.004);box(k,0x2d6f9e,0,-.025,.004,.124,.03,.004);box(k,white,x?.01:-.02,-.004,.007,.05,.014,.004)}
  }
}
const shelf=q=>q.id==='cafe'?R.cafe.menu:[...R.shop.menu,{id:'postkaart'}].map(i=>own[i.id]?{...i,draw:g=>{const k=group(g);own[i.id](k);k.scale.setScalar(1.15);bake(k,'praamipood-'+i.id)}}:i)

// ---- One ferry's life.
export function make(s){
  const g=group(outside);g.name='praami elu '+s.name
  const o={id:s.id,size:s.size,g,folk:group(outside),people:new Map(),making:null,gulls:[],seals:[],goods:{},sellers:{},shots:[],busy:true,key:'',anchors:[]}
  for(const q of R.tills(s.size)){
    const c=group(g,q.counter.v,q.y,-q.u,Math.PI/2);o.goods[q.id]=lay(c,shelf(q),{y:q.counter.y,z:-.02,from:q.counter.from,to:q.counter.to-.7,most:.62})
    o.goods[q.id].talk=group(c,q.counter.to,q.counter.y+.05,0)
    o.sellers[q.id]=worker(o,q.id==='cafe'?'praamikohvik':'praamipood',q.seller.u,q.seller.v,q.y+.1,q.seller.a)
  }
  const pit=R.pit(s.size)
  if(pit){
    o.pit=pit;o.balls=R.fill(pit);const m=o.ballMesh=new T.InstancedMesh(ballGeo,ballMat,o.balls.length);m.name='pallimeri';m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false
    o.balls.forEach((b,i)=>m.setColorAt(i,tint.setHex(R.colours[b.c])));m.position.set(pit.v,pit.y,-pit.u);g.add(m)
    // What is under the top row: one plain bed, so that no floor shows between them.
    o.bed=box(g,0xa9532a,pit.v,pit.y+pit.fill-.3,-pit.u,pit.w,.16,pit.l)
    const k=o.snorkel=group(g);cyl(k,0xf0bd33,0,.16,0,.05,.42,.05);orb(k,0xd9432a,0,.38,0,.075,.07,.075);const bend=cyl(k,0xf0bd33,0,-.02,-.07,.05,.16,.05);bend.rotation.x=Math.PI/2
    box(k,0x22252b,0,-.02,-.17,.2,.13,.06);box(k,0x8fd0e6,0,-.01,-.205,.16,.08,.01);bake(k,'praami-snorkel')
  }
  return o
}
function worker(o,id,u,v,y,a){const g=group(o.g);put(g,u,v,y,a);const body=dressedOn(g,id),at=new T.Object3D();outside.add(at);at.userData.over=2.02;o.anchors.push(at);return {g,j:body.userData.joints,body,at,a,wave:0}}
export function drop(o){for(const q of o.people.values())q.actor.removeFromParent();dispose(o.folk);o.folk.removeFromParent();for(const a of o.anchors)a.removeFromParent();dispose(o.g);o.g.removeFromParent()}

const spare={}
// Everything of ferry s this frame. near: metres of the camera; me: {u,v,y} of this player or null; here: everybody aboard by the
// snapshot [{x,y,z,a,w,e,t,pace}]; t: the shared clock in seconds.
export function draw(o,s,{t,dt,near,here,base}){
  const {g}=o;g.position.set(s.x,base,s.z);g.rotation.y=s.a;g.updateMatrixWorld()
  const since=s.doing==='merel'?lineSail(s)-s.arrives:-1,inside=near<46
  crew(o,s,t,inside,dt)
  passengers(o,s,t,since,near<70,base,here)
  birds(o,s,t,here,dt)
  sea(o,s,t)
  if(o.pit){o.ballMesh.visible=o.bed.visible=near<34;if(near<34)play(o,t,here,dt);else o.snorkel.visible=false}
  throws(o,s,t,here,dt)
}
let sails=null
export const useLines=l=>{sails=l}
const lineSail=s=>sails[s.line].sail
function crew(o,s,t,inside,dt){
  const list=Object.values(o.sellers)
  for(const q of list){
    q.g.visible=inside;if(!inside)continue
    poseNpc(q.j,0,0,t+q.a*3)
    // A cloth over the counter now and then; a cup handed over when something is bought.
    const k=Math.max(0,Math.sin(t*.35+q.g.position.z))**6,w=q.wave=Math.max(0,q.wave-dt)
    if(w>0){const u=Math.sin(Math.PI*Math.min(1,(1.1-w)/1.1));q.j.arms[1].rotation.set(.3+.95*u,0,.05);q.j.forearms[1].rotation.set(.95-.55*u,0,0);q.j.body.rotation.x=-.14*u;hinge(q.j.body)}
    else if(k>.05){q.j.arms[1].rotation.set(.3+.45*k,0,.18*Math.sin(t*5)*k);q.j.forearms[1].rotation.set(.9*k,0,0);q.j.body.rotation.x=-.16*k;hinge(q.j.body)}
    else q.j.forearms[0].rotation.x=.25
  }
  const c=R.captainAt(s);o.captain??=worker(o,'kapten',c.u,c.v,c.y,c.a);const q=o.captain;q.g.visible=inside
  if(inside){
    // In the chair: the seat is .72 up; the hands on the levers, now and then a look to the side.
    put(q.g,c.u,c.v,c.y+.72,c.a+(q.see||0));q.body.position.y=-.73;const {legs,shins,arms,forearms,body}=q.j;poseNpc(q.j,0,0,t)
    for(const i of [0,1]){legs[i].rotation.set(1.5,0,i?.1:-.1);shins[i].rotation.set(-1.35,0,0);arms[i].rotation.set(.62+.05*Math.sin(t*.8+i*2),0,i?-.08:.08);forearms[i].rotation.set(.75,0,0)}
    if(q.pull>0){q.pull-=dt;arms[1].rotation.x=1.9;forearms[1].rotation.x=.5}
    body.rotation.x=-.03;hinge(body)
  }
  for(const q of [...list,o.captain])q.g.getWorldPosition(q.at.position)
}
// The stride goes by the deck, not by the sea under it.
const deck={position:{x:0,z:0},userData:null}
function passengers(o,s,t,since,near,base,here){
  const key=tripKey(s),list=near&&since>=0?R.passengers(s.size,key,lineSail(s)):[]
  if(o.key!==key){o.key=key;o.making=null}
  const keep=new Set();let made=false
  for(const q of list){
    const at=R.passengerAt(q,since,spare);if(!at)continue
    const id=key+q.i;keep.add(id);let n=o.people.get(id)
    if(!n){
      if(made||o.making&&o.making.id!==id)continue
      made=true
      if(!o.making){const look=q.seed%48;o.making={id,steps:walkerSteps(new T.Group(),look%4,wardrobe(look),true)}}
      begin();const {done,value}=o.making.steps.next();if(!done)continue
      o.making=null;o.folk.add(value);n={actor:stand(value),food:null}
      folk(value,{name:'Reisija',lines:['Ma ostsin kohvi ja nüüd kõigub.','Kas see seal on juba saar?','Auto jäi alla. Koer jäi autosse. Ei, koer on siin.']})
      o.people.set(id,n)
    }
    const {actor}=n,j=actor.userData.joints
    // They stand in the town, not in the ferry's group: what hits them looks for them there (folk.js). One who lies goes along.
    if(!isDown(actor)){n.u=at.u;n.v=at.v;n.y=at.y-(at.k==='seat'?.73:0);n.a=at.a}
    const c=Math.cos(s.a),z=Math.sin(s.a);actor.position.set(s.x+n.v*c-n.u*z,base+n.y,s.z-n.v*z-n.u*c)
    if(isDown(actor))continue
    actor.rotation.y=s.a+n.a
    const eats=at.k==='seat'&&at.eats
    if(eats&&!n.food)n.food=serve(j,q.seed%3?'cup':'sandwich',1,0);else if(!eats&&n.food){dispose(n.food);n.food=null}
    if(at.k==='walk'){deck.position.x=at.v;deck.position.z=-at.u;deck.userData=actor.userData;stepNpc(deck,t,q.seed%100*.07);continue}
    poseNpc(j,0,0,t+q.seed%9,actor.userData.stride);if(actor.userData.gait)actor.userData.gait=undefined
    if(at.k==='seat'){
      for(const i of [0,1]){j.legs[i].rotation.set(1.53,0,0);j.shins[i].rotation.set(-1.52,0,0);j.arms[i].rotation.set(.5,0,0);j.forearms[i].rotation.set(.35,0,0)}
      if(eats){const up=Math.max(0,Math.sin(t*.45+q.seed))**8,x=.55+.5*up,b=1.05+.55*up;j.arms[1].rotation.set(x,.3*up,-.12-.2*up);j.forearms[1].rotation.set(b,0,0);n.food.rotation.x=-(x+b)+(q.seed%3?.8*up:0)}
    }else{
      // Every other one at the rail has bread along for the gulls.
      const c=(t+q.seed%13)%13,throws=q.seed%2&&at.since>4&&at.until>4&&s.speed>1.5
      pose(j,'lean',t+q.seed%7,throws?'feed':'',c);if(throws&&c<4)here.push({x:at.v,y:at.y,z:-at.u,a:at.a,w:'lean',e:'feed',t:(t-c)*1000})
    }
    j.body.rotation.y=.12*Math.sin(t*.21+q.seed)
  }
  for(const [id,n] of o.people)if(!keep.has(id)&&!isDown(n.actor)){n.actor.removeFromParent();o.people.delete(id)}
}

// ---- Gulls.
function birds(o,s,t,here,dt){
  const on=s.doing==='merel'&&s.speed>1.5
  if(!on){for(const b of o.gulls)b.visible=false;return}
  if(!birdsIn())return loadBirds()
  const dir=R.ahead(s),list=o.spots??=[]
  while(o.gulls.length<R.gulls)o.gulls.push(bird(o.g,'kajakas'))
  for(let i=0;i<R.gulls;i++)list[i]=R.gullAt(s.size,i,t,dir)
  // Whoever throws bread has the one that was nearest then.
  for(const q of here)if(q.e==='feed'&&q.w==='lean'){
    const age=t-q.t/1000;if(age<0||age>4)continue
    const was=Array.from({length:R.gulls},(_,i)=>R.gullAt(s.size,i,q.t/1000,dir)),i=R.taker(was,{u:-q.z,v:q.x,y:q.y}),k=R.dive(age);if(!k)continue
    const b=flight(q,'feed',R.swing+R.meets),g=list[i],before=g.u;g.u+=(-b.z-g.u)*k;g.v+=(b.x-g.v)*k;g.y+=(b.y-.12-g.y)*k+Math.sin(Math.PI*k)*.25
    const next=R.dive(age+.05);if(next!==k&&k<.97)g.a=R.facing(((-b.z)-list[i].u)*(next>k?1:-1)+dir*.6,(b.x-list[i].v)*(next>k?1:-1));g.flap=true;g.bank=0
  }
  for(let i=0;i<R.gulls;i++){
    const b=o.gulls[i],q=list[i];b.visible=true;put(b,q.u,q.v,q.y)
    const turn=R.wrap(q.a-b.rotation.y);b.rotation.y+=Math.abs(turn)>2.5&&!b.userData.flew?turn:turn*Math.min(1,dt*5);b.userData.flew=true;b.rotation.z=q.bank;b.scale.setScalar(1.15)
    b.userData.pose(q.flap?'fly':'soar',t+i*.37,2.6)
  }
}
// ---- Seals, and what of them the glasses can name: o.seen.
function sea(o,s,t){
  const list=R.seals(s,t)
  if(list.length&&!beastsIn()){loadBeasts();return}
  while(o.seals.length<list.length)o.seals.push(beast(o.g,'hallhuljes'))
  o.seals.forEach((b,i)=>{const q=list[i];b.visible=!!q;if(!q)return;b.userData.pose('swim');put(b,q.u,q.v,-s.deck-.75+.62*q.up+.05*Math.sin(t*1.4+i),q.a);b.rotation.x=.34;b.scale.setScalar(1.25)})
  o.sealsAt=list
}
// ---- The ball pit.
function play(o,t,here,dt){
  const q=o.pit,bodies=o.bodies??=[];bodies.length=0
  for(const h of here)if(R.inPit(o.size,{u:-h.z,v:h.x,y:h.y},.1)){
    const u=-h.z-q.u,v=h.x-q.v;bodies.push({u,v,r:.5,pace:h.pace||0})
    if(h.e==='splash'&&h.key&&o.splashed?.[h.key]!==h.t){(o.splashed??={})[h.key]=h.t;if(t-h.t/1000<3){const n=R.splash(o.balls,u,v,h.t%997);o.flew=(o.flew||0)+n;o.onSplash?.(n)}}
  }
  // Those on the floor are kicked by whoever walks there.
  for(const h of here){const u=-h.z-q.u,v=h.x-q.v;for(const b of o.balls)if(b.out&&b.y<.4&&Math.hypot(b.u-u,b.v-v)<.42&&Math.abs(h.y-q.y)<.5){const d=Math.hypot(b.u-u,b.v-v)||1;b.su=(b.u-u)/d*3.4;b.sv=(b.v-v)/d*3.4;b.sy=1.2}}
  const k=R.snorkel(t,bodies),on=o.snorkel;on.visible=!!k&&k.up>.02
  if(k){put(on,q.u+k.u,q.v+k.v,q.y+q.fill-.5+.5*k.up,k.a);if(k.up>.3)bodies.push({u:k.u,v:k.v,r:.27,pace:.2})}
  let left=Math.min(.1,dt),moved=false;while(left>1e-4){const d=Math.min(.02,left);moved=R.roll(o.balls,q,bodies,d)||moved;left-=d}
  if(!moved&&!o.busy)return
  o.busy=moved
  o.balls.forEach((b,i)=>o.ballMesh.setMatrixAt(i,m4.makeTranslation(b.v,b.y,-b.u)));o.ballMesh.instanceMatrix.needsUpdate=true
}
// ---- Crumbs and coins in the air.
function throws(o,s,t,here,dt){
  let n=0
  for(const h of here){
    if(h.w!=='lean'||h.e!=='feed'&&h.e!=='coin')continue
    const age=t-h.t/1000,at=age<3&&flight(h,h.e,age);if(!at||at.y<-s.deck-.1)continue
    let m=o.shots[n];if(!m){m=new T.Mesh(crumbGeo,crumbMat);o.g.add(m);o.shots.push(m)}
    n++;m.visible=true;m.geometry=h.e==='coin'?coinGeo:crumbGeo;m.material=h.e==='coin'?coinMat:crumbMat;m.position.set(at.x,at.y,at.z);m.rotation.set(at.spin,at.spin*.3,0);m.scale.setScalar(h.e==='coin'?1.25:1)
  }
  for(let i=n;i<o.shots.length;i++)o.shots[i].visible=false
}

// ---- What lies far off, for the glasses only: an island as a low dark line with its trees, a lighthouse as a tower. They stand nearer
// than they are and smaller by as much, in the colour of the haze, so nothing of the far land has to be loaded.
const landMat=new T.MeshBasicMaterial({vertexColors:true,fog:false});let horizon=null
const stands=2600
function island(q,n){
  const pos=[],col=[],c=new T.Color(),wide=q.wide,steps=q.tower?2:26
  const quad=(x0,x1,y0a,y0b,y1a,y1b,hex,hex2=hex,z=0)=>{const v=[[x0,y0a],[x1,y0b],[x1,y1b],[x0,y1a]],h=[hex,hex,hex2,hex2];for(const k of [0,1,2,0,2,3]){pos.push(v[k][0],v[k][1],z);c.setHex(h[k]);col.push(c.r,c.g,c.b)}}
  if(!q.tower){
    const top=i=>{const k=i/steps,e=Math.sin(Math.PI*Math.max(.02,Math.min(.98,k)))**.5;return e*(13+9*R.luck(q.id,i)+5*Math.sin(i*1.3+n))}
    for(let i=0;i<steps;i++){const x0=(i/steps-.5)*wide,x1=((i+1)/steps-.5)*wide;quad(x0,x1,-2,-2,2.2,2.2,0xcfc8b4);quad(x0,x1,2.2,2.2,top(i)+2,top(i+1)+2,0x5c7468,0x71897c)}
  }else{
    const h=q.h,r=q.r;quad(-60,60,-2,-2,4,4,0xb9b6a6);quad(-60,60,4,4,9,7,0x6a8074)
    quad(-r,r,4,4,h*.86,h*.86,q.colour,q.colour,1);quad(-r*1.25,r*1.25,h*.86,h*.86,h*.9,h*.9,0x4a4e55,0x4a4e55,1);quad(-r*.6,r*.6,h*.9,h*.9,h,h,0xf3e9c0,0xf3e9c0,1);quad(-r*.8,r*.8,h,h,h+r*.9,h+r*.9,0x9a3a30,0x9a3a30,1)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const m=new T.Mesh(geo,landMat);m.frustumCulled=false;m.renderOrder=-1;return m
}
const widths={viirelaid:620,kesselaid:1700,hobulaid:1300,vohilaid:2300,vormsi:5200,muhu:5200,hiiumaa:6500,kihnu:4200,manilaid:2100,sorgu:240}
// on: the glasses are up. from: the camera {x,y,z}, sea: its level; lights: the towers' own sizes; light 0..1, haze: the fog's colour.
export function lands(on,from,sea,lights,light,haze){
  if(!on){if(horizon)horizon.visible=false;return}
  if(!horizon){horizon=group(outside);horizon.name='silmapiir';R.sights.filter(q=>q.far).forEach((q,n)=>{const l=q.tower&&lights.find(k=>'tuli-'+k.id===q.id),m=island({...q,wide:widths[q.id]||600,h:(l?.h||24)+12,r:(l?.r0||3)+1.2,colour:l?.colour??0xe8e4da},n);m.userData.sight=q;horizon.add(m)})}
  // The drawn sea ends in the haze; from there to the horizon a band stands for the rest of it, as dark
  // against the sky as the drawn sea's last waves, and paler farther off. It keeps its depth: the sky is drawn last, where nothing stands.
  horizon.userData.band||=(()=>{const g=new T.CylinderGeometry(stands+90,stands+90,1,72,1,true),c=new Float32Array(g.attributes.position.count*3),far=new T.Color(.84,.87,.89),by=new T.Color(.61,.62,.63);for(let i=0;i<c.length/3;i++)(g.attributes.position.getY(i)>0?far:by).toArray(c,i*3);g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.BackSide}));m.frustumCulled=false;m.renderOrder=-2;m.name='mere serv';horizon.add(m);return m})()
  const band=horizon.userData.band;band.scale.y=80;band.position.set(from.x,from.y-40-.4,from.z);band.material.color.copy(haze)
  horizon.visible=true;landMat.color.copy(tint.setScalar(.16+.84*light))
  for(const m of horizon.children){
    const q=m.userData.sight;if(!q)continue
    const dx=q.x-from.x,dz=q.z-from.z,d=Math.hypot(dx,dz);m.visible=d<q.far&&d>900;if(!m.visible)continue
    const k=Math.min(1,stands/d);m.position.set(from.x+dx*k,sea,from.z+dz*k);m.position.y=from.y+(sea-from.y)*k;m.scale.setScalar(k);m.rotation.y=headingOf(dx,dz)
  }
}
export const horizonOf=()=>horizon
