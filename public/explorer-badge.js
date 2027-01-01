// B2102: the badge: a shield on the back of whoever knows a whole town (q.badge, the town's name, from the server).
import {T} from './art.js'
import {badge as lights} from './hiiu-badge-rules.js' // B2417
import {badgeOf} from './explorer-rules.js'
const faces=new Map()
function face(name){
  let t=faces.get(name);if(t)return t
  const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d'),b=badgeOf(name)
  const shield=s=>{g.beginPath();g.moveTo(64-56*s,14+10*(1-s));g.lineTo(64+56*s,14+10*(1-s));g.lineTo(64+56*s,84);g.quadraticCurveTo(64+52*s,126,64,80+70*s);g.quadraticCurveTo(64-52*s,126,64-56*s,84);g.closePath()}
  shield(1);g.fillStyle=b.gold?'#ffca28':'#f4f1e6';g.fill()
  g.save();shield(.88);g.clip();g.fillStyle=b.dark;g.fillRect(0,0,128,160);g.fillStyle=b.pale
  if(b.shape===0)g.fillRect(0,0,128,40);else if(b.shape===1)g.fillRect(0,112,128,48);else if(b.shape===2){g.beginPath();g.moveTo(0,0);g.lineTo(64,0);g.lineTo(0,80);g.fill()}
  else if(b.shape===3){for(let k=0;k<3;k++)g.fillRect(0,112+k*14,128,7)}else{g.beginPath();g.moveTo(0,130);g.lineTo(64,100);g.lineTo(128,130);g.lineTo(128,160);g.lineTo(0,160);g.fill()}
  if(name===lights){g.fillStyle='#16324a';g.fillRect(0,0,128,160);g.fillStyle='#3f8f7a';g.fillRect(0,104,128,56);for(const [x,h,w,c] of [[34,46,15,'#f4f1e6'],[64,68,13,'#e0564a'],[94,54,12,'#f4f1e6']]){g.fillStyle=c;g.beginPath();g.moveTo(x-w,112);g.lineTo(x-w*.5,112-h);g.lineTo(x+w*.5,112-h);g.lineTo(x+w,112);g.fill();g.fillStyle='#ffca28';g.fillRect(x-5,100-h,10,11)}}
  else{g.fillStyle='#fff';g.strokeStyle=b.dark;g.lineWidth=10;g.lineJoin='round';g.font='1000 78px DM, Arial';g.textAlign='center';g.textBaseline='middle';g.strokeText(b.letter,64,78);g.fillText(b.letter,64,78)}
  g.restore()
  t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  faces.set(name,t);return t
}
const plate=new T.PlaneGeometry(.3,.375),stuff=new Map()
export function backBadge(body,name){
  let m=stuff.get(name);if(!m)stuff.set(name,m=new T.MeshStandardMaterial({map:face(name),transparent:true,alphaTest:.4,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}))
  const o=new T.Mesh(plate,m),on=body.userData.joints?.body||body
  o.name='explorer badge';o.userData.shared=true
  o.position.set(0,1.34,.3);on.add(o);return o
}
