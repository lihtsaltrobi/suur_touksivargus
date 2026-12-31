// B2111: how guard, gust and sweep (mission-clean.js) look in the street, their words and what E does in them, and the small things of the
// honest road's missions. What an art is: mission-art.js; what the words are: mission-tricks-ui.js.
import {T,group,box,cyl,orb,sign,lit,dispose} from './art.js'
import {LAMP} from './lit-rules.js'
import {ring,thing,foe} from './mission-art.js'
import {bronze,crown} from './waste-firm-art.js'
import {sample,posed,height,speakers} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {G as GUARD,W,litter,has} from './mission-clean.js'
import * as sound from './sound.js'
import {G,p,net,outside,distance,floor} from './game.js'
const FAR=220,PI=Math.PI

// ---- Things: a line each, like the others in mission-art.js.
const wheels=(g,w=.5)=>{for(const x of [-w,w])for(const z of [-.34,.34])cyl(g,0x17191d,x,.09,z,.18,.09,.18).rotation.z=PI/2}
export const cleanThings={
  // A glass of water as large as a doubt, for the roof of a lorry.
  klaas(g,at){const k=at?.7:2;for(const [c,y,w,h] of [[0xe4f1f7,.02,.32,.04],[0x5fb0dc,.18,.3,.3],[0x9fd4ee,.335,.29,.02]])cyl(g,c,0,y*k,0,w*k,h*k,w*k);for(let i=0;i<8;i++){const a=i*PI/4;box(g,0xe4f1f7,Math.sin(a)*.15*k,.25*k,Math.cos(a)*.15*k,.022*k,.46*k,.012*k).rotation.y=a}cyl(g,0xf4f8fa,0,.47*k,0,.31*k,.015*k,.31*k);cyl(g,0x9fd4ee,0,.472*k,0,.27*k,.016*k,.27*k)},
  // The committee's table with a cloth, papers and a bell.
  komisjon(g){box(g,0x2f5d86,0,.4,0,2.6,.78,.9);box(g,0x3a6d9c,0,.8,0,2.7,.04,1);for(const x of [-.8,0,.8])box(g,0xf4f1e8,x,.835,-.05,.3,.02,.42);cyl(g,0xd9a21b,.42,.86,.2,.14,.08,.14);orb(g,0xd9a21b,.42,.91,.2,.05,.05,.05)},
  uuskast(g){box(g,0x2f6db3,0,.62,0,.72,.92,.62);const l=box(g,0x28598f,0,1.13,0,.8,.08,.7);l.rotation.x=.06;wheels(g,.28);box(g,0xf4f1e8,0,.72,-.315,.26,.2,.01)},
  rohekast(g){box(g,0x3b7f4a,0,.62,0,.72,.92,.62);const l=box(g,0x2f6a3c,0,1.13,0,.8,.08,.7);l.rotation.x=.06;wheels(g,.28)},
  // Tyres in a stack, with a small white sticker where the valve is.
  rehvid(g){for(let i=0;i<3;i++){cyl(g,0x1c1e21,0,.16+i*.3,0,1,.28,1);cyl(g,0x6f767c,0,.16+i*.3,0,.46,.285,.46)}box(g,0xf4f6f8,0,.46,-.5,.12,.12,.02)},
  kaamera(g){box(g,0x2b2f33,0,.1,0,.3,.2,.18);cyl(g,0x15171a,0,.1,-.14,.15,.12,.15).rotation.x=PI/2;box(g,0xc9462f,.1,.21,0,.06,.03,.06)},
  // What there is to photograph in the Swan's yard.
  siltmuna(g){box(g,0xf4f6f8,0,.4,0,.9,.8,.6);for(let i=0;i<5;i++)box(g,[0xc9462f,0x2f6db3,0x3b7f4a,0xd9a21b,0x6b4a2f][i],-.3+i*.15,.82+(i%2)*.02,(i%2)*.1-.05,.2,.02,.14).rotation.y=i},
  tynnid(g){for(const [x,z] of [[-.5,0],[.5,.1],[0,.75]]){cyl(g,0xf4f6f8,x,.5,z,.68,1,.68);cyl(g,0x9fc4e0,x,.62,z,.69,.1,.69);cyl(g,0xdfe6ec,x,1.01,z,.6,.03,.6)}},
  raamatud(g){box(g,0x9a6f45,0,.35,0,.8,.7,.5);for(let i=0;i<4;i++)box(g,[0xf4f6f8,0x9fc4e0][i%2],-.02*i,.74+i*.07,0,.5,.06,.36).rotation.y=.15*i},
  // A flower pot with a dahlia that listens.
  daalia(g){cyl(g,0xa8583a,0,.18,0,.36,.36,.36);cyl(g,0x3c2a1c,0,.36,0,.32,.02,.32);cyl(g,0x3f7a3a,0,.62,0,.05,.5,.05);for(let i=0;i<8;i++)orb(g,0xc2355a,Math.sin(i*.785)*.13,.9,Math.cos(i*.785)*.13,.15,.1,.15);orb(g,0xf0c24b,0,.93,0,.1,.08,.1);for(const s of [-1,1])orb(g,0x4f8f45,s*.14,.6,0,.24,.05,.12);cyl(g,0x15171a,.06,.98,-.03,.035,.05,.035)},
  // The barrel the strikers warm their hands at, and what they lean on.
  tynnituli(g){cyl(g,0x5a4a3f,0,.45,0,.62,.9,.62);lit(g,0xff7a22,LAMP,0,.89,0,.4,.05,.4);for(const [c,x,y,z,w,h,a] of [[0xffc14d,0,1.06,0,.2,.36,.5],[0xff7a22,.1,1,.07,.17,.26,.2],[0xff9a35,-.1,1.01,-.05,.15,.3,1]]){const f=lit(g,c,LAMP,x,y,z,w,h,w);f.rotation.set(.12,a,.14)}},
  plakat(g){cyl(g,0x9a6f45,0,.9,0,.05,1.8,.05);box(g,0xf4f1e8,0,1.75,-.04,.95,.6,.03);box(g,0xc0504d,0,1.86,-.06,.7,.07,.01);box(g,0x2b2f33,-.1,1.72,-.06,.5,.05,.01);box(g,0x2b2f33,.06,1.62,-.06,.6,.05,.01)},
  kindad(g){for(let i=0;i<6;i++){const o=box(g,0xe8a21b,(i%3-1)*.2,.06+(i>2?.07:0),(i%2)*.1,.16,.06,.28);o.rotation.y=i*.4}},
  kalossid(g){for(const s of [-1,1]){box(g,0x1b1d20,s*.14,.07,0,.2,.13,.56);box(g,0x1b1d20,s*.14,.16,.12,.2,.12,.28);box(g,0xc0504d,s*.14,.225,.12,.15,.01,.22)}},
  paberid(g){box(g,0xc9a36a,0,.03,0,.36,.05,.46);for(let i=0;i<3;i++)box(g,0xf4f1e8,.02*i,.06+i*.012,0,.3,.01,.4).rotation.y=.12*i;cyl(g,0x2f6db3,.12,.11,0,.02,.02,.22).rotation.x=PI/2},
  // A drain under a heap of leaves, a wedge of a tree.
  restkaev(g){box(g,0x3a3f44,0,.02,0,.8,.03,.6);for(let i=0;i<5;i++)box(g,0x15171a,-.28+i*.14,.04,0,.05,.01,.46);for(let i=0;i<9;i++)orb(g,[0xc27a2b,0xa85a24,0x8a6a2a][i%3],Math.sin(i*2.4)*.3,.09,Math.cos(i*2.4)*.22,.26,.08,.2)},
  // Cups washed and counted, a sack for the people, a table of them.
  topsid(g){box(g,0x3b7f4a,0,.16,0,.8,.3,.56);for(let i=0;i<8;i++)cyl(g,0xf4f1e8,-.28+(i%4)*.19,.38,i>3?.13:-.13,.13,.18,.13)},
  kotirull(g){for(let i=0;i<5;i++){const c=cyl(g,i%2?0x2f6db3:0x23262b,-.3+i*.15,.12+(i%2)*.05,0,.16,.5,.16);c.rotation.x=PI/2}},
  // The board before the school, with what the children drew.
  koolisilt(g){for(const e of [-1,1])cyl(g,0x6b4a2f,e*1.5,1.1,0,.12,2.2,.12);box(g,0xf4f1e8,0,1.65,0,3.2,1.1,.08);for(let i=0;i<4;i++){box(g,[0xffe08a,0xbfe0f0,0xf6c6d0,0xcfe6b8][i],-1.14+i*.76,.78,0,.62,.46,.03);orb(g,[0xc0504d,0x2f6db3,0x3b7f4a,0xd9a21b][i],-1.14+i*.76,.8,.02,.22,.24,.03)}sign(g,'LASNA KOOL',0,1.65,.06,3,.8,'#f4f1e8','#2f5d86')},
  // The ends: a bin under a cloth and the bin itself, in bronze; a crown out of tin; a spade against a wall of nothing.
  linakast(g){box(g,0x9b988f,0,.3,0,1.5,.6,1.5);box(g,0xf0eee4,0,1.25,0,1.05,1.3,.95);for(const s of [-1,1])box(g,0xe2dfd2,s*.5,.8,.1,.14,.5,.8);box(g,0xc0504d,0,1.35,-.49,1.07,.09,.02)},
  pronkskast(g){bronze(g)},
  kroon(g){crown(g)}
}
// ---- guard. A light goes with each who watches: it is night.
let beam=null
const light=()=>{beam??=new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});const g=group(outside),m=new T.Mesh(new T.CircleGeometry(7,14,PI/2-.5,1),beam);m.rotation.x=-PI/2;m.position.y=.1;m.renderOrder=3;g.add(m);return g}
export const cleanArts={
  guard({d,body}){
    const cast=[],things=[],lamps=[];let last=0
    speakers(i=>cast[i]?.g)
    return {
      cast:()=>cast.filter(Boolean).map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,st:c.st})),from:i=>cast[i]?.g.position,
      draw(s,now,time,v){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        if(things.length<d.targets.length){const o=d.targets[things.length],g=thing(o.thing||d.thing||'rohekast');g.position.set(o.x,floor(o.x,o.z),o.z);g.rotation.y=o.a||0;things.push({g,r:ring(o,1.3,0xff7a4d),down:0})}
        things.forEach((q,i)=>{
          const o=d.targets[i],bad=s.bad.includes(i),at=s.g.findIndex((g,k)=>g===2&&cast[k]?.g.visible&&Math.hypot(cast[k].g.position.x-o.x,cast[k].g.position.z-o.z)<2.4)
          q.g.visible=distance(o)<FAR;q.r.draw(now);q.r.g.visible&&=at>=0&&time%.6<.4
          q.down+=((bad?1:0)-q.down)*Math.min(1,dt*6);q.g.rotation.z=q.down*1.25+(at>=0?Math.sin(time*22)*.04:0)
        })
        v.who.forEach((q,i)=>{const g=lamps[i]??=light(),a=q.in&&!q.down?body(q.m):null;g.visible=!!a&&distance(a.position)<60;if(g.visible){g.position.set(a.position.x,floor(a.position.x,a.position.z),a.position.z);g.rotation.y=a.rotation.y}})
        let made=false
        for(let i=0;i<s.g.length;i++){
          const q=sample(i,now,dt)
          if(!cast[i]){if(made||!q)continue;made=true;cast[i]=foe(d.name,i,null,false,d.dress)}
          const c=cast[i];c.g.visible=!!q&&q.st!=='gone'&&distance(q)<FAR;if(!c.g.visible){c.over=1;continue}
          // Down from the fence, and up it again.
          const edge=Math.min(...d.from.map(o=>Math.hypot(o.x-q.x,o.z-q.z)));c.st=q.st;c.y=height(q,c.y);c.g.position.set(q.x,c.y+Math.max(0,1.5*(1-edge/1.3)),q.z);c.g.rotation.y=q.a
          stepNpc(c.pose,time,i);posed(c.actor,q,time,now,i,false)
        }
      },
      clear(){speakers(()=>null);for(const q of things){dispose(q.g);q.r.clear()}for(const g of lamps)if(g)dispose(g);for(const c of cast)if(c)dispose(c.g);things.length=lamps.length=cast.length=0}
    }
  },
  // ---- gust: what rolls, what one holds, and the blast itself in a few streaks and leaves.
  gust({d,body}){
    const home=ring(d.to,d.to.r,0x5fe0c0),list=[],wind=group(outside),bits=[];let last=0,warned=-1,blew=-1
    for(let i=0;i<9;i++)bits.push(i<4?box(wind,0xdfe8ee,0,0,0,.03,.03,3.4):orb(wind,[0xb86a2a,0x8a5a24,0xc98a35][i%3],0,0,0,.22,.05,.16));wind.visible=false
    const sx=-Math.sin(d.blow),sz=-Math.cos(d.blow)
    return {
      draw(s,now,time,v,m){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;home.draw(now)
        if(now>s.at-W.warn&&!s.on&&warned!==s.k){warned=s.k;sound.rustle(1.7)}
        if(s.on&&blew!==s.k){blew=s.k;sound.thud(7);if(distance(d.mid)<60)G.shake=Math.max(G.shake,.3)}
        if(list.length<s.items.length){const g=thing(d.items[list.length].thing||d.thing);list.push({g,x:null,z:0,by:0})}
        s.items.forEach(([x,z,by,home_],i)=>{
          const o=list[i];if(!o)return
          const a=by?body(by):null;o.g.visible=!home_&&(!by||!!a)&&distance({x,z})<FAR;if(!o.g.visible){if(home_&&!o.tied){o.tied=true;sound.blip()}return}
          if(a){o.x=null;o.g.position.set(a.position.x-Math.sin(a.rotation.y)*.85,a.position.y+.05,a.position.z-Math.cos(a.rotation.y)*.85);o.g.rotation.set(s.on?.25+Math.sin(time*19)*.1:.12,a.rotation.y,0,'YXZ');return}
          if(o.x===null){o.x=x;o.z=z}
          const u=x-o.x,w=z-o.z,l=Math.hypot(u,w),by_=l>12?l:Math.min(l,Math.max(2,l*4)*dt);if(l>.01){o.x+=u/l*by_;o.z+=w/l*by_;if(l>.15)o.turn=(o.turn||0)+by_*1.1}
          o.g.position.set(o.x,floor(o.x,o.z)+(s.on&&l>.15?.25+.12*Math.abs(Math.sin(time*9+i)):.02),o.z);const lie=1.35;o.g.rotation.set(lie*(1-.25*Math.abs(Math.sin(o.turn||0))),d.blow+(o.turn||0)*.6+i,0,'YXZ')
        })
        const live=s.on||now>s.at-W.warn;wind.visible=live&&distance(d.mid)<120
        if(wind.visible){const f=s.on?1:.35;bits.forEach((b,i)=>{const t=(time*(11+i%4)*f+i*7.7)%34-17,side=((i*5.3+s.k*2.1)%20)-10;b.position.set(p.x+sx*t+sz*side,floor(p.x,p.z)+.6+(i%5)*.55+(i>3?Math.sin(time*7+i)*.3:0),p.z+sz*t-sx*side);b.rotation.set(i>3?time*6+i:0,d.blow,0)})}
      },
      clear(){home.clear();dispose(wind);for(const o of list)dispose(o.g);list.length=0}
    }
  },
  // ---- sweep: the litter in one draw for each sort, a sack that fills in front of whoever gathers.
  sweep({d,body}){
    const marks=d.to.map(o=>ring(o,o.r,0x5fe0c0)),l=litter(d),sorts=[[new T.CylinderGeometry(.075,.055,.17,8),0xf4f1e8],[new T.BoxGeometry(.34,.03,.24),0xe8d9a8],[new T.IcosahedronGeometry(.13,0),0x9fc4e0]],sacks=[],set=new T.Object3D();let was='',meshes=null,ground=0
    const lay=s=>{
      const n=[0,0,0]
      for(let i=0;i<s.n;i++)if(!has(s.got,i)){const k=i%3,o=l[i];set.position.set(o.x,floor(o.x,o.z)+(d.field.up||0)+.09,o.z);set.rotation.set(k?0:PI/2,i*2.4,k===1?.1:0);set.scale.setScalar(1.25+(i%5)*.14);set.updateMatrix();meshes[k].setMatrixAt(n[k]++,set.matrix)}
      meshes.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true})
    }
    return {
      draw(s,now){
        for(const r of marks)r.draw(now)
        const near=distance(d.field)<FAR;if(!meshes){if(!near)return;meshes=sorts.map(([g,c])=>{const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:c,roughness:.8}),Math.ceil(s.n/3)+1);m.frustumCulled=false;m.count=0;outside.add(m);return m})}
        for(const m of meshes)m.visible=near
        if(near&&(was!==s.got||now>ground)){was=s.got;ground=now+4000;lay(s)} // the ground may come later than the litter
        let i=0;for(const [m,n] of Object.entries(s.load)){const a=body(+m);if(!a||!n)continue;const o=sacks[i]??=(()=>{const g=group(outside);orb(g,0x23262b,0,0,0,1,1,.9);cyl(g,0x23262b,0,.52,0,.24,.2,.24);return g})(),f=.3+.4*n/s.hold;o.visible=true;o.scale.setScalar(f);o.position.set(a.position.x+Math.cos(a.rotation.y)*.42,a.position.y+.55,a.position.z-Math.sin(a.rotation.y)*.42);i++}
        for(;i<sacks.length;i++)sacks[i].visible=false
      },
      clear(){for(const r of marks)r.clear();for(const m of meshes||[]){outside.remove(m);m.geometry.dispose();m.material.dispose();m.dispose()}for(const o of sacks)dispose(o);meshes=null}
    }
  }
}
// What stands in the place of the scooters of `blink` (its `look`): a bin whose lid will not stay down, and a gull that knows why.
export function lidBin(parent=outside){
  const g=group(parent),body=group(g);box(body,0x3b7f4a,0,.62,0,.72,.92,.62);wheels(body,.28)
  const lid=group(g,0,1.09,.33);box(lid,0x2f6a3c,0,.04,-.34,.8,.08,.7)
  const more=group(g);orb(more,0x23262b,-.12,1.2,-.04,.42,.36,.4);orb(more,0xe8d9a8,.17,1.18,.08,.3,.26,.3)
  const gull=group(g,0,1.52,0);orb(gull,0xf4f6f8,0,0,0,.2,.18,.42);orb(gull,0xf4f6f8,0,.13,-.2,.15,.15,.16);box(gull,0xe8a21b,0,.12,-.31,.04,.03,.1);const wings=[-1,1].map(s=>{const w=group(gull,s*.09,.04,0);box(w,0x9aa6b0,s*.2,0,.02,.42,.025,.2);return w})
  more.visible=gull.visible=false
  return {g,draw(time,how){const on=how===1;more.visible=gull.visible=on;lid.rotation.x=on?.75+Math.abs(Math.sin(time*6))*.3:0;gull.position.y=1.62+Math.abs(Math.sin(time*5))*.14;wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*(.3+Math.sin(time*13)*.55)});gull.rotation.y=Math.sin(time*2)*.7}}
}

// ---- The words.
const secs=ms=>Math.max(0,Math.ceil(ms/1000))+' s'
export const cleanDoes=(t,ask)=>({
  guard:{
    line:(s,d)=>(s.g.includes(2)?'keegi askeldab, jookse sinna':s.g.includes(1)?'keegi tuli üle aia':'kuula')+' · veel '+secs(s.end-net.now())+(s.bad.length?' · tehtud '+s.bad.length+'/'+s.most:''),
    prompt(s,d){
      const now=net.now();let k=-1,l=GUARD.reach;for(let i=0;i<s.g.length;i++)if(s.g[i]){const q=sample(i,now,0);if(q&&distance(q)<l){l=distance(q);k=i}}
      return k>=0&&ask('E',d.verb||'Lase valgust näkku',()=>t.act({do:'shoo',i:k}))
    }
  },
  gust:{
    load:(s,m)=>s.items.some(q=>q[2]===m)?s.on?.3:W.load:s.on?.8:1,
    line(s,d){const left=s.items.filter(q=>q[3]).length+'/'+s.items.length,mine=s.items.some(q=>q[2]===t.m()),now=net.now(),soon=now>s.at-W.warn;return left+' · '+(s.on?mine?'hoia':'PUHANG':soon?mine&&!s.held.includes(t.m())?'PUHANG TULEB, HOIA KINNI':'puhang tuleb':mine?'vii '+(d.home||'autokasti'):'püüa '+d.name+' kinni')},
    prompt(s,d){
      const m=t.m(),now=net.now()
      if(s.items.some(q=>q[2]===m))return now>s.at-W.warn&&!s.on&&!s.held.includes(m)?ask('E','Hoia kinni!',()=>t.act({do:'hold'})):false
      const i=t.near(s.items.map(([x,z,by,home])=>by||home?null:{x,z}),W.lift+.6);return i>=0&&ask('E','Võta '+d.name,()=>t.act({do:'take',i}))
    }
  },
  sweep:{
    load:(s,m)=>1-.3*(s.load[m]||0)/s.hold,
    line(s,d){const n=s.load[t.m()]||0;return s.in+'/'+s.need+' · '+(n>=s.hold?'kott on täis, vii '+(d.home||'auto juurde'):'kotis '+n+'/'+s.hold)+' · veel '+secs(s.end-net.now())}
  }
})
