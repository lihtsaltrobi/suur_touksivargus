// B2394: how the kinds `mask` and `sheets` (mission-mask.js) look, their words and what E does; the masks of the guests and the things of the dinner.
// Above each guest hangs how far one is with them, without a word: nothing, a small flame (the tale is heard), the baron's green light (seen), a cross (blamed wrongly).
import {T,group,box,cyl,orb,spire,sign,figure,dispose,bake} from './art.js'
import {ring} from './mission-art.js'
import {rival,sample} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {crownOf,headOf} from './hat-fit.js'
import {fires} from './light-kit.js'
import {Q,L,lit} from './mission-mask.js'
import {headingOf} from './facing.js'
import {turned} from './mind-rules.js'
import {shut} from './question.js'
import * as sound from './sound.js'
import {G,p,net,ui,outside,distance,floor,testApi} from './game.js'
const FAR=180,wood=0x6e5138,dark=0x3b2c22,brass=0x8a6a2f,linen=0xdcd8cc

// ---- Masks: papier-mâché, cut with large planes, as at a village play. Each is at the face of a head whose crown is at y 0; the face to -z.
const ear=(g,c,x,y,w,h,lean=0,inner)=>{const e=spire(g,c,x,y,.02,w,h,w*.5);e.rotation.z=-lean*Math.sign(x);if(inner!==undefined){const i=spire(g,inner,x*.98,y-.01,-.03,w*.55,h*.7,w*.3);i.rotation.z=-lean*Math.sign(x)}}
const eyes=(g,x=.085,y=-.15,z=-.235,w=.06,c=0x15120f)=>{for(const s of [-1,1]){const e=orb(g,c,s*x,y,z,w,w*.8,.03);e.rotation.z=s*.3}}
const face=(g,c,w=.44,h=.42)=>{orb(g,c,0,-.17,-.12,w,h,.26)}
const snout=(g,c,l,w,h,y=-.23,nose=0x1d1a18)=>{const s=orb(g,c,0,y,-.2-l/2,w,h,l+.12);s.rotation.x=.12;if(nose!==null)orb(g,nose,0,y+.02,-.24-l,w*.36,h*.36,.05)}
export const maskShapes={
  rebane(g){face(g,0xd9682b);snout(g,0xf4ead8,.2,.17,.13);ear(g,0xd9682b,.15,.06,.15,.24,.25,0x2b211c);ear(g,0xd9682b,-.15,.06,.15,.24,.25,0x2b211c);for(const s of [-1,1])orb(g,0xf4ead8,s*.15,-.24,-.16,.14,.18,.14);eyes(g)},
  hunt(g){face(g,0x6f7479,.46);snout(g,0x9a9fa3,.24,.18,.15);ear(g,0x5b6065,.15,.05,.14,.22,.15,0x2b2d30);ear(g,0x5b6065,-.15,.05,.14,.22,.15,0x2b2d30);for(const s of [-1,1])for(let i=0;i<3;i++){const t=spire(g,0x8a8f94,s*(.2+.01*i),-.18-.08*i,-.06,.08,.16,.06);t.rotation.z=-s*2.1}eyes(g,.085,-.14,-.235,.055,0xe0b33a)},
  karu(g){face(g,0x5f4330,.52,.48);snout(g,0xa07f5d,.13,.2,.16);for(const s of [-1,1]){orb(g,0x5f4330,s*.2,.03,-.02,.15,.15,.08);orb(g,0xa07f5d,s*.2,.03,-.06,.08,.08,.04)}eyes(g,.095,-.13,-.24,.05)},
  janes(g){face(g,0xd8d2c6);for(const s of [-1,1]){const e=orb(g,0xd8d2c6,s*.09,.28,0,.1,.5,.07);e.rotation.z=-s*.16;const i=orb(g,0xdca6a0,s*.092,.28,-.035,.05,.38,.03);i.rotation.z=-s*.16;orb(g,0xf4f0e6,s*.06,-.25,-.24,.11,.09,.08)}orb(g,0xc9827c,0,-.21,-.28,.05,.04,.04);box(g,0xffffff,0,-.32,-.24,.06,.08,.02);eyes(g,.1)},
  kits(g){face(g,0xe9e4d8,.38,.46);snout(g,0xe9e4d8,.17,.17,.15,-.25,0x8a6a62);for(const s of [-1,1]){for(let i=0;i<4;i++)orb(g,0x6b6156,s*(.09+.02*i),.08+.085*i,.02+.035*i*i*.5,.07-.01*i,.12,.07-.01*i);const e=orb(g,0xe9e4d8,s*.26,-.08,0,.2,.07,.05);e.rotation.z=-s*.35}spire(g,0xcfc7b6,0,-.45,-.2,.1,.2,.08).rotation.x=Math.PI;eyes(g)},
  kurg(g){face(g,0xb9c0c4,.36,.38);const b=spire(g,0xc7a24a,0,-.2,-.5,.09,.6,.08);b.rotation.x=-Math.PI/2;orb(g,0xb23a2f,0,-.01,-.08,.24,.12,.2);eyes(g,.09,-.14,-.215,.05)},
  okull(g){face(g,0x7d6247,.5,.46);for(const s of [-1,1]){orb(g,0xe8dcc0,s*.11,-.15,-.22,.2,.2,.06);orb(g,0xe79a2b,s*.11,-.15,-.255,.12,.12,.03);orb(g,0x15120f,s*.11,-.15,-.272,.06,.06,.02)}const b=spire(g,0xd9a93b,0,-.25,-.27,.07,.13,.07);b.rotation.x=Math.PI;ear(g,0x5f4a35,.18,.05,.1,.2,.4);ear(g,0x5f4a35,-.18,.05,.1,.2,.4)},
  ilves(g){face(g,0xcda06a,.48,.42);snout(g,0xf1e6d0,.09,.2,.14);for(const s of [-1,1]){ear(g,0xcda06a,s*.16,.05,.15,.2,.2,0x3a2f26);spire(g,0x1d1a18,s*.19,.2,.02,.03,.12,.03);const t=spire(g,0xf1e6d0,s*.22,-.3,-.08,.12,.22,.08);t.rotation.z=Math.PI-s*.4;for(let i=0;i<3;i++)orb(g,0x7a5a36,s*(.06+.05*i),-.02-.02*i,-.2+.02*i,.03,.05,.02)}eyes(g,.09,-.15,-.235,.055,0xb7c24a)},
  poder(g){face(g,0x6a4b35,.4,.44);snout(g,0x7d5c43,.24,.2,.2,-.26,0x2b211c);for(const s of [-1,1]){const a=box(g,0xc9b48a,s*.3,.16,.02,.38,.07,.07);a.rotation.z=s*.35;for(let i=0;i<4;i++){const t=spire(g,0xc9b48a,s*(.2+.11*i),.28+.045*i,.02,.05,.18,.05);t.rotation.z=-s*(.1+.15*i)}orb(g,0x6a4b35,s*.24,-.08,0,.16,.07,.05)}eyes(g,.09,-.13)},
  hyljes(g){face(g,0x6b7680,.48,.44);for(const s of [-1,1]){orb(g,0x9aa4ac,s*.06,-.24,-.24,.13,.11,.1);for(let i=0;i<3;i++){const w=box(g,0xe8ecee,s*.19,-.22-.03*i,-.25,.16,.008,.008);w.rotation.z=-s*(.15-.15*i)}}orb(g,0x15120f,0,-.19,-.295,.06,.04,.04);eyes(g,.1,-.13,-.235,.085)},
  siil(g){face(g,0xcdb694,.4,.38);snout(g,0xdcc8a8,.15,.12,.1);for(let r=0;r<3;r++)for(let i=0;i<7;i++){const a=(i-3)*.42,t=spire(g,r%2?0x5a4838:0x7b6650,Math.sin(a)*(.22-.01*r),-.02+Math.cos(a)*.16,.02+.09*r,.06,.24,.06);t.rotation.set(.3+.35*r,0,-a)}eyes(g,.08)},
  kukk(g){face(g,0xf0ead8,.38,.4);const b=spire(g,0xe0a52f,0,-.2,-.32,.1,.22,.1);b.rotation.x=-Math.PI/2;for(let i=0;i<4;i++)orb(g,0xc8302a,0,.1-.02*Math.abs(i-1),-.16+.11*i,.06,.18,.11);for(const s of [-1,1])orb(g,0xc8302a,s*.04,-.34,-.24,.06,.13,.05);eyes(g,.1,-.14,-.215,.055)}
}
// On a figure's head; anybody of a mission's folk with `mask` has theirs put on (mission-talk.js).
export function wearMask(actor,kind){const at=crownOf(actor),g=group(headOf(actor),at.x,at.y,at.z);maskShapes[kind]?.(g);bake(g,'mask:'+kind);g.name='mask';return g}

// ---- Things.
const lantern=(g,x,y,z,k=1)=>{const o=group(g,x,y,z);cyl(o,brass,0,.03,0,.24,.06,.24);for(let i=0;i<4;i++)cyl(o,brass,Math.sin(i*1.57+.78)*.1,.18,Math.cos(i*1.57+.78)*.1,.02,.28,.02);const f=cyl(o,0xffe2a0,0,.18,0,.14,.24,.14);f.material=new T.MeshBasicMaterial({color:0xffdb8c});cyl(o,brass,0,.34,0,.24,.05,.24);spire(o,brass,0,.42,0,.18,.12,.18);o.scale.setScalar(k);return o}
export const maskThings={
  maskilaud(g){cyl(g,linen,0,1.02,0,1.5,.06,1.5);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,c=box(g,i%2?linen:0xe2ddd0,Math.sin(a)*.72,.74,Math.cos(a)*.72,.33,.56,.03);c.rotation.y=a}cyl(g,wood,0,.5,0,.1,1,.1);cyl(g,wood,0,.04,0,.7,.07,.7);lantern(g,0,1.05,0,1.15)
    for(let i=0;i<3;i++){const a=i*2.094+1.2,x=Math.sin(a)*.5,z=Math.cos(a)*.5;cyl(g,0xf8f8f4,x,1.07,z,.3,.03,.3);orb(g,0xc98d4a,x,1.12,z,.16,.1,.14);cyl(g,0xa9c4c9,x*.72+.14,1.14,z*.72,.07,.16,.07)}},
  maskikorv(g){cyl(g,0xa57f4c,0,.3,0,.8,.56,.8);cyl(g,0x8a673a,0,.58,0,.88,.07,.88);['rebane','kukk','karu'].forEach((k,i)=>{const o=group(g,Math.sin(i*2.1)*.2,.82,Math.cos(i*2.1)*.2,i*1.9);o.rotation.x=.9;maskShapes[k](o)})},
  // Lanterns on a line between two poles over the path, by which one sees where the dinner is.
  lambikett(g){for(const x of [-11,11]){cyl(g,dark,x,1.9,0,.12,3.8,.12);cyl(g,dark,x,.06,0,.5,.12,.5)}const y=x=>3.7-1.1*(1-(x/11)**2);for(let i=0;i<22;i++){const a=-11+i,b=a+1,m=cyl(g,dark,(a+b)/2,(y(a)+y(b))/2,0,.03,Math.hypot(1,y(b)-y(a))+.02,.03);m.rotation.z=Math.PI/2+Math.atan(y(b)-y(a))}for(let i=0;i<7;i++){const x=-9+i*3;lantern(g,x,y(x)-.46,0,.9)}},
  laevapilt(g){for(const x of [-1.5,1.5]){const l=cyl(g,wood,x,1,.15,.08,2.1,.08);l.rotation.x=-.12}box(g,wood,0,1.55,0,3.3,1.5,.07);sign(g,'KUMMITUSÕHTUSÖÖK',0,1.95,-.045,2.9,.4,'#1d2a33','#ffe2a0').rotation.y=Math.PI;sign(g,'€20 · tort hinna sees',0,1.35,-.045,2.5,.3,'#1d2a33','#cfd8dc').rotation.y=Math.PI},
  lina(g){sheet(g)}
}
// A sheet with something the height of a person under it: falls from a round top in folds, the hem cut uneven.
function sheet(g,feet=false){
  const n=18,rows=[[0,1.84],[.17,1.8],[.25,1.64],[.31,1.42],[.43,1.3],[.47,.9],[.53,.5],[.6,feet?.24:.06]],at=[],ix=[]
  rows.forEach(([r,y],j)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2,f=j>3?1+.11*Math.sin(a*6)*(j-3)/4:1,w=j>1?1-.22*Math.abs(Math.cos(a))*(j<6?1:.5):1;at.push(Math.sin(a)*r*f,y+(j===7?.05*Math.sin(a*3):0),Math.cos(a)*r*f*w)}})
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setIndex(ix);geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:linen,roughness:.95,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;g.add(m)
  for(const s of [-1,1])orb(g,0x1d1a18,s*.075,1.62,-.235,.07,.1,.03)
  if(feet)for(const s of [-1,1]){orb(g,0xe8762c,s*.13,.09,-.1,.17,.17,.36);cyl(g,0xe8762c,s*.13,.22,0,.15,.2,.15)}
  return m
}
const pole=g=>{const c=cyl(g,wood,0,.9,0,.06,1.8,.06);void c;const q=box(g,wood,0,1.45,0,.8,.05,.05);void q;orb(g,0xd9782b,0,1.7,0,.34,.3,.34)}

// The light of a lantern, with a place of its own among the fires.
const light=(r,g,b,power,reach)=>{const q={x:0,y:0,z:0,foot:0,r,g,b,power:0,reach};fires.add(q);return {at(x,y,z,foot,k=1){Object.assign(q,{x,y,z,foot,power:power*k})},off(){q.power=0},clear(){fires.delete(q)}}}
const marks={flame:0xffc04a,seen:0x7fe0b0,cross:0xff6a5a}
export const maskArts={
  mask({d,def}){
    const own=[],folk=def().folk,lamps=[0,1,2,3].map(()=>light(1,.72,.38,15,9)),green=light(.45,1,.7,26,8);let ghost=null,held=null,last=0,outs=-1,heard=-1
    const mark=i=>{const g=group(outside),f=spire(g,marks.flame,0,.12,0,.14,.3,.14);f.material=new T.MeshBasicMaterial({color:marks.flame});const o=orb(g,marks.seen,0,.1,0,.15,.15,.15);o.material=new T.MeshBasicMaterial({color:marks.seen});const x=group(g);for(const d of [-1,1]){const b=box(x,marks.cross,0,.1,0,.34,.07,.07);b.rotation.z=d*Math.PI/4;b.material=new T.MeshBasicMaterial({color:marks.cross})};return own[i]={g,f,o,x}}
    return {
      cast:()=>d.guests.map((q,i)=>({i,x:q.x,z:q.z})),
      draw(s,now,time,v,m,body){
        const dt=Math.min(.1,Math.max(0,time-last));last=time
        d.guests.forEach((q,i)=>{const k=own[i]??mark(i),y=floor(q.x,q.z);k.g.visible=distance(q)<60;k.g.position.set(q.x,y+2.72+.05*Math.sin(time*2+i),q.z);k.g.rotation.y=time*.8+i;k.f.visible=s.heard[i]&&!s.seen[i]&&!s.out[i];k.o.visible=s.seen[i]&&!s.out[i];k.x.visible=s.out[i]===1;if(s.out[i]===2){k.f.visible=false;k.o.visible=true;k.o.scale.setScalar(.3+.06*Math.sin(time*6));k.o.material.color.setHex(0x5ef08a)}})
        for(let t=0;t<4;t++){let x=0,z=0;for(let i=0;i<3;i++){x+=d.guests[t*3+i]?.x||0;z+=d.guests[t*3+i]?.z||0}x/=3;z/=3;const y=floor(x,z);lamps[t].at(x,y+1.6,z,y,1+.07*Math.sin(time*9+t*2))}
        // Whoever is spoken to turns round to who speaks.
        const q=s.to&&d.guests[s.to[0]],to=q&&body(s.to[1]),him=q&&words?.whose(q.who);if(to&&him)him.rotation.y+=turned(headingOf(to.position.x-q.x,to.position.z-q.z)-him.rotation.y)*Math.min(1,dt*5)
        // The lantern is up: its green light, and in it, behind the guest, the baron.
        const l=s.lift,o=l&&body(l.m)
        if(l&&o){
          held??=(()=>{const g=group(outside);lantern(g,0,0,0,1.2);return g})()
          const q=d.guests[l.i],x=q.x-o.position.x,z=q.z-o.position.z,n=Math.hypot(x,z)||1,a=o.rotation.y;held.visible=true;held.position.set(o.position.x-Math.sin(a)*.45+Math.cos(a)*.25,o.position.y+1.62,o.position.z-Math.cos(a)*.45-Math.sin(a)*.25)
          const j=(o.body||o).userData.joints;if(j){j.arms[1].rotation.set(2.1,0,.1);j.forearms[1].rotation.set(.35,0,0)}
          green.at(held.position.x,held.position.y+.2,held.position.z,o.position.y,1+.1*Math.sin(time*8))
          if(!ghost){ghost=group(outside);ghost.name='Parun';const f=folk.parun;ghost.man=figure(ghost,f.look?.index??f.look??0,f.look?.profile??f.profile);ghost.seen=0;ghost.man.traverse(c=>{if(c.isMesh){c.material=[].concat(c.material).map(w=>{const k=w.clone();k.transparent=true;k.opacity=.5;k.depthWrite=false;k.color?.setHex?.(0xa8f0d0);if(k.emissive)k.emissive.setHex(0x1d5a44);return k});if(c.material.length===1)c.material=c.material[0];c.castShadow=false}})}
          const side=n>.01?1:0,gx=q.x+x/n*.35*side+z/n*1.35,gz=q.z+z/n*.35*side-x/n*1.35;ghost.visible=true;ghost.seen=Math.min(1,ghost.seen+dt*2.5);ghost.position.set(gx,floor(gx,gz)+.12+.06*Math.sin(time*1.6),gz);ghost.rotation.y=headingOf(-x,-z);ghost.scale.setScalar(.6+.4*ghost.seen);stepNpc({position:ghost.position,userData:ghost.man.userData},time,3)
        }else{if(held)held.visible=false;if(ghost){ghost.visible=false;ghost.seen=0}green.off()}
        const n=s.out.filter(Boolean).length+s.bad*100;if(outs>=0&&n!==outs)s.out.includes(2)&&!(n-outs>50)?sound.ping():sound.beep(false);outs=n;const h=s.heard.filter(Boolean).length;heard=h
      },
      clear(){for(const k of own)if(k)dispose(k.g);if(held)dispose(held);if(ghost)dispose(ghost);green.clear();for(const l of lamps)l.clear()}
    }
  },
  sheets({d}){
    const gate=ring(d.gate,d.gate.r,0xff6a5a),hung=[],runs=[];let last=0,got=-1
    return {
      cast:()=>runs.filter(Boolean).map((c,i)=>({i,x:c.g.position.x,z:c.g.position.z})),from:i=>runs[i]?.g.position,
      draw(s,now,time,v,m,body){
        G.quick=G.elapsed
        const dt=Math.min(.1,Math.max(.001,time-last));last=time;gate.draw(now)
        d.sheets.forEach((q,i)=>{
          const o=hung[i]??=(()=>{const g=group(outside,q.x,0,q.z,i*1.9),c=group(g),b=group(g);sheet(c);bake(c,'sheets:hung');pole(b);bake(b,'sheets:pole');b.visible=false;return {g,c,b,k:0}})()
          o.g.visible=distance(q)<FAR;if(!o.g.visible)return;if(!(o.n>0)){o.n=40;o.g.position.y=floor(q.x,q.z)}o.n--
          o.k+=((s.down[i]?1:0)-o.k)*Math.min(1,dt*7);o.b.visible=o.k>.05;o.c.scale.set(1+o.k*.5,1-.93*o.k,1+o.k*.5);o.c.position.x=o.k*.7;o.c.rotation.z=o.k<.05?.035*Math.sin(time*1.3+i*2):0
        })
        s.r.forEach(([bare,held,running],i)=>{
          const q=sample(i,now,dt);if(!q)return
          const c=runs[i]??=(()=>{const c=rival(d.names[i],i,{dress:'suvi'});if(i<2)box(c.actor,0xe8762c,0,1.1,0,.56,.56,.36);c.s=group(c.g);sheet(c.s,true);bake(c.s,'sheets:feet');c.y=null;return c})()
          c.g.visible=distance(q)<FAR;if(!c.g.visible)return
          c.y=floor(q.x,q.z,c.y==null?undefined:c.y+.5);c.g.position.set(q.x,c.y,q.z);c.g.rotation.y=q.a
          const show=bare&&(running||held);c.actor.visible=!!show;c.tag.visible=!!show;c.s.visible=!held&&!(bare&&running)
          if(show)stepNpc(c.pose,time,i);if(held){const j=c.actor.userData.joints;for(const k of [0,1]){j.arms[k].rotation.set(2.7,0,k?.25:-.25);j.forearms[k].rotation.set(.2,0,0)}}
          // Going: it bobs along. Standing with somebody near: it cannot keep quite still.
          const near=Math.hypot(q.x-p.x,q.z-p.z);c.s.position.y=q.st==='walk'?.07*Math.abs(Math.sin(time*7+i)):0;c.s.rotation.z=q.st==='walk'?.09*Math.sin(time*7+i):near<9?.03*Math.sin(time*31+i)*(1-near/12):.03*Math.sin(time*1.3+i)
        })
        const n=s.r.reduce((a,q)=>a+q[0]+q[1],0);if(got>=0&&n>got){sound.thud(.5);sound.ping()}got=n
      },
      clear(){gate.clear();for(const o of hung)if(o)dispose(o.g);for(const c of runs)if(c)dispose(c.g)}
    }
  }
}

// ---- The words.
let words=null
export function maskDoes(t,ask){
  words=t;let open=false
  const blame=(d,i)=>{const g=d.guests[i],o=t.whose(g.who);open=true;if(o)t.face(o.position);ui.choose(t.name(g.who),'Kas tema oli Ristnal?',[['Süüdista',()=>{open=false;if(t.here(d))t.act({do:'blame',i})}],['Veel mitte',()=>{open=false}]],{here:true})}
  const at=(s,d)=>t.near(d.guests.map((g,i)=>s.out[i]?null:g),Q.reach)
  return {
    mask:{
      line(s,d){const n=s.out.filter(v=>v===2).length,l=s.seen.filter(Boolean).length;return ['leitud '+n+'/'+d.n,'vaadatud '+l+'/'+d.guests.length,s.bad?'solvunud '+s.bad+'/'+s.most:''].filter(Boolean).join(' · ')},
      prompt(s,d){
        const i=at(s,d);if(i<0)return false
        if(net.now()<s.busy)return ask('E','Kuula',()=>{},true)
        const name=t.name(d.guests[i].who)
        if(!s.heard[i])return ask('E','Räägi · '+name,()=>t.act({do:'talk',i}))
        return s.seen[i]?ask('E','Süüdista · '+name,()=>blame(d,i)):ask('E','Tõsta latern · '+name,()=>t.act({do:'lift',i}))
      },
      left(){if(open){open=false;shut()}}
    },
    sheets:{
      line:(s,d)=>{const n=s.r.filter(r=>r[1]).length,all=s.r.map((r,i)=>r[1]?null:sample(i,net.now(),0)).map(q=>q&&{x:q.x,z:q.z}),k=Math.min(...all.filter(Boolean).map(q=>Math.hypot(q.x-d.gate.x,q.z-d.gate.z)));return n+'/'+s.r.length+(k<30?' · VÄRAVANI '+Math.round(k)+' m':' · valgus hoiab paigal')},
      prompt(s,d){
        const now=net.now();let k=-1,l=L.reach
        for(let i=0;i<s.r.length;i++){if(s.r[i][1]||s.r[i][2])continue;const q=sample(i,now,0),n=q?distance(q):99;if(n<l){l=n;k=i}}
        if(k>=0)return ask('E','Tõmba lina ära',()=>t.act({do:'pull',i:k}))
        const i=t.near(d.sheets.map((q,i)=>s.down[i]?null:q),L.reach);return i>=0&&ask('E','Tõmba lina ära',()=>t.act({do:'bare',i}))
      },
      // No arrow to them: it shows the gate they must not reach.
      goal:(s,d)=>d.gate
    }
  }
}
testApi({masks:{lit}})
