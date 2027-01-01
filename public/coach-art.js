// B1039: the Kiirtigu ("speedy snail") intercity coach, a made-up company with its own livery:
// aubergine body, lime stripe and a snail with speed lines. It faces -z, centred on the origin,
// with dark glass. B1408: what the passenger sees inside is coach-cabin.js, drawn in place of this shell.
// B1404: the same coach in Rannakajakas colours (Tallinn–Pärnu, also made up): sea-blue body, sand stripe
// and a gull over a wave. B1406: four more, each with a picture of its own. The line's ref picks the operator (coach-rules.js).
import {T,box,cyl,group,bake,ink} from './art.js'
import {doorsOn} from './doorway.js'
import {coachDoors} from './doorway-rules.js'
import {floor,operators} from './coach-rules.js'

import {built} from './transit-model.js'

const L=13.6,glass=0x1b2735
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function snail(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s)
  ctx.lineCap='round';ctx.strokeStyle='#b6e03a'
  for(const [u,w] of [[-150,10],[-120,8],[-92,6]]){ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(u,-18+w);ctx.lineTo(u+50,-18+w);ctx.stroke()}
  ctx.fillStyle='#e8f6c8';ctx.beginPath();ctx.ellipse(10,28,62,14,0,0,Math.PI*2);ctx.fill()
  ctx.lineWidth=5;ctx.strokeStyle='#e8f6c8'
  for(const d of [0,14]){ctx.beginPath();ctx.moveTo(56+d*.3,20);ctx.lineTo(62+d,-14);ctx.stroke();ctx.fillStyle='#e8f6c8';ctx.beginPath();ctx.arc(62+d,-16,5,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#b6e03a';ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle='#3a2563';ctx.lineWidth=7;ctx.beginPath()
  for(let a=0;a<4.4*Math.PI;a+=.2){const r=33-a*2.2;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
  ctx.stroke();ctx.restore()
}
// A side panel: the snail heading for the front, the name and the line.
// A gull gliding to the front over two sand-coloured waves.
function gull(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s)
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.strokeStyle='#f2c14e';ctx.lineWidth=9
  for(const v of [42,62]){ctx.beginPath();for(let u=-70;u<=70;u+=5)ctx.lineTo(u,v+Math.sin(u/14)*6);ctx.stroke()}
  ctx.strokeStyle='#ffffff';ctx.lineWidth=11;ctx.beginPath()
  ctx.moveTo(-62,-6);ctx.quadraticCurveTo(-30,-40,0,0);ctx.quadraticCurveTo(30,-40,62,-14);ctx.stroke()
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(4,4,20,8,-.1,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#f2c14e';ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(38,4);ctx.lineTo(24,8);ctx.fill()
  ctx.restore()
}
// The east wind: a rising sun and three curls of wind heading for the front.
function wind(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ctx.lineCap='round';ctx.lineJoin='round'
  ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(30,8,34,Math.PI,0);ctx.fill()
  ctx.strokeStyle='#ffd166';ctx.lineWidth=7
  for(let i=1;i<6;i++){const a=Math.PI+i*Math.PI/6;ctx.beginPath();ctx.moveTo(30+Math.cos(a)*44,8+Math.sin(a)*44);ctx.lineTo(30+Math.cos(a)*58,8+Math.sin(a)*58);ctx.stroke()}
  ctx.strokeStyle='#ffffff';ctx.lineWidth=9
  for(const [u,v,w] of [[-80,22,110],[-62,40,120],[-40,58,78]]){ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+w,v);ctx.arc(u+w,v-9,9,Math.PI/2,-Math.PI*.9,true);ctx.stroke()}
  ctx.restore()
}
// The White Lady in her castle window, the moon above.
function lady(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ctx.lineJoin='round'
  const arch=r=>{ctx.beginPath();ctx.moveTo(-r,62);ctx.lineTo(-r,-14);ctx.quadraticCurveTo(-r,-52-r*.3,0,-66);ctx.quadraticCurveTo(r,-52-r*.3,r,-14);ctx.lineTo(r,62);ctx.closePath()}
  ctx.fillStyle='#1b2348';arch(44);ctx.fill();ctx.strokeStyle='#c9d0ec';ctx.lineWidth=8;ctx.stroke()
  ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(20,-28,9,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(-4,-16,10,0,Math.PI*2);ctx.fill()
  ctx.beginPath();ctx.moveTo(-10,-8);ctx.quadraticCurveTo(-18,24,-28,58);ctx.lineTo(24,58);ctx.quadraticCurveTo(8,22,2,-8);ctx.closePath();ctx.fill()
  ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(-12,-22);ctx.quadraticCurveTo(-34,10,-36,50);ctx.lineTo(-20,50);ctx.quadraticCurveTo(-18,8,-6,-24);ctx.fill()
  ctx.restore()
}
// The aurochs of Rakvere: wide horns and a flash between them.
function horns(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ctx.lineCap='round';ctx.lineJoin='round'
  ctx.strokeStyle='#f08a3c';ctx.lineWidth=13
  for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(d*22,2);ctx.bezierCurveTo(d*64,4,d*76,-24,d*58,-54);ctx.stroke()}
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(-30,-2);ctx.lineTo(30,-2);ctx.lineTo(20,40);ctx.quadraticCurveTo(0,66,-20,40);ctx.closePath();ctx.fill()
  ctx.fillStyle='#1f4d36';for(const d of [-1,1]){ctx.beginPath();ctx.arc(d*13,16,4.5,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(d*6,44,3,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(8,-66);ctx.lineTo(-14,-34);ctx.lineTo(-1,-34);ctx.lineTo(-9,-10);ctx.lineTo(16,-42);ctx.lineTo(3,-42);ctx.closePath();ctx.fill()
  ctx.restore()
}
// A cart wheel rolling ahead with notes flying off it.
function tunes(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ctx.lineCap='round'
  ctx.strokeStyle='#fff0c9';ctx.lineWidth=9;ctx.beginPath();ctx.arc(22,14,42,0,Math.PI*2);ctx.stroke();ctx.lineWidth=6
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;ctx.beginPath();ctx.moveTo(22+Math.cos(a)*9,14+Math.sin(a)*9);ctx.lineTo(22+Math.cos(a)*38,14+Math.sin(a)*38);ctx.stroke()}
  ctx.fillStyle='#fff0c9';ctx.beginPath();ctx.arc(22,14,11,0,Math.PI*2);ctx.fill()
  ctx.fillStyle=ctx.strokeStyle='#ffffff'
  for(const [u,v,k] of [[-52,22,1],[-84,-8,.85],[-40,-38,.8]]){
    ctx.save();ctx.translate(u,v);ctx.scale(flip?-k:k,k);ctx.lineWidth=6
    ctx.beginPath();ctx.ellipse(0,12,11,8,-.4,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(9,9);ctx.lineTo(9,-24);ctx.quadraticCurveTo(22,-18,24,-6);ctx.stroke();ctx.restore()
  }
  ctx.restore()
}
// B1889: the ski bus: a snowflake over a slope with a ski track down it.
function flake(ctx,x,y,s,flip){
  ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ctx.lineCap='round';ctx.lineJoin='round'
  ctx.fillStyle='#f5fbff';ctx.beginPath();ctx.moveTo(-84,62);ctx.quadraticCurveTo(-30,-6,-6,-4);ctx.quadraticCurveTo(30,34,84,62);ctx.closePath();ctx.fill()
  ctx.strokeStyle='#e8762c';ctx.lineWidth=5;for(const d of [0,12]){ctx.beginPath();ctx.moveTo(-2+d,8);ctx.bezierCurveTo(24+d,24,-14+d,36,18+d,58);ctx.stroke()}
  ctx.strokeStyle='#f5fbff';ctx.lineWidth=7
  for(let i=0;i<6;i++){ctx.save();ctx.translate(48,-26);ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-34);ctx.moveTo(-9,-30);ctx.lineTo(0,-20);ctx.lineTo(9,-30);ctx.stroke();ctx.restore()}
  ctx.restore()
}
const emblems={Kiirtigu:snail,Rannakajakas:gull,Idatuul:wind,'Valge Daam':lady,Sarvekiir:horns,Viisuratas:tunes,Suusabuss:flake}
export const emblem=(ctx,o,x,y,s,flip=false)=>emblems[o.company](ctx,x,y,s,flip)
// B1982: one picture for a company's side, shared by its coaches: writing it took some 15 ms for each new coach.
const liveries=new Map()
function livery(g,side,o){
  let map=liveries.get(o)?.[side]
  if(!map){map=liveryMap(side,o);liveries.set(o,{...liveries.get(o),[side]:map})}
  const m=new T.Mesh(new T.PlaneGeometry(6.4,1),new T.MeshBasicMaterial({map,transparent:true}))
  m.userData.own=m.userData.sharedMap=true;m.position.set(side*1.292,1.2,.6);m.rotation.y=side*Math.PI/2;g.add(m)
}
function liveryMap(side,o){
  const c=document.createElement('canvas');c.width=1024;c.height=160
  const ctx=c.getContext('2d'),flip=side<0
  // On the right side the front is to the viewer's right; on the left it is to their left.
  emblem(ctx,o,flip?150:870,78,1,flip)
  ctx.fillStyle='#ffffff';ctx.font='italic 900 '+(o.company.length>9?72:86)+'px DM, Arial';ctx.textBaseline='middle';ctx.textAlign=flip?'left':'right'
  ctx.fillText(o.company.toUpperCase(),flip?260:760,70,500)
  ctx.fillStyle=hex(o.stripe);ctx.font='700 30px DM, Arial'
  ctx.fillText(o.via,flip?264:756,132)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
// The destination display over the windscreen and on the back.
function display(g,text,z,a){
  const c=document.createElement('canvas');c.width=512;c.height=64
  const ctx=c.getContext('2d')
  ctx.fillStyle='#111317';ctx.fillRect(0,0,512,64)
  ctx.fillStyle='#ffb21e';ctx.font='800 42px DM, Arial';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(text,256,34,490)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(2,.26),new T.MeshBasicMaterial({map}))
  m.userData.own=true;m.position.set(0,3.1,z);m.rotation.y=a;g.add(m)
}
export function build(root,ref,to){
  // shell: all that is seen from outside, hidden while the camera is in the cabin (coach-inside.js).
  const o=operators[ref]||operators.KT,purple=o.body,lime=o.stripe,g=group(root),shell=g.userData.shell=group(g)
  const dress=(front,rear)=>{for(const d of [-1,1])livery(shell,d,o);display(shell,ref+'  '+to,front,Math.PI);display(shell,ref+'  '+to,rear,0)}
  // B1821: from Blender (tools/blender/coach.py); the hand-built one below stands in until its file is there.
  const made=built(shell,8,0,{paint:purple,stripe:lime,glass:0x22303f},'-'+purple+'-'+lime)
  if(made){g.userData.b1027body=made.mesh;g.userData.doors=doorsOn(made.mesh,'intercity-made-'+purple+'-'+lime,()=>coachDoors(true),made.far);dress(-L/2+.21,L/2-.03);return g}
  const body=group(shell)
  // Shell: hull, glass band, roof, lime stripes, bumpers.
  box(body,purple,0,1.17,0,2.55,1.5,L)
  box(body,glass,0,2.6,0,2.54,1.32,L-.1)
  box(body,purple,0,3.45,.15,2.52,.4,L-.3)
  box(body,0xf2efe6,0,3.69,.5,1.6,.12,4)
  box(body,lime,0,1.86,0,2.57,.16,L-.5)
  box(body,lime,0,.62,.3,2.57,.08,L-1.5)
  box(body,glass,0,2.3,-L/2+.02,2.42,1.9,.08)
  box(body,purple,0,3.35,-L/2+.06,2.5,.2,.14)
  box(body,ink,0,.6,-L/2-.02,2.5,.36,.1);box(body,ink,0,.6,L/2+.02,2.5,.36,.1)
  box(body,glass,0,2.5,L/2+.02,2.1,.8,.06)
  // Lights, mirrors, the door and luggage hatches on the right (+x).
  for(const d of [-1,1]){
    box(body,0xfff3c4,d*.9,.95,-L/2-.03,.42,.16,.05)
    box(body,0xe33b3b,d*1.05,1.3,L/2+.03,.2,.6,.05)
    box(body,ink,d*1.45,2.9,-L/2+.25,.1,.5,.12)
    const arm=box(body,ink,d*1.38,3.15,-L/2+.2,.2,.06,.06);arm.rotation.z=d*.5
  }
  box(body,glass,1.285,1.7,-L/2+1.25,.05,2.6,1)
  for(const z of [-L/2+2.7,L/2-3.3,L/2-2.05])for(const d of [-1,1]){
    cyl(body,ink,d*1.08,.5,z,1,.32,1).rotation.z=Math.PI/2
    cyl(body,0x9aa0a8,d*1.25,.5,z,.5,.04,.5).rotation.z=Math.PI/2
  }
  // B1815: one mesh a livery, whose door opens at a stop as the city buses' do.
  bake(body,'intercity-'+purple+'-'+lime);g.userData.doors=doorsOn(body.children[0],'intercity-doors-'+purple+'-'+lime,coachDoors)
  dress(-L/2-.06,L/2+.06)
  return g
}
export const kind={name:'Kiirtigu',title:'coach',length:L,sections:1,side:1.75,floor,tag:2.1,top:3.7,build}
