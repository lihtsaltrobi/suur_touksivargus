// B2109: how the waste firm's own kinds of work (mission-firm.js) look in the street, their words and what E does in them, and the small
// things of its missions. What an art is: mission-art.js; what the words are: mission-tricks-ui.js.
import {T,group,box,cyl,orb,sign,dispose} from './art.js'
import {animal} from './animals.js'
import {breedOf} from './pet-rules.js'
import {ring,thing,foe,car} from './mission-art.js'
import {sample,posed,height,speakers,named} from './mission-cast.js'
import {characters} from './scene-rules.js'
import {stepNpc} from './npc-motion.js'
import {fall as goDown} from './falls.js'
import {onLine,B,hiding} from './mission-firm.js'
import {p,net,outside,distance,floor} from './game.js'
const FAR=220

// ---- Things: a line each, like the others in mission-art.js.
const kraut=0x5b7a3a
export const firmThings={
  // The fridge of bin nine, taped shut all round; kappauto: on its back, as it lies in the bin.
  kapp(g){box(g,0xe9ece6,0,.8,0,.66,1.56,.62);box(g,0xd5d9d2,0,1.12,-.315,.62,.02,.02);for(const y of [.35,.72,1.32])box(g,0xb98a3c,0,y,0,.685,.075,.645);box(g,0xb98a3c,.12,.8,0,.075,1.58,.645);box(g,0x9aa3a8,-.24,.95,-.33,.035,.32,.03);for(const x of [-.25,.25])box(g,0x2b2f33,x,.02,0,.1,.05,.5)},
  munakell(g){cyl(g,0xf4f1e8,0,.07,0,.2,.1,.2);orb(g,0xf4f1e8,0,.15,0,.21,.22,.21);cyl(g,0xc0504d,0,.12,0,.215,.02,.215);orb(g,0xc0504d,0,.27,0,.04,.05,.04)},
  // What was inside: the grey book and a pail with a label.
  kraam9(g){box(g,0x8a8d96,-.25,.04,0,.24,.06,.32);box(g,0xf4f1e8,-.25,.04,.004,.23,.045,.325);cyl(g,0xf4f1e8,.2,.17,0,.32,.34,.32);cyl(g,kraut,.2,.35,0,.335,.03,.335);for(let i=0;i<4;i++)box(g,0x7fa36b,.12+(i%2)*.14,.39+(i>1?.03:0),-.05+(i>1?.1:0),.15,.025,.08);box(g,0x2b2f33,.2,.18,-.165,.2,.09,.01)},
  papp(g){for(let i=0;i<9;i++){const b=box(g,[0xb98a52,0xa87a45,0xc49a62][i%3],Math.sin(i*2.4)*.75,.14+(i%3)*.2,Math.cos(i*2.4)*.55,.95,.08+(i%2)*.16,.75);b.rotation.set(.2*Math.sin(i),i*1.1,.22*Math.cos(i*1.7))}},
  kast7(g){box(g,0xc49a62,0,.17,0,.56,.34,.42);box(g,0xe8d9a8,0,.345,0,.57,.012,.09);box(g,0x3b2a18,.12,.2,-.212,.2,.1,.01)},
  prillid(g){box(g,0xc49a62,0,.15,0,.6,.3,.46);box(g,0x2a1f14,0,.305,0,.54,.01,.4);for(const [x,a] of [[-.36,.9],[.36,-.9]]){const b=box(g,0xb98a52,x,.36,0,.2,.02,.46);b.rotation.z=a}for(let i=0;i<8;i++){const o=group(g,-.19+(i%4)*.125,.33+(i>3?.03:0),i>3?.1:-.08,i*.7);for(const s of [-1,1])cyl(o,0x15171b,s*.035,0,0,.055,.02,.055);box(o,[0xd13637,0x2f6fd8,0xf2c14e][i%3],0,.006,0,.14,.012,.015)}},
  tort(g){cyl(g,0xdfe3e6,0,.02,0,.52,.03,.52);cyl(g,0xf8efe0,0,.12,0,.44,.18,.44);cyl(g,0xe88aa0,0,.215,0,.45,.03,.45);for(let i=0;i<7;i++){const a=i*.9;cyl(g,i%2?0x4a90e2:0xf2c94c,Math.sin(a)*.15,.28,Math.cos(a)*.15,.018,.11,.018);orb(g,0xffb84d,Math.sin(a)*.15,.35,Math.cos(a)*.15,.03,.045,.03)}},
  kohver(g){box(g,0x31375a,0,.3,0,.74,.5,.24);for(const x of [-.22,.22])box(g,0x8a6236,x,.3,0,.06,.515,.25);box(g,0x8a6236,0,.59,0,.2,.04,.05);for(const x of [-.35,.35])for(const y of [.07,.53])orb(g,0xb99b5a,x,y,-.1,.07,.07,.07)},
  supp(g){cyl(g,0x6a7178,0,.2,0,.46,.4,.46);cyl(g,0xb0862f,0,.4,0,.42,.012,.42);for(const s of [-1,1])box(g,0x2b2f33,s*.26,.32,0,.08,.04,.14);for(let i=0;i<4;i++)orb(g,i%2?0xe8a24a:0x6fa04a,Math.sin(i*1.7)*.12,.41,Math.cos(i*1.7)*.12,.05,.03,.05)},
  silt(g){cyl(g,0x9a6f45,0,.6,0,.07,1.2,.07);box(g,0xf4f1e8,0,1.15,-.04,.85,.34,.03);box(g,0x2f6a3c,.02,1.15,-.06,.5,.06,.01);box(g,0x2f6a3c,.27,1.15,-.06,.12,.17,.01).rotation.z=.78},
  puks(g){box(g,0xe8a21b,0,.02,0,.4,.02,.4)},
  // Bin nine, open and too heavy; two bins at a stop of the night round; the crank of a lift that has given up.
  kast9(g){box(g,0x3b7f4a,0,.68,0,1.36,1.1,1.05);box(g,0x2f6a3c,0,1.24,.55,1.42,.1,.12);const l=box(g,0x2f6a3c,0,1.62,.62,1.42,.8,.07);l.rotation.x=.25;box(g,0x15171b,0,1.225,0,1.2,.02,.9);for(const x of [-.55,.55])for(const z of [-.4,.4])cyl(g,0x17191d,x,.1,z,.2,.1,.2).rotation.z=Math.PI/2;box(g,0xf4f1e8,0,.8,-.53,.34,.4,.01);box(g,0x17191d,0,.88,-.54,.16,.16,.01);box(g,0xf4f1e8,0,.88,-.547,.08,.08,.01);box(g,0x17191d,.06,.74,-.54,.04,.22,.01)},
  kastid(g){for(const x of [-.45,.45]){box(g,x<0?0x3b7f4a:0x2f6db3,x,.62,0,.68,.92,.6);const l=box(g,x<0?0x2f6a3c:0x28598f,x,1.13,0,.74,.08,.68);l.rotation.x=x<0?.12:0;for(const e of [-.26,.26])cyl(g,0x17191d,x+e,.1,.22,.2,.08,.2).rotation.z=Math.PI/2}orb(g,0x23262b,1.05,.24,.1,.5,.46,.48);cyl(g,0x23262b,1.05,.5,.1,.1,.12,.1)},
  vints(g){box(g,0x5c646c,0,.3,0,.3,.6,.3);cyl(g,0x2b3038,0,.55,-.18,.24,.1,.24).rotation.x=Math.PI/2;box(g,0xffa21f,.12,.64,-.26,.3,.05,.05);cyl(g,0x9a6f45,.26,.64,-.33,.05,.16,.05).rotation.x=Math.PI/2},
  papikimp(g){for(let i=0;i<4;i++){const b=box(g,[0xb98a52,0xa87a45,0xc49a62][i%3],0,.06+i*.09,0,.9,.07,.62);b.rotation.y=.12*Math.sin(i*2)}box(g,0x3f6b8c,0,.2,0,.05,.4,.64)},
  taldrik(g){cyl(g,0xf4f1e8,0,.02,0,.27,.025,.27);cyl(g,0xe4dfd0,0,.035,0,.18,.01,.18);box(g,0x9aa3a8,.02,.05,0,.02,.01,.2)},
  ringileht(g){box(g,0x9a6f45,0,.03,0,.3,.02,.4);box(g,0xf4f1e8,0,.045,.01,.25,.01,.34);for(let i=0;i<6;i++)box(g,0x59626a,-.02,.052,-.11+i*.045,.16,.004,.012);orb(g,0xc0504d,.07,.055,.15,.04,.01,.04)},
  // B2110: the white family's bin with its swan, vanilla sugar in a sack, the sauerkraut jar, a tin of green paint, a bow.
  luigekast(g){box(g,0xf4f6f8,0,.68,0,1.3,1.05,1);const l=box(g,0xdfe6ec,0,1.25,0,1.36,.1,1.08);l.rotation.x=.05;for(const x of [-.52,.52])for(const z of [-.38,.38])cyl(g,0x17191d,x,.09,z,.18,.09,.18).rotation.z=Math.PI/2;for(const s of [-1,1]){orb(g,0x9fc4e0,0,.7,s*.505,.5,.26,.03);cyl(g,0x9fc4e0,-.2,.9,s*.505,.05,.36,.03).rotation.z=.2;orb(g,0x9fc4e0,-.2,1.08,s*.505,.13,.1,.03);box(g,0xe8862b,-.3,1.07,s*.505,.09,.03,.03)}},
  // The same box once it is painted: the swan shows through and passes for a duck.
  partkast(g){box(g,0x3b7f4a,0,.68,0,1.3,1.05,1);const l=box(g,0x35703f,0,1.25,0,1.36,.1,1.08);l.rotation.x=.05;for(const x of [-.52,.52])for(const z of [-.38,.38])cyl(g,0x17191d,x,.09,z,.18,.09,.18).rotation.z=Math.PI/2;for(const s of [-1,1]){orb(g,0x6fae7c,0,.7,s*.505,.5,.26,.03);cyl(g,0x6fae7c,-.2,.9,s*.505,.05,.36,.03).rotation.z=.2;orb(g,0x6fae7c,-.2,1.08,s*.505,.13,.1,.03);box(g,0xe8c22b,-.3,1.07,s*.505,.09,.03,.03)}},
  suhkur(g){orb(g,0xf0e6cc,0,.26,0,.56,.56,.4);orb(g,0xe6dabb,0,.5,0,.28,.18,.22);cyl(g,0xb0864a,0,.53,0,.2,.04,.2);box(g,0x7a4a2b,0,.28,-.195,.26,.16,.02)},
  purk(g){cyl(g,0xcfe0c8,0,.2,0,.32,.4,.32);cyl(g,0x8fae5a,0,.17,0,.3,.3,.3);cyl(g,0xc0504d,0,.42,0,.3,.05,.3);box(g,0xf4f1e8,0,.2,-.165,.18,.12,.01)},
  varv(g){cyl(g,0x9aa3a8,0,.16,0,.3,.32,.3);cyl(g,0x3b7f4a,0,.325,0,.27,.015,.27);box(g,0x3b7f4a,.1,.2,-.15,.05,.2,.02);cyl(g,0xc49a62,.2,.36,0,.03,.34,.03).rotation.z=-.7},
  lehv(g){orb(g,0xd13f5a,0,.12,0,.12,.12,.12);for(const s of [-1,1]){const o=orb(g,0xe0526c,s*.2,.15,0,.32,.2,.12);o.rotation.z=s*.4;box(g,0xd13f5a,s*.1,.04,.12,.08,.03,.3).rotation.y=s*.4}},
  saiad(g){box(g,0xb98a52,0,.05,0,.6,.08,.42);for(let i=0;i<6;i++)orb(g,i%2?0xd99a4a:0xe0a85c,-.18+(i%3)*.18,.13,i>2?.1:-.1,.17,.12,.17)},
  labidas(g){const s=group(g,0,.05,0);s.rotation.x=-.18;cyl(s,0xc49a62,0,.75,0,.045,1.1,.045);box(s,0x8e979f,0,.12,0,.26,.36,.035);cyl(s,0x9a6f45,0,1.3,0,.04,.24,.04).rotation.z=Math.PI/2;for(let i=0;i<5;i++)orb(g,i%2?0x5b4630:0x6b5439,Math.sin(i*2.4)*.35,.05,.25+Math.cos(i*2.4)*.3,.45,.24,.4)},
  tass(g){cyl(g,0x6b4a2f,0,.22,0,.5,.44,.5);cyl(g,0xd9b27a,0,.45,0,.44,.02,.44);cyl(g,0xf4f1e8,0,.52,0,.1,.12,.1);cyl(g,0x4b2f1c,0,.575,0,.085,.01,.085);box(g,0xf4f1e8,.07,.52,0,.05,.06,.02)},
  koer(g){const breed=breedOf('dog',2);animal(g,'dog',0,breed)}
}

export const firmArts={
  // He comes with a torch; who is seen is lost, who waits in his place gets him when his head is in the cardboard.
  ambush({d,def}){
    const rings=d.hides.map(o=>ring(o,B.hide*.7,0x8fd0ff)),heap=ring(d.way.at(-1),1.1);let c=null,last=0,fell=false
    const cone=new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide})
    speakers(()=>c?.g);named(who=>who===d.who&&c?.g.visible?c.g:null)
    return {
      cast:()=>c?[{i:0,x:c.g.position.x,z:c.g.position.z,st:c.st,sure:c.sure}]:[],from:()=>c?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        for(const r of rings){r.draw(now);r.g.visible&&=!s.fell}
        heap.draw(now);heap.g.visible&&=s.open
        const q=fell?null:sample(0,now,dt)
        if(!c){
          if(!q)return
          c=foe('',0,null,false,'tuhin',[characters(def())[d.who]]);c.sees=new T.Mesh(new T.CircleGeometry(d.range||B.range,20,Math.PI/2-B.half,B.half*2),cone);c.sees.rotation.x=-Math.PI/2;c.sees.position.y=.12;c.sees.renderOrder=3;c.g.add(c.sees)
          cyl(c.g,0x2b2f33,.3,1.15,-.42,.06,.24,.06).rotation.x=Math.PI/2;orb(c.g,0xfff3c0,.3,1.15,-.56,.09,.09,.05);c.what=sign(c.g,'?',0,2.55,0,.42,.5,'#5a3b00','#ffd34d',true);c.what.visible=false
        }
        if(fell)return
        c.g.visible=!!q&&distance(q)<FAR;if(!c.g.visible)return
        c.st=q.st;c.sure=q.more||0;c.g.position.set(q.x,height(q,c.y),q.z);c.y=c.g.position.y;c.g.rotation.y=q.a
        stepNpc(c.pose,time,0);posed(c.actor,q,time,now,0,false)
        c.sees.visible=!s.open&&distance(q)<60;cone.color.setHex(c.sure>.3?0xff8a3d:0xfff2b0);c.what.visible=c.sure>.2&&!s.open;c.tag.visible=!c.what.visible
        if(s.fell){fell=true;c.sees.visible=c.what.visible=false;c.tag.visible=true;goDown(c.g,c.actor,{how:'blow',since:net.now(),seed:7919})}
      },
      clear(){speakers(()=>null);named(()=>null);for(const r of rings)r.clear();heap.clear();if(c)dispose(c.g);c=null}
    }
  },
  // The one ahead: the game's own car, and what fell off it.
  tail({d}){
    const c=car({...d,name:d.name||'Kenno'},0),lie=[],spot={};let last=0,at=null
    c.g.visible=false;speakers(()=>c.g);named(who=>who===d.who&&c.g.visible?c.g:null)
    return {
      cast:()=>at?[{i:0,x:at.x,z:at.z,st:at.st}]:[],from:()=>c.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        if(lie.length<s.hit){const o=thing('kraam');onLine(d.way,d.boxes[lie.length],spot);o.position.set(spot.x,floor(spot.x,spot.z),spot.z);o.rotation.y=spot.a;lie.push(o)}
        for(const o of lie)o.visible=distance(o.position)<FAR
        const q=sample(0,now,dt);c.g.visible=!!q&&distance(q)<FAR*2;if(!c.g.visible)return
        at??={};at.x=q.x;at.z=q.z;at.st=q.st
        const x=Math.sin(q.a)*1.4,z=Math.cos(q.a)*1.4,y=floor(q.x,q.z,c.y==null?undefined:c.y+.1);c.y=y
        const tilt=Math.max(-.3,Math.min(.3,Math.atan((floor(q.x-x,q.z-z,y+.1)-floor(q.x+x,q.z+z,y+.1))/2.8)));c.tilt=(c.tilt||0)+(tilt-(c.tilt||0))*Math.min(1,dt*8)
        c.g.position.set(q.x,y+.03,q.z);c.g.rotation.set(c.tilt,q.a,0,'YXZ')
      },
      clear(){speakers(()=>null);named(()=>null);dispose(c.g);for(const o of lie)dispose(o);lie.length=0}
    }
  }
}
// The dog that runs instead of the scooter of `stray` (a part's `look`): what scooter() gives, with something in its mouth.
export function runner(parent=outside,name='Kviitung'){
  const g=group(parent),lean=group(g),breed=breedOf('dog',2),o=animal(lean,'dog',0,breed),book=group(g,0,.34,-.66);let way=0,x=0,z=0
  box(book,0x8a8d96,0,0,0,.3,.04,.22);box(book,0xf4f1e8,0,0,.004,.285,.03,.224)
  sign(g,name,0,1.2,0,1.1,.26,'#fff3b0','#3a2a08',true)
  return {g,draw(time,how){
    const by=Math.min(.6,Math.hypot(g.position.x-x,g.position.z-z));x=g.position.x;z=g.position.z;way+=by
    o.userData.animate(by>.004?way:0);if(how===1&&by<=.004)o.position.y+=Math.abs(Math.sin(time*7))*.05
    if(o.userData.tail)o.userData.tail.rotation.y=Math.sin(time*(how===1?15:8))*.6
  }}
}

// ---- The words.
const spot={x:0,z:0}
export const firmDoes=(t,ask)=>({
  ambush:{
    line:(s,d)=>s.fell?'':s.open?'nüüd, ta on papi sees!':hiding(d,p)?s.sure>.3?'ära liigu':'oota, kuni ta papihunnikusse ronib':'peida end',
    prompt(s){
      if(!s.open||s.fell)return false
      const q=sample(0,net.now(),0);if(!q)return false
      spot.x=q.x;spot.z=q.z;return distance(spot)<=B.jump&&ask('E','Nüüd!',()=>t.act({do:'jump'}))
    }
  },
  tail:{line:(s,d)=>!s.off?p.ride===d.ride?'sõida talle järele':'istu prügiautosse':s.gap<=40&&s.held?'püsi kannul '+s.held+'/'+s.secs+' s':'vahe '+s.gap+' m'+(s.hit?' · tal kukkus kast maha':'')}
})
