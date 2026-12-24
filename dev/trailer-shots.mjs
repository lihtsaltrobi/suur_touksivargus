// B1960: the trailer's shots as data, in the order of the film (docs/trailer.md says why each is there). secs: how long;
// time, weather, season; sky: seconds into the shared weather cycle instead of weather; cam(t,k) → {at,look,fov,roll}:
// t seconds into the shot, k 0..1; act(t,k) puts what the shot brings in its place, after() turns joints once the game has
// posed them; lead: the run-up before the picture starts. Played by dev/trailer-page.js in the running game.
import {G,scene} from '/game.js'
import {vehicle} from '/art.js'
import {headingOf} from '/facing.js'
import {gull} from '/favours-art.js'
import {pigeon} from '/animals.js'
import {place as furniture} from '/furniture-model.js'
import {batch} from '/art.js'
import {flash} from '/patrol.js'
import {say} from '/face-art.js'
import {folk} from '/vilks-clips.js'
import {dance} from '/plugins/bar/party.js'
import {T} from '/art.js'
import {setHead} from '/head-turn-rules.js'
import {path,along,actor,dress,strike,seen,mix,smooth,ease,y,between,thing,clamp,onLeave} from '/__trailer/__V__-page.js'

const {sin,cos,PI,abs,floor,min,max,hypot}=Math,R=PI/180,green=0x29c46a
// Looking at x,z from dist metres off, along the compass heading, pitch degrees down.
const spot=(x,z,dist,heading,pitch,lift=1.5,fov=40)=>{const g=y(x,z)+lift,h=heading*R,p=pitch*R;return {at:[x-sin(h)*cos(p)*dist,g+sin(p)*dist,z+cos(h)*cos(p)*dist],look:[x,g,z],fov}}
// A place beside somebody on a path: metres to its right, up from the ground there and ahead.
const off=(q,right,up,ahead,ground=true)=>{const x=q.x+cos(q.a)*right-sin(q.a)*ahead,z=q.z-sin(q.a)*right-cos(q.a)*ahead;return [x,(ground?y(x,z):q.y||0)+up,z]}
// The camera held at one place beside the way, or carried along with it.
const beside=(way,s,from,to,fov)=>{const q=way.at(s);return {at:off(q,...from),look:off(q,...to),fov}}
// ---- The thief of this film: Rein of the Vilks clips, in his orange jacket. And the policemen.
const rein={look:0,profile:{...folk.rein}},cop={look:1,profile:{...folk.priit}},aino={look:0,profile:{...folk.aino}},volta={look:0,profile:{...folk.volta}}
// It stands on a soft dark patch, as the game's own vehicles do (contact.js).
let pad
function under(g){
  if(!pad){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,3,32,32,31);r.addColorStop(0,'#000');r.addColorStop(.45,'#0009');r.addColorStop(1,'#0000');q.fillStyle=r;q.fillRect(0,0,64,64)
    pad=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})}
  const m=new T.Mesh(new T.PlaneGeometry(.62,1.75).rotateX(-PI/2),pad);m.position.y=.012;m.userData.flat=true;g.add(m)
}
const scooter=(name,x,z,a,lift=0)=>{const g=thing(name,g=>{vehicle(g,'Bolt',green);under(g)});g.position.set(x,y(x,z)+lift,z);g.rotation.y=a;return g}
const patrol=(name,way,s,o={})=>along(name,way,s,{ride:'Car',patrol:true,...o})
const blue=(names,t)=>{for(const [i,n] of names.entries()){const o=seen(n);if(o)flash(o,'Car',max(0,t+i*.13+5))}}
const names=(n,k)=>Array.from({length:k},(_,i)=>n+i)
// Furniture on a roof, as the gang's removal job ties it on.
const load=(car,list)=>{const o=seen(car);if(!o)return;for(const [i,[kind,up,back,turn,tilt=0]] of list.entries()){const g=thing(car+kind,g=>{furniture(g,kind,{scale:.86});batch(g)});g.position.copy(o.position);g.rotation.copy(o.rotation);g.translateY(up);g.translateZ(back);g.rotateZ(tilt);g.rotateY(turn)}}

// ---- Ways, from the game's map.
const soo=path([[224,-839],[256,-824],[304,-801],[320,-793],[344,-781],[376,-767],[407,-752],[442,-736],[469,-723],[520,-698],[551,-685]]),laagna=path([[2661,858],[2865,711]]),lasna=path([[2938,825],[3225,501]]),narva=path([[1921,41],[1933,37],[2018,10],[2090,-12],[2131,-25],[2209,-49],[2235,-56],[2293,-73],[2306,-76]]),ahtri=path([[1448,-183],[1213,-270]]),tartu=path([[1864,723],[1897,738],[1918,747],[1958,767],[1986,783],[2073,849],[2109,877],[2152,910],[2183,933],[2226,965],[2257,991],[2308,1033],[2369,1084]]),uus=path([[871,-247],[900,111]]),kunderi=path([[2404,829],[2078,617]])

const ahtriback=path([[1188,-277],[1213,-270],[1232,-263],[1298,-241],[1330,-229],[1349,-221],[1402,-200],[1433,-189],[1452,-181]]),sooback=path([[520,-698],[469,-723],[442,-736],[407,-752],[376,-767],[344,-781],[320,-793],[304,-801],[256,-824],[224,-839],[211,-846],[173,-864],[154,-873],[115,-891],[86,-906]])
// The quiet scene under a lamp of Viru street: an officer asks; the thief under his umbrella hides a scooter behind him, badly.
const lamp={x:820,z:186.7},there=[.866,.5],right=[-.5,.866],alley={empty:[[820,187,30]],alone:true}
const place=(r,f)=>[lamp.x+right[0]*r+there[0]*f,lamp.z+right[1]*r+there[1]*f]
function lampView(t,k,near){const g=y(lamp.x,lamp.z),[x,z]=place(near?1.0:.4,near?-4.6+.2*k:-7.2+.5*k),[u,v]=place(near?.68:.25,0);return {at:[x,g+1.45,z],look:[u,g+(near?1.3:1.35),v],fov:near?34:36}}
function lampFolk(t,pose){const [cx,cz]=place(-.85,0),[rx,rz]=place(.85,0),[sx,sz]=place(1.75,.45);actor('priit',{x:cx,z:cz,y:y(cx,cz),a:headingOf(right[0]-there[0]*.55,right[1]-there[1]*.55),...cop});actor('rein',{x:rx,z:rz,y:y(rx,rz),a:headingOf(-right[0]-there[0]*.9,-right[1]-there[1]*.9),...rein,umbrella:2});scooter('peidus',sx,sz,headingOf(right[0],right[1])+.2)
  if(pose==='talk')strike('priit','talk',t,.7);else strike('priit','hips',t,1)}

for(const n of ['wardrobe','sofa','armchair'])furniture(new T.Group(),n) // their models are fetched before the first shot needs them
// The techno club's door: metres to the right of it and out from it.
const door=(right,away)=>{const d=test.techno.door||{x:-875.65,z:901.89,a:0},x=d.x+sin(d.a)*away+cos(d.a)*right,z=d.z+cos(d.a)*away-sin(d.a)*right;return [x,y(x,z),z]}
const stand=[1522.4,1524.7,1527.2,1529.1,1532.7]
// A soft cloud of steam.
let cloud
function puff(g){
  if(!cloud){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');q.fillStyle=r;q.fillRect(0,0,64,64);cloud=new T.CanvasTexture(c)}
  const o=new T.Sprite(new T.SpriteMaterial({map:cloud,transparent:true,depthWrite:false,opacity:0,fog:false,toneMapped:false}));o.userData.keep=true;g.add(o)
}
export const shots=[
// ---- 1. Quiet.
{name:'laht',blur:6,secs:3.5,time:'20:38',cam:(t,k)=>({at:[1330-12*k,4.5,-1900+14*k],look:[1060-6*k,32,-900],fov:22}),
  act(t){for(let i=0;i<4;i++){const [back,up,off]=[[0,0,0],[2.1,.75,-2.4],[3.3,-.55,1.6],[6.4,.5,-1]][i],g=thing('kajakas'+i,g=>gull(g,true)),u=t*5.5+12;g.position.set(1296+u-back,8+up+.25*sin(t*1.7+i*2),-1861+off+u*.2);g.rotation.y=headingOf(1,.2);g.userData.flap?.(t+i*.6,sin(t*1.3+i*2)>-.55)}}},
{name:'vana',blur:6,secs:3.5,time:'20:42',cam:(t,k)=>({at:[331-4*k,59+4*k,406-4*k],look:[640,39,100],fov:37})},
{name:'kangelane',blur:12,secs:5,time:'20:34',player:[330,-8],
  cam:(t,k)=>({at:[345.47+.25*k,y(349,-15.5)+1.62,-11.47-.2*k],look:[349.15,y(349,-15.5)+1.74,-15.4],fov:27}),
  act(t){actor('rein',{x:349,z:-15.5,y:y(349,-15.5),a:headingOf(-3.2,4.3)+.3,...rein,umbrella:t>4.05?2:undefined})
    strike('rein',t<2.3?'talk':'shrug',t,.6*smooth((t-.3)/.35)*(t<2.3?1-smooth((t-2.05)/.25):smooth((t-2.3)/.25)*(1-smooth((t-3.7)/.3))))},
  after(t){const o=seen('rein');if(o?.body&&t>.4&&t<3.6&&!this.said){this.said=true;say(o.body,3.1)}if(t<0)this.said=false}},
// ---- 2. A small country, many scooters, few locks.
{name:'kiik',blur:16,secs:2,time:'20:10',player:[-5405,222],
  cam:(t,k)=>{const g=y(-5411.8,210.6);return {at:[-5414+.4*k,g+.9,222],look:[-5411.8,g+4.7,210.6],fov:45}},
  act(t){const a=-.55,th=2.2+t*2.6,l=3.89,u=l*sin(th)+.24*cos(th),h=4.7-l*cos(th)+.24*sin(th);actor('kiik',{x:-5411.8+u*cos(a),z:210.6-u*sin(a),y:y(-5411.8,210.6)+h,a:headingOf(cos(a),-sin(a)),profile:{...folk.mati},look:0})},
  after(t){const th=2.2+t*2.6,b=scene.getObjectByName('Kiigelaud'),o=seen('kiik');if(b)b.rotation.z=th;if(!o?.body)return;o.rotation.order='YXZ';o.rotation.x=th;const j=o.body.userData.joints;for(let i=0;i<2;i++){j.arms[i].rotation.set(1.22,0,(i?1:-1)*.12);j.forearms[i].rotation.set(.36,0,0);j.legs[i].rotation.x=.05;j.shins[i].rotation.x=-.1}j.body.rotation.x=-.15}},
{name:'tuvid',blur:20,shutter:.3,secs:5,time:'20:20',player:[330,-775],empty:[[soo,9]],alone:true,
  cam(t,k){const q=soo.at(185);return between({at:off(q,3.5,.62,-8),look:off(q,4.4,.72,3),fov:34},{at:off(q,3.3,.8,-6),look:off(q,4.3,.85,6),fov:34},smooth(k))},
  act(t){
    const q=soo.at(185)
    for(let i=0;i<13;i++){const [x,,z]=off(q,5.2,0,-4+i*.82);scooter('tõuks'+i,x,z,q.a+PI/2+.35+.05*sin(i*7))}
    for(let i=0;i<9;i++){const g=thing('tuvi'+i,g=>g.add(pigeon(g))),fly=max(0,t-3.1-i*.07),[x,,z]=off(q,3.62+(i*.37)%.6,0,-4.9+i*.8);g.children[0].userData.fly?.(fly>0,t+i*.13);g.scale.setScalar(1.3);g.position.set(x-fly*fly*1.1,y(x,z)+fly*2.6+fly*fly*.6,z-fly*2.4);g.rotation.y=fly?mix(i*2.1,PI*.62,smooth(fly/.35)):i*2.1+.3*sin(t*2+i);g.rotation.x=fly?.35:-.35*max(0,sin(t*5+i*1.9))}
  }},
{name:'vargus',blur:8,secs:2,time:'20:30',player:[330,-775],empty:[[soo,9]],alone:true,
  cam(t,k){const q=soo.at(185);return {at:off(q,3.55,1.0,-4.2-.3*k),look:off(q,4.35,1.05,2),fov:36}},
  act(t){const q=soo.at(185);for(let i=0;i<13;i++){const [x,,z]=off(q,5.2,0,-1.2+i*.82);scooter('tõuks'+i,x,z,q.a+PI/2+.35+.05*sin(i*7))}
    const f=3-t*1.05,[x,h,z]=off(q,4.0,0,f);actor('rein',{x,z,y:h,a:q.a+PI,moving:true,...rein});strike('rein','sneak',t*1.1,1)}},
// ---- 3. The world.
{name:'minek',blur:24,shutter:.33,secs:2,empty:[[soo,6]],alone:true,time:'20:40',player:[420,-745],
  cam(t,k){const q=soo.at(93+t*10);return {at:off(q,-.9,.62,6.2),look:off(q,.25,1.25,0),fov:30}},
  act(t){along('rein',soo,93+t*10,{ride:'Bolt',color:green,side:.2,...rein,lean:.12*sin(t*2.4)})}},
{name:'kolimine',blur:24,shutter:.33,secs:2,empty:[[laagna,8]],time:'20:15',player:[2800,790],
  cam(t,k){const q=laagna.at(96+t*13);return {at:off(q,5.3,.75,mix(3.5,8,k)),look:off(q,1.7,1.75,0),fov:38}},
  act(t){along('kapp',laagna,96+t*13,{ride:'Laada',color:0xd9b23a,side:1.6})},
  after(){load('kapp',[['wardrobe',1.42,-.28,PI],['sofa',1.42,.95,PI/2],['armchair',1.96,.95,0,-.58]])}},
{name:'limusiin',hide:/^splash/,blur:20,shutter:.35,secs:2.5,time:'21:38',weather:'rain',player:[1475,122],empty:[[path([[1540,113],[1411,113]]),7]],
  cam(t,k){const x=1487-t*8;return {at:[x-9.5,y(1470,120)+.9,119.5],look:[x+1,y(1470,113)+1.05,113.6],fov:34}},
  act(t){const w=path([[1540,112.6],[1380,112.6]]);along('limo',w,53+t*8,{ride:'Fantoom',color:0xe9e2cf});along('pudelimees',w,55+t*8,{ride:'Bolt',color:green,side:-2.7,look:0,profile:{...folk.villu,bag:3}})}},
{name:'techno',blur:12,secs:1.5,time:'22:10',player:[-872,905],alone:true,empty:[[-875,902,60]],
  cam(t,k){const [x,y0,z]=door(.3,8.7-.6*k),[u,,v]=door(0,0);return {at:[x,y0+1.45,z],look:[u,y0+1.42,v],fov:30}},
  act(t){for(const [i,[r,f]] of [[-1.75,2.3],[-.66,2.55],[.66,2.35],[1.95,2.55]].entries()){const [x,h,z]=door(r,f);actor('tantsija'+i,{x,z,y:h,a:headingOf(door(r,f+1)[0]-x,door(r,f+1)[2]-z),...[cop,aino,{look:2,profile:dress(29)},{look:1,profile:dress(12,{bag:3})}][i]});strike('tantsija'+i,i%2?'dance':'disco',t+i*.5,.8)}}},
{name:'peatus',blur:10,secs:2.5,lead:4,time:'20:30',weather:'rain',player:[500,1540],empty:[[500,1530,60]],alone:true,
  cam(t,k){return {at:[498.1+.5*k,y(500,1527)+1.3,1527.4],look:[508,y(508,1527)+1.45,1527.4],fov:47}},
  act(t){for(let i=0;i<5;i++)actor('ootaja'+i,{x:506.4,z:stand[i],y:y(506.4,stand[i]),a:headingOf(-1,0),look:i%4,profile:{...dress([31,44,9,58,23][i]),bag:3},umbrella:t>.5?[1,3,2,7,6][i]:undefined})}},
{name:'tiib',blur:16,secs:2,time:'20:36',player:[380,60],
  cam(t,k){const u=t*9;return {at:[480-u*.62,57.4,52+u*.3],look:[500-u*.8,59.5-t*.8,34+u*.45],fov:40}},
  act(t){const u=t*9;actor('tiib',{x:500-u*.8,z:34+u*.45,y:57-t*.8,a:headingOf(-.8,.45),glide:.35*sin(t*1.1),...aino})}},
{name:'hobune',blur:8,secs:2,empty:[[1408,1020,9]],time:'20:25',player:[1420,1030],
  cam:(t,k)=>({...spot(1407.4,1020,8-.8*k,285,3,1.35,38)}),
  act(t){const [x,z]=[1408,1020];actor('ratsanik',{x,z,y:y(x,z),a:-.7,ride:'Horse',color:1,...rein});actor('müüja',{x:x+1.05,z:z-1.95,y:y(x+1.05,z-1.95),a:headingOf(.2,1),...cop})},
  // His feet in the stirrups.
  after(){const j=seen('ratsanik')?.body?.userData.joints;if(j)for(let i=0;i<2;i++)j.legs[i].rotation.x-=.2}},
{name:'turg',blur:8,secs:1,settle:true,season:'winter',time:'18:30',cam:(t,k)=>({...spot(623,118,25-3*k,140,14,2.2,44)})},
{name:'sugis',blur:12,secs:1,settle:true,season:'autumn',time:'19:40',player:[2690,-95],empty:[[2690,-106,60]],
  cam:(t,k)=>({at:[2700+3*k,y(2690,-106)+.8,-104.4],look:[2720,y(2715,-106)+1.9,-106],fov:28}),
  act(t){along('aino',path([[2801,-109],[2605,-105]]),84+t*6,{ride:'Tractor',color:0xd6402b,...aino})}},
{name:'kevad',blur:12,secs:1,settle:true,season:'spring',time:'20:20',player:[1475,122],empty:[[path([[1540,113],[1411,113]]),7]],
  cam:(t,k)=>({at:[1462,y(1470,120)+.8,119.5],look:[1474-5.5*k,y(1470,113)+1.6,113],fov:32}),
  act(t){along('tank',path([[1540,112.6],[1380,112.6]]),64+t*6,{ride:'Tank',color:0x4f6b3a,look:0,profile:{...folk.volta}})}},
// ---- 4. The chase.
{name:'politsei',blur:8,secs:2.5,time:'20:50',player:[1400,-190],empty:[[ahtriback,12]],alone:true,lead:2,
  cam:(t,k)=>{const q=ahtriback.at(172);return {at:off(q,-1.6+.5*k,.75,8.6-k),look:off(q,.5,1.25,0),fov:42}},
  act(t){for(let i=0;i<3;i++)patrol('patrull'+i,ahtriback,170-abs(i-1)*1.4,{side:(i-1)*3.3,moving:false,a:ahtriback.at(172).a+(i-1)*-.12});const q=ahtriback.at(172),[x,h,z]=off(q,1.7,0,3.2);actor('priit',{x,z,y:h,a:q.a+.12,...cop});strike('priit','point',max(0,t),smooth((t-.2)/.35))},
  after(t){if(t>.5)blue(names('patrull',3),t)}},
{name:'jaht1',blur:20,shutter:.35,secs:2,time:'20:46',player:[2150,910],empty:[[tartu,9]],
  cam(t,k){const q=tartu.at(300+t*14);return {at:off(q,-1.6,.7,13),look:off(q,.4,1.1,0),fov:23}},
  act(t){along('rein',tartu,300+t*14,{ride:'Bolt',color:green,side:.8*sin(t*2.2),...rein,lean:.2*cos(t*2.2)});patrol('p0',tartu,292.5+t*14.3,{side:-2.3});patrol('p1',tartu,289+t*14.4,{side:2.4})},
  after(t){blue(['p0','p1'],t)}},
{name:'jaht2',blur:16,shutter:.35,secs:2,time:'20:55',player:[885,-60],empty:[[uus,6]],
  cam(t,k){const q=uus.at(120+t*13),[x,,z]=off(q,0,0,-2);return {at:[x-2,y(x,z)+19,z+14],look:[x,y(x,z),z-1.5],fov:42}},
  act(t){along('rein',uus,123+t*13,{ride:'Bolt',color:green,side:.7*sin(t*3),...rein,lean:.2*cos(t*3)});for(let i=0;i<4;i++)patrol('p'+i,uus,116-i*7+t*13,{side:i%2?.5:-.5})},
  after(t){blue(names('p',4),t)}},
{name:'jaht3',blur:24,shutter:.33,secs:2,time:'21:22',weather:'rain',player:[2110,-20],empty:[[narva,12]],
  cam(t,k){const q=narva.at(200+t*14);return {at:off(q,-1.9,.5,8.5),look:off(q,.3,1.1,-2),fov:36}},
  act(t){along('rein',narva,200+t*14,{ride:'Bolt',color:green,side:.5*sin(t*2.6),...rein,lean:.2*cos(t*2.6)});for(let i=0;i<4;i++)patrol('p'+i,narva,191-floor(i/2)*9-(i%2)*2+t*14.3,{side:i%2?2.3:-2.2})},
  after(t){blue(names('p',4),t)}},
{name:'hype',blur:24,shutter:.4,secs:1.5,time:'20:44',player:[1400,-200],empty:[[ahtriback,14]],
  cam(t,k){const q=ahtriback.at(165);return {at:off(q,-2.5,1.25,17.5),look:off(q,.1,2.35,0),fov:33}},
  act(t){const q=ahtriback.at(165);for(let i=0;i<3;i++){const [x,h,z]=off(q,0,0,-1+i*2.5);actor('p'+i,{x,z,y:h,a:q.a+PI/2,ride:'Car',patrol:true,moving:false})}
    const s=158.2+t*12,u=clamp((s-157)/19);along('rein',ahtriback,s,{ride:'Bolt',color:green,...rein,lift:4*2.7*u*(1-u),side:.2,jump:u>0&&u<1})},
  after(t){blue(names('p',3),t)}},
{name:'kapijaht',blur:24,shutter:.33,secs:2,time:'20:52',player:[2800,790],empty:[[laagna,13]],alone:true,
  cam(t,k){const q=laagna.at(100+t*14);return {at:off(q,4.6,1,10),look:off(q,.4,1.6,-3),fov:36}},
  act(t){along('kapp',laagna,99+t*14,{ride:'Laada',color:0xd9b23a,side:1.4});along('rein',laagna,103+t*14,{ride:'Bolt',color:green,side:-1.15,...rein});patrol('p0',laagna,89+t*14,{side:-1.6});patrol('p1',laagna,84+t*14,{side:1.7})},
  after(t){load('kapp',[['wardrobe',1.42,-.28,PI],['sofa',1.42,.95,PI/2],['armchair',1.96,.95,0,-.58]]);blue(['p0','p1'],t)}},
{name:'paraad',blur:16,secs:4,time:'20:48',player:[2150,910],empty:[[tartu,11]],
  cam(t,k){const q=tartu.at(290+t*8);return {at:off(q,-1.2,mix(1.3,6.2,smooth(k)),mix(18,19,smooth(k))),look:off(q,0,mix(1.5,1.3,smooth(k)),mix(0,-9,smooth(k))),fov:mix(18,30,smooth(k))}},
  act(t){const s=290+t*8,put=(n,b,side,o)=>along(n,tartu,s-b,{side:side-(b?1.3:0),...o})
    put('rein',0,.6*sin(t*1.8),{ride:'Bolt',color:green,...rein,lean:.15*cos(t*1.8)});put('p0',7.5,-3.3,{ride:'Car',patrol:true});put('volta',6.4,3.3,{ride:'Bolt',color:green,...volta,umbrella:6});put('ratsanik',8.5,.1,{ride:'Horse',color:1,look:0,profile:{...folk.mati}})
    put('kapp',13.5,2.7,{ride:'Laada',color:0xd9b23a});put('p1',15,-1,{ride:'Car',patrol:true});put('traktor',16.5,-4.2,{ride:'Tractor',color:0xd6402b,...aino});put('limo',21,1.2,{ride:'Fantoom',color:0xe9e2cf});put('p3',22,4.4,{ride:'Car',patrol:true});put('tank',26,-2.6,{ride:'Tank',color:0x4f6b3a});put('p2',31,2.4,{ride:'Van',patrol:true})
    const q=tartu.at(s-40);actor('tiib',{x:q.x,z:q.z,y:y(q.x,q.z)+7-t*.4,a:q.a,glide:.2*sin(t),look:0,profile:{...folk.giid}})},
  after(t){load('kapp',[['wardrobe',1.42,-.28,PI],['armchair',2.0,.9,.3]]);blue(['p0','p1','p3'],t)}},
// ---- 5. Quiet, with a joke.
{name:'kusimus',blur:8,secs:4.5,time:'21:50',weather:'rain',player:[812,176],...alley,
  cam(t,k){return lampView(t,k,0)},act(t){lampFolk(t,'talk')}},
{name:'vastus',blur:8,secs:3.5,time:'21:50',weather:'rain',player:[812,176],...alley,
  cam(t,k){return lampView(t,k,1)},act(t){lampFolk(t,'shrug')},
  // The thief glances at the scooter, and back.
  late(t){const h=seen('rein')?.body?.userData.joints.head;if(h&&t>2.4)setHead(h,mix(h.rotation.y,1.25,smooth((t-2.45)/.25)-smooth((t-3.1)/.25)),0)}},
// ---- 6. The title.
{name:'loojang',blur:20,shutter:.35,secs:8,time:'20:42',player:[470,-710],empty:[[sooback,6]],
  cam(t,k){const q=sooback.at(60+t*8);return {at:off(q,.55,mix(.75,1.9,smooth(k)),-6-3*smooth(k)),look:off(q,.6,mix(1.5,3.1,smooth(k)),10),fov:42}},
  act(t){along('rein',sooback,60+t*8+smooth(t/8)*5,{ride:'Bolt',color:green,side:.55+.3*sin(t*.9),...rein,lean:.08*cos(t*.9)});patrol('p0',sooback,60+t*8+mix(-16,1.5,smooth((t-3.4)/2.6)),{side:2.15})},
  after(t){if(t>5.5)blue(['p0'],t)}},
// ---- The phone's films.
{name:'klipp1',stage:'auguekskursioon',say:.83,secs:3,from:5.6,size:[608,1080]},
{name:'klipp2',stage:'korrapidu',say:.25,secs:2.5,from:6.9,size:[608,1080]},
{name:'saun',blur:8,secs:5,settle:true,season:'winter',time:'20:48',player:[49326,35640],
  cam:(t,k)=>{const g=y(49329.3,35628);return {at:[49330.6-.2*k,g+1.25,35634.4-.5*k],look:[49329.7,g+1.15,35627],fov:33}},
  act(t){const x=49328.9,z=35628.2;actor('rein',{x,z,y:y(x,z),a:headingOf(.25,1),...rein,profile:{...folk.rein,kit:4,bag:3}});scooter('tõuks',x+1.35,z-.1,headingOf(-.75,1));strike('rein','hips',t,1)
    const l=thing('tuli',g=>{const q=new T.PointLight(0xffa24a,26,11,1.6);q.position.set(0,1.6,0);g.add(q)});l.position.set(x-.1,y(x,z),z-1.9)
    for(let i=0;i<30;i++){const g=thing('aur'+i,puff),u=(t*.3+i*.31+9)%1,on=i%2;g.position.set(x+(on?1.35:0)+.28*sin(i*2.4+t*.6),y(x,z)+(on?.95:1.55)+u*1.5,z-.12+.1*cos(i*3));g.scale.setScalar(.3+u*.7);g.children[0].material.opacity=.17*sin(PI*u)}}},
]
export {off,rein,cop,volta,green,scooter,patrol,blue,names,soo,narva,uus,laagna} // B1987: for the cover's pictures (cover-shots.mjs)
