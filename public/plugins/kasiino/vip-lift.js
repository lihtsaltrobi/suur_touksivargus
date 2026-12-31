// B2234: the lift from the hall's gallery to the VIP floor Süvameri: a shut car of walnut and brass with one round window. The leg is the shared one (lift.js
// under 'kasiino-vip', server/lift.mjs), so everybody sees the same car. The two floors lie apart in the room (plan.js V): halfway, while the doors are shut,
// car and riders are carried over to the other place, which looks the same from inside; what moves is the picture behind the window: the shaft, the surface
// of the sea, the deep. Doors open to those only whom the server lets in (till.vip), and it is the server that says so (casino-vip.mjs).
import {T,group} from '../../art.js'
import {lift as shared,ding,ride} from '../../lift.js'
import {room} from '../../lift-panel.js'
import {G,onFrame,p,w,net,seldom,testApi} from '../../game.js'
import * as sound from '../../sound.js'
import {rgb,mix,dice,daylight} from './mold.js'
import {molds} from './room.js'
import {brass,walnut,dark,leaf} from './tamm.js'
import {fish} from './meri.js'
import {V,vipCar,vipShift,vipDoor,isBelow} from './plan.js'
import {till} from './till.js'

const TAU=Math.PI*2,EYE=1.62,HOLE=.66,LONG=15 // the window's middle and half, how much of the picture passes it
const half=V.w/2,deepIn=V.d/2,front=V.out-.26 // the car's own metres; front: where its door side is
const carAt=(x,z,y,r=0)=>vipCar.findIndex(c=>Math.abs(x-c.x)<half-r&&z>c.z-deepIn+r&&z<c.z+V.out&&Math.abs(y-c.y)<2) // with the sill
let now=null

function* shapes(A){
  const k=molds({phone:A.phone}),{m,s,g}=k,wall=(f)=>{for(const [x,a] of [[-half,Math.PI/2],[half,-Math.PI/2]]){const z=(front-deepIn)/2,w=front+deepIn;m.at(x,0,z,a,()=>s.at(x,0,z,a,()=>f(w)))}}
  // The sides: framed boards of walnut, a rail of brass to hold on to.
  wall(w=>{m.quad([-w/2,0,0],[w/2,0,0],[w/2,V.h,0],[-w/2,V.h,0],dark);for(const d of [-1,1]){m.box(walnut,d*w/4,1.72,.02,w/2-.14,1.5,.04,{skip:'k'});m.box(walnut,d*w/4,.45,.02,w/2-.14,.62,.04,{skip:'k'});s.box(brass,d*w/4,1.72,.03,w/2-.3,1.34,.025,{skip:'k'});m.box(0x70452a,d*w/4,1.72,.035,w/2-.35,1.29,.03,{skip:'k'});leaf(m,d*w/4,1.75,.06,.7,0,0,0,brass,false)}s.tube(brass,[[-w/2+.12,.98,.1],[w/2-.12,.98,.1]],.022,8);for(const d of [-1,0,1])s.box(brass,d*(w/2-.2),.98,.05,.03,.03,.1)})
  // The back with the round window: boards about the hole, a tube of brass through the wall, bolts.
  const n=A.phone?24:40,z=-deepIn,edge=(t,r)=>[Math.cos(t)*r,EYE+Math.sin(t)*r,z],out=t=>{const c=Math.cos(t),e=Math.sin(t),q=Math.min(half/Math.abs(c||1e-6),(e>0?V.h-EYE:EYE)/Math.abs(e||1e-6));return [c*q,EYE+e*q,z]}
  const cuts=[...Array.from({length:n},(_,i)=>i/n*TAU),...[[half,V.h-EYE],[-half,V.h-EYE],[-half,-EYE],[half,-EYE]].map(([x,y])=>(Math.atan2(y,x)+TAU)%TAU)].sort((a,b)=>a-b)
  cuts.forEach((a,i)=>{const b=i+1<cuts.length?cuts[i+1]:cuts[0]+TAU;if(b-a>1e-4)m.quad(edge(a,HOLE),out(a),out(b),edge(b,HOLE),0,{ks:[mix(walnut,0x9a6034,.35),dark,dark,mix(walnut,0x9a6034,.35)]})})
  s.tube(brass,Array.from({length:n+1},(_,i)=>{const [x,y]=edge(i/n*TAU,HOLE+.05);return [x,y,z+.045]}),.07,8)
  for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,q=(t,d)=>{const [x,y]=edge(t,HOLE);return [x,y,z-d]};s.quad(q(a,0),q(b,0),q(b,.22),q(a,.22),brass,{step:9})}
  for(let i=0;i<12;i++){const [x,y]=edge(i/12*TAU,HOLE+.05);s.ball(0xfff0c0,x,y,z+.115,.028,6)}yield
  // A dial over the window: how deep one is. Its hand is a mesh of its own.
  s.at(0,2.5,z+.03,0,()=>{s.tube(brass,Array.from({length:21},(_,i)=>{const a=Math.PI*(1-i/20);return [Math.cos(a)*.3,Math.sin(a)*.22-.1,0]}),.012,5);for(let i=0;i<=6;i++){const a=Math.PI*(1-i/6);s.box(brass,Math.cos(a)*.25,Math.sin(a)*.18-.1,0,.018,.05,.015,{a:0})}});for(const [d,c] of [[-1,0xffc878],[1,0x5fe0ea]])g.ball(rgb(c,1),d*.38,2.4,z+.05,.035,8)
  // Floor of deep red with a brass line, a ceiling of pearl that glows, the door side.
  m.quad([-half,0,front],[half,0,front],[half,0,-deepIn],[-half,0,-deepIn],0x5a1420,{step:.6});m.quad([-V.half-.05,.004,V.out+.02],[V.half+.05,.004,V.out+.02],[V.half+.05,.004,front-.02],[-V.half-.05,.004,front-.02],0x8a6a3a);for(const d of [-1,1]){s.box(brass,d*(half-.18),.006,-.05,.03,.012,2*deepIn-.4,{skip:'b'});s.box(brass,0,.006,-.05+d*(deepIn-.2),2*half-.36,.012,.03,{skip:'b'})}
  m.quad([half,V.h,front],[-half,V.h,front],[-half,V.h,-deepIn],[half,V.h,-deepIn],0x4a2a14);g.quad([.78,V.h-.02,.66],[-.78,V.h-.02,.66],[-.78,V.h-.02,-.76],[.78,V.h-.02,-.76],rgb(0xffe6bc,.95));s.tube(brass,[[.8,V.h-.03,.68],[-.8,V.h-.03,.68],[-.8,V.h-.03,-.78],[.8,V.h-.03,-.78],[.8,V.h-.03,.68]],.035,5)
  for(const d of [-1,1]){const a=d*V.half,b=d*half;m.quad(...d>0?[[b,0,front],[a,0,front],[a,V.h,front],[b,V.h,front]]:[[a,0,front],[b,0,front],[b,V.h,front],[a,V.h,front]],walnut);s.box(brass,a+d*.03,V.top/2,front-.02,.06,V.top,.05,{skip:'f'})}
  m.quad([V.half,V.top,front],[-V.half,V.top,front],[-V.half,V.h,front],[V.half,V.h,front],walnut);s.box(brass,0,V.top+.03,front-.02,2*V.half+.12,.06,.05,{skip:'f'});for(const d of [-1,1])for(const e of [-deepIn+.04,front-.04])s.box(brass,d*(half-.03),V.h/2,e,.06,V.h,.06,{skip:'tb'})
  return k
}
// What goes by behind the window, from the hall (top) to the sea's bed: y from HIGH down.
function view(k){
  const {g}=k,r=dice(19),w=.8,HIGH=EYE+HOLE+.3,LOW=EYE-LONG-HOLE-.3,surface=EYE-4.6,z=0,band=(y0,y1,a,b)=>g.quad([-w,y0,z],[w,y0,z],[w,y1,z],[-w,y1,z],0,{ks:[b,b,a,a],step:.8})
  g.quad([-w,surface-.05,-.05],[w,surface-.05,-.05],[w,HIGH,-.05],[-w,HIGH,-.05],0,{ks:[rgb(0x1c1a18,.4),rgb(0x1c1a18,.4),rgb(0x3a2412,.55),rgb(0x3a2412,.55)],step:.8});for(let y=HIGH-.55;y>surface+.6;y-=.9){g.quad([-w,y,.02],[w,y,.02],[w,y+.07,.02],[-w,y+.07,.02],rgb(0xf0b54a,.8),{step:9});g.ball(rgb(0xffd596,1),.36*(Math.round(y*2)%2?1:-1),y-.42,.03,.07,8);g.at(0,y-.42,.02,0,()=>{for(const q of [-.3,.3])g.quad([q-.02,-.3,0],[q+.02,-.3,0],[q+.02,.3,0],[q-.02,.3,0],rgb(0x7a4220,.6),{step:9})})}
  // The surface: a bright line that waves, foam and bubbles under it; then the light goes and what lives there shows.
  const tone=[[0,0x9af0ea,.95],[-.9,0x2fb0c4,.85],[-3,0x147a9c,.72],[-6.2,0x0c4c74,.6],[-9,0x08294c,.55],[LOW-surface,0x061d38,.5]];for(let i=0;i+1<tone.length;i++)band(surface+tone[i+1][0],surface+tone[i][0],rgb(tone[i][1],tone[i][2]),rgb(tone[i+1][1],tone[i+1][2]))
  for(let i=0;i<16;i++){const u=-w+i*w/8,f=t=>surface+.07*Math.sin(t*7);g.quad([u,f(u)-.06,.02],[u+w/8,f(u+w/8)-.06,.02],[u+w/8,f(u+w/8)+.04,.02],[u,f(u)+.04,.02],rgb(0xf4ffff,1),{step:9})}
  for(let i=0;i<70;i++){const d=r()**1.6*7;g.ball(rgb(0xd8fbf8,.5+.5*r()),(r()*2-1)*.7,surface-.1-d,.03,.012+r()*.03,5)}
  for(let i=0;i<30;i++){const y=surface-1.2-r()*8.4;g.at((r()*2-1)*.66,y,.05+r()*.05,r()<.72?0:Math.PI,()=>fish(g,.2+r()*.14,mix(0xe6f6fa,0x6fb4c8,Math.min(1,(surface-y)/11)),true),1,(r()-.5)*.3)}
  for(let i=0;i<9;i++){const u=-.72+i*.18+r()*.05,tall=.7+r()*1.1,c=mix(0x1a7a50,0x7a8a2c,r());for(let j=0;j<6;j++){const f=t=>u+.05*Math.sin(t*1.2+i),y=t=>LOW+.55+tall*t/6;g.quad([f(j)-.025,y(j),.06],[f(j)+.025,y(j),.06],[f(j+1)+.022,y(j+1),.06],[f(j+1)-.022,y(j+1),.06],rgb(c,.6),{step:9})}}
  g.quad([-w,LOW,.03],[w,LOW,.03],[w,LOW+.7,.03],[-w,LOW+.6,.03],rgb(0x8a7a58,.55));for(let i=0;i<9;i++)g.ball(rgb(i%3?0x3f5a66:0xffa733,i%3?.6:.95),-.7+i*.17,LOW+.6+.05*(i%2),.08,.05+.05*r(),7,{sy:.7,flat:true})
}
export const allowed=()=>{if(till.vip==='vip')return true;if(till.vip!=='friend'||!till.host)return false;return w.others.some(o=>o.name===till.host&&(isBelow(o.x,o.z)||carAt(o.x,o.z,o.y)>=0))}
// Under the surface: a rush of water, once down and once up.
function plunge(){
  const a=sound.audio();if(!a)return
  try{const {ctx}=a,t=ctx.currentTime,b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(180,t+.8);g.gain.value=.22;s.connect(f);f.connect(g);g.connect(a.master);s.start(t)}catch{}
}

// steps: how it is made, a little at a time; the car is there for this page once made is true.
export function vipLift(A){
  const lift=shared('kasiino-vip'),root=group(A.root),car=group(root),leaves=[],lamps=[{p:[0,2.5,-.1],c:0xffe0b0,k:5.2,r:.8,far:7},{p:[0,1.2,.4],c:0xffc890,k:1.2,r:.7,far:5},{p:[0,EYE,-1.1],c:0x7fdcec,k:.8,r:.5,far:3}];root.name='VIP-lift'
  let q=lift.pose(),wasOpen=q.open>0,music=null,closer=0,swayed=0,aboard=false,hand=null,scene=null,ready=false
  const steps=(function*(){
    const k=yield* shapes(A),air={sky:rgb(0xffe2b8,.6),side:rgb(0xffdcb0,.5),floor:rgb(0xf0b078,.45)},lit=daylight({...air,lamps}),mat=A.materials,add=(g,o)=>{o.castShadow=o.receiveShadow=false;g.add(o);return o}
    for(const [a,b,l] of [[k.m,mat.flat,lit],[k.s,mat.shine,lit],[k.g,mat.bright,null]])add(car,yield* a.meshing(b,l,'VIP-lift'))
    const v=molds({phone:A.phone});view(v);scene=group(car,0,0,-deepIn-.24);add(scene,yield* v.g.meshing(mat.bright,null,'Aknavaade'))
    const h=molds({phone:A.phone});h.g.box(rgb(0xff8a34,1),0,.1,0,.022,.21,.02);h.g.ball(rgb(0xffc66a,1),0,0,0,.035,8);hand=group(car,0,2.4,-deepIn+.06);add(hand,yield* h.g.meshing(mat.bright,null,'Osuti'))
    // A leaf of the door, gold on both faces with a leaf of the house's oak; its middle at the origin.
    const d=molds({phone:A.phone}),wide=V.half,{m,s}=d;s.box(0xe8b85a,0,V.top/2+.03,0,wide+.004,V.top+.1,.07);for(const f of [0,Math.PI])m.at(0,0,0,f,()=>s.at(0,0,0,f,()=>{m.box(walnut,0,V.top/2,.036,wide-.2,V.top-.24,.02,{skip:'k'});s.box(brass,0,V.top/2,.046,wide-.3,V.top-.36,.012,{skip:'k'});m.box(0x70452a,0,V.top/2,.05,wide-.34,V.top-.4,.014,{skip:'k'});for(const i of [6,7,8])m.m[i]*=.2;leaf(m,0,V.top*.52,.3,.95,0,0,0,brass,false)}))
    const outer=daylight({...air,lamps:[{p:[0,2.6,1.6],c:0xffc878,k:5,r:1.2,far:9},{p:[0,2.4,-1.4],c:0xffc878,k:5,r:1.2,far:9}]}),parts=[yield* m.meshing(mat.flat,outer,'VIP-uks'),yield* s.meshing(mat.shine,outer,'VIP-uks')]
    for(const f of V.floors)for(const side of [-1,1]){const g=group(root,f.x+side*V.half/2,f.y,f.z-.1);for(const [i,o] of parts.entries()){const e=leaves.length?new T.Mesh(o.geometry,o.material):o;if(leaves.length)e.userData.own=true;add(g,e)}leaves.push({g,side,x:f.x})}
    me.made=true
  })()
  const index=()=>carAt(p.x,p.z,p.y),sideOf=q=>q.at??(q.f<.5?lift.state.from:lift.state.to)
  const shut=new Map(),behind=(i,list)=>shut.get(list)||shut.set(list,[...list,vipDoor[i]]).get(list)
  const me={lift,car,root,steps,made:false,
    get q(){return q},get riding(){return index()>=0},get side(){return sideOf(q)},get carries(){return me.riding&&q.moving},
    // ready: whether the floor below is made; till then its doors stay shut for this page.
    open:i=>q.at===i&&q.open>=.55&&(i===1||ready),
    solids:(i,list)=>me.open(i)&&(!i||allowed()||index()===i)?list:behind(i,list),
    carry(dt,floor){
      now=me;q=lift.pose();ready=floor;const i=index();if(i<0)return void(aboard=false)
      const side=sideOf(q),c=vipCar[i]
      if(i!==side&&(q.moving||aboard)){ // halfway: over to the other place, everything as it was. Also at the end of a leg a page slept through, or when its clock is put right
        aboard=true;const d=side?1:-1;p.x+=d*vipShift.x;p.y+=d*vipShift.y;p.z+=d*vipShift.z;net.update();return
      }
      const x=p.x-c.x,z=p.z-c.z
      if(q.moving){aboard=true;const r=.36;p.x=c.x+Math.max(r-half,Math.min(half-r,x));p.z=c.z+Math.max(r-deepIn,Math.min(front-r,z));return}
      // Nobody stands in a shaft without a car, in the leaves of the door, or there without the VIP they came with.
      if(q.at!==i||i&&!allowed()&&q.open>.5){aboard=false;p.x=c.x+Math.max(-.4,Math.min(.4,x));p.z=V.floors[i].z+.75;net.update();return}
      aboard=true
      if(q.open<.5&&z>front-.35){const to=z>V.out-.12?V.out+.4:front-.4;p.z+=Math.sign(to-z)*Math.min(Math.abs(to-z),4*dt)}
    },
    draw(dt,shown){
      const inside=me.riding,side=sideOf(q),{x,y,z}=vipCar[side],down=(lift.state.from===lift.state.to?lift.state.to:lift.state.from+(lift.state.to-lift.state.from)*q.f)
      lift.tick(inside&&allowed());closer=inside?Math.min(1,closer+dt/.35):0
      const open=q.open*(side===0&&!ready?0:1);car.visible=inside||shown[side?'saal':'meri']&&open>0;if(car.visible){car.position.set(x,y,z);scene.position.y=(1-down)*LONG;hand.rotation.z=Math.PI/2-(1-down)*Math.PI+(q.moving?.03*Math.sin(G.elapsed*9):0)}
      leaves.forEach((l,i)=>{const f=i>>1,on=inside?side===f:shown[f?'saal':'meri'];if(l.g.visible!==on)l.g.visible=on;if(on)l.g.position.x=l.x+l.side*(V.half/2+(side===f&&!q.moving?open:0)*(V.half-.02))})
      const opening=q.open>0&&!q.moving&&lift.state.shut==null,f=V.floors[side],far=Math.hypot(p.x-f.x,p.z-f.z);if(opening&&!wasOpen&&far<22)ding(inside?0:far);wasOpen=opening
      if(q.moving&&inside){music??=ride();music?.speed(q.speed);G.shake=Math.max(G.shake,.012+.012*(1-q.speed));const wet=down<.67;if(swayed&&wet!==(swayed===2)){plunge()}swayed=wet?2:1}
      else{if(music){music.stop();music=null}swayed=0}
      document.body.classList.toggle('inLift',inside)
    },
    call(i){sound.tick();lift.call(i)},hold:()=>{sound.tick();lift.open()},
    arm:(at,vx,vz)=>closer?(c=>c&&Math.min(room({u0:-half,u1:half,v0:-deepIn,v1:front},at.x-c.x,at.z-c.z,vx,vz),3)+(1-closer)*3||Infinity)(vipCar[carAt(at.x,at.z,at.y)]):Infinity,
    exit(){aboard=false;music?.stop();music=null;document.body.classList.remove('inLift');now=null}
  }
  return me
}
// Others in the car are drawn where it is for this page, though their word of having been carried over comes a moment later or sooner (sync.js places them at 470).
onFrame(478.8,()=>{
  if(!w.game)return seldom
  if(!now?.q.moving)return
  for(const o of net.players){if(o.id===net.id||o.room!==p.room)continue;const a=G.actors.get(o.id),i=a?carAt(a.position.x,a.position.z,a.position.y):-1;if(i<0||i===now.side)continue;const d=now.side?1:-1;a.position.x+=d*vipShift.x;a.position.y+=d*vipShift.y;a.position.z+=d*vipShift.z}
})
testApi({vipLift:{get car(){return now&&{...now.q,...now.lift.state,side:now.side}},get riding(){return !!now?.riding},allowed}})
