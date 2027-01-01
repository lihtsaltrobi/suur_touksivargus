// B2394: how the kinds of work of mission-isle.js look, their words and what E does in them, and the small things of the island's missions. What an art is:
// mission-art.js; what the words are: mission-tricks-ui.js.
import {T,group,box,cyl,orb,spire,sign,figure,batch,dispose} from './art.js'
import {animal} from './animals.js'
import {breedOf} from './pet-rules.js'
import {ring,thing} from './mission-art.js'
import {named} from './mission-cast.js'
import {seated} from './venue-people.js'
import {characters} from './scene-rules.js'
import {claimOf,placeOf} from './mission-isle.js'
import {shut} from './question.js'
import * as sound from './sound.js'
import {G,p,net,ui,down,outside,distance,floor} from './game.js'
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
const seats=[[-.44,1.62,-Math.PI/2],[.44,1.5,Math.PI/2],[0,2.2,0]] // in the bed: one on each side and one at the tailgate, who looks ahead
const nose=(j,t)=>{j.arms[1].rotation.set(1.62,0,-.42);j.forearms[1].rotation.set(1.75+.16*Math.sin(t*9),0,0)}
function truckOf(v,s,body){
  if(s.in)return body(s.in)
  const c=v.cars?.[0];return c?G.parked.get('m'+v.run.slice(0,8)+c)||null:null
}
export const isleArts={
  doubt({d,def}){
    const folk=characters(def()),bed=group(outside),men=d.riders.map((who,i)=>{
      const [x,z,a]=seats[i],g=group(bed,x,.52,z,a),o=figure(g,folk[who].look.index,folk[who].look.profile)
      return {who,g,o,tag:sign(g,folk[who].name,0,2.05,0,.5+folk[who].name.length*.13,.27,'#122c43','#ffd34d',true)}
    })
    bed.visible=false;named(who=>{const c=bed.visible&&men.find(c=>c.who===who);return c?c.g:null})
    const home=ring(d.to,d.to.r,0x5fe0c0),props=[];let react=0,right=false,was=null,cars=null
    const place=(k,c)=>{ // on the right, clear of the road
      const o=placeOf(d,k),g=thing(c.thing);g.position.set(o.x+Math.cos(o.a)*6.6,0,o.z-Math.sin(o.a)*6.6);g.rotation.y=o.a;return {g,k,y:-1e9}
    }
    return {
      cast:()=>men.map((c,i)=>({i,who:c.who,x:bed.position.x,z:bed.position.z})),
      draw(s,now,time,v,m,body){
        home.draw(now);cars??=def().steps[v.step].cars?.map(c=>c.id)
        const car=truckOf({run:v.run,cars},s,body);bed.visible=!!car&&car.visible!==false&&distance(car.position)<FAR
        if(bed.visible){bed.position.copy(car.position);bed.quaternion.copy(car.quaternion)}
        if(s.was&&s.was.k!==was){if(was!==null||time>0){react=time+2.8;right=s.was.right;if(s.in===m||p.seat||p.ride)sound.beep(right)}was=s.was.k}
        const c=s.open?claimOf(d,s):null
        for(let i=0;i<men.length;i++){
          const q=men[i],j=q.o.userData.joints,on=c&&c.who===q.who;if(!bed.visible)break
          seated(j,i+3,time);q.g.position.y=.52;q.tag.visible=!!on
          if(on&&!c.ok)nose(j,time)
          if(time<react){
            const k=(react-time)/2.8
            if(right){j.arms[0].rotation.set(2.7,0,-.25);j.forearms[0].rotation.set(.25,0,0);j.head.rotation.x=.18*Math.sin(time*9)*k} // a hand up: right you are
            else{q.g.position.y+=.05*Math.abs(Math.sin(time*15+i))*k;j.body.rotation.x=-.16*k+.06*Math.sin(time*15+i)*k;j.head.rotation.x=.35*k} // they laugh, all of them
          }
        }
        // What the next two claims are about stands by the road already.
        for(let k=props.length+(s.l?0:0);k<Math.min(d.claims.length,s.k+2);k++)if(!props[k])props[k]=d.claims[k].pool[s.n[k]].thing&&distance(placeOf(d,k))<FAR*3?place(k,d.claims[k].pool[s.n[k]]):undefined
        for(const q of props)if(q){const l=distance(q.g.position);q.g.visible=l<FAR*1.5;if(q.g.visible&&(q.n=(q.n||0)+1)%20===1)q.g.position.y=floor(q.g.position.x,q.g.position.z)-.04}
      },
      clear(){named(()=>null);home.clear();dispose(bed);for(const q of props)if(q)dispose(q.g);props.length=0}
    }
  }
}

// ---- The words.
export const isleDoes=(t,ask)=>{
  let asked='',open=false
  const aboard=()=>(p.ride||p.seat)&&!down()
  const put=(d,s)=>{const c=claimOf(d,s),k=s.k;open=true;ui.choose(t.name(c.who),c.text,[['Usun!',()=>t.here(d)&&t.act({do:'say',i:0,k})],['Ei usu!',()=>t.here(d)&&t.act({do:'say',i:1,k})]],{here:true,sudden:true,told:true})}
  return {
    doubt:{
      line(s,d){
        const score=d.claims.length>1?'õigeid '+s.good+' · mööda '+s.bad+'/'+s.most:''
        if(s.open){const v=s.votes[t.m()];return v===undefined?'kas usud?':v===0?'ütlesid: usun':'ütlesid: ei usu'}
        return [!s.in&&!p.seat?'istu kastiga autosse':'',score].filter(Boolean).join(' · ')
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
    }
  }
}
