// B1987: the panels of the game's cover as data (docs/cover.md): where each stands on the sheet, what the game shows in it
// (as a shot of the trailer: time, weather, cam, act, after) and with which colours it is drawn (`ink`, whose names and
// defaults are in dev/cover-ink.js). bleed: how far a panel is drawn past its frame, [left, top, right, bottom]: whoever the
// shot brought stands out of the frame there. Read by the running game's page (dev/trailer.mjs serve --cover).
import {T} from '/art.js'
import {model} from '/furniture-model.js'
import {pieces} from '/furniture-rules.js'
import {headingOf} from '/facing.js'
import {gull} from '/favours-art.js'
import {pigeon} from '/animals.js'
import {folk} from '/vilks-clips.js'
import {moods} from '/face-rules.js'
import {express} from '/face-art.js'
import {setHead} from '/head-turn-rules.js'
import {names as joints} from '/vilks-poses.js'
import {lay,onBar,spot} from '/hand-place-rules.js'
import {path,along,actor,strike,seen,y,thing} from '/__trailer/__V__-page.js'
import {off,rein,cop,volta,green,scooter,patrol,blue,names,soo,narva,uus,laagna} from '/__trailer/__V__-film.js'
import {passes} from '/__trailer/__V__-ink.js'

const {PI}=Math
// A sly look of our own, for the cover only: brows down to the middle, eyes narrow, one long crooked smile.
moods.sly=Object.assign([...moods.happy],{0:-.004,1:-.2,2:1.08,3:.8,5:.046,6:.013,7:.2})
const pose=o=>{const v=new Float32Array(joints.length);v[joints.indexOf('oL')]=v[joints.indexOf('oR')]=.13;v[joints.indexOf('loL')]=v[joints.indexOf('loR')]=.05;for(const k in o)v[joints.indexOf(k)]=o[k];return v}
const face=(who,mood,yaw,pitch=0)=>{const o=seen(who);if(!o?.body)return;if(mood)express(o,mood);if(yaw!=null)setHead(o.body.userData.joints.head,yaw,pitch)}
// A hand (0 his left, 1 his right) put on a place of the world, or on the grip `g` (-1, 1) of the scooter q.
const place=new T.Vector3()
function reach(who,i,to){const o=seen(who),j=o?.body?.userData.joints;if(!j)return;o.updateWorldMatrix(true,true);place.copy(to);j.body.worldToLocal(place).sub(j.arms[i].position);lay(j.arms[i],j.forearms[i],place)}
const grip=(q,g)=>{q.updateWorldMatrix(true,true);return q.localToWorld(new T.Vector3(...onBar('Bolt',spot('Bolt',g),0)))}
const stand=(who,x,z,to,o={})=>actor(who,{x,z,y:y(x,z),a:headingOf(to[0]-x,to[1]-z),...o})

// As load() of the trailer, but each piece by itself and not in the rooms' common mesh: only so is it known whose it is.
function piece(g,kind){
  const m=model(kind);if(!m)return
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(m.pos,3));geo.setAttribute('normal',new T.BufferAttribute(m.way,3));geo.setIndex(new T.BufferAttribute(m.index,1))
  const tint=new Float32Array(m.n*3),c=new T.Color();for(const q of m.area){c.setHex(pieces[kind].colours[q.name]);for(let i=q.from;i<q.from+q.count;i++)c.toArray(tint,i*3)}
  geo.setAttribute('color',new T.BufferAttribute(tint,3))
  const o=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}));o.scale.setScalar(.86);g.add(o)
}
const load=(car,list)=>{const o=seen(car);if(!o)return;for(const [i,[kind,up,back,turn,tilt=0]] of list.entries()){const g=thing(car+i,g=>piece(g,kind));g.position.copy(o.position);g.rotation.copy(o.rotation);g.translateY(up);g.translateZ(back);g.rotateZ(tilt);g.rotateY(turn)}}

// ---- What happens in the panels. v: what differs between the covers, the camera above all.
const roofLoad=[['wardrobe',1.42,-.28,PI],['sofa',1.42,.95,PI/2],['armchair',1.96,.95,0,-.58]]
const scenes={
  // Rein walks off with a scooter that is not his, and looks round to see whether anybody saw.
  varas:v=>({time:'20:40',player:[420,-745],empty:[[soo,9]],alone:true,
    cam(){const q=soo.at(v.s??93);return {at:off(q,...v.at),look:off(q,...v.look),fov:v.fov,roll:v.roll||0}},
    act(){const q=soo.at(v.s??93),a=q.a+(v.turn||0),[x,h,z]=off(q,...v.him);this.saak=scooter('saak',q.x,q.z,a);actor('rein',{x,z,y:h,a:a+(v.body||0),...rein});strike('rein',pose({bx:-.16,by:v.by||0,lL:.5,sL:-.5,lR:-.28,sR:-.45,dy:-.03,...v.pose}))},
    after(){face('rein','sly');for(const [i,g] of v.hands||[[0,-1],[1,1]])reach('rein',i,grip(this.saak||scooter('saak',0,0,0),g))},late(){face('rein',null,v.yaw??.55,v.nod??-.05)}}),
  // The police after him in the narrow Uus street.
  jaht:v=>({time:'21:10',player:[885,-60],empty:[[uus,7]],alone:true,
    cam(){const q=uus.at(150);return {at:off(q,...v.at),look:off(q,...v.look),fov:v.fov,roll:v.roll||0}},
    act(){patrol('p0',uus,149,{side:-1.2});patrol('p1',uus,141,{side:1.2});patrol('p2',uus,133,{side:-1});const q=uus.at(150),[x,h,z]=off(q,...v.cop);actor('priit',{x,z,y:h,a:q.a-.25,...cop});strike('priit',pose({bx:-.22,aL:-.9,fL:1.4,aR:1.55,oR:.2,fR:.05,lL:1,sL:-1.15,lR:-.55,sR:-.65}))},
    after(){blue(names('p',3),.1);face('priit','stern')}}),
  // Aino under her paraglider over the Old Town.
  tiib:v=>({time:'20:36',player:[380,60],
    cam(){return {at:v.at,look:v.look,fov:v.fov,roll:v.roll||0}},
    act(){actor('tiib',{x:500,z:34,y:v.high,a:headingOf(...v.to),glide:v.bank??.3,look:0,profile:{...folk.aino,gear:0,fit:[7,0,1,3,1,2]}})},after(){face('tiib','stern')},late(){face('tiib',null,v.yaw??0,0)}}),
  // The horse wants filling up.
  hobune:v=>({time:'20:25',player:[1420,1030],empty:[[1408,1020,12]],alone:true,
    cam(){return {at:[v.at[0],y(1408,1020)+v.at[1],v.at[2]],look:[v.look[0],y(1408,1020)+v.look[1],v.look[2]],fov:v.fov}},
    act(){const [x,z]=[1408,1020];actor('ratsanik',{x,z,y:y(x,z),a:-.7,ride:'Horse',color:1,look:0,profile:{...folk.mati}});actor('müüja',{x:x+1.0,z:z-1.85,y:y(x+1.0,z-1.85),a:headingOf(-.45,1),look:0,profile:{...folk.uno}});strike('müüja','hips')},
    after(){const j=seen('ratsanik')?.body?.userData.joints;if(j)for(let i=0;i<2;i++)j.legs[i].rotation.x-=.2;face('ratsanik','stern');face('müüja','stern')}}),
  // A removal by car.
  kolimine:v=>({time:'20:15',player:[2800,790],empty:[[laagna,14]],alone:true,
    cam(){const q=laagna.at(110);return {at:off(q,...v.at),look:off(q,...v.look),fov:v.fov,roll:v.roll||0}},
    act(){along('kapp',laagna,110,{ride:'Laada',color:0xf2b632,side:1.6})},after(){load('kapp',roofLoad)}}),
  // The lady with the umbrella and her limousine.
  limusiin:v=>({time:'21:20',player:[1475,122],empty:[[path([[1540,113],[1411,113]]),12]],alone:true,
    cam(){return {at:[1475+v.at[0],y(1475,120)+v.at[1],113+v.at[2]],look:[1475+v.look[0],y(1475,120)+v.look[1],113+v.look[2]],fov:v.fov}},
    act(){const w=path([[1540,112.6],[1380,112.6]]);along('limo',w,65,{ride:'Fantoom',color:0xf1ead8,moving:false});const [x,z]=[1475+v.her[0],113+v.her[1]];stand('proua',x,z,[1475+v.at[0]+(v.turn||0),113+v.at[2]],{...volta,umbrella:v.umbrella??2});strike('proua',pose({aL:-.3,oL:.62,fL:1.5}))},
    after(){face('proua','stern')}}),
  // A tank in Narva road gives way to a pigeon.
  tank:v=>({time:'20:20',player:[2110,-20],empty:[[narva,16]],alone:true,
    cam(){const q=narva.at(200);return {at:off(q,...v.at),look:off(q,...v.look),fov:v.fov,roll:v.roll||0}},
    act(){along('tank',narva,200,{ride:'Tank',color:0x5d7f45,look:0,side:v.side||0,profile:{...folk.volta}});const q=narva.at(200),[x,h,z]=off(q,...v.bird),g=thing('tuvi',g=>g.add(pigeon(g)));g.position.set(x,h,z);g.rotation.y=q.a+v.turn;g.scale.setScalar(1.5)}}),
  // The gull has a scooter; Tallinn in the sunset.
  kajakas:v=>({time:'20:38',player:[1330,-1900],
    cam(){return {at:[1330,v.high??5,-1900],look:[1330+v.aim[0],(v.high??5)+v.aim[1],-1900+v.aim[2]],fov:v.fov}},
    act(){const g=thing('kajakas',g=>{const b=gull(g,true);g.userData.bird=b}),[a,h,d]=v.bird;g.position.set(1330+a,5+h,-1900+d);g.rotation.set(0,v.turn??1.2,0,'YXZ');g.rotation.z=v.tip??.1;g.userData.bird.userData.flap(.03,true)
      const s=scooter('saak',0,0,0);s.position.set(1330+a+(v.loot?.[0]||0),5+h+(v.loot?.[1]??-1.35)*1,-1900+d+(v.loot?.[2]||0));s.rotation.set(0,2.2,0,'YXZ');s.rotation.z=.25}}),
  // Tallinn from the sea.
  laht:v=>({time:'20:38',player:[1330,-1900],cam(){return {at:[1330,v.high,-1900],look:v.look,fov:v.fov}}}),
}

// ---- The sheets. ink: [ground from dark to light], [sky from the top].
const orange={ground:[0x3a1238,0x8c2b4a,0xe05a3a,0xff9a45,0xffd98a],sky:[0xe23d5a,0xff7a3c,0xffb347,0xffe08a],shade:0xb0508a,deep:0x5a2460}
const night={ground:[0x0c1036,0x1b2568,0x2f49a0,0x5f86d8,0xffd873],sky:[0x0d1140,0x1d2a78,0x3a55b8],shade:0x5a68c8,deep:0x20276e,vivid:1.1}
const pink={ground:[0x2b0d3f,0x6d1a66,0xc22f86,0xff6fa8,0xffd3cf],sky:[0x4a1470,0xb02585,0xff5d9e,0xffb3b0],shade:0x9a4fae,deep:0x47206e}
const sea={ground:[0x08313f,0x0f6470,0x24a08f,0x7fd6b0,0xf3f2c4],sky:[0x0f7f8f,0x35b9a6,0x9fe3c0,0xf5f3c8],shade:0x4f8fa8,deep:0x1c4a68}
const violet={ground:[0x1d1048,0x46258a,0x8a4bc0,0xe08ac8,0xffe0c0],sky:[0x35207c,0x7a3fb8,0xe070b8,0xffb890],shade:0x7a5ab8,deep:0x32226e}
const cobalt={ground:[0x0d1a4a,0x1f3f8f,0x3f7fd0,0x8fc4f0,0xfff0b8],sky:[0x1f5fc0,0x4f9be8,0xa8daf8],shade:0x6a7ac8,deep:0x223070}
const tall=[
  {name:'t-jaht',scene:'jaht',rect:[16,16,900,390],bleed:[0,0,0,16],v:{at:[-.3,.62,8.2],look:[.1,1.13,0],fov:32,cop:[1.05,0,4.3]},ink:{...night,light:[-.35,.35,.85],heavy:4.5}},
  {name:'t-hobune',scene:'hobune',rect:[16,422,440,380],v:{at:[1413.4,1.3,1021.4],look:[1408,1.42,1019.5],fov:35},ink:{...orange,heavy:4}},
  {name:'t-limusiin',scene:'limusiin',rect:[472,422,444,380],bleed:[0,16,0,0],v:{at:[-3,1.45,8.2],look:[-.45,1.4,0],her:[-1.35,4.4],fov:30},ink:pink},
  {name:'t-tiib',scene:'tiib',rect:[932,16,652,786],bleed:[16,0,0,0],v:{at:[499.2,50.15,35.75],look:[499.87,51.62,34.4],high:50,to:[-.4,1],fov:87,bank:.3},ink:{...sea,light:[-.3,.1,.95],heavy:3.4,thin:1.1}},
  {name:'t-laht',scene:'laht',rect:[16,818,1568,406],v:{high:8,look:[1120,40,-900],fov:15},ink:{...violet,sun:[.8,.62,.09,0xffe28a],rays:26,black:.4,white:.85,calm:.8}},
  {name:'t-varas',scene:'varas',rect:[16,1240,860,1004],bleed:[0,90,90,0],late:true,v:{at:[2.0,1.2,1.75],look:[.16,.93,.12],him:[.45,0,-.1],yaw:-.85,fov:45},ink:{...orange,sun:[.72,.4,.2,0xffe9a0],rays:18,white:.55,speck:34}},
  {name:'t-kolimine',scene:'kolimine',rect:[892,1240,692,400],bleed:[0,50,0,0],v:{at:[4.1,.5,6.8],look:[1.5,1.62,0],fov:32,roll:.06},ink:sea},
  {name:'t-tank',scene:'tank',rect:[892,1656,330,588],bleed:[16,0,0,0],v:{at:[-1.2,.3,9.4],look:[.15,1.5,0],fov:36,bird:[-.75,0,7.5],turn:.9},ink:{...cobalt,heavy:4.5}},
  {name:'t-kajakas',scene:'kajakas',rect:[1238,1656,346,588],v:{aim:[-30,8,100],bird:[-2.3,1.58,7.5],fov:29,turn:2.0},ink:{...violet,sun:[.5,.62,.3,0xffd27a],heavy:4,light:[.3,.1,.9],low:-.3,high:.1,black:.4,white:.85,calm:.68}},
]
const wide=[
  {name:'w-varas',scene:'varas',rect:[10,10,380,610],bleed:[0,0,70,0],late:true,v:{at:[2.0,1.25,1.75],look:[.1,1.12,.14],him:[.45,0,-.1],yaw:-.85,fov:34},ink:{...orange,white:.55,heavy:4.5,speck:34}},
  {name:'w-jaht',scene:'jaht',rect:[402,10,430,196],v:{at:[-.3,.62,8.2],look:[.32,1.17,0],fov:28,cop:[1.05,0,4.3]},ink:{...night,light:[-.35,.35,.85],heavy:4}},
  {name:'w-limusiin',scene:'limusiin',rect:[844,10,346,196],v:{at:[-3,1.45,8.2],look:[-.5,1.62,0],her:[-1.35,4.4],fov:20},ink:{...pink,heavy:4.5}},
  {name:'w-laht',scene:'laht',rect:[402,218,788,194],v:{high:8,look:[1120,34,-900],fov:12},ink:{...violet,sun:[.8,.6,.09,0xffe28a],rays:26,black:.4,white:.85,calm:.8}},
  {name:'w-kolimine',scene:'kolimine',rect:[402,424,430,196],bleed:[0,10,0,0],v:{at:[4.1,.5,6.8],look:[1.3,1.65,0],fov:28,roll:.06},ink:{...sea,heavy:4.5}},
  {name:'w-kajakas',scene:'kajakas',rect:[844,424,346,196],v:{aim:[-30,13,100],bird:[-2.1,1.4,7.5],fov:22,turn:2.0},ink:{...violet,sun:[.5,.62,.2,0xffd27a],heavy:4,light:[.3,.1,.9],low:-.3,high:.1,black:.4,white:.85}},
]
// B2050: pictures for the mockups of the menus (dev/ui-mock), as the game shows them: `still`, not drawn.
const menu=[
  {name:'m-menu',scene:'varas',rect:[0,0,1440,900],v:{at:[2.3,1.0,2.6],look:[1.02,1.0,-.34],him:[.45,0,-.1],yaw:-.75,fov:45}},
  {name:'m-menu-p',scene:'varas',rect:[0,0,390,844],v:{at:[2.6,1.25,2.4],look:[.35,.35,0],him:[.45,0,-.1],yaw:-.85,fov:62}},
  {name:'m-seaded',scene:'kolimine',rect:[0,0,1440,900],v:{at:[4.6,.75,7.6],look:[3.7,1.45,-.1],fov:42,roll:0}},
  {name:'m-seaded-p',scene:'kolimine',rect:[0,0,390,844],v:{at:[4.6,.75,7.6],look:[1.5,-1.6,0],fov:62,roll:0}},
  {name:'m-login',scene:'hobune',rect:[0,0,1440,900],v:{at:[1414.4,1.35,1022.2],look:[1407.4,1.35,1021.6],fov:42}},
  {name:'m-login-p',scene:'hobune',rect:[0,0,390,844],v:{at:[1414,1.35,1022],look:[1408,-.1,1019.6],fov:62}},
]
export const covers={
  menu:{size:[1440,900],panels:menu,edge:0,title(){}},
  tall:{size:[1600,2260],panels:tall,edge:7,title(g,logo){logo(g,790,1190,.98,{edge:.095})}},
  wide:{size:[1200,630],panels:wide,edge:5,quality:.86,title(g,logo){logo(g,792,398,.52,{edge:.095})}},
}
const K=q=>q.rect[2]*q.rect[3]>6e5?2:3 // the panels are taken this much larger than they stand on the sheet
export const shots=Object.values(covers).flatMap(c=>c.panels).map(q=>{
  const [l,t,r,b]=q.bleed||[0,0,0,0],size=[(q.rect[2]+l+r)*K(q),(q.rect[3]+t+b)*K(q)]
  return {name:q.name,secs:.5,lead:1.5,blur:12,shutter:.001,size,...scenes[q.scene](q.v),paint(pen){if(pen.canvas.width===size[0])window.__passes=passes(pen,...size)}}
})
