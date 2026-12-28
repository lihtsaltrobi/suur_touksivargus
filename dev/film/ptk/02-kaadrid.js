// B1999: how the shots of chapter 2 are staged, by the name each has in 02.js.
import {T,box,cyl,orb,person,own,off,by,frame,hand,scooter,light,beam,tram,path,flurry,thing,sprite,y,mix,smooth,ease,clamp,wave} from '/__trailer/__V__-stage.js'
import {frameOf,line,CAB,saloon,outside,blanket,lock,bigHand,shelter,tunnel,memory} from '/__trailer/__V__-sets.js'

const {sin,cos,PI,min,max,floor}=Math
// ---- The stop at Suur Rannavärav, in falling snow: a shelter of the film's own beside the rails of chapter 1.
const rails=path([[825,-583],[867,-567],[910,-549],[925,-540],[939,-530]]),P=rails.at(88)
const O={...by(P,5.6,-11.5),a:P.a+PI/2},Of=()=>frameOf(O,y(O.x,O.z)) // the shelter's frame: -z is out to the rails
const stop=(cam,act,o={})=>({player:[900,-540],empty:[[path([[850,-560],[905,-543],[950,-520]]),26]],alone:true,weather:'snow',cam:(t,k)=>cam(t,Of(),k),act:(t,k)=>act(t,Of(),k),...o})
const old=s=>{tram('tramm',rails,s,{kind:'old',ref:'2',dest:'Kopli'});const q=rails.at(s-6);light(off(q,3.2,2.2,0),0xffdf9e,5,13)}
function ootab(t,f,{glow=.25,clock='23.50',...o}={}){
  shelter('ootekoda',[O.x,f.y,O.z],O.a,{clock})
  const q=f.spot(.15,.02,-.15);person('rasmus',t,{...q,a:f.a+.25,phone:true,...o})
  blanket('tekk',f.at(-.75,.02,-.35),f.a+.9,{glow})
  light(f.at(0,2.2,-.1),0xfff0cf,6,6,1.4);light(f.at(.8,2.1,-1.6),0xa9c2ff,3,7)
}
// ---- Inside the tram, on its way to Kopli. The frame's -z is the way it goes.
const F=CAB.floor,V=7,seatY=F+.05
const inside=(from,cam,act,{speed=V,seed=0,...o}={})=>{const way=()=>line('T2','Kopli'),s=t=>from+speed*t,f=t=>{const q=way().at(s(t));return frameOf(q,y(q.x,q.z))}
  const q0=()=>way().at(from)
  return {get player(){const q=q0();return [q.x+2,q.z+2]},alone:true,get empty(){const q=way().at(from+speed*3);return [[q.x,q.z,60]]},near:true,
    cam:(t,k)=>{const v=cam(t,row(f(t)),k),j=speed?.0035:0;return {...v,at:v.at.map((n,i)=>n+j*wave(t,7+i,i*2)),roll:(v.roll||0)+(speed?.0022*wave(t,2.3,1):0)}},
    act:(t,k)=>{const g=saloon(way(),s(t),t,{speed});outside(g,t+seed,speed);pole(g,!speed);act(t,row(g),k)},...o}}
// They sit in the first row, where only the doors are ahead; what is written with z under 4 is measured from there.
const ROW=-2.55,row=f=>{const at=(x,h,z)=>f.at(x,h,z>4?z:z+ROW);return {...f,at,spot:(x,h,z)=>{const q=at(x,h,z);return {x:q[0],y:q[1],z:q[2]}},cam:(a,b,fov=40)=>({at:at(...a),look:at(...b),fov})}}
// Where they sit: Rasmus by the window, Liis beside him on the aisle, the scooter under its blanket in front.
const R0=[-.95,seatY,1.08],L0=[-.46,seatY,1.02],POLE=[-.74,F+.9,.62]
// The rail in front of them, and the blind the driver pulls down when the tram stands.
const pole=(f,stands)=>{const g=thing('post',g=>{cyl(g,0xe0a526,-.03,.9,0,.018,.94,.018).rotation.z=PI/2;for(const x of [-.5,.44])cyl(g,0xe0a526,x,.45,0,.018,.9,.018);const b=box(g,0x3c5570,.74,1.35,CAB.front+.05-POLE[2]-ROW,.98,1.5,.02);b.name='ruloo'});g.position.set(...f.at(POLE[0],F,POLE[2]+ROW));g.rotation.y=f.a;g.getObjectByName('ruloo').visible=!!stands}
const tekk=(f,glow=0)=>blanket('tekk',f.at(.42,F,.05),f.a+.12,{glow})
const ras=(t,f,o={})=>person('rasmus',t,{...f.spot(...R0),a:f.a,pose:'seat',breath:0,...o})
const liis=(t,f,o={})=>person('liis',t,{...f.spot(...L0),a:f.a,pose:'seat',breath:0,...o})
const cuff=(f,shut=1)=>shut&&lock('lukk',f.at(POLE[0]+.02,POLE[1]+.01,POLE[2]+.03),.06,[.3,f.a+.2,1.25])
const pair=(t,f,r={},l={},{tied=true,glow=0}={})=>{tekk(f,glow);ras(t,f,{pose:tied?'tied':'seat',...r});liis(t,f,l);if(tied)cuff(f)}
const eye=(f,who)=>who==='r'?f.at(R0[0],F+1.12,R0[2]-.05):f.at(L0[0],F+1.1,L0[2]-.05)
// The three at the end of the line: the tram stands.
const S1=9600
// ---- The tunnel.
const N={x:905,z:-520,a:.3}
let tf=null
const under=(cam,act,o={})=>({player:[N.x,N.z],alone:true,cam:(t,k)=>cam(t,tf||=tunnel(N),k),act:(t,k)=>{tf=tunnel(N);tubes(tf);act(t,tf,k)},...o})
const tubes=f=>{light(f.at(0,2.4,0),0xfff0c8,3.4,9,1.3);light(f.at(0,2.4,-9.4),0xfff0c8,2.6,9,1.3)}
const RT=[-.55,0,1.15],LT=[.5,0,.75],KT=[.1,0,-.05] // Rasmus, Liis, the scooter: its lamp to the wall at the left
const T0=(f,x)=>f.spot(...x)
export const koos=(t,f,r={},l={},{lamp=.75,wall=null}={})=>{
  const k=T0(f,KT);scooter('0471',{x:k.x,z:k.z,a:f.a+PI/2-.12,n:'0471',lamp,snow:0,lift:f.y-y(k.x,k.z)})
  person('rasmus',t,{...T0(f,RT),to:'liis',pose:'still',breath:.6,talk:'talk',much:.7,...r});person('liis',t,{...T0(f,LT),to:'rasmus',pose:'still',breath:.6,talk:'talk',much:.7,...l})
  if(wall!=null){memory(f,-2.07,1.6,-.35,wall);light(f.at(-.9,1.5,-.2),0x7fe0d0,.5,4)}
}
const blend=(a,b,w)=>t=>{const p=own[a](t),q=own[b](t),k=w(t),o={};for(const n in {...p,...q})o[n]=mix(p[n]||0,q[n]||0,k);return o}
Object.assign(own,{
  lukustab:blend('seat','search',t=>.85*smooth((t-2)/.5)*(1-smooth((t-3.4)/.5))),
  otsib:blend('search','seat',t=>smooth((t-2.8)/.6)),
  avab:blend('seat','search',t=>.8*smooth((t-1.3)/.6)*(1-smooth((t-3)/.5))),
  write:t=>({aL:.95,aR:1.0,oL:-.1,oR:-.2,fL:.7,fR:.9+.05*sin(t*9),bx:-.08,hx:-.3}),
  bar:t=>({aR:1.38,oR:.02,fR:.12,bx:-.1,hx:-.25}), // a hand on the bar
  give:t=>({aR:1.05,oR:0,fR:.55,hx:-.12,bx:-.02}), // holds a hand out to be written on or looked at
  aisle:t=>({aL:.05,aR:.05,oL:.18,oR:.18,fL:.3,fR:.3,bx:.012*sin(t*1.4)}),
})

export const scenes={
  // ==== 1. The stop in the snow
  lumi:stop((t,f)=>hand(f.cam([-6.5+.25*t,1.7,-9.5+.2*t],[.4,1.35,0],34),t,.7),(t,f)=>ootab(t,f,{phone:false,pose:'cold'})),
  plakat:stop((t,f)=>hand(f.cam([.72,1.52,mix(-1.3,-1.12,smooth(t/3.4))],[1.0,1.45,.8],34),t,.6),(t,f)=>ootab(t,f,{...f.spot(.02,.02,.1),phone:false,pose:'cold',gaze:t<1.7?f.at(-3,1.4,-6):f.at(.1,1.1,-.6)})),
  pea1:stop((t,f)=>hand(f.cam([-.5,1.62,-2.15],[.2,1.5,0],30),t,.7),(t,f)=>ootab(t,f)),
  pea2:stop((t,f)=>hand(f.cam([1.35,1.6,-1.6],[.05,1.5,0],30),t,.6),(t,f)=>ootab(t,f,{gaze:t>2.2?f.at(-.75,1.0,-.35):null})),
  pea3:stop((t,f)=>hand(f.cam([-.35,1.58,-1.5],[.2,1.54,0],28),t,.6),(t,f)=>ootab(t,f,{mood:'smile',gaze:t>1.6?f.at(-.75,1.0,-.35):null})),
  kaart:stop((t,f)=>f.cam([.12,1.62,-.2],[.17,1.14,-.55],mix(26,22,smooth(t/4))),(t,f)=>{ootab(t,f,{...f.spot(.15,.02,.35),phone:false,breath:0});bigHand('peo',f.at(.17,1.14,-.52),f.a+PI*0+.25,{card:true,tilt:.32,roll:.05+.03*sin(t*1.3)});light(f.at(.5,1.7,-.7),0xfff0cf,.25,3)}),
  pea4:stop((t,f)=>hand(f.cam([.75,1.58,-1.35],[.1,1.55,0],26),t,.5),(t,f)=>{ootab(t,f,{mood:t>.4?'worry':null,gaze:t>2.4?f.at(6,1.8,-5):null});light(f.at(2.2,1.7,-2.2),0xffdf9e,7*smooth((t-2)/2.4),8)}),
  tuleb:stop((t,f)=>hand(f.cam([-3.6,1.65,1.6+.0*t],[1.6,1.55,-4.6],40),t,.7),(t,f)=>{ootab(t,f,{phone:t<2.2,gaze:f.at(4-2*t,1.9,-5.5),glow:.1});old(mix(40,85,1-(1-clamp((t+.8)/6.4))**2))}),
  // ==== 2. The empty tram
  salong:inside(9000,(t,f)=>f.cam([.08,F+1.66,-.6-.03*t],[-.28,F+1.0,2.6],50),(t,f)=>{tekk(f);ras(t,f,{gaze:f.at(-3,1.6,-4)});person('liis',t,{...f.spot(0,seatY,13.15),a:f.a,pose:'seat',breath:0,gaze:f.at(-4,1.6,11)})}),
  helve:inside(9050,(t,f)=>f.cam([.3,F+1.5,1.5],[-.02,F+1.25,-1.45],26),(t,f)=>{}),
  piiks:inside(9060,(t,f)=>f.cam([-.62,F+1.42,.35],[.12,F+1.05,-.4],34),(t,f)=>{const on=(t>.9&&t<1)||(t>1.06&&t<1.16)||(t>1.22&&t<1.6)?1:0;ras(t,f,{gaze:t>1.05?f.at(.1,1.4,-.4):null});tekk(f,on);if(on)light(f.at(.12,1.6,-.9),0xffd9a0,2,3)}),
  kuuleb:inside(9075,(t,f)=>hand(f.cam([.12,F+1.3,10.9],[0,F+1.05,13.15],34),t,.3),(t,f)=>{person('liis',t,{...f.spot(0,seatY,13.15),a:f.a,pose:'seat',breath:0,gaze:t<1.1?f.at(-4,1.5,11):f.at(.1,F+1.3,4.1),mood:t>1.1?'worry':null})}),
  istub:inside(9090,(t,f)=>f.cam([-.1,F+1.52,-.58],[-.36,F+1.02,2.4],42),(t,f)=>{
    const w=clamp(t/2.6),sit=smooth((t-2.5)/.9);tekk(f);ras(t,f,{gaze:t<1.8?f.at(-4,1.5,-2):f.at(-.2,F+1.5,2.4)})
    person('liis',t,{...f.spot(mix(.02,L0[0],sit),mix(F,seatY,sit),mix(3.99,1.05,smooth(w))),a:f.a,moving:t<2.55,pose:t<2.55?'stand':'seat',k:t<2.55?1:sit,breath:0,gaze:t>2.9?f.at(-5,1.6,-1):null})}),
  rebane:inside(9098,(t,f)=>hand(f.cam([-.2,F+1.32,-.6],[-.76,F+1.05,1.05],40),t,.3),(t,f)=>{const shut=t>3.1;pair(t,f,{pose:shut?'tied':'seat',gaze:t<1.5?'liis':t<3.3?f.at(-6,1.4,-.5):f.at(...POLE)},{gaze:t<1.7?f.at(-6,1.4,-.5):f.at(...POLE),pose:'lukustab'},{tied:false});cuff(f,shut)}),
  lukk1:inside(9138,(t,f)=>f.cam([-.35,F+1.3,.1],[-.76,F+.95,.7],32),(t,f)=>pair(t,f,{},{},{})),
  ise:inside(9172,(t,f)=>hand(f.cam([-.32,F+1.26,-.3],[-.98,F+1.12,1.05],30),t,.3),(t,f)=>pair(t,f,{gaze:t<.7?f.at(-.74,F+.98,-.1):'liis',talk:'',mood:'smile'},{gaze:'rasmus'})),
  kus:inside(9180,(t,f)=>hand(f.cam([-1.02,F+1.24,-.1],[-.5,F+1.12,1.02],30),t,.3),(t,f)=>pair(t,f,{gaze:'liis',talk:''},{gaze:'rasmus',talk:'',mood:'stern'})),
  loll:inside(9205,(t,f)=>hand(f.cam([-.98,F+1.2,.12],[-.5,F+1.13,1.02],27),t,.3),(t,f)=>pair(t,f,{gaze:'liis',talk:''},{gaze:'rasmus',talk:'',mood:'stern'})),
  esimene:inside(9235,(t,f)=>hand(f.cam([-.4,F+1.2,0],[-1.0,F+1.12,1.06],27),t,.3),(t,f)=>pair(t,f,{gaze:'liis',talk:'',mood:t<2.4?'smile':t<4.4?null:'shock'},{gaze:'rasmus'})),
  utlevad:inside(9285,(t,f)=>hand(f.cam([-.9,F+1.2,.2],[-.5,F+1.14,1.02],24),t,.3),(t,f)=>pair(t,f,{gaze:'liis'},{gaze:t<1.7?'rasmus':f.at(-1.4,1.25,-2.4),talk:'',mood:'sad'})),
  otsib:inside(9300,(t,f)=>hand(f.cam([-.1,F+1.4,-.5],[-.76,F+1.0,1.0],40),t,.4),(t,f)=>pair(t,f,{gaze:'liis',talk:'',mood:t>2.2?'smile':null},{gaze:t<3?f.at(-1,.8,.85):'rasmus',pose:'otsib',talk:''})),
  halb:inside(9330,(t,f)=>hand(f.cam([-.36,F+1.22,-.08],[-.98,F+1.12,1.05],28),t,.3),(t,f)=>pair(t,f,{gaze:'liis',talk:'',mood:'smile'},{gaze:'rasmus'})),
  kaes:inside(9350,(t,f)=>f.cam([-.4,F+1.26,.42],[-.45,F+.86,.08],mix(28,25,t/3)),(t,f)=>{tekk(f);bigHand('peo',f.at(-.45,F+.86,.1),f.a+.1,{card:true,sleeve:0xa63a32,tilt:.3,roll:.03*sin(t*2)});light(f.at(-.1,F+1.6,.5),0xfff0cf,.5,3)}),
  kellele:inside(9350,(t,f)=>hand(f.cam([-1.0,F+1.22,.06],[-.5,F+1.13,1.02],28),t,.3),(t,f)=>pair(t,f,{gaze:'liis',talk:''},{gaze:'rasmus',talk:'',mood:'stern'})),
  eiutle:inside(9405,(t,f)=>hand(f.cam([-.42,F+1.2,.05],[-1.0,F+1.12,1.06],27),t,.3),(t,f)=>pair(t,f,{gaze:t<1.9?'liis':f.at(-5,1.4,-1.5),talk:''},{gaze:'rasmus'})),
  vend:inside(9430,(t,f)=>hand(f.cam([-.5,F+1.18,mix(.02,.18,smooth(t/9))],[-1.0,F+1.12,1.06],26),t,.3),(t,f)=>pair(t,f,{gaze:t<7.4?f.at(-5,1.3,-1.8):f.at(-1.0,F+.75,-1.7),talk:'',mood:'sad'},{gaze:'rasmus'})),
  avab:inside(9500,(t,f)=>hand(f.cam([-.3,F+1.34,-.5],[-.74,F+1.05,1.0],37),t,.3),(t,f)=>{const open=t>2.7;pair(t,f,{gaze:t<2.9?f.at(-5,1.3,-1.8):f.at(...POLE),mood:'sad',pose:open?'seat':'tied'},{gaze:t<1.3?'rasmus':f.at(...POLE),pose:'avab',mood:'sad'},{tied:false});cuff(f,!open)}),
}
// The end of the line. Helve stands in the aisle before them.
const HV=[-.05,F,-.12]
const lopus=(cam,act)=>inside(S1,cam,(t,f)=>{act(t,f)},{speed:0})
const kolm=(t,f,h={},r={},l={},glow=0)=>{blanket('tekk',f.at(.8,F,-.1),f.a+.1,{glow});ras(t,f,{gaze:'helve',...r});liis(t,f,{gaze:'helve',...l});person('helve',t,{...f.spot(...HV),a:f.a+PI+.35,pose:'aisle',breath:0,gaze:'rasmus',talk:'talk',much:.55,...h})}
Object.assign(scenes,{
  seisab:{get player(){const q=line('T2','Kopli').at((S1+45));return [q.x+3,q.z+3]},alone:true,get empty(){const q=line('T2','Kopli').at((S1+45));return [[q.x,q.z,45]]},weather:'snow',
    cam:t=>{const q=line('T2','Kopli').at((S1+45));return hand({at:off(q,5.2,1.7,-13+.15*t),look:off(q,.6,1.9,-1),fov:38},t,.6)},
    act:t=>{const w=line('T2','Kopli'),q=w.at((S1+45));tram('tramm',w,(S1+45),{kind:'old',ref:'2',dest:'Kopli'});light(off(q,3.4,2.6,-4),0xffdf9e,5,11);flurry(t,{at:off(q,7.5,1.7,-15),look:off(q,.6,1.9,-3)},260)}},
  tunnete:lopus((t,f)=>hand(f.cam([.5,F+1.62,2.7],[-.2,F+1.28,-.6],42),t,.4),(t,f)=>kolm(t,f,{...f.spot(HV[0],F,mix(-.4,HV[2],smooth(t/1.5))),moving:t<1.4,gaze:t<2.9?'liis':'rasmus'})),
  eitunne:lopus((t,f)=>hand(f.cam([.42,F+1.36,-.3],[-.74,F+1.08,1.05],42),t,.3),(t,f)=>kolm(t,f,{},{gaze:t<1.7?'helve':'liis',talk:''},{gaze:t<2?'helve':f.at(-5,1.4,0),talk:''})),
  reisija:lopus((t,f)=>hand(f.cam([-.7,F+1.34,1.35],[-.02,F+1.42,-.3],36),t,.4),(t,f)=>{kolm(t,f,{gaze:t<2?'liis':t<4.6?f.at(2,1.6,2):'liis',mood:'smile'})}),
  oelnud:lopus((t,f)=>hand(f.cam([-.28,F+1.26,.08],[-.95,F+1.13,1.05],32),t,.3),(t,f)=>kolm(t,f,{},{talk:''})),
  kysinud:lopus((t,f)=>hand(f.cam([-.6,F+1.3,1.0],[-.02,F+1.49,-.2],34),t,.3),(t,f)=>kolm(t,f,{gaze:t<1.8?'rasmus':'liis'})),
  lilled:lopus((t,f)=>hand(f.cam([-.58,F+1.3,.95],[-.02,F+1.49,-.2],32),t,.3),(t,f)=>kolm(t,f,{mood:'smile'})),
  mislilled:lopus((t,f)=>hand(f.cam([-.28,F+1.24,-.2],[-1.0,F+1.12,1.06],27),t,.3),(t,f)=>kolm(t,f,{},{talk:''})),
  nelgid:lopus((t,f)=>hand(f.cam([-.52,F+1.32,.9],[-.02,F+1.5,-.2],31),t,.3),(t,f)=>kolm(t,f,{talk:'',mood:t>2.6?'sad':'smile',gaze:t>1.4&&t<4?f.at(-3,1.2,-.4):'rasmus'})),
  teaeisaa:lopus((t,f)=>hand(f.cam([-.4,F+1.2,mix(.0,.14,smooth(t/4))],[-1.0,F+1.12,1.06],25),t,.3),(t,f)=>kolm(t,f,{},{talk:'',mood:t>.7?'worry':null,gaze:t<1.3?'helve':t<3?f.at(-1.6,.7,.2):'helve'})),
  kella:lopus((t,f)=>hand(f.cam([.3,F+1.6,2.5],[-.25,F+1.25,-.5],38),t,.4),(t,f)=>kolm(t,f,{talk:'shrug'},{talk:'talk'},{gaze:t>3?'helve':'rasmus'})),
  harjumus:lopus((t,f)=>hand(f.cam([-.5,F+1.34,mix(.95,.78,smooth(t/8))],[-.02,F+1.51,-.2],31),t,.3),(t,f)=>kolm(t,f,{talk:'',mood:t>2.6?'sad':null,gaze:t<2.4?f.at(-3,1.6,-2):'rasmus'})),
  teavad:lopus((t,f)=>hand(f.cam([.42,F+1.36,-.3],[-.74,F+1.1,1.05],40),t,.3),(t,f)=>kolm(t,f,{},{gaze:t<1.8?'helve':f.at(-.9,.7,.2),mood:'sad'},{gaze:t<1.1?'helve':'rasmus',mood:'worry'})),
  aken:lopus((t,f)=>f.cam([-.78,F+1.42,.9],[2.6,F+.95,-.9],38),(t,f)=>{const u=t-1.1,on=(t>2.7&&t<2.82)||(t>2.9&&t<3.02)?1:0;blanket('tekk',f.at(.8,F,-.1),f.a+.1,{glow:on})
    const p=f.spot(3.4,0,mix(6.5,-9,clamp(u/3.6)));scooter('pime',{x:p.x,z:p.z,a:f.a,n:'0639',lamp:0,snow:.6,rear:0});light(f.at(3.2,2.8,-1),0x9db8ff,7,7)}),
  // ==== 3. The tunnel
  tunnel:under((t,f)=>hand(f.cam([.9,1.5,9.2-.25*t],[-.25,1.0,-2],38),t,.6),(t,f)=>koos(t,f,{gaze:T0(f,KT)&&f.at(.1,.6,0)},{pose:'stoop',a:f.a+.6,to:null,gaze:f.at(.1,.4,0)},{lamp:.6})),
  maletavad:under((t,f)=>hand(f.cam([-1.55,1.15,-.9],[.15,1.12,.8],36),t,.5),(t,f)=>koos(t,f,{gaze:t<4.4?'liis':f.at(-2,1.45,-.3)},{pose:'stand',gaze:t<1.6?f.at(.1,.5,0):t<4.2?'rasmus':f.at(-2,1.45,-.3)},{lamp:.2,wall:max(0,t-4)*.4})),
  kaur:under((t,f)=>f.cam([.5,1.86,mix(.1,-.05,t/7)],[-2.07,1.52,-.35],mix(40,35,smooth(t/7))),(t,f)=>koos(t,f,{...T0(f,[-.9,0,1.5])},{...T0(f,[1.3,0,1.3])},{wall:t+1.6})),
  kokku:under((t,f)=>f.cam([-.3,1.62,-.3],[-2.07,1.6,-.45],mix(44,34,smooth(t/5))),(t,f)=>koos(t,f,{...T0(f,[-.9,0,1.9])},{...T0(f,[1.3,0,1.3])},{wall:t+6.6})),
  miks:under((t,f)=>hand(f.cam([-1.75,1.5,-.35],[-.5,1.52,1.12],29),t,.4),(t,f)=>koos(t,f,{to:[...f.at(-2,0,-.3)].filter((_,i)=>i!==1),gaze:t<2.4?f.at(-2,1.45,-.4):'liis',mood:'worry',talk:''},{},{wall:12+t})),
  minuomad:under((t,f)=>hand(f.cam([-.75,1.6,1.75],[.5,1.45,.7],33),t,.5),(t,f)=>koos(t,f,{},{gaze:t<3?f.at(-2,1.45,-.4):'rasmus',talk:'talk'},{wall:13+t})),
  kass:under((t,f)=>hand(f.cam([-.5,1.52,.22],[.5,1.46,.76],36),t,.4),(t,f)=>koos(t,f,{},{gaze:t<4?'rasmus':f.at(-1.4,1.05,-1.0),mood:t>2.6?'smile':null,much:.5},{wall:16+t})),
  juhtus:under((t,f)=>hand(f.cam([1.35,1.55,-.95],[-.2,1.35,1.0],38),t,.5),(t,f)=>koos(t,f,{gaze:'liis',mood:'worry'},{gaze:t<2.4?'rasmus':f.at(-2,1.4,-.4),mood:t>2?'stern':null},{wall:20+t})),
  haal:under((t,f)=>hand(f.cam([-.5,1.52,mix(-.6,-.42,smooth(t/10))],[.5,1.5,.75],28),t,.4),(t,f)=>koos(t,f,{},{to:[...f.at(-2,0,-.4)].filter((_,i)=>i!==1),gaze:f.at(-2,1.45,-.5),talk:'',mood:'worry'},{wall:24+t})),
  oelnud2:under((t,f)=>hand(f.cam([-.95,1.55,1.95],[.5,1.48,.72],29),t,.4),(t,f)=>koos(t,f,{gaze:'liis',mood:'worry'},{gaze:t<.8?f.at(-2,1.45,-.4):'rasmus',talk:'',mood:'worry'},{wall:30+t})),
  sinna:under((t,f)=>hand(f.cam([-1.35,1.52,-.6],[-.5,1.5,1.15],28),t,.4),(t,f)=>koos(t,f,{gaze:t<.9?'liis':f.at(-.3,.95,-.1),talk:'',mood:t>2.4?'shock':'worry'},{},{lamp:.4})),
  kasi:under((t,f)=>f.cam([1.0,1.5,-.75],[-.3,1.24,.36],37),(t,f)=>{const off_=smooth((t-.7)/.5)*(1-smooth((t-3)/.9));koos(t,f,{...T0(f,[-.55,0,.78]),to:null,a:f.a+.15,pose:'bar',k:1-.8*off_,gaze:f.at(-.3,1.0,-.2),mood:'sad',talk:''},{...T0(f,[1.3,0,1.6]),gaze:'rasmus'},{lamp:.4})}),
  kustutas:under((t,f)=>hand(f.cam([.95,1.5,-1.35],[-.35,1.3,.9],36),t,.5),(t,f)=>koos(t,f,{...T0(f,[-.55,0,.78]),to:null,a:f.a+.15,pose:'bar',talk:'',mood:'worry',gaze:t<1.8?f.at(-.2,1.0,0):'liis'},{gaze:'rasmus'},{lamp:.5})),
  mikrofon:under((t,f)=>hand(f.cam([-.12,1.62,mix(-.62,-.3,smooth(t/12))],[.46,1.5,.75],35),t,.5),(t,f)=>koos(t,f,{},{gaze:t<2?f.at(.1,1.0,0):t<8?'rasmus':f.at(-.6,1.1,-.6),talk:t<1.6?'point':'talk',much:.6},{lamp:.5})),
  aru:under((t,f)=>hand(f.cam([1.25,1.3,-1.5],[-.05,1.18,.6],39),t,.5),(t,f)=>{const on=t>4&&t<4.1||t>4.16&&t<4.26||t>4.32&&t<4.7;koos(t,f,{...T0(f,[-.6,0,.95]),gaze:t<1.6?'liis':t<4.1?'liis':f.at(.1,1.1,-.1),talk:''},{gaze:t<4.2?'rasmus':f.at(.1,1.1,-.1),talk:'shrug',much:.6},{lamp:on?1:.35})}),
  politsei:under((t,f)=>hand(f.cam([.95,1.6,-.25],[-.5,1.48,1.1],33),t,.5),(t,f)=>koos(t,f,{gaze:'liis',mood:'worry'},{gaze:'rasmus'},{lamp:.4})),
  varas:under((t,f)=>hand(f.cam([-.8,1.6,1.9],[.5,1.48,.75],31),t,.5),(t,f)=>koos(t,f,{gaze:'liis'},{gaze:'rasmus',mood:'stern'},{lamp:.4})),
  paasta:under((t,f)=>hand(f.cam([-.42,1.54,.2],[.5,1.49,.76],35),t,.4),(t,f)=>koos(t,f,{},{gaze:t<1.8?'rasmus':f.at(1.6,1.3,-1),much:.6,mood:t<2?'stern':'sad'},{lamp:.4})),
  usutaks:under((t,f)=>hand(f.cam([mix(-.42,-.32,smooth(t/6)),1.53,.42],[.5,1.5,.77],34),t,.3),(t,f)=>koos(t,f,{},{gaze:t<.7?f.at(1.6,1.3,-1):'rasmus',talk:'',mood:'sad'},{lamp:.4})),
  usun:under((t,f)=>hand(f.cam([.32,1.54,.5],[-.55,1.5,1.13],34),t,.3),(t,f)=>koos(t,f,{gaze:'liis',talk:'',mood:'worry'},{gaze:'rasmus'},{lamp:.4})),
  miksusud:under((t,f)=>hand(f.cam([-.34,1.53,.42],[.5,1.5,.77],33),t,.3),(t,f)=>koos(t,f,{},{gaze:'rasmus',talk:'',mood:'worry'},{lamp:.4})),
  andeks:under((t,f)=>hand(f.cam([.29,1.53,.52],[-.55,1.51,1.13],33),t,.3),(t,f)=>koos(t,f,{gaze:'liis',talk:'',mood:t>.8?'smile':null},{gaze:'rasmus'},{lamp:.4})),
  liisnagu:under((t,f)=>hand(f.cam([mix(-.36,-.27,smooth(t/4)),1.53,.44],[.5,1.5,.77],33),t,.3),(t,f)=>koos(t,f,{},{gaze:t<1.5?'rasmus':f.at(-1.9,1.15,-.7),talk:'',mood:t<.5?'worry':t<2.4?'shock':'sad'},{lamp:.4})),
  homme:under((t,f)=>hand(f.cam([-1.55,1.5,-.75],[-.12,1.28,.98],36),t,.5),(t,f)=>koos(t,f,{gaze:t<3?'liis':f.at(0,1.1,.9),pose:'give',k:smooth((t-2.6)/.6)},{...T0(f,[mix(.5,.28,smooth((t-1.8)/.8)),0,.85]),gaze:t<2.6?'rasmus':f.at(0,1.1,.9),pose:'write',k:smooth((t-2.6)/.6),talk:''},{lamp:.4})),
  // ==== 4. The evening after
  kell:stop((t,f)=>hand(f.cam([-.35,1.72,-2.5],[-.95,2.12,-.6],mix(30,27,t/3)),t,.5),(t,f)=>teine(t,f)),
  hilines:stop((t,f)=>hand(f.cam([-2.6,1.35,-2.9],[.1,1.05,.1],35),t,.6),(t,f)=>{const w=smooth(t/1.9);teine(t,f,{...f.spot(mix(3.2,.75,w),.02,mix(-1.6,-.95,w)),moving:t<1.75,gaze:'liis'},{gaze:t<1?f.at(-4,1,-6):'rasmus'})}),
  nelikyks:stop((t,f)=>hand(f.cam([-.55,1.32,.25],[.7,1.55,-.95],30),t,.5),(t,f)=>teine(t,f,{pose:'give',k:smooth(t/.6),talk:'',gaze:t<1.4?f.at(.4,1.2,-.6):'liis'})),
  kiri:stop((t,f)=>f.cam([.28,1.5,-.24],[.3,1.06,-.54],mix(28,24,smooth(t/4))),(t,f)=>{shelter('ootekoda',[O.x,f.y,O.z],O.a,{clock:'22.41'});bigHand('peo',f.at(.3,1.06,-.52),f.a+.3,{text:'22.41',tilt:.35,roll:.03*sin(t*1.7)});light(f.at(.1,1.9,-.9),0xfff0cf,2.2,4);light(f.at(0,2.2,-.1),0xfff0cf,6,6,1.4)}),
  vabandust:stop((t,f)=>hand(f.cam([-.05,1.4,-1.15],[-.2,1.13,.5],33),t,.5),(t,f)=>teine(t,f,{pose:'give',k:1-smooth((t-1.6)/.6)},{gaze:t<1.8?f.at(.4,1.1,-.5):t<3.6?'rasmus':f.at(-1,.6,-1.5),mood:'sad',talk:''})),
  aru2:stop((t,f)=>hand(f.cam([-.9,1.45,-2.6],[.25,1.25,-.3],36),t,.5),(t,f)=>teine(t,f,{talk:''},{gaze:'rasmus',talk:'shrug',much:.5})),
  motleb:stop((t,f)=>hand(f.cam([-.35,1.5,mix(-.2,-.3,t/4)],[.75,1.5,-.95],30),t,.4),(t,f)=>teine(t,f,{pose:'give',talk:'',gaze:t<2.6?f.at(-.35,1.05,-.1):f.at(-4,1.5,-7),mood:'worry'})),
  udu:stop((t,f)=>hand({at:off(P,8.3,1.75,-17.2+.12*t),look:off(P,3.2,1.75,0),fov:38},t,.5),(t,f)=>{teine(t,f,{a:f.a+.9,to:null,gaze:off(P,0,1.8,30),talk:''},{...f.spot(-.2,.02,-1.0),a:f.a+.9,to:null,pose:'still',gaze:off(P,0,1.8,30),talk:''});vool(t)}),
})
// Liis on the bench, snow on her shoulders; Rasmus before her.
function teine(t,f,r={},l={}){
  shelter('ootekoda',[O.x,f.y,O.z],O.a,{clock:'22.41'})
  person('liis',t,{...f.spot(-.2,.02,.52),y:f.y+.05,a:f.a,pose:'seat',gaze:'rasmus',...l});person('rasmus',t,{...f.spot(.75,.02,-.95),to:'liis',pose:'still',gaze:'liis',...r})
  const k=f.spot(2.3,0,-.9);scooter('0471',{x:k.x,z:k.z,a:f.a+.7,n:'0471',lamp:.5,snow:.4})
  light(f.at(0,2.2,-.1),0xfff0cf,6,6,1.4);light(f.at(1.2,2.0,-1.9),0xa9c2ff,3,7)
}
// Fog comes up the rails and takes the lamps one by one; in it, low and dark, something moves.
function vool(t){
  const g=thing('udu',g=>{for(let i=0;i<220;i++){const m=sprite(g,0x5d5550);m.userData.i=i;m.renderOrder=60}}),front=mix(58,-4,smooth(t/7.4))
  for(const m of g.children){const i=m.userData.i,r=k=>{const v=sin(i*k)*4375.5;return v-floor(v)},d=front+r(12.9)*60,s=(r(78.2)-.5)*70+1.4*sin(t*.4+i),p=off(P,s,.8+9*r(37.7)**1.3,d);m.position.set(...p);m.scale.set(17,10,1);m.material.opacity=.85*smooth((d-front+3)/14)}
  thicken(g.parent,smooth(t/7.4))
  ;[[6.2,0],[4.7,1.4],[7.7,2.2],[5.5,3.8],[8.8,4.8],[3.6,5.6]].forEach(([s,b],i)=>{const d=front+5+b-1.7*max(0,t-4.4),q=off(P,s,0,d);if(t>3.4)scooter('pime'+i,{x:q[0],z:q[2],a:P.a+PI,n:'0'+(521+i*17),snow:.5,lamp:0,rear:0})})
}
// The game's own haze comes near for as long as the shot is filmed (the game sets it anew for every picture).
function thicken(scene,k){
  const was=scene.userData.before??=scene.onBeforeRender
  scene.onBeforeRender=function(...a){was.apply(this,a);const g=scene.getObjectByName('udu');if(g?.visible&&scene.fog){scene.fog.near=mix(scene.fog.near,3,k);scene.fog.far=mix(scene.fog.far,44,k)}}
}
