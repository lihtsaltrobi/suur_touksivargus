// B2378: the painted map of Hiiumaa on the board at Heltermaa (hiiu-map-rules.js): one picture, painted when the harbour's tile is first built.
import {T} from './art.js'
import {paper,brief,lettered} from './paper.js'
import {land,sights,todo,here,on,high} from './hiiu-map-rules.js'

const W=1280,H=Math.round(W*high)
function paint(canvas){
  canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),at=(x,z)=>{const [u,v]=on(x,z);return [u*W,v*H]}
  c.fillStyle='#a9cbd6';c.fillRect(0,0,W,H);c.lineJoin='round'
  const shore=()=>{c.beginPath();for(const r of land){r.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at(...q)));c.closePath()}}
  for(const [w,t] of [[26,'#b7d5dd'],[12,'#c8e0e4']]){shore();c.strokeStyle=t;c.lineWidth=w;c.stroke()}
  shore();c.fillStyle='#dfe3c0';c.fill();c.strokeStyle='#6f7f6a';c.lineWidth=2.5;c.stroke()
  c.textBaseline='middle';c.fillStyle='#2f4a52';c.textAlign='left';c.font='800 74px DM, Arial, sans-serif';c.fillText('Hiiumaa',46,70);c.font='600 30px DM, Arial, sans-serif';c.fillText('Mida saarel vaadata',50,126)
  const mark=(x,y,t,colour)=>{c.beginPath();c.arc(x,y,20,0,7);c.fillStyle=colour;c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fillStyle='#fff';c.textAlign='center';c.font='800 22px DM, Arial, sans-serif';c.fillText(t,x,y+1)}
  const name=(x,y,t,side,colour='#22343a')=>{const o={r:[30,0,'left'],l:[-30,0,'right'],t:[0,-35,'center'],b:[0,36,'center']}[side];c.textAlign=o[2];c.font='700 31px DM, Arial, sans-serif';c.lineWidth=6;c.strokeStyle='rgba(240,243,226,.92)';c.strokeText(t,x+o[0],y+o[1]);c.fillStyle=colour;c.fillText(t,x+o[0],y+o[1])}
  sights.forEach(([x,z,t,,side])=>name(...at(x,z),t,side));name(...at(...here),'Oled siin','t','#a3281f')
  sights.forEach(([x,z],i)=>mark(...at(x,z),String(i+1),'#2f6f5a'));mark(...at(...here),'•','#c0392f')
  // B2417: what there is to do, in the corner where there is only sea.
  const bx=46,by=H-236;c.textAlign='left';c.fillStyle='#2f4a52';c.font='800 34px DM, Arial, sans-serif';c.fillText('Mida saarel teha',bx,by)
  todo.forEach(([,,t],i)=>{const y=by+52+i*48;mark(bx+20,y,'ABC'[i],'#a3571f');c.textAlign='left';c.fillStyle='#22343a';c.font='700 30px DM, Arial, sans-serif';c.fillText(t,bx+54,y+1)})
  {const [x,y]=at(todo[0][0],todo[0][1]);mark(x-16,y+20,'A','#a3571f');mark(x+30,y+8,'B','#a3571f')}
  return canvas
}
let material=null
export function mapMaterial(){
  if(material)return material
  const canvas=paint(paper()),again=()=>paint(canvas),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;brief([map],again);lettered(()=>{again();map.needsUpdate=true})
  return material=new T.MeshStandardMaterial({map,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
}
// The sheet, w wide, its middle at the origin and its face to +z.
export function mapSheet(parent,w){const m=new T.Mesh(new T.PlaneGeometry(w,w*high),mapMaterial());m.receiveShadow=true;m.name='Hiiumaa kaart';parent.add(m);return m}
