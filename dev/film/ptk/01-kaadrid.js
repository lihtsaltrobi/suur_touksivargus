// B1999: how the shots of chapter 1 are staged: the camera, the people and the light of each, by the name it has in 01.js.
import {T,box,cyl,orb,person,walk,ride,spot,off,by,frame,hand,scooter,light,beam,tram,path,ice,flurry,thing,sprite,y,mix,smooth,ease,clamp,between,wave} from '/__trailer/__V__-stage.js'
import {world,datum} from '/linnahall-rules.js'

const {sin,cos,PI,min,max,floor}=Math
// ---- Soo street, eastwards; back: the way Rasmus comes, westwards.
const line=[[224,-839],[256,-824],[304,-801],[320,-793],[344,-781],[376,-767],[407,-752],[442,-736],[469,-723],[520,-698],[551,-685]],soo=path(line),back=path([...line].reverse()),b=s=>back.length-s
const S=soo.at(185),west=S.a+PI,row=[1.6,.7,-.2,-1.1,-2,-2.9]
const street=(cam,act,o={})=>({player:[380,-760],empty:[[soo,9]],alone:true,cam,act,...o})
const home={right:5.35,ahead:6.4} // where 0471 stands, in front of Linda's door
const wrong=(t,o={})=>scooter('0471',{...by(S,home.right,home.ahead),a:west+.12,n:'0471',snow:.7,...o})
function rida(t,{clean=0,lamp=0,back:alone=true}={}){
  row.forEach((a,i)=>scooter('rida'+i,{...by(S,5.15+.05*sin(i*7),a),a:S.a+PI/2+.35+.05*sin(i*5),n:'0'+(388+i*7),snow:1}))
  if(alone)scooter('0417',{...by(S,5.15,2.55),a:S.a+PI/2+.35,n:'0417',snow:1-clean*.5})
  wrong(t,{lamp})
}
const pool=(right,ahead,power=9,color=0xffc27a,h=3.4)=>light(off(S,right,h,ahead),color,power,13,1.5) // a window's or a lamp's glow on them
const glow=(p,k=1)=>k&&beam(off(S,home.right,1.3,home.ahead-.7),p,0xfff0cc,6*k,9,.5)

// ---- The bay: the ice lies on the sea.
const I=-14.4,B={x:1250,z:-1340,a:0},out=(q)=>[q[0],q[1]+I,q[2]]
const bay=(cam,act,o={})=>({player:[1330,-1240],cam,act,...o})
// ---- Linnahall's quay (B2001): Tauri on the top of the steps down to the ice, facing out over the basin, the hall behind.
const [QX,QZ]=world(-43.9,361.5),T0={x:QX,z:QZ,y:3.15-datum,a:.66} // a: 0 is north, PI/2 west
const at=(x,h,z)=>{const c=cos(T0.a),s=sin(T0.a);return [T0.x+x*c+z*s,T0.y+h,T0.z-x*s+z*c]} // x to the right, z behind Tauri
const kai=(cam,act)=>({player:[QX+9,QZ+9],empty:[[QX,QZ,60]],alone:true,cam,act})
const tauri=(t,{lit=1,...o}={})=>{ice(QX,QZ-300,{size:1400,level:I});person('tauri',t,{...T0,phone:true,talk:'',mood:'stern',...o});light(at(2.2,2.24,-1.6),0x9db8ff,7*lit,11);light(at(-2.6,1.84,1.8),0xffb877,5*lit,9)}

// ---- The tram's stop at Suur Rannavärav.
const rails=path([[825,-583],[867,-567],[910,-549],[925,-540],[939,-530]]),P=rails.at(88)
const stop=(cam,act,o={})=>({player:[900,-540],empty:[[path([[850,-560],[905,-543],[950,-520]]),26]],alone:true,cam,act,...o})
const R0=by(P,9.42,-3.28),K0=by(P,9.05,-2.5)
const varjus=(t,o={},lamp=0)=>{person('rasmus',t,{...R0,to:[P.x,P.z],pose:'still',...o});scooter('0471',{...K0,a:P.a+PI/2-.5,n:'0471',snow:.3,lamp})}
const old=s=>{tram('tramm',rails,s,{kind:'old',ref:'2',dest:'Kopli'});const q=rails.at(s-6);light(off(q,3.2,2.2,0),0xffdf9e,5,13)}
const arrive=t=>mix(28,92,1-(1-clamp(t/8))**2)

// ---- Under the street lamp, the second call.
const L=soo.at(330),lamp=(k=1)=>light(off(L,0,4.6,.4),0xffc98a,15*k,15,1.35)
const latern=(t,o={},on=1)=>{person('rasmus',t,{...by(L,0,0),a:L.a+PI,phone:true,...o});scooter('0471',{...by(L,-.95,.35),a:L.a+PI-.3,n:'0471',snow:.2,lamp:on});lamp()}
const under=(cam,act,o={})=>({player:[L.x,L.z],empty:[[soo,9]],alone:true,cam,act,...o})
// ---- The yard and the row somewhere else.
const H={x:365,z:-733,a:.35},yard=(cam,act,o={})=>({player:[365,-733],empty:[[365,-733,30]],alone:true,cam,act,...o})
const hoov=(t,o={},open=1)=>{person('rasmus',t,{...by(H,0,0),a:H.a,pose:'work',talk:'',...o});scooter('0471',{...by(H,.05,.95),a:H.a+PI/2-.1,n:'0471',lamp:.7,snow:0});beam(off(H,-.6,.7,1.5),off(H,0,.9,-.1),0xfff0cc,9,7,.7);light(off(H,.5,1.1,.55),0xfff0cc,2.2,4)
  const g=thing('kaas',g=>{box(g,0x15181d,0,0,0,.2,.02,.46);const c=box(g,0x0b0d10,0,.018,-.05,.055,.012,.075);c.name='kaart';box(g,0xd8b24a,0,.026,-.075,.04,.004,.012);cyl(g,0x2bd17a,.06,.02,.14,.012,.02,.012)});const q=by(H,.08,.95);g.position.set(q.x,y(q.x,q.z)+.272,q.z);g.rotation.y=H.a+PI/2;g.visible=open>0;return g}
const M=soo.at(405),lampsOn=[1.4,2.3,3,3.5,3.9,4.2,4.5]
const teine=(t,o={})=>[...Array(14)].forEach((_,i)=>{const k=[3,8,0,11,5,1,9,6,12,2,10,4,7,13].indexOf(i),from=k<7?lampsOn[k]:4.5+.2*(k-6)*.6;scooter('teine'+i,{...by(M,4.9,-6+i*.95),a:M.a+PI/2+.1,snow:1,n:'0'+(503+i*11),lamp:o.dark?0:clamp((t-from)/.05)*(t<from+.18&&t>from+.09?.35:1)})})

export const scenes={
  // ==== 0. The bay
  jaa1:bay(t=>hand({at:out([B.x+30,1.15+.05*t,B.z-190-1.1*t]),look:out([B.x+70,4.5,B.z+300]),fov:34},t,.6),t=>{ice(B.x,B.z-300,{size:1400,level:I});flurry(t*2.4,{at:out([B.x+30,.4,B.z-190-1.1*t]),look:out([B.x+70,1,B.z+300])},1100,{size:.03,wide:22})}),
  jaa2:bay(t=>hand({at:out([B.x+31.9,.8,B.z-200.4]),look:out([B.x+33.5,1.2,B.z-196]),fov:mix(34,30,t/8)},t,.4),t=>{
    ice(B.x,B.z-300,{size:1400,level:I});const calm=1-smooth((t-4)/1.2),g=thing('vai',g=>{cyl(g,0x3a2c22,0,.75,0,.085,1.9,.075);orb(g,0xeef3fa,0,1.7,0,.13,.08,.13);cyl(g,0x9b8763,0,1.38,0,.1,.09,.1);for(let i=0;i<9;i++){const p=new T.Group();p.name='lüli';cyl(p,0x9b8763,0,-.055,0,.028,.13,.028);g.add(p)}orb(g,0xe6edf6,0,.02,0,.7,.13,.6)})
    g.position.set(B.x+33,I,B.z-196);g.rotation.z=.07;let x=.1,h=1.38,z=.02;g.children.filter(p=>p.name==='lüli').forEach((p,i)=>{const a=calm*(.75+.35*wave(t,3.1,i*.35))+(1-calm)*.03*sin(t*1.9);p.position.set(x,h,z);p.rotation.z=a;x+=sin(a)*.115;h-=cos(a)*.115})
    light(out([B.x+31,2.4,B.z-199]),0xa9c2ff,5,10);if(calm>.02)flurry(t*2.4,{at:out([B.x+31.5,.4,B.z-203]),look:out([B.x+33,1,B.z-190])},floor(1100*calm),{size:.03,wide:14})}),
  nimi:bay(t=>({at:out([B.x+30,1.5+9*smooth(t/6),B.z-190]),look:out([B.x+70,mix(4,30,smooth(t/6)),B.z+300]),fov:40}),()=>ice(B.x,B.z-300,{size:1400,level:I})),
  linn:{player:[420,-720],cam:t=>({at:[262-2*t,46-1.4*t,-930+3*t],look:[470,2,-610],fov:36}),act(){}},
  // ==== 1. Soo street
  soo:street(t=>hand(frame(soo.at(211),[-1.7,1.05,0],[-.3,2.3,20],40),t,.7),t=>{walk('rasmus',t,back,b(227-1.25*t),{phone:true,side:.5});light(off(soo.at(226-1.25*t),1.2,3,-1),0xffc27a,9,11)}),
  kaib1:street(t=>{const q=soo.at(231-1.25*t);return hand(frame(q,[.55,1.6,-2.5],[-.12,1.5,0],30),t,1.4)},t=>{walk('rasmus',t,back,b(231-1.25*t),{phone:true});const q=soo.at(231-1.25*t);light(off(q,1.6,2.3,-1.6),0xffc27a,5,8)}),
  kaib2:street(t=>{const q=soo.at(224-1.25*t);return hand(frame(q,[-1.5,1.55,-1.5],[.1,1.52,0],30),t,1.4)},t=>{walk('rasmus',t,back,b(224-1.25*t),{phone:true});const q=soo.at(224-1.25*t);light(off(q,-1.8,2.3,-1.6),0xffc27a,5,8)}),
  kaib3:street(t=>{const q=soo.at(218-1.2*t);return hand(frame(q,[1.05,1.66,1.5],[-.6,1.45,-2.2],42),t,1.4)},t=>{walk('rasmus',t,back,b(218-1.2*t),{phone:true});const q=soo.at(218-1.2*t);light(off(q,1.6,2.4,-1),0xffc27a,4,8)}),
  peatub:street(t=>hand(frame(soo.at(203),[.35,1.52,mix(-2.7,-2.15,smooth(t/11))],[0,1.55,.2],28),t,.9),t=>{const s=203.6-.62*min(1,t/1)**.6;person('rasmus',t,{...by(soo.at(s),0,0),a:west,phone:true,moving:t<.9,pose:'stand',gaze:t<3.2?null:t<7?off(soo.at(203),-3,.9,-4):off(soo.at(203),2.4,1.3,-6),mood:t>2.6&&t<7.2?'stern':null});light(off(soo.at(203),1.7,2.3,-1.5),0xffc27a,5,8)}),
  meri1:kai(t=>hand({at:at(5.2-.12*t,1.0,3.2),look:at(-1.5,1.25,-5),fov:38},t,.5),t=>tauri(t,{lit:.22})),
  meri2:kai(t=>hand({at:at(mix(-1.25,-.95,t/8),1.62,-1.9),look:at(.15,1.5,.1),fov:30},t,.6),t=>tauri(t)),
  meri3:kai(t=>hand({at:at(.75,1.6,-1.5),look:at(-.02,1.56,0),fov:27},t,.5),t=>tauri(t,{gaze:at(.5,1.45,-6)})),
  meri4:kai(t=>hand({at:at(-1.7,1.75,2.1),look:at(1.1,1.35,-3.2),fov:36},t,.5),t=>tauri(t,{lit:.3,phone:t<4,gaze:at(2,1.2,-9)})),
  meri5:kai(t=>hand({at:at(-1,1.6,-1.45),look:at(.03,1.55,0),fov:27},t,.4),t=>tauri(t)),
  meri6:kai(t=>hand({at:at(.62,1.62,mix(-1.75,-1.35,t/6)),look:at(-.02,1.57,0),fov:26},t,.4),t=>tauri(t,{gaze:t>4.6?at(1.4,.4,-3):null})),
  vaikus:kai(t=>({at:at(.12,1.6,mix(-1.6,-1.28,smooth(t/6.4))),look:at(0,1.57,0),fov:25}),t=>tauri(t,{breath:t<1?1:.25,mood:t<.9?'stern':t<3.9?'shock':'stern',gaze:t>3.2?at(.9,1.35,-5):null})),
  // ==== 2. The wrong scooter
  rida:street(t=>hand(frame(S,[6.35,1.5,mix(-4.6,-3.9,smooth(t/4.6))],[5.05,.95,2.6],34),t,.8),t=>{rida(t);const k=t<1.6;person('rasmus',t,{...by(S,5.2,mix(5.4,3.45,smooth(t/1.6))),a:west,moving:k,pose:k?'stand':'brush',k:smooth((t-1.6)/.5),gaze:k?null:off(S,5.15,.4,2.55)});pool(4.4,1.5,11)}),
  nr0417:street(t=>frame(S,[5.75,.62,3.75],[5.25,.27,2.6],mix(26,24,t/2.4)),t=>{rida(t);person('rasmus',t,{...by(S,5,3.6),a:west,pose:'brush'});pool(5.6,4.6,4,0xffd9a8,1.4)
    const k=smooth((t-.2)/1),g=thing('lumelapp',g=>{for(let i=0;i<7;i++)orb(g,0xeef3fa,0,.012*sin(i*3),(i-3)*.045,.028,.055+.008*sin(i*5),.045)}),q=by(S,5.15,2.55);g.position.set(q.x,y(q.x,q.z)+.235,q.z);g.rotation.y=S.a+PI/2+.35;g.children.forEach((m,i)=>{const u=clamp(k*2.2-i*.18);m.position.x=.125;m.userData.s??=m.scale.clone();m.scale.copy(m.userData.s).multiplyScalar(max(.001,1-u))})}),
  surnud:street(t=>hand(frame(S,[4.75,1.72,.75],[5.3,1.4,4.2],37),t,.8),t=>{rida(t,{clean:1});const press=max(0,1-Math.abs(t-.75)/.25)+max(0,1-Math.abs(t-1.75)/.25);person('rasmus',t,{...by(S,5.3,3.45),a:west,pose:'reach',tilt:-.05*press,gaze:t<4.2?off(S,5,1.15,2.4):off(S,4.7,1.25,.4),k:1-.75*smooth((t-4.4)/.8),mood:t>2.4?'stern':null});pool(4.2,1.2,8)}),
  syttib:street(t=>hand(frame(S,[4.75,1.72,.75],[5.3,1.4,4.2],37),t+7.2,.8),t=>{const k=t<1.2?0:t<1.32?.5:t<1.42?.1:1;rida(t,{clean:1,lamp:k});const turn=smooth((t-2)/.8);person('rasmus',t,{...by(S,5.3,3.45+.25*turn),a:west+PI*turn*.96,pose:'still',gaze:t>1.45&&t<2.5?off(S,home.right,1.2,home.ahead):null,moving:t>2&&t<2.7});pool(4.2,1.2,8);glow(off(S,5.3,1.2,3.4),k)}),
  tere:street(t=>hand(frame(S,[5.05,1.62,8.0],[5.08,1.28,4.2],38),t,.8),t=>{rida(t,{clean:1,lamp:1});const w=smooth(t/1.4);person('rasmus',t,{mood:'smile',...by(S,5,mix(3.6,4.7,w)),a:S.a,moving:t<1.3,gaze:off(S,home.right,1.15,home.ahead),pose:'still'});glow(off(S,5,1.2,4));pool(4.2,3.4,6)}),
  nr0471:street(t=>frame(S,[5.02,1.24,home.ahead-1.35],[5.33,1.1,home.ahead-.5],mix(27,24,t/2.7)),t=>{wrong(t,{lamp:.55});light(off(S,4.8,1.5,home.ahead-1.6),0xffe0b0,1.6,4)}),
  loeb:street(t=>hand(frame(S,[4.5,1.3,home.ahead+.75],[5.05,1.36,home.ahead-1.6],33),t,.8),t=>{rida(t,{clean:1,lamp:1});person('rasmus',t,{...by(S,5,home.ahead-1.55),a:S.a-.12,pose:'stoop',k:1-smooth((t-2.4)/.9),gaze:off(S,home.right,1.1,home.ahead-.5)});glow(off(S,5,1.2,3.9),.8);pool(4.2,3.4,6)}),
  uks:street(t=>hand(frame(S,[4.15,1.66,3.3],[5.35,1.25,8.5],33),t,.8),t=>linda(t,{open:smooth(t/.7)})),
  paastan:street(t=>hand(frame(S,[5.0,1.72,9.4],[4.95,1.35,4.9],34),t,.8),t=>{linda(t,{open:1})}),
  linda1:street(t=>hand(frame(S,[4.3,1.62,6.0],[5.4,1.38,8.5],29),t,.7),t=>linda(t,{open:1})),
  kes:street(t=>hand(frame(S,[5.45,1.66,7.75],[4.9,1.42,4.9],27),t,.7),t=>linda(t,{open:1,looks:true})),
  linda2:street(t=>hand(frame(S,[4.15,1.5,6.9],[5.38,1.42,8.5],27),t,.6),t=>linda(t,{open:1,soft:true})),
  vaatavad:street(t=>hand(frame(S,[6.35,1.25,mix(3.7,3.3,t/4)],[4.95,1.22,home.ahead-.6],34),t,.7),t=>{const k=(t>2.1&&t<2.2)||(t>2.26&&t<2.36)||(t>2.42&&t<2.8)?.25:1;rida(t,{clean:1,lamp:k});linda(t,{open:1-smooth(t/.55),gone:true,rasmus:{gaze:t<.9?off(S,6,1.5,8.4):off(S,home.right,1.2,home.ahead-.5),tilt:t>2.9?-.06:0}})}),
}
// Her door, open by so much: the lit hall behind it.
function esik(open){const g=thing('esik',g=>{const m=new T.Mesh(new T.PlaneGeometry(.92,2.05),new T.MeshBasicMaterial({color:0xe8b266}));m.userData.flat=true;m.position.y=1.03;g.add(m)}),q=by(S,5.72,8.5);g.position.set(q.x,y(q.x,q.z)+.1,q.z);g.rotation.y=S.a-PI/2;g.scale.x=max(.001,open);g.visible=open>.02}
// Linda in her door, Rasmus and the scooter before it.
function linda(t,{open=1,gone=false,looks=false,soft=false,rasmus={}}={}){
  if(!gone)rida(t,{clean:1,lamp:1})
  const D=by(S,5.38,8.5);esik(open)
  if(!gone||open>.05)person('linda',t,{...D,to:'rasmus',gaze:soft&&t>2.4&&t<4.3?off(S,home.right,.9,home.ahead):'rasmus',pose:soft?'heart':'cold',k:soft?.35+.65*smooth((t-1.9)/.8):1,mood:soft&&t>1.9?'sad':null,talk:soft?'':'point',much:.6})
  person('rasmus',t,{...by(S,4.85,4.75),to:gone?null:'linda',...(gone?{a:S.a-.5}:{}),gaze:looks&&t<.5?off(S,home.right,1,home.ahead):gone?null:'linda',pose:'still',talk:'shrug',much:.8,...rasmus})
  light(off(S,5.0,2.1,7.7),0xffcf8c,4.5*open,7);pool(4.2,3.6,5);glow(off(S,4.9,1.0,4.6),.4)
}
Object.assign(scenes,{
  // ==== 3. The ride
  soit1:street(t=>{const q=back.at(b(332)+7.2*t);return hand(frame(q,[-1.1,1.0,3.7],[.15,1.15,-.4],38),t,2)},t=>{ride('rasmus',t,back,b(332)+7.2*t);const q=back.at(b(332)+7.2*t);light(off(q,1.4,2.4,1.4),0xffc27a,6,9)}),
  soit2:street(t=>hand(frame(back.at(b(262)),[-.6,1.25,0],[1.6,1.1,-14],36),t,.8),t=>{const s=b(292)+7*t;ride('rasmus',t,back,s,{side:-.5});const q=back.at(s);light(off(q,0,1.7,1.4),0xfff0cc,6,9)
    ;[0,1,2,3,4].forEach(i=>{const at=1.1+i*.65,p=back.at(b(292)+7*at-1);scooter('ootab'+i,{...by(p,4.2,0),a:p.a-PI/2-.3+.1*sin(i*4),n:'0'+(612+i*13),snow:1,lamp:clamp((t-at)/.05)*(t>at+.09&&t<at+.17?.3:1)})})},{lead:1}),
  soit3:street(t=>{const q=back.at(b(242)+7.4*t);return hand(frame(q,[-.95,.36,.8],[0,.32,-.5],44),t,2.5)},t=>ride('rasmus',t,back,b(242)+7.4*t)),
  soit4:street(t=>{const q=back.at(b(232)+7*t);return {at:off(q,-.5,17+1.2*t,-13),look:off(q,0,0,5),fov:42}},t=>{const s=b(232)+7*t;ride('rasmus',t,back,s);const q=back.at(s);beam(off(q,0,1.3,.7),off(q,0,0,7),0xfff0cc,30,16,.4)
    ;[0,1,2,3].forEach(i=>{const p=back.at(b(232)+4+i*6.5);scooter('ootab'+i,{...by(p,4.4,0),a:p.a-PI/2-.3,n:'0'+(712+i*13),snow:1,lamp:s>b(232)+4+i*6.5+1?1:0})})}),
  // ==== 4. Mother's tram
  peatus:stop(t=>hand(frame(P,[13,1.9,-9.5],[2.5,1.7,4],42),t,.7),t=>{walkin(t,smooth(t/1.9));old(arrive(t+.6))}),
  ema1:stop(t=>hand(frame(P,[6.5,1.45,-1.7],[9.35,1.14,-3.0],30),t,.7),t=>{varjus(t,{pose:'hush',k:smooth((t-2.8)/.8)*(1-smooth((t-5)/.8)),talk:'',mood:t>3.8?'smile':null,gaze:t<2.9?off(P,0,2.2,-6):t<4.6?[K0.x,y(K0.x,K0.z)+1.2,K0.z]:t<6.9?[K0.x,y(K0.x,K0.z)+1.2,K0.z]:off(P,0,2,2)},t<3.7?1:0);if(t<3.7)light(off({...K0,a:P.a},0,1.35,.6),0xfff0cc,2.2,4);old(arrive(t+4.6));light(off(P,6,2.6,-1),0xffdf9e,6,9)}),
  kabiin:stop(t=>hand({at:off(P,.75,2.95,3.1),look:off(P,.04,2.72,0),fov:29},t,.5),t=>kabiin(t)),
  kell1:stop(t=>hand(frame(P,[10.6,1.75,-6.2],[2.2,1.8,2.2],40),t,.7),t=>{varjus(t,{gaze:off(P,0,2,4)});old(92+max(0,t-3.4)**2*.9)}),
  kell2:stop(t=>hand(frame(P,[7.35,1.55,mix(-1.9,-2.2,t/8)],[9.6,1.5,-3.35],28),t,.6),t=>{varjus(t,{gaze:t<6.3?off(P,-1,2,6+4*t):off(P,5,.8,3),talk:'',pose:'greet',k:smooth(t/.6)*(1-smooth((t-2.1)/1.3)),mood:t<3.4?'smile':'sad'});old(99+4.2*t);light(off(P,6.5,2.6,-1),0xffdf9e,6*(1-.6*smooth(t/4)),9)}),
  // ==== 5. The silence
  latern1:under(t=>hand(frame(L,[1.9,1.5,-4.6],[-.35,1.2,0],36),t,.7),t=>latern(t)),
  latern2:under(t=>hand(frame(L,[.7,1.58,mix(-2.1,-1.8,t/6)],[-.08,1.52,0],29),t,.6),t=>latern(t,{mood:'smile',gaze:t>2.2&&t<4?off(L,-.95,1.1,.35):null})),
  latern3:under(t=>hand(frame(L,[-.55,1.58,-1.75],[.05,1.54,0],28),t,.6),t=>latern(t,{mood:t>2.8?'worry':'smile'})),
  miks:under(t=>hand(frame(L,[.35,1.58,-1.4],[-.02,1.56,0],27),t,.6),t=>latern(t,{mood:'worry',gaze:t>.9?off(L,.9,1.5,-4):null})),
  latern4:under(t=>hand(frame(L,[1.35,1.56,1.35],[-.35,1.45,-1.1],36),t,.7),t=>latern(t)),
  latern5:under(t=>hand(frame(L,[-1.15,1.5,-2.5],[-.4,1.2,0],31),t,.6),t=>latern(t,{mood:'worry',phone:t<3.4,gaze:t>2.3?off(L,-.95,.6,.5):null,tilt:t>3.4?-.1:0})),
  // ==== 6. Under the lid
  hoov:yard(t=>hand(frame(H,[3.6-.12*t,1.55,3.4],[0,.7,.3],38),t,.7),t=>hoov(t,{gaze:off(H,.05,.4,.75)},t>3.3?1:0)),
  kaas:yard(t=>frame(H,[.32,mix(1.35,1.08,smooth(t/4)),1.95],[.03,.33,.9],mix(34,21,smooth(t/4))),t=>hoov(t,{gaze:off(H,.05,.4,.75)})),
  neelas:yard(t=>hand(frame(H,[.62,.78,2.1],[.02,.98,-.1],30),t,.6),t=>hoov(t,{gaze:t<.5?off(H,.05,.4,.95):off(H,-.55,1.25,1.1),tilt:.1,mood:t>2.4?'smile':'worry'})),
  linda3:street(t=>hand(frame(S,[3.95,2.15,.4],[5.6,.8,6.4],40),t,.7),t=>{
    row.forEach((a,i)=>scooter('rida'+i,{...by(S,5.15+.05*sin(i*7),a),a:S.a+PI/2+.35+.05*sin(i*5),n:'0'+(388+i*7),snow:1}))
    const k=clamp((t-1.5)/3.7),u=smooth(k/.72),in_=smooth((k-.7)/.3),z=mix(3.6,8.5,u),X=mix(5.5,6.7,in_),turn=smooth((k-.62)/.16)
    if(k<1){person('linda',t,{...by(S,X,z),a:west-PI*turn*.5-(1-turn)*0,moving:t>1.5,pose:t<1.5?'cold':'haul',k:1-turn*.6,gaze:t<.7?off(S,1,1.5,-9):t<1.4?off(S,2,1.5,16):off(S,5.2,1,z-1),talk:''})
      scooter('0417',{...by(S,mix(5.15,X-.95*turn,min(1,u*3)),mix(2.55,z-.95*(1-turn),min(1,u*3))),a:S.a+PI/2+.35+(PI/2-.35)*smooth((t-1.3)/.9)*(1-turn)+turn*(-PI-.35),n:'0417',snow:.5})}
    esik(1-smooth((t-5.3)/.4));light(off(S,5.0,2.1,7.7),0xffcf8c,4.5*(1-smooth((t-5.3)/.4)),7);pool(4.2,2,7)}),
  read1:under(t=>hand(frame(M,[3.7,1.25,mix(-9.2,-8.4,t/5)],[4.9,.95,-1],36),t,.6),t=>teine(t),{player:[M.x,M.z]}),
  read2:under(t=>({at:off(M,-1.6,mix(2.2,3,smooth(t/4.4)),.2),look:off(M,5,.6,.2),fov:58}),t=>teine(t<4.36?20:0,{dark:t>=4.36}),{player:[M.x,M.z]}),
})
function walkin(t,k){const s=1.9*7*k,way=path([off(P,20,0,6),off(P,13.5,0,1.2),off(P,9.6,0,-3)].map(q=>[q[0],q[2]]),1);const u=mix(0,way.length-.3,k);ride('rasmus',t,way,u);const q=way.at(u);beam(off(q,0,1.3,.7),off(q,0,0,6),0xfff0cc,14,14,.4)}
// The driver's cab: a wall, a window's posts, a desk and the cord of the bell, at the height of the tram's own.
function kabiin(t){
  const g=thing('juhikabiin',g=>{box(g,0xcfc49f,0,3,-.8,5,3,.08);box(g,0x7a2a24,0,1.95,-.75,5,.75,.1);box(g,0xb9ad86,0,2.36,-.73,5,.05,.12);for(const x of [-.62,.66])box(g,0x2b2723,x,3.05,-.74,.5,.85,.04);for(const x of [-.62,.66])box(g,0x26324a,x,3.05,-.72,.42,.77,.04);box(g,0x23262c,0,2.05,.62,5,.16,.5);box(g,0x3a3f47,.5,2.2,.6,.34,.14,.24);cyl(g,0xc9a24a,-.46,2.27,.58,.05,.26,.05);orb(g,0x2b1c14,-.46,2.42,.58,.075,.075,.075);cyl(g,0xb9b9b9,-.26,3.5,.1,.01,1.0,.01);orb(g,0xc23b30,-.26,3.0,.1,.045,.06,.045)}),gy=y(P.x,P.z)
  g.position.set(P.x,gy,P.z);g.rotation.y=P.a+PI
  person('helve',t,{x:P.x,z:P.z,a:P.a,on:1.25,pose:t<2.6?'still':'pull',k:t<2.6?1:smooth((t-2.6)/.6),gaze:t<1.3?off(P,.3,2.7,8):t<2.7?off(P,7,2.3,4.5):off(P,.4,2.6,8),talk:'',breath:0})
  light(off(P,.7,3.8,.9),0xffdf9e,4,6);light(off(P,-1.1,2.9,1.9),0x8fb0ff,2,6)
}
