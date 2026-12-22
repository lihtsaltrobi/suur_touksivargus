// B978: the sign 611 "Ülekäigurada" at an unsignalled zebra (crossings-rules.js signSpots): a blue square with a white
// triangle and a walker on the stripes, back to back with its mirror 612, on a grey pole by the kerb. One instanced
// mesh a tile on one shared geometry, texture and material: a single draw call for all its signs.
import {T} from './art.js'

let shared=null
function parts(){
  if(shared)return shared
  // 64 px of sign over 16 px of grey for the pole.
  const c=document.createElement('canvas');c.width=64;c.height=80
  const g=c.getContext('2d')
  g.fillStyle='#8d9196';g.fillRect(0,64,64,16)
  g.fillStyle='#f4f4f0';g.fillRect(0,0,64,64)
  g.fillStyle='#1f5bb5';g.fillRect(3,3,58,58)
  g.fillStyle='#ffffff';g.beginPath();g.moveTo(32,8);g.lineTo(58,56);g.lineTo(6,56);g.closePath();g.fill()
  g.fillStyle='#111';for(let k=0;k<4;k++)g.fillRect(14+k*10,50,6,4) // the stripes
  g.strokeStyle='#111';g.lineWidth=3.2;g.lineCap='round'
  g.beginPath();g.arc(33,22,3.6,0,Math.PI*2);g.fillStyle='#111';g.fill()
  g.beginPath();g.moveTo(32,27);g.lineTo(29,38);g.moveTo(29,38);g.lineTo(23,47);g.moveTo(29,38);g.lineTo(36,46);g.moveTo(31,29);g.lineTo(25,35);g.moveTo(31,29);g.lineTo(38,34);g.stroke()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  // The pole and the plate in one geometry: the pole's faces take the grey, the plate's front and back the sign
  // (the back shows it mirrored, as 612 stands back to back with 611).
  // The plate is thicker than the pole (road-signs.js draws a .07 one here under more signs) and stands round it, so the
  // pole runs over neither face (B1760).
  const pole=new T.BoxGeometry(.06,2.6,.06).translate(0,1.3,0).toNonIndexed(),plate=new T.BoxGeometry(.6,.6,.09).translate(0,2.35,0).toNonIndexed()
  const puv=pole.attributes.uv;for(let i=0;i<puv.count;i++)puv.setXY(i,.5,.1)
  const quv=plate.attributes.uv;for(let i=0;i<quv.count;i++)quv.setY(i,.2+quv.getY(i)*.8)
  const geo=new T.BufferGeometry()
  for(const name of ['position','normal','uv'])geo.setAttribute(name,new T.Float32BufferAttribute([...pole.attributes[name].array,...plate.attributes[name].array],pole.attributes[name].itemSize))
  pole.dispose();plate.dispose()
  shared={geo,material:new T.MeshStandardMaterial({map,roughness:.6})}
  return shared
}
const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0)
// The signs of a tile into g; spots [{x, z, a}] (a: the heading the sign faces), ground(x, z) the height there.
export function signArt(g,spots,ground){
  if(!spots.length)return null
  const {geo,material}=parts(),mesh=new T.InstancedMesh(geo,material,spots.length)
  spots.forEach(({x,z,a},i)=>{q.setFromAxisAngle(up,a);mesh.setMatrixAt(i,m.compose(v.set(x,ground(x,z),z),q,one))})
  mesh.name='Ülekäigurajamärgid';mesh.castShadow=false;mesh.receiveShadow=false
  mesh.computeBoundingSphere()
  g.add(mesh)
  return mesh
}
