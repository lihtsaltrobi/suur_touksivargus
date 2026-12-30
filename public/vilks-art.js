// B1798: draws a Vilks clip: a small scene of the game's own people, animals, cars and food with a camera of its own, on a
// canvas of its own (a second, small renderer), so the city's picture gets no draw call, texture or shader program
// from it. One clip stands at a time; what it had on the graphics card goes when the next one comes. Nothing here runs by
// itself: vilks.js calls draw() while the app is open and the phone is up.
import {renderer as city} from './game.js'
import {webgl} from './webgl.js'
import {T,box,orb,cyl,spire,group,bake,bakedGeometry,painted,shells,dispose,person,vehicle,white,ink} from './art.js'
import {hinge} from './person-art.js'
import {setHead} from './head-turn-rules.js'
import {animal,pigeon} from './animals.js'
import {gull} from './favours-art.js'
import {patrolCar} from './patrol.js'
import {pose,mix,size as poseSize} from './vilks-poses.js'
import {script,value,state,camera as aim,sample,wide,col,kinds,R,length} from './vilks-rules.js'
import {folk} from './vilks-clips.js'
import {skiing} from './ski.js'
import {enclosed} from './physics.js'

const PI=Math.PI,deg=PI/180,{sin,cos,max,min,abs}=Math
let renderer=null,scene=null,lens=null,now=null,canvas=null
const views=new Map(),stats={calls:0,triangles:0,built:0,scenes:0,drawn:0}

// ---- The things. Each is made once out of simple shapes and kept as one mesh (prims-art.js bake); +z looks at the camera.
const snow=0xf4f8fc,wood=0xa5703d,steel=0x9aa6b2
const legsUp=(o,cloth,shoe)=>{for(const d of [-1,1]){const g=group(o,d*.13,0,0);g.rotation.z=-d*.28;cyl(g,cloth,0,.28,0,.17,.6,.17);const f=group(g,0,.6,0);f.rotation.x=d*.4;cyl(f,cloth,0,.12,0,.14,.3,.14);box(f,shoe,0,.32,.05,.15,.11,.32)}}
const pieces={
  ramp(o){for(let i=0;i<8;i++)box(o,i%2?0xc98a4e:0xb87a40,-.62+i*.18,.03+i*.045,0,.19,.06+i*.09,1);for(const d of [-1,1])box(o,0xe23b3b,.02,.2,d*.52,1.4,.1,.04).rotation.z=.46},
  drift(o){orb(o,snow,0,.1,0,1.7,1.15,1.35);orb(o,0xe6eef6,.6,.02,.15,1.1,.7,1);orb(o,0xffffff,-.62,.02,.1,1.1,.62,1.05);orb(o,0xffffff,.1,.32,.1,1,.75,.9)},
  legs(o){legsUp(o,0x38354b,0xf2f2f2)},barelegs(o){legsUp(o,0xffad73,0xffad73)},pinklegs(o){legsUp(o,0xffad73,0xeeeae2)},
  table(o){box(o,0xf4ead8,0,.82,0,1.5,.06,.7);for(const x of [-.66,.66])for(const z of [-.28,.28])box(o,wood,x,.4,z,.07,.8,.07);for(let i=0;i<8;i++)box(o,i%2?0xd8434e:white,-.656+i*.1875,.73,.355,.1875,.16,.012)},
  kohuke(o,c=0xfff3d6){box(o,0x4a2a1c,0,.06,0,.3,.12,.13);box(o,c,.152,.06,0,.012,.095,.105);box(o,c,0,.125,0,.3,.012,.05)},
  chicken(o){orb(o,0xc47a35,0,.18,0,.52,.32,.36);orb(o,0xd89149,.08,.26,.02,.34,.22,.28);for(const d of [-1,1]){const g=group(o,-.2,.16,d*.16);g.rotation.z=.7;orb(g,0xb96a28,0,0,0,.26,.16,.15);cyl(g,0xf7efe0,-.18,0,0,.05,.05,.05).rotation.z=PI/2;box(g,0xf7efe0,-.17,0,0,.14,.035,.035);orb(o,0xb96a28,.12,.2,d*.18,.2,.1,.08)}cyl(o,0xe8ecef,0,.015,0,.78,.03,.52)},
  kiosk(o){
    box(o,0x2f7d5b,0,.55,0,2.3,1.1,1.4);for(const x of [-1.1,1.1])for(const z of [-.65,.65])box(o,0x24614a,x,1.7,z,.1,1.4,.1)
    box(o,0xf3e3bd,0,1.7,-.66,2.2,1.3,.05);for(const x of [-1.12,1.12])box(o,0x2f7d5b,x,1.7,-.25,.05,1.3,.8);box(o,0xf0e6cf,0,1.13,.78,2.4,.07,.36)
    for(let r=0;r<2;r++){box(o,wood,0,1.45+r*.42,-.52,2,.04,.24);for(let i=0;i<9;i++)box(o,[0xf2c14e,0x4988ff,0xe58fb0,0x72c472,0xe2683c][(i+r)%5],-.84+i*.21,1.59+r*.42,-.5,.14,.22,.12)}
    for(let i=0;i<5;i++)box(o,i%2?0x24614a:0x3f9a72,-.9+i*.45,.55,.71,.4,.8,.02)
  },
  kioskroof(o){box(o,0xd8434e,0,.06,.1,2.7,.12,2);for(let i=0;i<9;i++)box(o,i%2?0xd8434e:white,-1.2+i*.3,-.08,1.1,.3,.2,.03);box(o,0xf0e6cf,0,.3,.6,1.5,.34,.06);for(const x of [-.5,-.25,0,.25,.5])box(o,0x24614a,x,.3,.64,.12,.18,.02)},
  bottle(o){cyl(o,0x3f8f4f,0,.02,0,.1,.24,.1);cyl(o,0x3f8f4f,0,.2,0,.045,.14,.045);cyl(o,0xf2c14e,0,.28,0,.055,.03,.055);cyl(o,white,0,.02,0,.105,.1,.105)},
  hole(o){cyl(o,0x57595f,0,.012,0,2,.03,1.2);cyl(o,0x3b3c42,0,.024,0,1.7,.02,.98);cyl(o,0x23303f,0,.032,0,1.35,.02,.72);cyl(o,0x4b7396,.06,.04,.04,.98,.014,.46);for(let i=0;i<9;i++){const a=i*.7;orb(o,0x6d6f76,sin(a)*.95,.04,cos(a)*.55,.18,.1,.14)}},
  rope(o){for(const [x,z] of [[-1.05,.75],[1.05,.75],[1.05,-.75],[-1.05,-.75]]){cyl(o,0xd9a93b,x,.42,z,.07,.84,.07);orb(o,0xf2cb5e,x,.88,z,.13,.13,.13);cyl(o,0xb98a2a,x,.02,z,.3,.04,.3)}
    for(const z of [.75,-.75])for(let i=0;i<8;i++){const u=(i+.5)/8*2-1;box(o,0xb5223a,u*1.05,.6+.16*u*u,z,.27,.06,.06).rotation.z=u*.3}},
  mic(o){cyl(o,ink,0,.06,0,.045,.24,.045);orb(o,0x59606c,0,.22,0,.12,.13,.12);box(o,0xffcf33,0,.11,0,.1,.09,.1)},
  pompom(o){orb(o,0x3f7f4d,0,.02,0,.46,.3,.46);orb(o,white,0,.24,0,.17,.16,.17)},
  pie(o){orb(o,0xd08a3e,0,.03,0,.3,.13,.17);orb(o,0xe9b566,0,.07,0,.2,.07,.11);for(const x of [-.07,0,.07])box(o,0x9c5c24,x,.105,0,.014,.012,.08)},
  steam(o){for(let i=0;i<7;i++)orb(o,0xeaf1f5,sin(i*2.1)*.32,1.5+i*.17,cos(i*1.7)*.25,.34-.02*i,.26,.3)},
  leash(o){for(let i=0;i<9;i++){const u=i/8;orb(o,0xe23b3b,0,.36*u-.12*sin(u*PI),.02+u*.72,.04,.05,.11)}},
  cone(o){box(o,ink,0,.02,0,.42,.04,.42);spire(o,0xf26a21,0,.36,0,.36,.68,.36);cyl(o,white,0,.32,0,.23,.09,.23)},
  barbell(o){cyl(o,0xc3ccd6,0,0,0,.055,2.1,.055).rotation.z=PI/2;for(const d of [-1,1])for(const [x,s,c] of [[.74,.46,0xd8343a],[.84,.46,0x2f6fd8],[.93,.36,0xf2c14e]])cyl(o,c,d*x,0,0,s,.085,s).rotation.z=PI/2},
  rod(o){const g=group(o,0,0,0);g.rotation.x=-.5;cyl(g,0x6b4a2a,0,.55,0,.035,1.3,.035);cyl(g,0xd9dfe6,0,1.6,0,.018,.9,.018);cyl(g,ink,0,.18,.05,.11,.05,.11).rotation.x=PI/2},
  boot(o){cyl(o,0x2f8f4e,0,.33,-.03,.21,.46,.22);orb(o,0x2f8f4e,0,.1,.1,.22,.21,.44);box(o,0xe8d35a,0,.015,.08,.21,.03,.44);cyl(o,0x24703d,0,.56,-.03,.23,.04,.24)},
  puddle(o){cyl(o,0x4f7fa8,0,.012,0,1.9,.02,.8);cyl(o,0x7fb0d6,.3,.02,.05,.9,.014,.36)},
  splash(o){for(let i=0;i<26;i++){const a=i*2.4,r=.25+.75*((i*7%26)/26),h=1.9*(1-r*r)+.2;orb(o,i%3?0x5b93c4:0xb9dcf4,sin(a)*r,h*((i*5%26)/26+.3),cos(a)*r*.6,.17,.24,.17)}},
  pan(o){cyl(o,0x2c2f36,0,0,-.36,.44,.05,.44);cyl(o,0x4a4e57,0,.02,-.36,.38,.02,.38);box(o,ink,0,0,-.05,.05,.04,.36)},
  pancake(o){cyl(o,0xe9b45f,0,0,0,.36,.035,.36);cyl(o,0xc98434,0,.02,0,.28,.012,.28)},
  stool(o){cyl(o,0xd8434e,0,.52,0,.5,.06,.5);for(const d of [-1,1])for(const z of [-1,1])box(o,wood,d*.15,.26,z*.15,.05,.52,.05)},
  plank(o){box(o,0xd9b98c,0,0,0,1.1,.04,.28)},
  shelf(o){for(const x of [-.36,.36])box(o,0xd9b98c,x,.75,0,.05,1.5,.3);for(const y of [.06,.5,.95,1.45])box(o,0xcaa775,0,y,0,.7,.05,.3)},
  nut(o){orb(o,0x9c5c24,0,0,0,.2,.24,.2);orb(o,0x6b3f1a,0,.08,0,.21,.12,.21);cyl(o,0x4a2a12,0,.16,0,.03,.07,.03)},
  phone(o){box(o,ink,0,.05,0,.15,.3,.025);box(o,0x7ff2c0,0,.055,.014,.125,.25,.004);box(o,0x7ff2c0,0,.055,-.014,.125,.25,.004)},
  potato(o){orb(o,0xc79a5b,0,.06,0,.3,.22,.2);orb(o,0xb88748,.07,.07,.03,.2,.18,.17);for(const [x,y] of [[-.06,.1],[.05,.04],[.11,.11]])orb(o,0x7e5a2c,x,y,.09,.025,.02,.02)},
  scale(o){box(o,0xd8434e,0,.12,0,.46,.24,.34);cyl(o,0xe8ecef,0,.3,0,.5,.03,.4);cyl(o,0xe8ecef,0,.26,0,.06,.08,.06);cyl(o,white,0,.13,.175,.2,.02,.2).rotation.x=PI/2;box(o,ink,-.03,.15,.19,.09,.014,.01).rotation.z=2.2},
  grill(o){for(let i=0;i<3;i++){const g=group(o,sin(i*2.09)*.18,0,cos(i*2.09)*.18);cyl(g,ink,0,.35,0,.04,.7,.04)}orb(o,0x23262d,0,.76,0,.74,.4,.74);cyl(o,0x8a93a0,0,.86,0,.72,.03,.72);for(let i=0;i<5;i++)orb(o,0xf4f8fc,-.2+i*.1,.89,.12*sin(i*2),.16,.06,.16)},
  sausage(o){cyl(o,0xa8512a,0,0,0,.09,.34,.09).rotation.z=PI/2;for(const d of [-1,1])orb(o,0xa8512a,d*.17,0,0,.09,.09,.09);for(const x of [-.08,0,.08])box(o,0x5c2814,x,.04,0,.02,.02,.07)},
  bush(o){for(let i=0;i<11;i++){const a=i*2.4;orb(o,i%2?0x3f7a35:0x5b9a3f,sin(a)*.55*(i/11+.3),.3+.42*((i*4%11)/11),cos(a)*.4,.75,.6,.65)}},
  robot(o){cyl(o,0x2c2f36,0,.06,0,.62,.1,.62);cyl(o,0xeef1f4,0,.12,0,.56,.03,.56);cyl(o,0x4ad98a,0,.14,-.18,.07,.012,.07)},
  fir(o){cyl(o,0x69423a,0,.15,0,.16,.4,.16);for(let i=0;i<5;i++)spire(o,i%2?0x2f6b41:0x27593a,0,.62+i*.38,0,1.35-i*.22,.74,1.35-i*.22);for(let i=0;i<14;i++){const a=i*2.4,r=.52-.028*i;orb(o,[0xd8343a,0xf2c14e,0x4988ff][i%3],sin(a)*r,.5+i*.13,cos(a)*r,.11,.11,.11)}spire(o,0xffcf33,0,2.62,0,.18,.28,.18)},
  snowfall(o){for(let i=0;i<70;i++)orb(o,0xffffff,((i*37)%70/70-.5)*3.6,((i*23)%70/70)*3.2,((i*11)%70/70-.5)*2.6,.05,.05,.05)},
  barrier(o){for(const x of [-.7,.7])box(o,0x8b8f97,x,.12,0,.4,.24,.5);box(o,white,0,.62,0,1.9,.26,.08);for(let i=0;i<5;i++)box(o,0xd8343a,-.75+i*.38,.62,.005,.19,.262,.082);for(const x of [-.7,.7])box(o,steel,x,.4,0,.06,.5,.06)}
}
export const props=[...Object.keys(pieces),'pigeon','gull']
function thing(g,name,color){
  if(name==='pigeon'){const o=group(g);pigeon(o);return o}
  if(name==='gull')return gull(g)
  const o=group(g);if(!pieces[name])throw Error('no such thing: '+name)
  pieces[name](o,color);return bake(o,'vilks:'+name+(color??''))
}

// ---- The places: a sky, a floor and a few things far enough behind to read at once.
const tree=(o,x,z,s=1,c=0x5b9a3f)=>{cyl(o,0x69423a,x,.8*s,z,.2*s,1.6*s,.2*s);orb(o,c,x,2.3*s,z,1.7*s,1.9*s,1.6*s);orb(o,c+0x0c0c06,x+.4*s,2.9*s,z+.2*s,1.2*s,1.2*s,1.2*s)}
const spruce=(o,x,z,s=1)=>{for(let i=0;i<3;i++)spire(o,i?0x3f6b57:0x335a49,x,(.9+i*.75)*s,z,(1.7-i*.4)*s,1.5*s,(1.7-i*.4)*s);for(let i=0;i<3;i++)spire(o,snow,x,(1.32+i*.75)*s,z,(.95-i*.22)*s,.75*s,(.95-i*.22)*s)}
const house=(o,x,z,w,h,c,roof=0x8a4a3c)=>{box(o,c,x,h/2,z,w,h,2);box(o,roof,x,h+.12,z,w+.2,.24,2.3);for(let r=0;r*1.5+1.4<h;r++)for(let i=0;i<Math.floor(w/1.1);i++){const X=x-w/2+.75+i*1.1;box(o,white,X,r*1.5+1.35,z+1,.62,.86,.05);box(o,0x46627c,X,r*1.5+1.35,z+1.02,.48,.72,.04)}}
const floor=(o,c,y=0)=>box(o,c,0,y-.05,-2,26,.1,16)
const street=(o,walk=0xb9b6ae)=>{floor(o,0x7f9f63,-.03);box(o,walk,0,-.05,.6,26,.1,3.4);box(o,0xdedad0,0,-.02,-1.12,26,.09,.12);box(o,0x55585f,0,-.06,-2.4,26,.1,2.6);for(let i=0;i<9;i++)box(o,0xe9e7e0,-8+i*2,-.004,-2.4,1,.01,.1);box(o,walk,0,-.04,-4.5,26,.1,1.6)
  house(o,-4.2,-6.6,3.8,4.6,0xe2b65c);house(o,-.3,-6.8,3.6,6.1,0xcf8f7a,0x5a4a52);house(o,3.6,-6.6,3.8,5.2,0x86a7b8);house(o,7.6,-6.8,3.6,4.3,0xd9cfae)}
const room=(o,wall,ground,band)=>{box(o,ground,0,-.05,0,12,.1,8);box(o,wall,0,2,-2,12,4.2,.1);box(o,band,0,.09,-1.93,12,.18,.06)}
const places={
  street:{sky:0xa9d8f2,draw(o){street(o)}},
  zebra:{sky:0xa9d8f2,draw(o){street(o);for(let i=0;i<6;i++)box(o,0xf6f4ee,-.95+i*.0,.0,-1.35-i*.42,2.6,.012,.22);box(o,0x55585f,0,-.02,-.4,26,.09,2.2);for(let i=0;i<6;i++)box(o,0xf6f4ee,.1,.03,.55-i*.42,2.4,.012,.24)}},
  stop:{sky:0xbfd3df,draw(o){street(o);const x=.9,z=-.55;box(o,0x2f4a63,x,2.45,z,3.2,.1,1.3);for(const d of [-1.5,1.5])for(const q of [-.55,.55])box(o,0x2f4a63,x+d,1.2,z+q,.08,2.4,.08);box(o,0xa8cbdc,x,1.35,z-.55,3,1.7,.04);box(o,wood,x+.4,.48,z-.3,1.7,.07,.38);cyl(o,0x2f4a63,-1.75,1.3,-.8,.08,2.6,.08);box(o,0x1b4fa0,-1.75,2.4,-.78,.6,.6,.05);box(o,0xffffff,-1.75,2.42,-.75,.36,.26,.02);box(o,0x1b4fa0,-1.75,2.44,-.735,.28,.1,.02)}},
  snow:{sky:0xc9dcec,draw(o){floor(o,snow);for(let i=0;i<9;i++)orb(o,i%2?0xe6eef6:0xffffff,-7+i*1.8,-.1,-3.2-.4*(i%3),3,.9+.2*(i%2),2);for(const [x,z,s] of [[-3.6,-4.6,1.5],[-1.6,-6,1.8],[.8,-5.4,1.3],[2.5,-4.8,1.7],[5,-5.6,1.9],[-6,-5.6,1.8]])spruce(o,x,z,s)}},
  sauna:{sky:0x8fa9c9,draw(o){floor(o,snow);for(const [x,z,s] of [[1.6,-4.6,1.6],[3.4,-5.2,1.9],[-4.6,-4.6,1.8]])spruce(o,x,z,s)
    for(let i=0;i<9;i++)cyl(o,i%2?0x9a6438:0x8a5730,-1.9,.16+i*.27,-2.4,.28,3.1,.28).rotation.z=PI/2;box(o,0x4a3020,-1.3,1,-2.24,.9,2,.08);box(o,0xffdf9a,-2.55,1.45,-2.22,.6,.5,.06);for(const d of [-1,1]){const r=box(o,snow,-1.9+d*.92,2.85,-2.4,2.05,.2,2.4);r.rotation.z=-d*.45}box(o,0x8b8f97,-2.7,3.3,-2.7,.35,.9,.35)}},
  kitchen:{sky:0xf0dfc2,draw(o){room(o,0xf0d9ae,0xb98a5a,0xffffff);box(o,0xeef1f4,-1.75,1,-1.6,.9,2,.7);box(o,0xc9d2da,-1.4,1.3,-1.23,.05,.5,.05);box(o,0xc9d2da,-1.75,1.02,-1.24,.88,.03,.02)
    box(o,0x5f8f86,.75,.45,-1.6,3.6,.9,.7);box(o,0xe9e2d2,.75,.93,-1.6,3.7,.07,.78);for(let i=0;i<4;i++)box(o,0x4f7a72,-.6+i*.9,.45,-1.24,.8,.7,.02);box(o,0x5f8f86,.95,2.45,-1.75,2.8,.8,.45);for(let i=0;i<3;i++)box(o,0x4f7a72,.05+i*.92,2.45,-1.51,.84,.7,.02);box(o,0x9fd0ea,-.95,2.15,-1.93,.9,1.1,.05);box(o,white,-.95,2.15,-1.9,.06,1.1,.05);cyl(o,0xd8434e,1.6,1.1,-1.55,.32,.26,.32);cyl(o,0xe8ecef,.6,1.07,-1.55,.26,.2,.26)}},
  room:{sky:0xd8cfe0,draw(o){room(o,0xb9c4d6,0xa9794c,0xffffff);box(o,0x9a4f55,0,.005,.1,3.2,.03,2);box(o,0xc9767a,0,.012,.1,2.7,.03,1.6);box(o,0x7a5a86,1.5,.35,-1.45,1.9,.7,.8);box(o,0x8c6a99,1.5,.85,-1.75,1.9,.8,.3);for(const d of [-.95,.95])box(o,0x8c6a99,1.5+d,.55,-1.45,.24,.75,.8)
    box(o,0x9fd0ea,-1.35,1.95,-1.93,1.3,1.35,.05);box(o,white,-1.35,1.95,-1.9,.07,1.35,.05);box(o,white,-1.35,1.95,-1.9,1.3,.07,.05);for(const d of [-1,1])box(o,0xe2a24a,-1.35+d*.8,1.9,-1.86,.34,1.8,.08);box(o,0xf2c14e,1.4,2.2,-1.92,.8,.6,.04);box(o,0x2f7d5b,1.4,2.15,-1.89,.6,.34,.02)}},
  station:{sky:0x33405c,draw(o){room(o,0x6d86a8,0x8b8f97,0x2f4a78);box(o,0x2f4a78,0,2.95,-1.93,12,.35,.05);box(o,0xe9eef4,0,2.95,-1.89,1.7,.24,.02);for(let i=0;i<7;i++)box(o,0x1f3f86,-.62+i*.205,2.95,-1.87,.13,.13,.02)
    box(o,0x5a4632,-1.6,.5,-1.45,1.7,1,.6);box(o,0x7a6246,-1.6,1.03,-1.45,1.8,.07,.7);box(o,ink,-1.85,1.3,-1.45,.55,.42,.05);box(o,0xffe9a8,1.6,1.8,-1.93,1,1.2,.03);for(let i=0;i<4;i++)box(o,0xffffff,1.25+(i%2)*.65,2.1-.55*(i>>1),-1.9,.42,.42,.02);for(const x of [-.3,.3])cyl(o,0xffe9a8,x*5,3.6,-.6,.5,.08,.5)}},
  gym:{sky:0x6a7282,draw(o){room(o,0x59617a,0x3a3f4a,0xf2c14e);box(o,0xa9cbe0,0,1.75,-1.92,5.6,2.1,.03);for(let i=-1;i<2;i++)box(o,0x8a93a0,i*1.4,1.75,-1.9,.05,2.1,.04);box(o,0x2c3038,0,.02,0,3,.05,1.5);for(let i=0;i<5;i++){const x=-2.2+i*1.1;cyl(o,[0xd8343a,0x2f6fd8,0xf2c14e][i%3],x,.32,-1.5,.36,.55,.36).rotation.z=PI/2}}},
  beach:{sky:0x9fdcf4,draw(o){floor(o,0xf0d9a0);box(o,0x3f9fc0,0,-.02,-5.4,26,.1,7);box(o,0x6dc3d8,0,0,-2.6,26,.08,1.6);box(o,0xf6fbfd,0,.02,-1.85,26,.07,.16);for(const [x,c] of [[-1.9,0xd8434e],[2.2,0x4988ff]]){cyl(o,white,x,1.1,-1.3,.06,2.2,.06);spire(o,c,x,2.25,-1.3,2,.6,2)}box(o,0xf2c14e,1.5,.02,-.5,1.1,.03,.6);for(let i=0;i<3;i++)box(o,0xffffff,-3+i*3,.35,-6.6,.7,.5,.2)}},
  pond:{sky:0xb7dcea,draw(o){floor(o,0x7da35a,-.02);box(o,0x3f86a3,1.4,.0,-2.2,7,.06,3.4);box(o,0x66aac2,1.6,.02,-1.5,3,.05,.5);box(o,0xa9794c,-.55,.0,.2,1.7,.09,1.9);for(let i=0;i<4;i++)box(o,0x8a5f38,-1.2+i*.42,.05,.2,.03,.02,1.9);for(const [x,z,s] of [[-3.4,-3.6,1.3],[-1,-5,1.5],[2,-5.2,1.4],[4.4,-4.8,1.6]])tree(o,x,z,s);for(let i=0;i<9;i++)cyl(o,i%2?0x5f8f3a:0x86ad4b,2+.16*i,.4,-.55-.05*(i%3),.04,.8+.1*(i%3),.04)}},
  park:{sky:0xaee0f0,draw(o){floor(o,0x86b562);box(o,0xd9c7a0,0,-.03,.1,26,.09,1.9);for(const [x,z,s] of [[-3.2,-3.4,1.25],[-.9,-4.8,1.5],[1.9,-3.9,1.3],[4.3,-4.6,1.55],[-5.6,-4.6,1.5]])tree(o,x,z,s);box(o,wood,1.9,.5,-1.5,1.6,.07,.42);box(o,wood,1.9,.85,-1.7,1.6,.34,.06);for(const d of [-.65,.65])box(o,ink,1.9+d,.25,-1.5,.07,.5,.4)}},
  yard:{sky:0xb4d4e6,draw(o){floor(o,0x8b8f97);box(o,0x7da35a,0,-.03,-2.9,26,.1,1.2);house(o,-3,-5.2,5.4,5.2,0xc9bfae,0x6d7280);house(o,3.2,-5.4,5.4,6.6,0xb7a88f,0x6d7280);for(let i=0;i<14;i++)box(o,0xe9e2d2,-6.5+i,.45,-2.3,.7,.8,.05);for(const x of [-1.7,2.1])box(o,0xf6f4ee,x,.006,-.6,.1,.01,2.4)}},
  garden:{sky:0xbfe2ee,draw(o){floor(o,0x86b562);for(let i=0;i<4;i++){box(o,0x6b4a30,0,.02,-1.7+i*.75,4.4,.16,.5);for(let k=0;k<7;k++)if(i!==2||abs(k-3)>1)orb(o,k%2?0x4f8f3a:0x6aa846,-1.8+k*.6,.2,-1.7+i*.75,.34,.3,.32)}house(o,-2.8,-5.4,4,3.2,0xd8a24a);tree(o,2.4,-4.4,1.4);for(let i=0;i<14;i++)box(o,0xf4ead8,-6.5+i,.5,-3,.14,1,.05);box(o,0xf4ead8,0,.7,-3,14,.1,.04)}},
  ice:{sky:0xb9cfe0,draw(o){street(o,0xcfe4ef);box(o,0xdff1fa,0,.006,.6,4.4,.02,2.6);for(let i=0;i<7;i++)orb(o,snow,-4.5+i*1.5,-.05,-1.15,1.5,.6+.15*(i%2),.7)}}
}
export const sets=Object.keys(places)

// ---- The figures.
const numbers=new Float32Array(poseSize),before=new Float32Array(poseSize),blend=.18
function put(joints,v){
  const {body,head,arms,forearms,legs,shins}=joints
  body.position.set(0,0,0);body.rotation.set(v[0],v[1],v[2]);hinge(body)
  if(head)setHead(head,v[5],v[4])
  for(const i of [0,1]){
    const d=i?1:-1
    arms[i].rotation.set(v[6+2*i],0,d*v[7+2*i]);forearms[i].rotation.set(v[10+i],0,d*v[12+i])
    legs[i].rotation.set(v[14+i],0,d*v[18+i]);shins[i].rotation.set(v[16+i],0,0)
  }
}
function posed(a,t){
  let i=0;while(i+1<a.poses.length&&a.poses[i+1].t<=t)i++
  const p=a.poses[i],u=(t-p.t)/blend
  pose(p.pose,t,numbers)
  if(i&&u<1){pose(a.poses[i-1].pose,t,before);mix(before,numbers,max(0,u),numbers)}
  return numbers
}
const dress=(g,look,profile)=>{const o=person(g,look,profile);o.userData.outline();return o}
const shadow=new T.MeshBasicMaterial({color:0x14202c,transparent:true,opacity:.24,depthWrite:false}),disc=new T.CircleGeometry(1,20).rotateX(-PI/2)
function shade(g,w,d){const m=new T.Mesh(disc,shadow);m.scale.set(w,1,d);m.renderOrder=-1;g.add(m);return m}

// ---- What the graphics card keeps of a clip. The shapes are shared with the city, so throwing one away here would throw it
// away there: each is drawn through a view of its own (the same numbers), and the views go with the clip.
function own(root){
  root.traverse(m=>{
    if(!m.isMesh)return
    let v=views.get(m.geometry)
    if(!v){
      const g=m.geometry;v=new T.BufferGeometry();v.index=g.index;v.attributes=g.attributes;v.groups=g.groups;v.userData=g.userData
      if(!g.boundingSphere)g.computeBoundingSphere()
      v.boundingSphere=g.boundingSphere;v.boundingBox=g.boundingBox;views.set(g,v)
    }
    m.userData.vilks=m.geometry;m.geometry=v;m.frustumCulled=false
  })
}
export function clear(){
  if(!now)return
  now.root.traverse(m=>{if(m.userData.vilks){m.geometry=m.userData.vilks;delete m.userData.vilks}})
  for(const v of views.values())v.dispose()
  views.clear();dispose(now.root);now=null
}

// ---- A script of the house.
function stage(s,root){
  const place=places[s.set];if(!place)throw Error('no such place: '+s.set)
  const back=group(root);place.draw(back);bake(back,'vilks:'+s.set)
  const cast={}
  for(const [name,a] of Object.entries(s.cast)){
    const o=a.o,q=cast[name]={a,o},parent=o.in?cast[o.in].joints.forearms[1]:o.on?cast[o.on].g:root
    q.g=group(parent);q.g.rotation.order='YXZ';q.loose=!o.in&&!o.on
    q.turn=o.prop&&o.prop!=='gull'&&o.prop!=='pigeon'?0:q.loose?PI:0
    if(o.who){q.body=dress(q.g,0,folk[o.who]);q.joints=q.body.userData.joints}
    else if(o.animal)q.beast=animal(q.g,o.animal,o.seed)
    else if(o.ride)vehicle(q.g,o.ride,o.color)
    else{const m=thing(q.g,o.prop,o.color);if(o.prop==='gull')q.flap=m.userData.flap;if(o.in){m.position.set(0,-.42,-.07);m.rotation.x=o.prop==='pan'||o.prop==='rod'?-1.2:-1.5}}
    if(q.loose&&(o.who||o.animal||o.ride))q.shade=shade(root,o.ride?(enclosed(o.ride)?1.05:.3):o.who?.36:.2,o.ride?(enclosed(o.ride)?2.2:.62):o.who?.32:.3)
  }
  const eye=new Float32Array(6)
  return {secs:s.secs,sky:place.sky,said:s.said,at(t){
    for(const name in cast){
      const q=cast[name],{tracks,poses,shows}=q.a,g=q.g,show=state(shows,t).show
      g.visible=show;if(q.shade)q.shade.visible=show
      if(!show)continue
      let y=value(tracks.y,t);const turn=value(tracks.turn,t)*deg
      const x=value(tracks.x,t),z=value(tracks.z,t),kind=state(poses,t).pose,seed=q.body?name.charCodeAt(0)*.37:0
      if(q.body){
        const v=posed(q.a,t+seed);y+=v[3];put(q.joints,v);q.body.userData.eyes?.blink(t+seed)
      }else if(q.beast){
        const u=q.beast.userData
        if(kind==='walk')u.animate(t*11);else if(kind==='sit'&&u.sit)u.sit();else if(kind==='sit'&&u.rest)u.rest(t);else u.animate(0)
        if(kind==='sit'&&u.tail)u.tail.rotation.y=.3*sin(t*2)
      }else if(q.flap)q.flap(t,kind==='fly')
      else if(q.o.prop==='snowfall')y=-((t*.55)%1)*.8
      else if(q.o.prop==='steam')y=.12*sin(t*1.8)
      else if(q.o.prop==='pigeon'&&kind==='walk')y+=.02*abs(sin(t*9))
      g.position.set(x,y,z);g.rotation.set(value(tracks.tilt,t)*deg,q.turn+turn,value(tracks.roll,t)*deg);g.scale.setScalar(value(tracks.size,t))
      if(q.shade){q.shade.position.set(x,.02,z);q.shade.rotation.y=turn;q.shade.material=shadow}
    }
    aim(s.cams,t,eye)
    lens.position.set(eye[0]+.02*sin(t*1.3),eye[1]+.015*sin(t*1.9),eye[2]);lens.lookAt(eye[3],eye[4],eye[5])
  }}
}

// ---- A player's tape: the same numbers through the same models, on ground made from the heights they went over.
const row=new Float32Array(wide),later=new Float32Array(wide),tint=new T.Color()
function land(root,o,snowy){
  // A net of 44 squares each way over the whole way and 34 m round it. Its height is that of the nearest samples.
  const pts=[];for(let k=0;k<o.n;k+=2)pts.push([o.f[k*wide]/100,o.f[k*wide+2]/100,o.f[k*wide+col.g]/100])
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),pad=34,x0=min(...xs)-pad,x1=max(...xs)+pad,z0=min(...zs)-pad,z1=max(...zs)+pad,n=44
  const near=(x,z)=>{let w=0,h=0,d=1e9;for(const [a,b,g] of pts){const r=(a-x)**2+(b-z)**2,k=1/(r*r+2);w+=k;h+=k*g;if(r<d)d=r}return [h/w,Math.sqrt(d)]}
  const at=[],paint=[],index=[]
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*j/n,[h,d]=near(x,z),spot=(i*7+j*13)%5/60
    at.push(x,h-.03,z);tint.set(snowy?0xe3ecf5:d<4.5?0x64676e:d<7?0xb9b6ae:0x7fa45c).multiplyScalar(snowy?.86+spot*2.2:.96+spot).toArray(paint,paint.length)
    if(i<n&&j<n){const p=j*(n+1)+i;index.push(p,p+n+1,p+1,p+1,p+n+1,p+n+2)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}));m.userData.own=true;root.add(m)
  // Houses or spruces along the way, clear of it.
  const back=group(root);let c=0
  for(let x=x0+5;x<x1;x+=11)for(let z=z0+5;z<z1&&c<70;z+=11){
    const [h,d]=near(x,z);if(d<11||d>30)continue
    const g=group(back,x,h,z);c++
    if(snowy)spruce(g,0,0,1.5+(c%4)*.35);else if(c%3)house(g,0,0,4.4,4.5+(c%3)*1.5,[0xe2b65c,0xcf8f7a,0x86a7b8,0xd9cfae][c%4],0x6d4a44);else tree(g,0,0,1.6)
  }
  if(c){const m=new T.Mesh(bakedGeometry([back]),painted);m.userData.tileGeometry=true;root.add(m)}
  back.removeFromParent()
  return near
}
function tape(o,root){
  const kind=kinds[o.kind]?o.kind:'trick',snowy=skiing(o.ride)
  const near=land(root,o,snowy),g=group(root),bank=group(g),car=o.ride&&group(bank),open=!o.ride||!enclosed(o.ride)
  g.rotation.order='YXZ'
  const hurt=o.kind==='crash'&&car&&enclosed(o.ride),whole=car&&group(car),bent=hurt&&group(car)
  if(car)vehicle(whole,o.ride,o.color??undefined)
  if(hurt)vehicle(bent,o.ride,o.color??undefined,2)
  const body=dress(bank,o.look||0,o.profile||{}),joints=body.userData.joints
  const dark=shade(root,o.ride&&!open?1.05:.4,o.ride&&!open?2.2:.4),when=o.hit/R.rate,secs=length(o)
  // What the deed was done to stands in from the game's own things: a barrier, the owner of the pockets, a patrol car.
  let other=null,victim=null
  sample(o,when,row);const hx=row[0],hz=row[2],ha=row[3]
  if(kind==='crash'){
    const k=max(0,o.hit-2)*wide;let dx=o.f[o.hit*wide]-o.f[k],dz=o.f[o.hit*wide+2]-o.f[k+2];const l=Math.hypot(dx,dz)
    if(l<20){dx=-sin(ha);dz=-cos(ha)}else{dx/=l;dz/=l}
    const r=o.ride&&!open?2.5:1.1,x=hx+dx*r,z=hz+dz*r;other=thing(root,'barrier');other.position.set(x,near(x,z)[0],z);other.rotation.y=Math.atan2(dx,dz)
  }else if(kind==='rob'){
    const x=hx-sin(ha)*1.05,z=hz-cos(ha)*1.05;victim=dress(root,1,folk.ott);victim.position.set(x,near(x,z)[0],z);victim.rotation.y=ha+PI
  }else if(kind==='chase'){other=group(root);patrolCar(other)}
  // The camera goes along ahead of them and to the side, from where the face is seen; on what is wide it stands further off.
  const run=kind==='chase',far=o.ride?(open?(run?8:6.2):11.5):run?6.5:4.8,aside=run?.24:.62,back=run?(open?1.3:2):0 // a chase is looked at along its length
  let cx=0,cy=0,cz=0,set=false,last=0
  // The patrol car drives where they drove, so far behind that both are in the picture; once shaken off it stands.
  const gapOf=u=>{sample(o,u,later);return Math.hypot(later[0]-row[0],later[2]-row[2])}
  function follow(t){
    const behind=open?7:9.5;let u=min(t,when),d=0;sample(o,u,row)
    while(u>0&&d<behind){const was=d;u=max(0,u-.1);d=gapOf(u);if(d>=behind)u+=.1*(d-behind)/max(.01,d-was)}
    other.visible=d>=behind-.01;sample(o,u,later);other.position.set(later[0],later[col.g],later[2]);other.rotation.set(0,later[3],0,'YXZ')
  }
  return {secs,sky:snowy?0xc9dcec:0xa9d8f2,said:[{t:0,text:kinds[kind].before},{t:max(.4,when-.1),text:kinds[kind].at},{t:when+1.3,text:kinds[kind].after}],at(t){
    if(kind==='chase')follow(t)
    sample(o,t,row)
    const on=row[col.on]>.5
    g.position.set(row[0],row[1],row[2]);g.rotation.set(row[col.rx],row[3],row[col.rz]);bank.rotation.z=row[col.bank]
    if(car){car.visible=on||open;whole.visible=!hurt||t<when;if(hurt)bent.visible=t>=when}
    body.visible=!on||open
    body.position.set(row[col.px],row[col.py],row[col.pz]);body.rotation.set(row[col.prx],row[col.pry],row[col.prz])
    put(joints,row.subarray(col.bx,col.bx+poseSize));body.userData.eyes?.blink(t)
    if(car&&!on)car.visible=false
    dark.position.set(row[0],row[col.g]+.03,row[2]);dark.rotation.y=row[3]
    if(victim){pose(t<when-.3?'phone':'handsup',t,numbers);put(victim.userData.joints,numbers)}
    const a=row[3]+aside,tx=row[0]-sin(a)*far,tz=row[2]-cos(a)*far,ty=max(row[1],near(tx,tz)[0])+(o.ride&&!open?2.7:1.9)+(run?.9:0)
    if(!set||t<last){cx=tx;cy=ty;cz=tz;set=true}else{const k=min(1,(t-last)*3.2);cx+=(tx-cx)*k;cy+=(ty-cy)*k;cz+=(tz-cz)*k}
    // Never left behind: at speed it keeps within reach.
    const dx=cx-row[0],dz=cz-row[2],d=Math.hypot(dx,dz);if(d>far*1.7){cx=row[0]+dx/d*far*1.7;cz=row[2]+dz/d*far*1.7}else if(d<far*.6&&d>.01){cx=row[0]+dx/d*far*.6;cz=row[2]+dz/d*far*.6}
    last=t;lens.position.set(cx,max(cy,near(cx,cz)[0]+1),cz);lens.lookAt(row[0]+sin(row[3])*back,row[1]+(o.ride&&!open?.9:1.05),row[2]+cos(row[3])*back)
  }}
}

// ---- The renderer.
export const ready=()=>!!renderer
// B2077: a television at home (plugins/home/tv-set.js) has the clips too. It takes the phone's renderer when there is one, else one
// on a canvas of its own, which goes when the phone opens the app.
let lent=false
export function borrow(){
  if(!renderer){lending??=open(document.createElement('canvas'),true).finally(()=>lending=null);return null}
  return canvas
}
// The same, once it is there (null: this browser cannot).
export async function borrowed(){return borrow()??(await lending,renderer&&canvas)}
let lending=null
export function giveBack(){if(lent&&renderer){clear();renderer.dispose();renderer.forceContextLoss?.();renderer=null;lent=false}else if(renderer)clear()}
// By the game's own renderer where that draws the city (own/start.js second), else by three.js's.
async function made(c){
  if(city?.second)return city.second(c)
  return new (await webgl()).WebGLRenderer({canvas:c,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false})
}
export async function open(c,lend=false){
  if(!lend){if(lending)await lending;if(lent)giveBack()}
  if(renderer)return true
  let r;try{r=await made(c)}catch(e){console.warn('vilks',e);return false}
  canvas=c;renderer=r;lent=lend
  renderer.debug.checkShaderErrors=false
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping
  scene=new T.Scene();scene.name='Vilks';scene.background=new T.Color(0xa9d8f2)
  lens=new T.PerspectiveCamera(46,9/16,.1,160)
  scene.add(new T.HemisphereLight(0xf2f7ff,0xa99a88,2.1))
  const sun=new T.DirectionalLight(0xfff3dd,2.5);sun.position.set(3,6,5);scene.add(sun)
  const rim=new T.DirectionalLight(0xbcd4ff,.9);rim.position.set(-4,3,-4);scene.add(rim)
  return true
}
export function size(w,h){if(renderer&&(canvas.width!==w||canvas.height!==h)){renderer.setSize(w,h,false);lens.aspect=w/h;lens.setViewOffset(w,h,w*.06,0,w,h)}} // a little to the left, clear of the buttons on the right
// c: {script} of the house or {tape}. Takes the place of the clip that stood there. Answers {secs, said}.
export function load(c){
  const from=performance.now();clear()
  const root=new T.Group();now={root}
  try{Object.assign(now,c.script?stage(script(c.script),root):tape(c.tape,root))}catch(e){dispose(root);now=null;throw e}
  root.traverse(o=>{if(o.userData.shell)shells.delete(o)}) // no shot in the city looks for these cars
  scene.add(root);now.at(0);own(root);scene.background.set(now.sky)
  stats.built=Math.round((performance.now()-from)*10)/10;stats.scenes++
  return {secs:now.secs,said:now.said}
}
// The shader programs of the clip, without holding up the page (the first clip only: the others wear the same).
export const compile=()=>renderer.compileAsync(scene,lens)
export function draw(t){
  if(!now)return
  now.at(t);renderer.next?.();renderer.render(scene,lens);renderer.flush?.() // (it is copied from at once)
  stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;stats.drawn++
}
export const facts=()=>({...stats,loaded:!!now,memory:renderer&&{...renderer.info.memory},programs:renderer?.info.programs.length||0,own:!!renderer?.isWebGPURenderer,views:views.size})
