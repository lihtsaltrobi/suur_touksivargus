// B1785: the scene at the Anne canal in Tartu (anne-beach-rules.js): the crocodile Muki and the boa Sall, their owners, the
// lifeguard and the bathers who would rather wait. Built when a player comes within 130 m and thrown away beyond 160 m;
// everybody's place and words follow from the shared clock, so there are no messages. E: a talk with an owner, a pat for
// an animal. The people are hit like the passers-by (local-npcs.js); the animals cannot be: they dive at a shot (startle.js).
import {T,group,orb,cyl,pedestrian,hinge,sign,dispose} from './art.js'
import {stand} from './bystanders.js'
import {locals} from './local-npcs.js'
import {poseNpc,stepNpc} from './npc-motion.js'
import {fall,stopFall,awayFrom} from './falls.js'
import {headingOf} from './facing.js'
import {waterLevel} from './sea.js'
import {puff} from './puffs.js'
import {hearers} from './startle.js'
import {strip,standoff,length} from './stroke-rules.js'
import {approach} from './petting.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import {now as season} from './season.js'
import {load,crocodile,snake,strands,joints,gap} from './anne-beach-art.js'
import {origin,world,near,cast,guard,guardAt,queue,stage,ashore,crocAt,boaWay,hole,tub,lineAt,blows,questions,hello,reach,patCroc,patBoa,
  nipHurts,hug,scares,under,hideFor,downFor,name} from './anne-beach-rules.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,net,town,stats,outside,distance,floor,down,acts,afar,seldom} from './game.js'

let on=null,wanted=false,ready=false,scared=-1e9,talks={uudo:0,miralda:0},patted={},held=null,shown='',bubble=null,quiet=0,force=null,last=''
const seconds=()=>force??net.now()/1000
const isIce=()=>season.season==='winter'
const v3=new T.Vector3()

// ---- Built and thrown away.
function person(q){
  const g=group(outside),body=stand(pedestrian(g,q.look,q.profile,true),true)
  const c={q,g,body,at:{...world(q.u,q.v)},down:0}
  // The body itself stands in the world, as falls.js and the bumps want it.
  c.local={actor:body,name:q.name,hit:(kind,from)=>knock(c,kind,from)}
  locals.add(c.local);return c
}
function build(ice){
  const g=group(outside),people=[...cast(ice),guard(ice),...queue(ice)].map(q=>person(q.post?{...q,...q.post}:q)),of=id=>people.find(c=>c.q.id===id)
  // The whistle on its string.
  const chest=of('peep').body.userData.joints.body
  orb(chest,0xffcf21,.03,1.2,-.24,.075,.07,.05);cyl(chest,0x23303c,.015,1.33,-.215,.014,.24,.014).rotation.z=.12
  const croc=crocodile(ice),boa=snake(ice)
  const bands=strands([{width:.035,colours:[0xd23a2c],parts:12},ice?{width:.17,colours:[0xd23a2c,0xf5f1e6,0x2368c4,0xf5f1e6],every:1,parts:28}:{width:.03,colours:[0x2368c4],parts:12}])
  const middle=world(ice?hole.u:4.6,-2)
  // Their corners carry real heights, so what is looked at for sight lies up there too.
  for(const m of [boa.mesh,bands.mesh]){m.position.set(middle.x,0,middle.z);m.geometry.boundingSphere.center.y=floor(origin.x,origin.z)}
  g.add(croc.mesh,boa.mesh,bands.mesh)
  if(ice)needles(of('miralda'))
  return {ice,g,people,of,croc,boa,bands,middle,croc_:{x:0,y:0,z:0,a:0},nose:{x:0,y:0,z:0},tub:world(tub.u,tub.v),steam:0,posed:-1,spine:new Float32Array(joints*3)}
}
function needles(c){
  const {forearms}=c.body.userData.joints
  forearms.forEach((f,i)=>{const n=cyl(f,0xd9b36a,0,-.4,-.14,.014,.34,.014);n.rotation.set(1.1,0,i?-.6:.6);orb(f,0xd9b36a,i?.1:-.1,-.42,-.02,.035,.035,.035)})
}
function drop(){
  if(!on)return
  letGo();say(null)
  for(const c of on.people){locals.delete(c.local);stopFall(c.body);dispose(c.g)}
  dispose(on.g);on=null
}

// ---- The people.
function knock(c,kind,from){
  if(c.down)return
  c.down=net.now();if(shown.startsWith(c.q.id+':'))say(null)
  const o=c.body;o.position.y=floor(o.position.x,o.position.z) // off the stool, for who sits
  fall(o,o,{how:kind,way:awayFrom(from,o.position)})
}
function rise(c){
  stopFall(c.body);c.down=0;c.at.x=c.body.position.x;c.at.z=c.body.position.z;poseNpc(c.body.userData.joints,0,0,0);c.body.rotation.set(0,c.body.rotation.y,0)
}
const turnTo=(o,a,dt)=>{const d=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y));o.rotation.y+=d*Math.min(1,dt*6)}
function folk(t,dt){
  const said=lineAt(t,on.ice)?.who
  for(const c of on.people){
    const {q,body}=c,j=body.userData.joints
    if(c.down){if(net.now()-c.down<downFor*1000)continue;rise(c)}
    let to=q.see,walk=false,at=world(q.u,q.v)
    if(q.post){const n=guardAt(t,on.ice);at=world(n.u,n.v);to=n.to;walk=n.walk}
    // One who comes to after a fall goes back to the place it should be at.
    const dx=at.x-c.at.x,dz=at.z-c.at.z,d=Math.hypot(dx,dz),far=!q.post&&d>.05||c.late&&d>.05||d>1.5,k=far&&!on.jump?Math.min(1,dt*2.4/d):1
    c.late=far
    c.at.x+=dx*k;c.at.z+=dz*k;walk||=far
    const see=world(...to),busy=talks.with===q.id&&ui.modal
    turnTo(body,busy?headingOf(p.x-c.at.x,p.z-c.at.z):far?headingOf(dx,dz):headingOf(see.x-c.at.x,see.z-c.at.z),c.set?dt:1)
    body.position.set(c.at.x,floor(c.at.x,c.at.z),c.at.z);c.set=true
    if(walk){stepNpc(body,t,1);continue}
    if(body.userData.gait)body.userData.gait.speed=0
    poseNpc(j,0,0,t+q.look*3);body.userData.eyes?.blink(t)
    const talking=said===q.id,wave=Math.sin(t*5+q.look)
    if(q.id==='uudo'){j.arms[1].rotation.set(.75+(talking?.25*wave:.05*wave),0,.1);j.forearms[1].rotation.x=.7;if(talking){j.arms[0].rotation.set(.9+.3*wave,0,-.35);j.forearms[0].rotation.x=.8}}
    else if(q.sit){
      // On the stool, knitting: the needles go all the time.
      body.position.y-=.40;const go=Math.sin(t*9)
      for(let i=0;i<2;i++){j.legs[i].rotation.set(1.4,0,(i?1:-1)*.12);j.shins[i].rotation.x=-1.35;j.arms[i].rotation.set(.5+.05*go*(i?1:-1),0,(i?-1:1)*.12);j.forearms[i].rotation.set(1.05+.1*go*(i?1:-1),0,(i?-1:1)*.35)}
      j.body.rotation.x=-.07;hinge(j.body)
    }else if(q.id==='miralda'){j.arms[0].rotation.set(.8+(talking?.25*wave:0),0,-.1);j.forearms[0].rotation.x=.7}
    else if(q.id==='peep'){
      if(blows(t)){j.arms[1].rotation.set(1.35,0,-.35);j.forearms[1].rotation.x=1.75}
      else if(talking){j.arms[1].rotation.set(1.3+.18*wave,0,.1);j.forearms[1].rotation.x=.15;j.arms[0].rotation.set(.1,0,-.55);j.forearms[0].rotation.x=.9}
      else for(let i=0;i<2;i++){j.arms[i].rotation.set(-.12,0,(i?1:-1)*.55);j.forearms[i].rotation.set(1,0,(i?-1:1)*.7)} // the hands on the hips
    }else{
      // The bathers: leaning out to see, arms folded, one shivering; in winter all of them.
      const n=+q.id[1],cold=on.ice?.02*Math.sin(t*31+n*2):0
      j.body.rotation.set(.02,0,.06*Math.sin(t*.4+n*2)+cold);hinge(j.body)
      if(talking){j.arms[1].rotation.set(1.35,0,.25);j.forearms[1].rotation.x=.1} // pointing
      else if(on.ice||n%2)for(let i=0;i<2;i++){j.arms[i].rotation.set(.72,0,(i?-1:1)*.55);j.forearms[i].rotation.set(1.25,0,0)}
    }
  }
}
// A bubble over whoever has the word, and none over one who lies on the ground.
function say(line){
  const key=line?line.who+':'+line.text:''
  if(key===shown)return
  if(bubble){dispose(bubble);bubble=null}
  shown=key
  if(!line)return
  const c=on.of(line.who);last=line.text
  bubble=sign(c.body,line.text,0,c.q.sit?2.55:2.5,0,Math.min(4.8,.135*line.text.length+.6),.36,'#ffffff','#172537',true)
}
const hand=(c,i,out)=>{const f=c.body.userData.joints.forearms[i];f.updateWorldMatrix(true,false);v3.set(0,-.36,-.08).applyMatrix4(f.matrixWorld);out.x=v3.x-on.middle.x;out.y=v3.y;out.z=v3.z-on.middle.z;return out}

// ---- The animals.
const tileAt=(x,z)=>town.current(x,z)
// Where something swimming at x,z has its middle, `deep` under the surface, or the ground where it stands on it.
function afloat(x,z,deep){
  const t=tileAt(x,z),level=waterLevel(t,x,z),ground=floor(x,z)+(on.ice?0:.045) // the sand lies on the ground
  return level===null||on.ice?{y:ground,wet:false}:{y:Math.max(ground,level-deep),wet:level-deep>ground-.03}
}
const smooth=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
function muki(t,dt,hid){
  const q=crocAt(t,on.ice),m=on.croc.mesh,c=on.croc_
  const {u,v}=q
  const at=world(u,v),ahead=world(u+q.look[0],v+q.look[1]);let a=headingOf(ahead.x-at.x,ahead.z-at.z)
  // It waits for the hand that pats it, and swims after its place in the round when that is done.
  const wait=patted.from===undefined?0:1-smooth((G.elapsed-patted.from-length+.3)/2.5)
  if(wait>0&&Math.hypot(patted.x-at.x,patted.z-at.z)<4){at.x+=(patted.x-at.x)*wait;at.z+=(patted.z-at.z)*wait;a+=Math.atan2(Math.sin(patted.a-a),Math.cos(patted.a-a))*wait}
  const f=afloat(at.x,at.z,.085)
  // Diving it goes down where it swims, or behind the edge of the tub; on the shore it presses itself to the sand.
  const sink=hid*(q.tub?.34:f.wet?.45:.03)
  const y=(q.tub||on.ice?floor(at.x,at.z)+q.up:f.y)+(f.wet?.012*Math.sin(t*2.1):0)-sink
  m.position.set(at.x,y,at.z);m.rotation.order='YXZ'
  m.rotation.y=a;m.rotation.x=q.pitch*(1-hid*.7)+(f.wet?.03:0)
  m.visible=!(f.wet&&hid>.97)
  // The mouth: open for a moment every ten seconds, wide after a pat; shut under water.
  const yawn=t%10,open=(patted.kind==='nip'&&G.elapsed-patted.at<.9?Math.abs(Math.cos((G.elapsed-patted.at)*7)):yawn<2.2?smooth(yawn/.7)*smooth((2.2-yawn)/.5)*.9:.05)*(1-hid)
  const moving=!q.still
  on.croc.bend({t,open,tail:q.tub?.05:f.wet?.34:moving?.16:.06,beat:f.wet?5.2:moving?4:1.6,swim:f.wet?1:0,step:t*7,stride:f.wet||q.tub?0:moving?1:0,look:q.still||q.tub?.18*Math.sin(t*.7):0})
  Object.assign(c,{x:at.x,y,z:at.z,a,wet:f.wet,tub:q.tub,hid,back:q.tub?.3:.2})
  return c
}
// The nose's metres over the way: a snake that looks about.
const raised=s=>1-smooth((s-.1)/.42)
function sall(t,hid){
  const way=boaWay(on.ice),s0=way.along(t),{spine}=on.boa,own=on.spine,moving=stage(t).k!=='dry',lift=on.ice?.34:.17
  const head=.085*Math.sin(t*.9)
  for(let k=0;k<joints;k++){
    const s=k*gap,q=way.at(s0-s),n=way.at(s0-s+.06),du=n.u-q.u,dv=n.v-q.v,l=Math.hypot(du,dv)||1
    // Waves run down the body, small at the neck.
    const a=(.03+.10*Math.min(1,s/.7))*Math.sin(s*7.4-t*(moving?3.4:.5))+(s<.4?head*(1-s/.4):0)
    const u=q.u-dv/l*a,v=q.v+du/l*a,at=world(u,v),rest=.045
    let y
    if(on.ice){
      const d=Math.hypot(u-hole.u,v-hole.v),out=smooth((d-hole.r+.12)/.3)
      y=floor(at.x,at.z)+.02+rest*out-hid*(1-out)*.34
    }else{const f=afloat(at.x,at.z,-.035);y=f.wet?Math.max(f.y,floor(at.x,at.z)+.045+rest)-hid*.5:f.y+rest}
    y+=lift*raised(s)*(1-hid)
    const o=k*3;own[o]=at.x-on.middle.x;own[o+1]=y;own[o+2]=at.z-on.middle.z
  }
  // Round an arm: from where it lies to a coil on the player's right arm, and back.
  const g=held?smooth(Math.min(1,(G.elapsed-held.at)/.7))*smooth(Math.min(1,(held.at+hug-G.elapsed)/.7)):0
  spine.set(own)
  if(g>0)coil(spine,g)
  on.boa.bend(Math.max(0,Math.sin(t*7))*(t%4<1.2?1:.15))
  on.nose.x=spine[0]+on.middle.x;on.nose.y=spine[1];on.nose.z=spine[2]+on.middle.z
}
const axis=[new T.Vector3(),new T.Vector3(),new T.Vector3()],a1=new T.Vector3(),a2=new T.Vector3(),along=new T.Vector3()
function coil(spine,g){
  const j=G.actors.get('me')?.body?.userData.joints
  if(!j)return
  const fore=j.forearms[1],arm=j.arms[1];fore.updateWorldMatrix(true,false)
  // From the shoulder over the elbow to the hand.
  axis[0].set(0,-.02,0).applyMatrix4(arm.matrixWorld);axis[1].setFromMatrixPosition(fore.matrixWorld);axis[2].set(0,-.36,-.04).applyMatrix4(fore.matrixWorld)
  for(let k=0;k<joints;k++){
    const f=k/(joints-1),pos=f*2,i=Math.min(1,Math.floor(pos)),h=pos-i // the nose at the shoulder, the tail at the hand
    along.subVectors(axis[i+1],axis[i]).normalize();a1.set(0,1,0).addScaledVector(along,-along.y);if(a1.lengthSq()<.05)a1.set(1,0,0).addScaledVector(along,-along.x)
    a1.normalize();a2.crossVectors(along,a1)
    const turn=f*Math.PI*2*3.1+G.elapsed*.6,r=.125+.03*Math.sin(f*Math.PI)
    v3.lerpVectors(axis[i],axis[i+1],h).addScaledVector(a1,Math.cos(turn)*r).addScaledVector(a2,Math.sin(turn)*r)
    // The nose stands off the shoulder and looks the player in the face.
    if(f<.12)v3.y+=.22*(1-f/.12)
    const o=k*3
    spine[o]+=(v3.x-on.middle.x-spine[o])*g;spine[o+1]+=(v3.y-spine[o+1])*g;spine[o+2]+=(v3.z-on.middle.z-spine[o+2])*g
  }
}
const from={x:0,y:0,z:0},to={x:0,y:0,z:0}
const low=(x,z)=>floor(x+on.middle.x,z+on.middle.z)+.05
function leads(){
  const c=on.croc_,s=Math.sin(c.a),k=Math.cos(c.a),uudo=on.of('uudo'),miralda=on.of('miralda'),sp=on.boa.spine
  // Muki's collar is .2 m ahead of its middle.
  from.x=c.x-s*.2-on.middle.x;from.y=c.y+.2;from.z=c.z-k*.2-on.middle.z
  hand(uudo,1,to);on.bands.hang(0,from,to,uudo.down?.6:c.tub?.04:.22,surface)
  const n=Math.round((on.ice?.42:.2)/gap)*3
  from.x=sp[n];from.y=sp[n+1]+.05;from.z=sp[n+2]
  hand(miralda,on.ice?1:0,to);on.bands.hang(1,from,to,on.ice?.75:.2,surface)
}
const surface=(x,z)=>{const X=x+on.middle.x,Z=z+on.middle.z,l=waterLevel(tileAt(X,Z),X,Z)
  // Over the edge of the tub, not through its staves.
  if(on.ice&&Math.hypot(X-on.tub.x,Z-on.tub.z)<tub.r+.12)return floor(on.tub.x,on.tub.z)+tub.h+.03
  return l===null?low(x,z):Math.max(low(x,z),l+.02)}

// ---- A fright: called with every shot, blast and fight near by.
hearers.add((x,z,kind)=>{if(on&&scares(kind,Math.hypot(x-origin.x,z-origin.z)))dive()})
function dive(){
  const now=net.now()/1000,s=now-scared
  if(s>1&&s<hideFor)scared=now-1
  else if(s<0||s>=hideFor){scared=now;if(distance(origin)<40)toast('Muki ja Sall sukeldusid')}
  letGo()
}
function traffic(){
  const c=on.croc_
  if(p.ride&&Math.abs(p.speed||0)>3&&Math.hypot(p.x-c.x,p.z-c.z)<7)dive()
}

// ---- E.
function letGo(){held=null}
function talk(who){
  releaseMouse();sound.blip()
  const c=on.of(who),n=talks[who]++;talks.with=who
  const title=c.q.name+(who==='uudo'?' ja krokodill '+name.croc:' ja boa '+name.boa)
  const menu=text=>ui.choose(title,c.q.name+': „'+text+'“',[...questions(who,talks[who],on?.ice).map(([ask_,answer])=>[ask_,()=>{talks[who]++;menu(answer)}]),['Head aega',()=>{talks.with='';quiet=net.now()+2500}]],{who:c.body})
  menu(hello(who,n,on.ice))
}
const free=()=>on&&!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!ui.modal&&!down()&&!held
const calm=()=>under(net.now()/1000-scared)<.05
function pet(o){
  const me=G.actors.get('me')
  if(!me?.body||me.act)return
const body={x:o.x,y:o.y,z:o.z,a:o.a,back:o.back,long:.5,wide:.36},to=standoff(body,p)
  approach(to);acts.pet(me,strip(body,to),o.back,G.elapsed)
}
function stroke(){
  if(!calm())return
  const r=patCroc(force===null?Math.random():stroke.r??Math.random()),c=on.croc_
  pet(c);patted={at:G.elapsed+(r.nip?.8:0),kind:r.nip?'nip':'pat',from:G.elapsed,x:c.x,z:c.z,a:c.a};last=r.text
  setTimeout(()=>{
    if(!on||w.game||p.room!=='city')return
    if(!r.nip){sound.ping();return toast(r.text)}
    sound.tick();toast(r.text);acts.stop(G.actors.get('me'),'pet')
    const n=nipHurts(stats.health)
    if(n)damage(n,null,'Krokodill '+name.croc)
  },r.nip?900:1100)
}
function strokeBoa(){
  if(!calm())return
  const r=patBoa(force===null?Math.random():strokeBoa.r??Math.random());last=r.text;patted={at:G.elapsed,kind:'boa'}
  toast(r.text)
  if(r.hug)held={at:G.elapsed};else sound.rustle(.5)
}
// The nearest bit of Sall to the player's feet.
function toSall(){let d=9;const s=on.boa.spine;for(let k=0;k<joints;k+=4)d=Math.min(d,Math.hypot(s[k*3]+on.middle.x-p.x,s[k*3+2]+on.middle.z-p.z));return d}
onPrompt(173.8,()=>{
  if(!free()||G.elapsed-(patted.at||-9)<3.4)return false
  if(calm()){
    const c=Math.hypot(on.croc_.x-p.x,on.croc_.z-p.z),b=toSall()
    if(c<reach.croc&&c<=b)return ask('E','Silita krokodilli · '+name.croc,stroke)
    if(b<reach.boa)return ask('E','Silita boat · '+name.boa,strokeBoa)
  }
  const c=on.people.filter(c=>talks[c.q.id]!==undefined&&!c.down).map(c=>[distance(c.at),c]).sort((a,b)=>a[0]-b[0])[0]
  return !!c&&c[0]<reach.talk&&ask('E','Räägi · '+c[1].q.name,()=>talk(c[1].q.id))
})

// ---- Every frame, only near the beach.
onFrame(485.5,dt=>{
  const d=distance(origin),city=p.room==='city'&&!w.game
  if(!city||d>(on?near.drop:near.build)){if(on)drop();return afar(d,near.drop)}
  const ice=isIce()
  if(on&&on.ice!==ice)drop()
  if(!on){
    if(!wanted){wanted=true;load().then(ok=>{ready=ok;if(!ok)setTimeout(()=>{wanted=false},15000)});return}
    if(!tileAt(origin.x,origin.z)?.built||!ready)return
    on=build(ice)
  }
  const t=seconds()
  // Further off a few pictures a second are enough.
  if(d>near.live&&t-on.posed<.1&&t>=on.posed)return
  dt=on.posed<0?1:Math.min(.5,Math.max(dt,t-on.posed));on.posed=t
  const hid=under(net.now()/1000-scared)
  traffic();folk(t,dt);on.jump=false;muki(t,dt,hid);sall(t,hid);leads()
  const line=lineAt(t,ice),c=line&&on.of(line.who)
  say(line&&c&&!c.down&&d<near.talk&&net.now()>quiet&&!ui.modal?line:null)
  if(blows(t)){if(!on.blown&&d<60)sound.whistle(distance(on.of('peep').at));on.blown=true}else on.blown=false
  if(ice&&d<near.live){
    on.steam-=dt
    if(on.steam<=0){on.steam=.07;const a=Math.random()*6.28,r=Math.random()*.6,q=world(tub.u+Math.cos(a)*r,tub.v+Math.sin(a)*r);puff('smoke',q.x,floor(q.x,q.z)+tub.water,q.z,0,0,.6)}
  }
})
// The arm with the snake is held out, after the walk and the fight have posed it.
onFrame(485.4,()=>{
  if(!held||!on)return seldom
  const s=G.elapsed-held.at,j=G.actors.get('me')?.body?.userData.joints
  if(s>hug||p.ride||down()||!j||Math.hypot(on.croc_.x-p.x,on.croc_.z-p.z)>30)return letGo()
  const k=smooth(Math.min(1,s/.5))*smooth(Math.min(1,(hug-s)/.5))
  j.arms[1].rotation.x+=(1.35-j.arms[1].rotation.x)*k;j.arms[1].rotation.z+=(.25-j.arms[1].rotation.z)*k;j.forearms[1].rotation.x+=(.25-j.forearms[1].rotation.x)*k
})
testApi({anne:{origin,world,stage:()=>stage(seconds()),get on(){return on},get said(){return last},get shown(){return shown},get held(){return !!held},
  // For the checks: the round's clock stands at t (null lets it run), pats with a chosen r.
  clock(t){force=t;if(on)on.jump=true},dive,talk,stroke(r){stroke.r=r;stroke()},strokeBoa(r){strokeBoa.r=r;strokeBoa()},ashore:()=>ashore(seconds()),
  get hidden(){return under(net.now()/1000-scared)}}})
