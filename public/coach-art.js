// B1039: the Kiirtigu ("speedy snail") intercity coach, a made-up company with its own livery:
// aubergine body, lime stripe and a snail with speed lines. It faces -z, centred on the origin,
// and has a cabin with seats, pillars and racks, so a passenger sees out through its windows.
// B1404: the same coach in Rannakajakas colours (Tallinn–Pärnu, also made up): sea-blue body, sand stripe
// and a gull over a wave. The line's ref picks the operator (coach-rules.js).
import {T,box,cyl,group,batch,ink} from './art.js'
import {floor,operators} from './coach-rules.js'

const L=13.6,glass=0x1b2735,cloth=0x2d3a6b,trim=0x55505e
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
function livery(g,side,o){
  const c=document.createElement('canvas');c.width=1024;c.height=160
  const ctx=c.getContext('2d'),flip=side<0
  // On the right side the front is to the viewer's right; on the left it is to their left.
  ;(o.company==='Kiirtigu'?snail:gull)(ctx,flip?150:870,78,1,flip)
  ctx.fillStyle='#ffffff';ctx.font='italic 900 '+(o.company.length>9?72:86)+'px DM, Arial';ctx.textBaseline='middle';ctx.textAlign=flip?'left':'right'
  ctx.fillText(o.company.toUpperCase(),flip?260:760,70,500)
  ctx.fillStyle=hex(o.stripe);ctx.font='700 30px DM, Arial'
  ctx.fillText(o.via,flip?264:756,132)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(6.4,1),new T.MeshBasicMaterial({map,transparent:true}))
  m.userData.own=true;m.position.set(side*1.292,1.2,.6);m.rotation.y=side*Math.PI/2;g.add(m)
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
  const o=operators[ref]||operators.KT,purple=o.body,lime=o.stripe,g=group(root),body=group(g)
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
  // Cabin: floor, sills, window pillars, ceiling with racks, the seats in pairs, dashboard.
  box(body,0x3b3f48,0,floor-.02,0,2.4,.04,L-.6)
  box(body,0xd9d6cc,0,3.21,.2,2.4,.04,L-1)
  for(const d of [-1,1]){
    box(body,trim,d*1.2,floor+.32,0,.06,.64,L-.6)
    box(body,0x6b6870,d*1.03,3.06,.3,.32,.04,L-1.6)
    box(body,0x8a8790,d*1.18,3.08,.3,.04,.22,L-1.6)
    // Window pillars, inside and out, with the window seat (z -1) in the middle of a pane.
    for(let z=-5.75;z<L/2-.5;z+=1.9){box(body,0x2a2830,d*1.21,2.6,z,.08,1.32,.1);box(body,purple,d*1.276,2.6,z,.02,1.32,.12)}
    box(body,0x2a2830,d*1.15,2.3,-L/2+.15,.2,1.9,.2)
  }
  for(let z=-L/2+2.3;z<L/2-.6;z+=.86)for(const x of [-.86,-.42,.42,.86]){
    box(body,cloth,x,floor+.45,z,.42,.12,.46)
    box(body,cloth,x,floor+.8,z+.24,.42,.66,.1)
    box(body,o.rest,x,floor+1.06,z+.25,.34,.12,.11)
    box(body,0x23262e,x,floor+.2,z,.08,.4,.08)
  }
  box(body,0x23262e,0,floor+.55,-L/2+.55,2.3,.5,.7)
  box(body,trim,0,2.25,L/2-.28,2.4,1.9,.06)
  box(body,0x7c6a4a,-.6,floor+.1,-L/2+1.5,.55,.06,.9)
  batch(body)
  for(const d of [-1,1])livery(g,d,o)
  display(g,ref+'  '+to,-L/2-.06,Math.PI)
  display(g,ref+'  '+to,L/2+.06,0)
  return g
}
export const kind={name:'Kiirtigu',title:'coach',length:L,sections:1,side:1.75,floor,tag:2.1,build}
