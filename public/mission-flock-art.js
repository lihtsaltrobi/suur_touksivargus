// B2394: how the kinds `flock` and `flood` (mission-flock.js) look, their words and what E does. In the flock one goes on all fours by itself and gets up by running
// (the game's own sprint: Shift, the rim of the stick, the pad's button), so there is no key to learn. The sheep are the herds' (herds-art.js).
import {T,group,box,cyl,orb,sign,dispose,bake} from './art.js'
import {ring,thing} from './mission-art.js'
import {rival,sample,posed} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {surf,paint} from './mission-bay.js'
import {pools,step,ready} from './herds-art.js'
import {wildlife,beast} from './wildlife-model.js'
import {seaMaterial} from './sea.js'
import {boatModel} from './boats.js'
import {seaLevel} from './mission-sea-art.js'
import {F,W,sheepAt,washAt,canSee,lineOfFlood} from './mission-flock.js'
import {onLine} from './mission-firm.js'
import {alongWay} from './mission-isle.js'
import {turned} from './mind-rules.js'
import {headingOf} from './facing.js'
import {setHead} from './head-turn-rules.js'
import {daylightAt} from './clock.js'
import * as sound from './sound.js'
import {G,p,net,ui,town,outside,distance,floor,testApi} from './game.js'
import {sayOver} from './chats-bubble.js'
const wood=0x9a7350,dark=0x5e4632,wool=0xf1ece0,wool2=0xe2dbc9,orange=0xe8762c,FAR=240

// ---- Things.
const lantern=(g,x,y,z,soot=false)=>{cyl(g,soot?0x23201d:0x8e979f,x,y+.03,z,.2,.06,.2);cyl(g,soot?0x3a352f:0xffe2a0,x,y+.17,z,.15,.22,.15);cyl(g,soot?0x23201d:0x8e979f,x,y+.31,z,.2,.07,.2);cyl(g,0x2b2f33,x,y+.38,z,.05,.1,.05)}
export const flockThings={
  nahakott(g){orb(g,0x8a6f4d,0,.34,0,.7,.68,.6);orb(g,wool,0,.66,0,.56,.34,.5);orb(g,wool2,.2,.78,.05,.3,.22,.3);for(const s of [-1,1])box(g,0x2b2724,s*.16,.86,-.1,.14,.05,.08).rotation.z=s*.5},
  laagritelk(g){
    const s=new T.Shape([[-2.3,0],[2.3,0],[0,2.5]].map(q=>new T.Vector2(...q))),m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:4.4,bevelEnabled:false}),new T.MeshStandardMaterial({color:orange,roughness:.95,side:T.DoubleSide}));m.position.z=-2.2;m.castShadow=m.receiveShadow=true;g.add(m)
    const o=box(g,0x3a2c22,0,.85,-2.22,1.3,1.7,.03);o.scale.x=1;for(const s of [-1,1]){const f=box(g,0xf0a06a,s*.78,.85,-2.3,.34,1.75,.05);f.rotation.z=s*.28}
    for(const s of [-1,1])for(const z of [-2.2,0,2.2]){const r=cyl(g,0xd9c27a,s*2.75,.35,z,.03,1.1,.03);r.rotation.z=s*.95;cyl(g,dark,s*3.15,.1,z,.06,.24,.06)}
    sign(g,'KANDI KAST ON KINDEL KAST',0,2.1,-2.27,1.5,.22,'#e8762c','#fff9e9').rotation.y=Math.PI
  },
  laagrituli(g){for(let i=0;i<8;i++)orb(g,i%2?0x7d7f80:0x66686a,Math.sin(i*.79)*.62,.1,Math.cos(i*.79)*.62,.3,.24,.28);for(let i=0;i<4;i++){const l=cyl(g,dark,Math.sin(i*1.57)*.18,.2,Math.cos(i*1.57)*.18,.11,.8,.11);l.rotation.set(Math.cos(i*1.57)*.9,0,-Math.sin(i*1.57)*.9)}
    for(const [x,c,h] of [[0,0xff9a3c,.8],[.13,0xffc94d,.55],[-.12,0xff7a2c,.5]]){const f=new T.Mesh(new T.ConeGeometry(.17,h,6),new T.MeshBasicMaterial({color:c}));f.position.set(x,.3+h/2,x*.6);g.add(f)}
    const b=cyl(g,0x2b2f33,0,1.15,0,.4,.3,.4);b.castShadow=true;for(const s of [-1,1])cyl(g,0x2b2f33,s*.85,.75,0,.05,1.5,.05);const r=cyl(g,0x2b2f33,0,1.48,0,.04,1.75,.04);r.rotation.z=Math.PI/2},
  laternakast(g){box(g,wood,0,.1,0,1.5,.16,1.1);for(const s of [-1,1]){box(g,wood,0,.4,s*.52,1.5,.66,.07);box(g,0x6f7f6a,s*.72,.4,0,.07,.66,1.1)}for(let i=0;i<12;i++)lantern(g,-.5+(i%4)*.33,.4,-.33+Math.floor(i/4)*.33,i===6);const l=box(g,0x6f7f6a,1.12,.5,0,.08,1.2,1.1);l.rotation.z=.5},
  raamatulaud(g){for(const x of [-.6,.6])for(const z of [-.28,.28])box(g,dark,x,.36,z,.07,.72,.07);box(g,wood,0,.75,0,1.5,.07,.8);box(g,0x7a2f26,-.1,.81,0,.72,.06,.5);box(g,0xfaf5e6,-.28,.86,0,.32,.05,.44);box(g,0xfaf5e6,.08,.86,0,.32,.05,.44);lantern(g,.52,.79,.1);cyl(g,0xf8f8f4,-.58,.84,.16,.12,.12,.12)},
  hein(g){for(let i=0;i<9;i++){const a=i*2.4,q=.34*Math.sqrt(i/3);orb(g,i%2?0xd9be5c:0xc9a945,Math.cos(a)*q,.16+.12*(i%3),Math.sin(a)*q,.62,.34,.6)}for(let i=0;i<12;i++){const s=cyl(g,0xe8d27c,Math.sin(i*1.9)*.55,.3,Math.cos(i*1.9)*.55,.03,.5,.03);s.rotation.set(Math.cos(i*1.9),0,-Math.sin(i*1.9))}},
  jaar(g){const o=group(g);if(wildlife())beast(o,'lammas',0xffd23f);else orb(o,wool,0,.72,0,.8,.68,1.05);o.scale.setScalar(1.3);horns(o)},
  vabapaat(g){boatModel(g,'rib',0xf2c94c);g.position.y=.05}
}
// Curled horns and a blue ribbon with a bell: who he is is seen from afar. z: where the animal's head is, facing +z.
function horns(g,f=1){for(const s of [-1,1])for(let i=0;i<7;i++){const a=-.4+i*.62,r=.17-.012*i;orb(g,i%2?0xb59a6a:0xcbb284,s*(.1+.022*i),.85+Math.cos(a)*r*.8,f*(.47-Math.sin(a)*r*.8),.11-.009*i,.11-.009*i,.11-.009*i)}const b=cyl(g,0x2f6fb5,0,.68,f*.4,.42,.07,.42);b.rotation.x=f*-.9;orb(g,0xe0b33a,0,.5,f*.58,.12,.13,.12)}

// ---- A person in a fleece: on all fours or up.
function fleece(o){
  const j=(o.body||o).userData.joints;if(!j)return null
  const back=group(j.body),cap=group(j.head||j.body);back.name=cap.name='lambanahk'
  for(let i=0;i<14;i++){const y=.72+.2*Math.floor(i/3),s=i%3-1;orb(back,i%2?wool:wool2,s*.2,y,.17-.07*Math.abs(s),.34,.3,.26)}
  orb(back,wool,0,.6,.24,.2,.24,.2)
  return {j,back,cap,way:0,x:o.position.x,z:o.position.z,down:0,head:false}
}
function dressHead(q,o){ // the hood sits on whatever head there is: measured once
  const box_=new T.Box3().setFromObject(q.j.head||o),y=q.j.head?0:1.55;q.head=true;void box_
  orb(q.cap,wool,0,y+.3,.05,.5,.34,.5);orb(q.cap,wool2,.12,y+.42,0,.28,.2,.3);orb(q.cap,wool2,-.12,y+.42,.06,.28,.2,.3);for(const s of [-1,1]){const e=orb(q.cap,0x2b2724,s*.33,y+.26,-.02,.26,.09,.14);e.rotation.z=-s*.35}
  bake(q.back,'flock:fleece');bake(q.cap,'flock:hood'+!!q.j.head)
}
function crawl(q,o,dt,tall){
  const x=o.position.x-q.x,z=o.position.z-q.z,l=Math.hypot(x,z);q.x=o.position.x;q.z=o.position.z;if(l<2)q.way+=l
  q.down+=((tall?0:1)-q.down)*Math.min(1,dt*9);const k=q.down,b=o.body||o
  if(k<.02){if(q.bent){b.rotation.x=0;b.position.z=0;q.bent=false}return}
  q.bent=true;b.rotation.x=-1.32*k;b.position.y=.44*k;b.position.z=1.05*k
  const j=q.j,w=q.way*4.2,a=l>.002?1:0,s=Math.sin(w)*a
  for(let i=0;i<2;i++){const d=i?1:-1;j.legs[i].rotation.x=(1.3+.34*s*d)*k;j.shins[i].rotation.x=-1.45*k;j.arms[i].rotation.x=(1.36-.36*s*d)*k;j.forearms[i].rotation.x=.08*k}
  if(j.head)setHead(j.head,0,(l<.002&&Math.sin(q.way+performance.now()/900)>.2?.15:.95)*k)
}

const sees=new Map() // the spots of suspicion, by the part
export const flockArts={
  flock({d,def,inside}){
    let crowd=null,last=0,hay=null,hayAt='',fell=0,ram=null,tag=null,got=-1,caught=-1,mine=null
    const men=[],skins=new Map(),spots=d.spots.map(q=>ring(q,1.3,0xffd34d)),was=[],eyes=[]
    return {
      cast:()=>[...[0,1].map(i=>{const q=sample(i,net.now(),0);return q&&{i,x:q.x,z:q.z,a:q.a,st:q.st}}).filter(Boolean),...men.map((c,i)=>({i:i+2,x:c.g.position.x,z:c.g.position.z,a:c.g.rotation.y,st:c.st}))],from:i=>men[i-2]?.g.position,
      draw(s,now,time,v,m,body){
        const dt=Math.min(.1,Math.max(.001,time-last));last=time;const ease=Math.min(1,dt*4)
        if(!crowd&&ready()){crowd=pools(20,2);outside.add(crowd.group)}
        // The flock.
        const r=sample(0,now,dt),rx=r&&{x:r.x,z:r.z,a:r.a,st:r.st},q=sample(1,now,dt),c=q&&{x:q.x,z:q.z}
        if(crowd&&c){
          crowd.clear()
          for(let i=0;i<d.n&&distance(c)<FAR;i++){
            const t=sheepAt(c,i,now),h=was[i]??={x:t.x,z:t.z,a:i*2.1,way:i,v:0,y:null},l=Math.hypot(t.x-h.x,t.z-h.z),v=l/dt;if(l<3){h.way+=l;h.v+=(Math.min(4,v)-h.v)*ease}
            if(h.v>.25&&l>1e-5)h.a+=turned(headingOf(t.x-h.x,t.z-h.z)-h.a)*ease;h.x=t.x;h.z=t.z;h.y=floor(t.x,t.z,h.y==null?undefined:h.y+.5)
            crowd.add('lammas',h.v>.3?step('lammas',h.way,h.v):(Math.floor(now/5200+i*1.7)%4?'graze':'stand'),t.x,h.y,t.z,h.a,.93+.02*((i*5)%8),0)
          }
          if(rx){const h=was[90]??={a:rx.a,way:0,x:rx.x,z:rx.z,v:0,y:null},l=Math.hypot(rx.x-h.x,rx.z-h.z);h.way+=l;h.v+=(l/dt-h.v)*ease;h.x=rx.x;h.z=rx.z;h.a+=turned(rx.a-h.a)*ease;h.y=floor(rx.x,rx.z,h.y==null?undefined:h.y+.5)
            crowd.add('lammas',h.v>.3?step('lammas',h.way,h.v):'stand',rx.x,h.y,rx.z,h.a,1.3,0)
            if(!ram){ram=group(outside);horns(ram,-1);bake(ram,'flock:horns');ram.scale.setScalar(1.3);tag=box(ram,0x2f6fb5,0,.78,-.42,.34,.09,.3);box(ram,0xf2c94c,0,.66,-.58,.1,.12,.08)}
            ram.visible=distance(rx)<FAR;ram.position.set(rx.x,h.y,rx.z);ram.rotation.y=h.a}
          crowd.done()
        }
        // The hay comes down where it was thrown.
        const key=s.bale?s.bale.join():'';if(key!==hayAt){hayAt=key;if(key){hay??=thing('hein');hay.position.set(s.bale[0],0,s.bale[1]);fell=time;sound.thud?.(.6)}}
        if(hay){hay.visible=!!key;if(key)hay.position.y=floor(s.bale[0],s.bale[1])+4*Math.max(0,1-(time-fell)/.35)**2}
        // The men, what each sees, and whether he wonders.
        let worst=0;eyes.length=0
        for(let i=0;i<d.guards.length;i++){
          const q=sample(i+2,now,dt);if(!q)continue
          const c=men[i]??=(()=>{const c=rival('Kandi poiss',i,{dress:'suvi'});box(c.actor,orange,0,1.1,0,.56,.56,.36);const mat=new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});c.sees=new T.Mesh(new T.CircleGeometry(F.range,20,Math.PI/2-F.half,F.half*2),mat);c.sees.rotation.x=-Math.PI/2;c.sees.position.y=.14;c.sees.renderOrder=3;c.g.add(c.sees);c.what=sayOver(c.g,'Mis lammas see on?',0,2.5,0);c.stop=sayOver(c.g,'See ei ole lammas!',0,2.5,0);return c})()
          c.g.visible=distance(q)<FAR;c.st=q.st;c.y=floor(q.x,q.z,c.y==null?undefined:c.y+.5);c.g.position.set(q.x,c.y,q.z);c.g.rotation.y=q.a;stepNpc(c.pose,time,i);posed(c.actor,q,time,now,i,false)
          let hot=0;for(const w of v.who){const o=w.in&&body(w.m);if(o&&canSee({x:q.x,z:q.z,a:q.a},o.position))hot=Math.max(hot,s.sus[w.m]||0)}
          c.sees.material.color.setHex(hot>.6?0xff5a4d:hot>.15?0xffb03d:0xfff2b0);c.sees.material.opacity=hot>.15?.34:.22;c.what.visible=hot>.15&&hot<=.6;c.stop.visible=hot>.6;c.tag.visible=hot<=.15
        }
        // Everybody of the crew in a fleece, down unless they run.
        for(const w of v.who){
          const o=w.in&&body(w.m);if(!o?.body)continue
          let q=skins.get(o);if(!q){q=fleece(o);if(!q)continue;dressHead(q,o);skins.set(o,q)}
          q.seen=time;const l=Math.hypot(o.position.x-q.x,o.position.z-q.z)/dt;q.v=(q.v||0)+(Math.min(12,l)-(q.v||0))*Math.min(1,dt*8)
          crawl(q,o,dt,w.m===m?!!G.sprint&&p.moving||!!p.ride||G.airborne:q.v>F.tall+.6)
        }
        for(const [o,q] of skins)if(q.seen!==time){strip(o,q);skins.delete(o)}
        // Under oneself: how near one is to being a person.
        const sus=s.sus[m]||0,o=body(m);worst=sus
        if(o){mine??=(()=>{const g=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));g.rotation.x=-Math.PI/2;outside.add(g);return g})();mine.visible=worst>.04;mine.position.set(o.position.x,floor(o.position.x,o.position.z,o.position.y+1)+.09,o.position.z);mine.scale.setScalar(1.1+.9*worst+.06*Math.sin(time*9)*worst);mine.material.color.setHex(worst>.6?0xff5a4d:0xffb03d);mine.material.opacity=.4+.6*worst}
        spots.forEach((q,i)=>{q.draw(now);if(s.got[i])q.g.visible=false})
        const n=s.got.filter(Boolean).length;if(got>=0&&n>got)sound.ping();got=n;if(caught>=0&&s.caught>caught){sound.beep?.(true);G.shake=.25}caught=s.caught
      },
      clear(){for(const c of men)if(c)dispose(c.g);for(const [o,q] of skins)strip(o,q);skins.clear();spots.forEach(q=>q.clear());if(crowd){for(const m of crowd.made.values())m.dispose();crowd.group.removeFromParent()}if(ram)dispose(ram);if(hay)dispose(hay);if(mine){mine.removeFromParent();mine.geometry.dispose();mine.material.dispose()}}
    }
  },
  flood({d,def}){
    const all=lineOfFlood(d).l,STEP=5,rows=Math.ceil((all+30)/STEP),across=[-58,-34,-17,-7,0,7,17,34,58],w=across.length,to=ring(d.to,d.to.r,0x5fe0c0)
    const place=(l,o)=>{const q=onLine(d.line,Math.max(0,Math.min(all,l)),{}),e=l>all?l-all:l<0?l:0;return {x:q.x-Math.sin(q.a)*e+Math.cos(q.a)*o,z:q.z-Math.cos(q.a)*e-Math.sin(q.a)*o}}
    const done=new Uint8Array(rows),soil=[];let y=null,made=0,sheet=null,foam=null,wet=null,waves=[],last=0,soaked=-1,f=null
    const geo=(n,index,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));if(uv){g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4),4));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))}g.setIndex(index);return g}
    const grid=(a,b)=>{const ix=[];for(let i=0;i<a-1;i++)for(let k=0;k<b-1;k++){const q=i*b+k;ix.push(q,q+1,q+b,q+b,q+1,q+b+1)}return ix}
    const map=surf().clone();map.needsUpdate=true;const white=()=>paint({map,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
    const add=(g,m,o)=>{const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=o;outside.add(q);return q}
    // Height of the water over the ground at row i: the spit under a hand's breadth of sea, level with it at the sides.
    const level=(x,z,deep)=>Math.max(y+.06,floor(x,z)+deep)
    // The spit is longer than what is loaded, and ground that is not there yet is said to be at 0, high over this sea: each row is measured when its own ground is there.
    const there=(x,z)=>{const t=town.current(x,z);return !!(t?.grid||t?.built)}
    return {
      cast:()=>[],
      draw(s,now,time,v,m,body){
        const dt=Math.min(.1,Math.max(.001,time-last));last=time;to.draw(now)
        if(y===null){y=seaLevel(d.to.x+60,d.to.z+60);if(y===null)return}
        if(!sheet){
          sheet=add(geo(rows*w,grid(rows,w)),seaMaterial,0);const at=sheet.geometry.attributes.position
          for(let i=0;i<rows;i++)for(let k=0;k<w;k++){const q=place(i*STEP-15,across[k]);at.setXYZ(i*w+k,q.x,y-4,q.z)} // under the ground until it is known
          foam=add(geo(4*w,grid(4,w),true),white(),2);wet=new T.Group();outside.add(wet)
          for(let i=0;i<2;i++)waves.push(add(geo(7*5,grid(7,5),true),white(),3),add(geo(7*5,grid(7,5)),seaMaterial,0))
        }
        for(let i=0,n=0;made<rows&&i<rows&&n<8;i++){
          if(done[i])continue;const l=across.map(o=>place(i*STEP-15,o));if(!l.every(q=>there(q.x,q.z)))continue
          const at=sheet.geometry.attributes.position;l.forEach((q,k)=>at.setXYZ(i*w+k,q.x,level(q.x,q.z,Math.abs(across[k])<20?.2:.1),q.z));at.needsUpdate=true;done[i]=1;made++;n++
        }
        d.washes.forEach((q,n)=>{ // the dark ground where it goes over
          if(soil[n]||![-q.w,0,q.w].every(o=>{const c=place(q.m+o,0);return there(c.x,c.z)}))return
          const g=geo(5*w,grid(5,w),true),a=g.attributes;for(let i=0;i<5;i++)for(let k=0;k<w;k++){const n=i*w+k,o=place(q.m+(i/4-.5)*q.w*1.25,across[k]*.6),e=i===0||i===4||k===0||k===w-1?0:.42;a.position.setXYZ(n,o.x,Math.max(y+.05,floor(o.x,o.z)+.05),o.z);a.color.setXYZW(n,.1,.12,.12,e);a.uv.setXY(n,0,0)}
          const o=soil[n]=new T.Mesh(g,paint({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));o.renderOrder=1;wet.add(o)
        })
        const light=.55+.45*daylightAt(G.minutes),q=sample(0,now,dt);if(!q)return
        f=f===null||Math.abs(q.x-f)>30?q.x:f+(q.x-f)*Math.min(1,dt*6);map.offset.x=(now/9000)%1
        // All behind the edge is sea.
        const r=Math.max(0,Math.min(rows-1,Math.floor((f+15)/STEP)));sheet.visible=r>0;sheet.geometry.setDrawRange(0,r*(w-1)*6);sheet.position.y=.05*Math.sin(time*1.3)
        {const a=foam.geometry.attributes,L=[r*STEP-15-1,f-2.5+.5*Math.sin(time*2),f+.3*Math.sin(time*2),f+1.9+.5*Math.sin(time*2)];for(let i=0;i<4;i++)for(let k=0;k<w;k++){const n=i*w+k,o=place(L[i]+1.1*Math.sin(across[k]*.3+time),across[k]);a.position.setXYZ(n,o.x,level(o.x,o.z,[.24,.3,.2,.04][i]),o.z);a.color.setXYZW(n,.92*light,.97*light,light,[.35,.95,1,.0][i]);a.uv.setXY(n,across[k]*.11,[1.4,.9,.5,0][i])}for(const k of ['position','color','uv'])a[k].needsUpdate=true}
        // The two washes nearest to oneself: a hump of water that comes in from one side, over and out at the other.
        const me=body(m)?.position||p,l=alongWay(d.line,me,s.l)??0,near=d.washes.map((q,i)=>i).sort((a,b)=>Math.abs(d.washes[a].m-l)-Math.abs(d.washes[b].m-l))
        for(let n=0;n<2;n++){
          const white_=waves[n*2],blue=waves[n*2+1],q=d.washes[near[n]];white_.visible=blue.visible=false;if(!soil[near[n]])continue
          const t=washAt(q,now),ms=t.on?t.k*W.on:-t.left;if(ms<-W.warn||q.m<f-4)continue
          white_.visible=blue.visible=true;const X=-34+(ms+W.warn)*.013,end=Math.min(1,Math.max(0,(W.on-ms)/700)),start=Math.min(1,(ms+W.warn)/500),a=white_.geometry.attributes,b=blue.geometry.attributes.position,top=.62*end*start
          for(let i=0;i<7;i++)for(let k=0;k<5;k++){const j=i*5+k,x=X-[24,13,4,0,-2.6][k]+.9*Math.sin(i*1.7),o=place(q.m+(i/6-.5)*q.w,x),h=[.04,.28,.7,1,.02][k]*(i===0||i===6?.1:1)*top,g=Math.max(y+.05,floor(o.x,o.z)+.06);a.position.setXYZ(j,o.x,g+h+.03,o.z);b.setXYZ(j,o.x,g+h-(i===0||i===6?.1:0),o.z);a.color.setXYZW(j,.92*light,.97*light,light,[0,.45,.8,1,.9][k]*end*start*(i===0||i===6?.4:1));a.uv.setXY(j,i*.3+k*.1,[1.6,1.2,.8,.5,0][k])}
          for(const k of ['position','color','uv'])a[k].needsUpdate=true;b.needsUpdate=true
          if(n===0&&t.on&&white_.at!==Math.floor((now+q.off)/W.period)&&Math.abs(q.m-l)<40){white_.at=Math.floor((now+q.off)/W.period);sound.splash(.6)}
        }
        if(soaked>=0&&s.wet>soaked){sound.splash(1);G.shake=.3}soaked=s.wet
        tide={d,f,l}
      },
      clear(){to.clear();for(const o of [sheet,foam,...waves])if(o){o.removeFromParent();o.geometry.dispose();if(o.material!==seaMaterial)o.material.dispose()}if(wet){wet.removeFromParent();for(const o of wet.children){o.geometry.dispose();o.material.dispose()}}map.dispose();if(tide?.d===d)tide=null}
    }
  }
}
let tide=null
const strip=(o,q)=>{dispose(q.back);dispose(q.cap);if(q.bent){const b=o.body||o;b.rotation.x=0;b.position.y=0;b.position.z=0;for(const l of [...q.j.legs,...q.j.shins,...q.j.arms,...q.j.forearms])l.rotation.x=0;if(q.j.head)setHead(q.j.head,0,0)}}

// ---- The words.
const nextWash=(d,l)=>d.washes.find(w=>w.m+w.w/2>l)
export const flockDoes=(t,ask)=>({
  flock:{
    load:()=>G.sprint?1:.47,
    line(s,d){
      const n=s.got.filter(Boolean).length+'/'+s.got.length,sus=s.sus[t.m()]||0,w=s.work[t.m()]
      return [n,w?'paigal, vaatad':sus>.5?'NÄRI ROHTU KARJA SEES':sus>.15?'ta vaatab sind':'',s.caught?'vahel '+s.caught+'/'+s.most:''].filter(Boolean).join(' · ')
    },
    prompt(s,d){
      if(s.work[t.m()])return false
      const i=t.near(d.spots.map((q,i)=>s.got[i]?null:q),F.reach);if(i>=0)return ask('E',d.spots[i].verb,()=>t.act({do:'peek',i}))
      return s.hay>0&&!s.bale&&ask('E','Viska heina · '+s.hay,()=>{const l=F.throw;t.act({do:'hay',i:Math.round((p.x-Math.sin(p.a)*l)*10)/10,k:Math.round((p.z-Math.cos(p.a)*l)*10)/10})})
    }
  },
  flood:{
    line(s,d){
      if(!tide)return ''
      const w=nextWash(d,tide.l),on=w&&w.m-w.w/2-tide.l<16&&tide.l<w.m+w.w/2&&washAt(w,net.now()),in_=on&&tide.l>w.m-w.w/2
      return [on&&!in_&&(on.on||on.left<1500)?'OOTA, LAINE TULEB':on?'NÜÜD JOOKSE':Math.max(0,Math.round(lineOfFlood(d).l-tide.l))+' m','meri '+Math.max(0,Math.round(tide.l-tide.f))+' m',s.wet?'märg '+s.wet:''].filter(Boolean).join(' · ')
    },
    goal:(s,d)=>{if(!tide)return d.to;const l=Math.min(lineOfFlood(d).l,tide.l+45),q=onLine(d.line,l,{});return l>=lineOfFlood(d).l-20?d.to:{x:q.x,z:q.z}}
  }
})
testApi({tide:{get at(){return tide&&{f:tide.f,l:tide.l}}}})
