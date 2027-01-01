// B2394: how the kinds of work of mission-isle.js look, their words and what E does in them, and the small things of the island's missions. What an art is:
// mission-art.js; what the words are: mission-tricks-ui.js.
import {T,bake,group,box,cyl,orb,spire,sign,figure,batch,dispose} from './art.js'
import {animal} from './animals.js'
import {breedOf} from './pet-rules.js'
import {ring,thing} from './mission-art.js'
import {named,sample} from './mission-cast.js'
import {seated} from './venue-people.js'
import {characters} from './scene-rules.js'
import {claimOf,placeOf,L,toBay,fromBay,coastAt,shoalsOf,sail,aground} from './mission-isle.js'
import {shut} from './question.js'
import * as sound from './sound.js'
import {G,p,net,ui,w,pad,camera,scene,down,outside,distance,floor,onFrame,testApi} from './game.js'
import {turned} from './mind-rules.js'
const FAR=220

// ---- Things, a line each.
const wood=0x9a7350,dark=0x5e4632,paper=0xf4f1e8
// A board by the road with a few words, its face to who comes; the words under it, smaller.
function board(g,text,bg='#f4f1e8',fg='#2b2620',w=2.3,under=''){
  for(const x of [-w*.38,w*.38])cyl(g,dark,x,.9,0,.1,1.8,.1)
  box(g,wood,0,1.75,0,w+.12,.86,.07);sign(g,text,0,under?1.88:1.75,.045,w,under?.46:.7,bg,fg);if(under)sign(g,under,0,1.5,.045,w,.28,bg,fg)
}
function hull(g,c,l=5.4,w=1.9){ // an open boat, its bow to -z
  for(let i=0;i<7;i++){const t=i/6,k=Math.sin(Math.min(1,(1-t)*1.5)*Math.PI/2)*.5+.5*(t<.95?1:.6),z=(t-.5)*l,s=w*(t<.18?.35+t*3.2:k*.98);box(g,c,0,.16,z,s*.7,.14,l/6.4);for(const e of [-1,1]){const b=box(g,c,e*s*.46,.46,z,.09,.62,l/6.2);b.rotation.z=-e*.22}}
  for(const z of [-.7,.5,1.6])box(g,wood,0,.52,z,w*.86,.06,.28)
  box(g,0x2b2f33,0,.82,l/2+.05,.3,.62,.3)
}
export const isleThings={
  kohvilaud(g){
    for(const x of [-1.4,1.4])for(const z of [-.34,.34])box(g,dark,x,.36,z,.08,.72,.08);box(g,paper,0,.75,0,3.3,.07,.9);box(g,0x2f6f8f,0,.755,0,.5,.075,.92)
    cyl(g,0xb9c2c9,-1,1.02,.1,.4,.48,.4);orb(g,0x8e979f,-1,1.28,.1,.34,.16,.34);cyl(g,0x2b2f33,-1,.9,-.13,.06,.06,.12);for(let i=0;i<4;i++)cyl(g,0xf8f8f4,.4+(i%2)*.16,.83,-.1+(i>1?.17:0),.1,.1,.1)
    cyl(g,0xd9c27a,1.15,.82,.05,.5,.05,.5);for(let i=0;i<5;i++)orb(g,0xc98d4a,1.15+Math.sin(i*1.3)*.13,.88,.05+Math.cos(i*1.3)*.13,.15,.1,.15)
  },
  kohvitass(g){cyl(g,0xf8f8f4,0,.1,0,.17,.2,.17);cyl(g,0x2f6f8f,0,.1,0,.175,.05,.175);cyl(g,0x3a2214,0,.2,0,.15,.01,.15);cyl(g,0xe4dfd0,0,.01,0,.3,.02,.3)},
  kringel(g){cyl(g,0xdfe3e6,0,.02,0,.74,.03,.74);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=.24;orb(g,i%3?0xc98d4a:0xd9a35c,Math.sin(a)*r,.09,Math.cos(a)*r*.8,.16,.13,.16)}for(const s of [-1,1]){const b=box(g,0xc98d4a,s*.07,.1,.02,.09,.1,.36);b.rotation.y=s*.6}for(let i=0;i<9;i++)box(g,paper,Math.sin(i*2.1)*.24,.16,Math.cos(i*2.1)*.19,.03,.01,.03)},
  laud(g){const b=box(g,0xb08a5a,0,.06,0,.3,.07,2);b.rotation.y=.3},
  // The bog over the track: dark water, moss, a few dead birches.
  raba(g){
    for(const [x,z,s] of [[0,0,7],[-2.6,-2.4,4.6],[2.4,2.6,4.4],[1.2,-3.4,3.6]]){cyl(g,0x3a3226,x,.03,z,s,.05,s*.8);cyl(g,0x2a241b,x,.045,z,s*.74,.05,s*.56)}
    for(let i=0;i<16;i++){const a=i*2.4,r=2.6+(i%5)*.75;orb(g,i%3?0x6f7f3a:0x8a7a3c,Math.sin(a)*r,.07,Math.cos(a)*r,.7,.24,.6)}
    for(const [x,z,h] of [[-4.3,1,3.6],[4.5,-1.6,4.4],[-3.5,-4,2.9]]){cyl(g,0xd8d4c8,x,h/2,z,.14,h,.14);for(let k=0;k<3;k++){const b=cyl(g,0xb9b4a6,x+.25,h*(.5+k*.16),z,.05,.7,.05);b.rotation.z=-1+(k%2)*2}}
  },
  rannapaat(g){const o=group(g);o.rotation.set(.1,0,.3);o.position.y=.12;hull(o,0xd7dde0);for(const [x,z,s] of [[-1.2,-1.4,.9],[1.1,.4,1.1],[-.8,1.9,.8],[1.5,-2,.7]])orb(g,0x7d7f80,x,.14,z,s,s*.62,s*.9)},
  vabapaat(g){hull(g,0xd7dde0)},
  olikann(g){cyl(g,0xb23a2f,0,.24,0,.34,.46,.34);cyl(g,0x8c2c24,0,.5,0,.2,.08,.2);const t=cyl(g,0x8c2c24,.26,.42,0,.06,.44,.06);t.rotation.z=-.75;const h=cyl(g,0x2b2f33,0,.62,0,.3,.03,.05);h.rotation.z=0;for(const x of [-.14,.14])box(g,0x2b2f33,x,.57,0,.03,.12,.03)},
  // The baron's lantern: old brass, cold for two hundred years.
  vanalatern(g){cyl(g,0x8a6a2f,0,.05,0,.36,.1,.36);for(let i=0;i<4;i++)cyl(g,0x8a6a2f,Math.sin(i*1.57+.78)*.14,.28,Math.cos(i*1.57+.78)*.14,.03,.4,.03);cyl(g,0xb7c7bd,0,.28,0,.2,.34,.2);cyl(g,0x8a6a2f,0,.51,0,.36,.08,.36);spire(g,0x8a6a2f,0,.62,0,.28,.18,.28);const h=new T.Mesh(new T.TorusGeometry(.13,.016,6,16),new T.MeshStandardMaterial({color:0x8a6a2f}));h.position.y=.78;g.add(h)},
  // Where the false light stood: a ring of stones, soot, a tripod.
  tulease(g){for(let i=0;i<9;i++)orb(g,i%2?0x7d7f80:0x66686a,Math.sin(i*.7)*.75,.12,Math.cos(i*.7)*.75,.36,.3,.34);cyl(g,0x1d1a18,0,.04,0,1.2,.05,1.2);for(let i=0;i<3;i++){const b=cyl(g,wood,Math.sin(i*2.1)*.34,.95,Math.cos(i*2.1)*.34,.07,1.95,.07);b.rotation.set(-Math.cos(i*2.1)*.35,0,Math.sin(i*2.1)*.35)}},
  pilet(g){const b=box(g,0xf2c94c,0,.06,0,.5,.02,.26);b.rotation.y=.4;sign(g,'ÕUDNE HIIUMAA',0,.42,0,1,.2,'#20242b','#f2c94c',true)},
  olipurk(g){cyl(g,0xb23a2f,0,.14,0,.26,.28,.26);cyl(g,0xd7dde0,0,.3,0,.1,.06,.1)},
  jalg(){}, // a trace is what is shown there; it needs no mark of its own
  koiesolm(g){for(let i=0;i<3;i++)cyl(g,0xe8762c,0,.04+i*.06,0,.5-i*.1,.06,.5-i*.1)},
  koiejupp(g){for(let i=0;i<3;i++)cyl(g,0xd0b27a,0,.05+i*.07,0,.5-i*.09,.07,.5-i*.09);const r=cyl(g,0xd0b27a,0,.09,-1.1,.07,2,.07);r.rotation.x=Math.PI/2},
  // The light where none should be: a lantern among the trees, to be seen from far away.
  valetuli(g){orb(g,0xffe7a8,0,0,0,.5,.6,.5);const s=halo();s.scale.setScalar(13);g.add(s);const q=halo();q.scale.setScalar(5);g.add(q)},
  // What the islanders point at.
  jaatee:g=>board(g,'JÄÄTEE','#1d4f8f','#ffffff',2.2,'avatud, kui on jää'),
  kohvik:g=>board(g,'KOHVIK','#7a4a2b','#fff3d8',2.1,'sadam kohe järgneb'),
  leigrikivi(g){orb(g,0x7d7a74,0,.95,0,3.1,2.5,2.6);orb(g,0x8c8982,.7,.6,.9,1.8,1.5,1.6);orb(g,0x6c7a4a,-.5,2.05,.1,1.2,.35,1);for(let i=0;i<4;i++)orb(g,0x5f5c57,-.5+i*.24,1.55+(i%2)*.1,1.22,.16,.34,.12)}, // four fingers left in it
  ukraina(g){cyl(g,dark,0,1.3,0,.14,2.6,.14);for(const [y,a,t] of [[2.3,.18,'UKRAINA'],[1.85,-.2,'KODU']]){const o=group(g,0,y,0,a);box(o,wood,.55,0,0,1.7,.34,.07);sign(o,t,.55,0,.045,1.6,.3,'#f4f1e8','#2b2620')}for(const x of [-.5,-.25])box(g,0x6a4a2e,x,.12,.3,.14,.24,.32)},
  hylgepost(g){box(g,0x8c3b32,0,.95,0,1.7,1.9,1.5);for(const s of [-1,1]){const r=box(g,0x3b3f43,s*.5,2.12,0,1.25,.08,1.8);r.rotation.z=-s*.55}box(g,0x2b211a,.3,.75,.76,.6,1.3,.02);sign(g,'POST',-.45,1.45,.77,.62,.3,'#f2c94c','#20242b');orb(g,0x59626a,1.5,.32,.5,.7,.55,1.5);orb(g,0x59626a,1.5,.72,1.1,.42,.42,.46);for(const x of [-.1,.1])orb(g,0x14171a,1.5+x,.8,1.3,.06,.06,.06);box(g,0xf2c94c,1.5,1,1.05,.5,.08,.3)},
  pariis(g){box(g,0xb98a52,0,.75,0,2.1,1.5,1.5);for(const y of [.1,1.4])box(g,0x8a6236,0,y,0,2.16,.12,1.56);sign(g,'PARIS → TAHKUNA',0,.85,.77,1.9,.4,'#b98a52','#2b2620');for(let i=0;i<3;i++)cyl(g,0x8c3b32,1.7+i*.1,.3+i*.42,-.2,1.1-i*.18,.4,1.1-i*.18)},
  hiiresaar(g){board(g,'HIIRUMAA','#f2c94c','#3a2a08',2.2);for(let i=0;i<5;i++){orb(g,0x8d8f95,-1+i*.42,.09,.7+(i%2)*.24,.16,.14,.28);orb(g,0x8d8f95,-1+i*.42,.13,.9+(i%2)*.24,.11,.11,.12)}const c=animal(group(g,0,2.2,0),'cat',0,breedOf('cat',0));c.rotation.y=Math.PI/2},
  naarits(g){cyl(g,0x9aa3a8,0,1.2,0,.08,2.4,.08);const o=group(g,0,2.3,.05);for(const [x,y,a] of [[-.33,0,-.52],[.33,0,.52],[0,-.56,Math.PI/2]])box(o,0xd8343a,x,y,0,.12,1.3,.04).rotation.z=a;box(o,0xffd34d,0,-.2,-.01,.72,.6,.02);orb(o,0x3b2a1e,0,-.3,.03,.5,.13,.06);orb(o,0x3b2a1e,.24,-.22,.03,.14,.12,.07);sign(g,'17 tk',0,1.35,.05,.7,.3,'#ffffff','#20242b')},
  suurus(g){board(g,'HIIUMAA > SAAREMAA','#dfeee6','#1f3b2c',2.9,'mõõtis Arved')},
  kopulokk(g){box(g,0xd9d5cb,0,.9,0,1,1.8,1);for(const [x,z,w,d] of [[0,.8,.5,.7],[0,-.8,.5,.7],[.8,0,.7,.5],[-.8,0,.7,.5]])box(g,0xcfcabf,x,.45,z,w,.9,d);for(let i=0;i<5;i++){const b=cyl(g,0x6b4a2f,Math.sin(i*1.26)*.16,1.98,Math.cos(i*1.26)*.16,.09,.5,.09);b.rotation.set(Math.cos(i*1.26)*.6,0,-Math.sin(i*1.26)*.6)}spire(g,0xff8a2b,0,2.3,0,.5,.8,.5);spire(g,0xffd34d,0,2.25,0,.28,.55,.28)},
  otsetee(g){cyl(g,dark,0,.9,0,.12,1.8,.12);const o=group(g,0,1.6,0,-.25);box(o,wood,.5,0,0,1.7,.42,.07);sign(o,'MÕIS →',.5,0,.045,1.6,.36,'#9a7350','#fff3d8')},
  koolikell(g){cyl(g,dark,0,1.1,0,.12,2.2,.12);box(g,dark,.35,2.15,0,.8,.1,.1);cyl(g,0xc9a13b,.65,1.85,0,.42,.4,.42);orb(g,0xc9a13b,.65,2,0,.36,.3,.36);sign(g,'KOOL',0,1.2,.08,1,.4,'#ffffff','#20242b')},
  paruniraha(g){box(g,0x6b4a2f,0,.4,0,1.5,.8,.9);const l=box(g,0x7b5839,0,1.02,-.42,1.52,.1,.95);l.rotation.x=-1.1;for(let i=0;i<14;i++)cyl(g,i%3?0xf2c94c:0xd9a93b,Math.sin(i*2.4)*.55,.82+(i%3)*.05,Math.cos(i*2.4)*.28,.2,.05,.2)},
  foorikuur(g){box(g,0x6f7f6a,0,.9,0,1.9,1.8,1.5);box(g,0x3b3f43,0,1.86,0,2.1,.1,1.7);box(g,0x15181b,0,.95,.76,.5,1.25,.06);for(const [y,c] of [[1.35,0xe04848],[.95,0xf2c94c],[.55,0x35c06a]])orb(g,c,0,y,.8,.26,.26,.08)},
  teine:g=>board(g,'2. KOHT','#e9dcc6','#5a3b00',1.9,'esimest ei nimeta'),
  krahvinna(g){box(g,0xb9b4a6,0,.45,0,1,.9,1);cyl(g,0xd8d4c8,0,1.5,0,.8,1.3,.8);orb(g,0xd8d4c8,0,2.35,0,.5,.6,.5);orb(g,0xc6c1b4,0,2.66,-.03,.56,.3,.5);sign(g,'E. M. S.',0,.5,.51,.8,.3,'#b9b4a6','#2b2620')},
  allee(g){for(const x of [-.9,.9]){cyl(g,0x6b4a2f,x,1.3,0,.34,2.6,.34);for(let i=0;i<6;i++){const a=i*1.05,b=cyl(g,0x7b5839,x+Math.sin(a)*.42,2.8,Math.cos(a)*.42,.1,1,.1);b.rotation.set(Math.cos(a)*.85,0,-Math.sin(a)*.85)}orb(g,0x4b7a3a,x,.12,0,1.3,.4,1.3)}},
  kraater(g){orb(g,0x4a4340,0,.55,0,1.7,1.4,1.5);orb(g,0x5c534e,.5,.9,.3,.8,.7,.8);for(let i=0;i<3;i++)orb(g,0x2d2826,-.5+i*.45,.75+(i%2)*.3,.62,.3,.28,.16);sign(g,'4 km',0,1.75,0,1,.42,'#20242b','#ffd34d',true)},
  merepohi(g){board(g,'MERI','#2f6f8f','#ffffff',1.8,'neljapäeviti');cyl(g,0xd8343a,1.5,.2,.4,.7,.2,.7);cyl(g,0xffffff,1.5,.22,.4,.36,.2,.36)},
  vanalinn(g){box(g,0x8a6236,0,1.05,0,1.3,2.1,.7);box(g,0x7b5839,-.33,1.05,.37,.6,1.9,.04);box(g,0x7b5839,.33,1.05,.37,.6,1.9,.04);for(const x of [-.08,.08])orb(g,0xc9a13b,x,1.05,.42,.07,.07,.07);sign(g,'TÄHTSAD PABERID',0,2.3,0,1.9,.36,'#f4f1e8','#2b2620',true)},
  kalev(g){for(const [y,c] of [[.25,0x31375a],[.7,0x8a8d96],[1.15,0x7a2f4a]]){const b=cyl(g,c,0,y,0,.46,2,.46);b.rotation.z=Math.PI/2;for(const x of [-1,1]){const e=cyl(g,paper,x,y,0,.16,.06,.16);e.rotation.z=Math.PI/2}}},
  tulelaud(g){cyl(g,dark,0,.9,0,.1,1.8,.1);box(g,0x2b2f33,0,1.95,0,.34,.44,.34);orb(g,0xffd34d,0,1.95,0,.26,.32,.26);const s=halo();s.position.y=1.95;s.scale.setScalar(2.6);g.add(s);sign(g,'?',0,1.1,.07,.5,.5,'#20242b','#ffd34d')}
}
// A soft light, not hidden by the mist, so that it is seen over the bay.
let soft=null
export function halo(color=0xffc457){
  if(!soft){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);soft=new T.CanvasTexture(c)}
  return new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}))
}

// ---- The three in the back of the truck.
const seats=[[-.5,2.05,-Math.PI/2],[.5,1.95,Math.PI/2],[0,1.28,Math.PI]],SIT=.26 // in the bed: one on each side and one against the cab, whose face the driver's camera sees
const nose=(j,t)=>{j.arms[1].rotation.set(1.62,0,-.42);j.forearms[1].rotation.set(1.75+.16*Math.sin(t*9),0,0)}
function truckOf(v,s,body){
  if(s.in)return body(s.in)
  const c=v.cars?.[0];return c?G.parked.get('m'+v.run.slice(0,8)+c)||null:null
}
// The riders of a part, in the back of the driver's truck or of the step's own while it stands; on: who speaks just now, mood: 'glad', 'laugh' or ''.
function crewOf({d,def}){
  const folk=characters(def()),bed=group(outside),men=d.riders.map((who,i)=>{
    const [x,z,a]=seats[i],g=group(bed,x,SIT,z,a),o=figure(g,folk[who].look.index,folk[who].look.profile)
    return {who,g,o,tag:sign(g,folk[who].name,0,2.05,0,.5+folk[who].name.length*.13,.27,'#122c43','#ffd34d',true)}
  })
  bed.userData.aboard=true;bed.visible=false // see-through.js: they belong to the truck one drives
  let cars=null
  return {
    bed,men,of:who=>bed.visible&&men.find(c=>c.who===who)?.g||null,
    draw(time,v,body,driver,on=null,lies=false,mood='',k=0){
      cars??=def().steps[v.step].cars?.map(c=>c.id)
      const car=truckOf({run:v.run,cars},{in:driver},body);bed.visible=!!car&&car.visible!==false&&distance(car.position)<FAR
      if(!bed.visible)return
      bed.position.copy(car.position);bed.quaternion.copy(car.quaternion)
      for(let i=0;i<men.length;i++){
        const q=men[i],j=q.o.userData.joints
        seated(j,i+3,time);j.arms[1].rotation.set(.38,0,.1);j.forearms[1].rotation.set(.85,0,0) // nobody here eats: a hand at the face means something
        q.g.position.y=SIT;q.tag.visible=on===q.who
        if(on===q.who&&lies)nose(j,time)
        if(mood==='glad'){j.arms[0].rotation.set(2.7,0,-.25);j.forearms[0].rotation.set(.25,0,0);j.head.rotation.x=.18*Math.sin(time*9)*k} // a hand up: right you are
        else if(mood==='laugh'){q.g.position.y+=.05*Math.abs(Math.sin(time*15+i))*k;j.body.rotation.x=-.16*k+.06*Math.sin(time*15+i)*k;j.head.rotation.x=.35*k} // they laugh, all of them
        else j.head.rotation.x=0
      }
    },
    clear(){dispose(bed)}
  }
}
// Any other part with riders has them along too (mission-art.js puts it round the art of its kind).
export function withRiders(art,o){
  const crew=crewOf(o),told=who=>crew.of(who)
  named(told)
  return {...art,draw(s,now,time,v,m,body){art.draw(s,now,time,v,m,body);const q=v.who.find(q=>q.in&&(q.m===m?p.ride:body(q.m)?.glassOf)==='Hiiluks');crew.draw(time,v,body,q?.m||0)},clear(){art.clear();named(()=>null);crew.clear()}}
}
// Something in the hand of the first of the party during a part, upside down: `held` of a hold.
export function withHeld(art,name){
  const g=thing(name);g.rotation.order='YXZ'
  return {...art,draw(s,now,time,v,m,body){
    art.draw(s,now,time,v,m,body);const o=body(v.who.find(q=>q.in)?.m);g.visible=!!o&&distance(o.position)<FAR;if(!g.visible)return
    const a=o.rotation.y;g.position.set(o.position.x-Math.sin(a)*.42+Math.cos(a)*.3,o.position.y+1.35,o.position.z-Math.cos(a)*.42-Math.sin(a)*.3);g.rotation.set(Math.PI+.08*Math.sin(time*2),a,0)
  },clear(){art.clear();dispose(g)}}
}
export const isleArts={
  doubt(o){
    const {d}=o,crew=crewOf(o);named(crew.of)
    const home=ring(d.to,d.to.r,0x5fe0c0),props=[];let react=0,right=false,was=null
    const place=(k,c)=>{ // on the right, clear of the road
      const o=placeOf(d,k),g=thing(c.thing);g.position.set(o.x+Math.cos(o.a)*6.6,0,o.z-Math.sin(o.a)*6.6);g.rotation.y=o.a;g.scale.setScalar(1.45);return {g,k}
    }
    return {
      cast:()=>crew.men.map((c,i)=>({i,who:c.who,x:crew.bed.position.x,z:crew.bed.position.z})),
      draw(s,now,time,v,m,body){
        home.draw(now)
        if(s.was&&s.was.k!==was){if(was!==null||time>0){react=time+2.8;right=s.was.right;if(s.in===m||p.seat||p.ride)sound.beep(right)}was=s.was.k}
        const c=s.open?claimOf(d,s):null
        crew.draw(time,v,body,s.in,c?.who,c&&!c.ok,time<react?right?'glad':'laugh':'',Math.max(0,react-time)/2.8)
        // What the next two claims are about stands by the road already.
        for(let k=0;k<Math.min(d.claims.length,s.k+2);k++)if(!props[k]&&k>=s.k-1)props[k]=d.claims[k].pool[s.n[k]].thing&&distance(placeOf(d,k))<FAR*3?place(k,d.claims[k].pool[s.n[k]]):undefined
        for(const q of props)if(q){const l=distance(q.g.position);q.g.visible=l<FAR*1.5;if(q.g.visible&&(q.n=(q.n||0)+1)%20===1)q.g.position.y=floor(q.g.position.x,q.g.position.z)-.04}
      },
      clear(){named(()=>null);home.clear();crew.clear();for(const q of props)if(q)dispose(q.g);props.length=0}
    }
  }
}

// ---- beam. Who has the lamp sees the whole bay from above, small: a model of it over the clouds, where nothing else is; the others see ship and fire where they are.
const S=.05,UP=420
const flat=(color,o)=>new T.MeshBasicMaterial({color,fog:false,...o}),glow=(color,o)=>flat(color,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,...o})
function seaShip(into){ // one draw and its three lamps
  const g=group(into);hull(g,0xc9d2d6,13,4.2);const o=group(g,0,.6,2.2);box(o,0xf4f1e8,0,1,0,2.8,2,3.6);box(o,0xffdf8a,0,1.4,-1.82,2.3,.6,.05);cyl(o,0xb23a2f,0,2.6,.7,.8,1.5,.8);cyl(g,0x5e4632,0,2.6,-3.4,.16,4.4,.16);bake(g,'isle:ship')
  for(const [c,x,y,z,s] of [[0xfff2cf,0,5.2,-3.4,4.2],[0xff5a4d,-2.1,1.7,-1.4,2.2],[0x58e08a,2.1,1.7,-1.4,2.2]]){const q=halo(c);q.position.set(x,y,z);q.scale.setScalar(s);into.add(q)} // red to port, green to starboard, as it must be
}
// What the hand on the lamp does: here for the page that has it (isleDoes sends it), moved by draw() of the art, looked through by the camera.
const grip={on:false,u:0,v:0,du:0,dv:0,a:0,tilt:0,sent:0,go:null,send:null,base:null,x:0}
const key=k=>!ui.modal&&!ui.still&&G.keys.has(k)?1:0
function steer(dt){ // the lamp weighs: it starts slowly and runs on a little
  const a=turned(p.a-grip.a),t=G.pitch-grip.tilt;p.a=grip.a;G.pitch=grip.tilt
  const side=Math.max(-1,Math.min(1,key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+(pad.on?pad.side:0))),up=Math.max(-1,Math.min(1,key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+(pad.on?pad.forward:0)))
  let wu=side*150-a*260/dt*.5,wv=up*150-t*260/dt*.5;if(grip.go){wu=(grip.go[0]-grip.u)*2;wv=(grip.go[1]-grip.v)*2}
  const l=Math.hypot(wu,wv),f=l>170?170/l:1,k=Math.min(1,dt*5)
  grip.du+=(wu*f-grip.du)*k;grip.dv+=(wv*f-grip.dv)*k
  grip.u=Math.max(-L.width,Math.min(L.width,grip.u+grip.du*dt));grip.v=Math.max(-60,Math.min(L.depth,grip.v+grip.dv*dt))
  const t0=performance.now();if(t0-grip.sent>230&&grip.send){grip.sent=t0;grip.send({do:'aim',i:Math.round(grip.u),k:Math.round(grip.v)})}
}
let undo=null
onFrame(512.7,()=>{
  if(!grip.on||!grip.base||w.game)return
  undo={near:scene.fog?.near,far:scene.fog?.far,cnear:camera.near,cfar:camera.far}
  if(scene.fog){scene.fog.near=900;scene.fog.far=2000}
  const b=grip.base,x=b.x+grip.x*S
  camera.near=.3;camera.far=900;camera.position.set(x,b.y+19,b.z+14);camera.rotation.set(-.6,-grip.u*.00035,0,'YXZ');camera.fov=camera.aspect<1?74:50;camera.updateProjectionMatrix()
})
onFrame(95.3,()=>{if(!undo)return;if(scene.fog){scene.fog.near=undo.near;scene.fog.far=undo.far}camera.near=undo.cnear;camera.far=undo.cfar;undo=null;camera.updateProjectionMatrix()})
testApi({isle:{get grip(){return {...grip,go:undefined,send:undefined}},aim(q){grip.go=q}}})
isleArts.beam=({d})=>{
  const seen=[] // the ship, for the hand-bot (dev/mission-bot.mjs)
  let model=null,real=null,shown=null,last=0,src=-1,lost=0
  const fireAt=(s,now)=>d.fire&&now>=s.out?d.fire[s.at]:null
  function build(s){
    const g=group(outside,d.lamp.x,UP,d.lamp.z),put=(o,u,v,y=0)=>o.position.set(u*S,y,-v*S)
    const sea=new T.Mesh(new T.CircleGeometry(420,48),flat(0x16384f));sea.rotation.x=-Math.PI/2;g.add(sea)
    const land=new T.Shape();land.moveTo(-5000*S,-2400*S);for(const [u,v] of [[-5000,d.coast[0][1]],...d.coast,[5000,d.coast.at(-1)[1]]])land.lineTo(u*S,v*S);land.lineTo(5000*S,-2400*S)
    for(const [c,y,dz] of [[0x8a7d5c,.05,0],[0x1d3b2a,.12,.7]]){const m=new T.Mesh(new T.ShapeGeometry(land),flat(c));m.rotation.x=-Math.PI/2;m.position.set(0,y,dz);g.add(m)}
    const still=group(g),green=[0x24503a,0x2d5f45,0x1f4633]
    for(let i=0;i<150;i++){const u=-760+(i*97)%1520,v=coastAt(d,u)-26-(i*53)%150;const t=spire(still,green[i%3],u*S,.75,-v*S,.8,1.5+(i%4)*.25,.8);t.rotation.y=i}
    for(const [u,v,r] of shoalsOf(d,s.ease)){ // rocks that break the water, and round them how near is too near
      for(let i=0;i<9;i++){const a=i*2.4,k=r*.62*Math.sqrt((i+.5)/9);orb(still,i%2?0x8f9496:0x767b7e,(u+Math.sin(a)*k)*S,.08,-(v+Math.cos(a)*k)*S,1.1,.9,.9)}
      const m=new T.Mesh(new T.RingGeometry(r*S-.16,r*S,40),flat(0xffffff,{transparent:true,opacity:.7,depthWrite:false}));m.rotation.x=-Math.PI/2;put(m,u,v,.1);g.add(m)
      const q=new T.Mesh(new T.CircleGeometry(r*S,40),flat(0xff6a4d,{transparent:true,opacity:.16,depthWrite:false}));q.rotation.x=-Math.PI/2;put(q,u,v,.08);g.add(q)
    }
    batch(still)
    const ship=group(g);seaShip(ship);ship.scale.setScalar(.27);ship.traverse(o=>{if(o.isMesh){o.material=flat(0xffffff,{vertexColors:true});o.castShadow=false}}) // lit by its own lamps, or nobody would see it at night
    for(const [u,v] of [[d.gate,coastAt({coast:d.way},d.gate)-75],[d.gate,coastAt({coast:d.way},d.gate)+75]]){const m=halo(0x58e08a);put(m,u,v,1.1);m.scale.setScalar(2.6);g.add(m);const b=group(g);put(b,u,v);cyl(b,0x2f9a5c,0,.5,0,.3,1,.3)}
    sign(g,'LAHTINE VESI',d.gate*S,2.2,-coastAt({coast:d.way},d.gate)*S,4.4,.8,'#123322','#9ff0bd',true)
    const dots=[];for(let i=0;i<9;i++){const m=new T.Mesh(new T.CircleGeometry(.25,12),flat(0x9ff0bd,{transparent:true,opacity:.9-i*.06,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.14;g.add(m);dots.push(m)}
    halo();const spot=new T.Mesh(new T.PlaneGeometry(1,1),glow(0xffe7a8,{map:soft}));spot.rotation.x=-Math.PI/2;spot.scale.setScalar(L.spot*2.9*S);g.add(spot)
    const ring=new T.Mesh(new T.RingGeometry(L.spot*S-.1,L.spot*S,36),flat(0xfff2cf,{transparent:true,opacity:.85,depthWrite:false}));ring.rotation.x=-Math.PI/2;g.add(ring)
    const ray=new T.Mesh(new T.CylinderGeometry(.02,1,1,20,1,true).translate(0,-.5,0).rotateX(-Math.PI/2),glow(0xffe7a8,{opacity:.1,side:T.DoubleSide}));g.add(ray)
    const fire=halo(0xff8a3a),name=sign(g,'VALE TULI',0,0,0,2.9,.62,'#3a1608','#ffb27a',true),torch=halo(0xbfe6ff),who=sign(g,'ÕIE',0,0,0,1.3,.56,'#122c43','#ffd34d',true);fire.scale.setScalar(4);torch.scale.setScalar(1.7);g.add(fire,torch)
    return {g,ship,dots,spot,ring,ray,fire,name,torch,who,put}
  }
  const off=()=>{for(const g of [real.ship,real.fire,real.spot,...real.torches])if(g)dispose(g);real=null}
  const end=()=>{if(model){dispose(model.g);model=null}grip.on=false;grip.base=null}
  return {
    cast:()=>seen,
    draw(s,now,time,v,m,body){
      const dt=Math.min(.1,Math.max(.001,time-last)),mine=s.by===m&&!down()&&!v.again;last=time
      const ship=s.ship?sample(0,net.now(),dt):null,here=ship&&{u:toBay(d,ship.x,ship.z)[0],v:toBay(d,ship.x,ship.z)[1],h:-ship.a};if(here)here.w=0
      seen.length=0;if(ship)seen.push({i:0,x:ship.x,z:ship.z,a:ship.a,st:ship.st})
      if(s.src!==src){if(mine&&src>=0){if(s.src===1)sound.ping();else if(s.src===2)sound.foghorn(300)}src=s.src}
      if(v.again&&lost!==v.again){lost=v.again;sound.foghorn(200);sound.thud(9)}
      const f=fireAt(s,now)
      if(mine){
        if(!model){model=build(s);const q=sample(1,net.now(),dt),[u,o]=q?toBay(d,q.x,q.z):[-420,430];Object.assign(grip,{on:true,u,v:o,du:0,dv:0,a:p.a,tilt:G.pitch,base:model.g.position,x:here?here.u*.55:-250})}
        steer(dt)
        const want=here?here.u*.55+grip.u*.2:-250;grip.x+=(Math.max(-330,Math.min(330,want))-grip.x)*Math.min(1,dt*1.6)
        const q=model,c=s.src===1?0xcfffe0:0xffe7a8
        q.spot.position.set(grip.u*S,.16,-grip.v*S);q.ring.position.set(grip.u*S,.17,-grip.v*S);q.spot.material.color.setHex(c);q.ring.material.color.setHex(c)
        q.ray.position.set(grip.x*S*.9,16,15);const e=q.spot.getWorldPosition(new T.Vector3());q.ray.lookAt(e);q.ray.scale.set(L.spot*S*.62,L.spot*S*.62,e.distanceTo(q.ray.getWorldPosition(new T.Vector3())))
        q.ship.visible=!!here;if(here){q.put(q.ship,here.u,here.v,.05+.04*Math.sin(time*1.4));q.ship.rotation.set(0,ship.a,.05*Math.sin(time*1.1))}
        const o=here&&{...here};let bad=false;for(const k of q.dots){if(!o){k.visible=false;continue}for(let i=0;i<4;i++)sail(o,{u:grip.u+(o.u-here.u),v:grip.v+(o.v-here.v)},f,.5,s.ease,d.wind);bad||=aground(d,o,s.ease);k.visible=true;k.position.x=o.u*S;k.position.z=-o.v*S;k.material.color.setHex(bad?0xff5a4d:0x9ff0bd)}
        q.fire.visible=q.name.visible=!!f;if(f){q.put(q.fire,f[0],f[1],.9);q.fire.scale.setScalar(3.6+.5*Math.sin(time*11));q.put(q.name,f[0],f[1],2.3)}
        const h=d.fire&&!s.away?sample(2,net.now(),dt):null;q.torch.visible=q.who.visible=!!h;if(h){const [u,o]=toBay(d,h.x,h.z);q.put(q.torch,u,o,.6);q.put(q.who,u,o-22,1)}
      }else if(model)end()
      // On the shore: as large as they are.
      const near=Math.hypot(p.x-d.shore.x,p.z-d.shore.z)<700
      if(near&&!real){real={ship:group(outside),fire:group(outside),spot:null,torches:[]};seaShip(real.ship);real.ship.scale.setScalar(1.7);isleThings.valetuli(real.fire);isleThings.tulease(group(real.fire,0,-1.9,0));real.spot=new T.Mesh(new T.PlaneGeometry(1,1),glow(0xffe7a8,{map:halo().material.map}));real.spot.rotation.x=-Math.PI/2;real.spot.scale.setScalar(L.spot*2.6);outside.add(real.spot)}
      if(!near&&real)off()
      if(real){
        real.ship.visible=!!ship;if(ship){real.ship.position.set(ship.x,.1+.25*Math.sin(time*1.2),ship.z);real.ship.rotation.set(0,ship.a,.05*Math.sin(time))}
        real.fire.visible=!!f;if(f){const q=fromBay(d,f[0],f[1]);if(shown!==s.at||!(now%1200>60)){shown=s.at;real.fire.position.y=floor(q.x,q.z)+1.9}real.fire.position.x=q.x;real.fire.position.z=q.z}
        const q=s.by?sample(1,net.now(),dt):null;real.spot.visible=!!q;if(q)real.spot.position.set(q.x,Math.max(.5,floor(q.x,q.z)+.3),q.z)
        v.who.forEach((c,i)=>{ // a torch in the hand of everybody down here
          const o=c.in&&body(c.m),on=!!o&&Math.hypot(o.position.x-d.shore.x,o.position.z-d.shore.z)<700;if(!on&&!real.torches[i])return
          let t=real.torches[i];if(!t){t=real.torches[i]=halo(0xfff2cf);outside.add(t)}t.visible=on;if(!on)return
          t.scale.setScalar(1.1);const a=o.rotation.y;t.position.set(o.position.x-Math.sin(a)*.5+Math.cos(a)*.34,o.position.y+1,o.position.z-Math.cos(a)*.5-Math.sin(a)*.34)
        })
      }
    },
    clear(){end();if(real)off()}
  }
}

// ---- The words.
export const isleDoes=(t,ask)=>{
  let asked='',open=false
  const aboard=()=>(p.ride||p.seat)&&!down()
  const put=(d,s)=>{const c=claimOf(d,s),k=s.k;open=true;ui.choose(t.name(c.who),'Kas usud seda juttu?',[['Usun!',()=>t.here(d)&&t.act({do:'say',i:0,k})],['Ei usu!',()=>t.here(d)&&t.act({do:'say',i:1,k})]],{here:true,sudden:true,told:true})}
  return {
    doubt:{
      line(s,d){
        const score=d.claims.length>1?'õigeid '+s.good+' · mööda '+s.bad+'/'+s.most:''
        if(s.open){const v=s.votes[t.m()];return v===undefined?'kas usud?':v===0?'ütlesid: usun':'ütlesid: ei usu'}
        return [!s.in&&!p.seat&&!p.ride?'istu kastiga autosse':'',score].filter(Boolean).join(' · ')
      },
      cab:(s,d)=>s.open&&s.votes[t.m()]===undefined&&ask('E','Kas usud?',()=>put(d,s)),
      // The two answers come up by themselves, once for each claim; they go when the place is passed.
      pop(s,d,key,free){
        const id=key+'/'+s.k
        if(open&&(!s.open||s.votes[t.m()]!==undefined)){open=false;shut()}
        if(!s.open||asked===id||ui.modal||!(free||aboard())||s.votes[t.m()]!==undefined)return
        asked=id;put(d,s)
      },
      left(){if(open){open=false;shut()}}
    },
    beam:{
      load:(s,m)=>s.by===m?.001:1, // both hands on the lamp
      line(s,d){
        const n=d.ships>1?'laev '+Math.min(d.ships,s.n+1)+'/'+d.ships:'',at=Math.hypot(p.x-d.shore.x,p.z-d.shore.z)<700
        if(at){const f=d.fire?.[s.at];return net.now()<s.out?'kustus, süttib mujal':f?'vale tuli '+Math.round(distance(fromBay(d,f[0],f[1])))+' m':''}
        if(s.by===t.m())return [n,!s.ship?'laev tuleb lännest':s.src===1?'laev järgib sind':s.src===2?'laev läheb vale tule poole':'valgusta vett laeva ees'].filter(Boolean).join(' · ')
        return s.by?[n,'lambi juures on '+t.mate(s.by)].filter(Boolean).join(' · '):'mine üles lambi juurde'
      },
      prompt(s,d){
        grip.send=t.act
        const me=t.m(),top=Math.hypot(p.x-d.lamp.x,p.z-d.lamp.z)<d.lamp.r+1.5&&p.y>=d.lamp.up
        if(s.by===me)return ask('E','Lase lamp lahti',()=>t.act({do:'let'}))
        if(Math.hypot(p.x-d.shore.x,p.z-d.shore.z)<700){
          const f=net.now()>=s.out&&d.fire?d.fire[s.at]:null;if(f&&distance(fromBay(d,f[0],f[1]))<L.reach)return ask('E','Kustuta vale tuli',()=>t.act({do:'douse'}))
          return !s.by&&!s.two&&ask('E','Mine tagasi torni juurde',()=>t.act({do:'up'}))
        }
        if(top&&!s.by)return ask('E','Võta lamp enda kätte',()=>t.act({do:'take'}))
        return !!(s.by&&s.two&&d.fire)&&ask('E','Mine randa tuld kustutama',()=>t.act({do:'down'}))
      }
    }
  }
}
