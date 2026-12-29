// B2080: the wheel of a roulette table: the part that turns (the ring of numbers, 37 pockets with brass between them, the cone, the turret), the ball and
// its shade, the marker the dealer puts on the number. The bowl round it is the table's (pieces.js roulette). One set of shapes for both tables.
import {T} from '../../../art.js'
import {paper} from '../../../paper.js'
import {order,colourOf} from '../../../roulette-rules.js'
import {Mold,rgb,mix} from '../mold.js'
import {P,brass,tamm} from '../tamm.js'
import {TAU,POCKET,BALL} from './ball.js'

const paint={roheline:0x17824c,punane:0xc4242c,must:0x17191f}
let kit=null
function strip(){
  const n=80,c=paper(37*n,104),g=c.getContext('2d')
  order.forEach((v,i)=>{g.fillStyle='#'+paint[colourOf(v)].toString(16).padStart(6,'0');g.fillRect(i*n,0,n,104);g.fillStyle='#fff';g.font='700 62px Fredoka, Nunito, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(v,i*n+n/2,56);g.fillStyle='#e8c878';g.fillRect(i*n-2,0,4,104)})
  g.fillStyle='#e8c878';g.fillRect(0,0,37*n,5);g.fillRect(0,99,37*n,5)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=T.RepeatWrapping;return t
}
function make(phone){
  const o={detail:phone?.7:1,step:9},m=new Mold(o),s=new Mold(o),up=(p,n)=>{const k=.62+.38*Math.max(0,n[1]);return [k,k*.97,k*.9]}
  const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r]
  // The ring of numbers leans inwards; clockwise as they are read, so the picture runs against the angle.
  const ring=new T.BufferGeometry(),N=phone?74:148,pos=[],uv=[],ix=[]
  for(let i=0;i<=N;i++){const a=-i/N*TAU+POCKET/2,u=i/N;pos.push(...at(a,.502,.064),...at(a,.402,.05));uv.push(u,1,u,0);if(i<N){const b=i*2;ix.push(b,b+2,b+1,b+1,b+2,b+3)}}
  ring.setAttribute('position',new T.Float32BufferAttribute(pos,3));ring.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ring.setIndex(ix)
  // The pockets: a floor in the number's colour, the walls at both ends, a brass fret between two.
  order.forEach((v,i)=>{
    const c=rgb(paint[colourOf(v)]),dark=mix(c,0x000000,.45),a=-i*POCKET,l=a-POCKET/2,r=a+POCKET/2
    m.quad(at(l,.4,.024),at(r,.4,.024),at(r,.305,.024),at(l,.305,.024),c,{ks:[c,c,dark,dark]})
    m.quad(at(r,.402,.05),at(l,.402,.05),at(l,.4,.024),at(r,.4,.024),dark);m.quad(at(l,.305,.024),at(r,.305,.024),at(r,.3,.052),at(l,.3,.052),dark)
    s.at(0,0,0,l,()=>{s.quad([-.004,.05,.402],[.004,.05,.402],[.003,.05,.3],[-.003,.05,.3],brass);s.quad([-.004,.024,.402],[-.004,.05,.402],[-.003,.05,.3],[-.003,.024,.3],brass);s.quad([.004,.05,.402],[.004,.024,.402],[.003,.024,.3],[.003,.05,.3],brass)})
  })
  s.lathe(P.wood,0,0,0,[[.3,.052],[.24,.072],[.13,.098],[.06,.105]],36);s.ring(P.metal,0,.053,0,.302,.006,48,4);s.ring(P.metal,0,.066,0,.504,.006,60,4)
  for(let i=0;i<8;i++)s.at(0,0,0,i*TAU/8,()=>s.quad([-.006,.0745,.232],[.006,.0745,.232],[.003,.1,.13],[-.003,.1,.13],brass))
  s.lathe(P.metal,0,.095,0,[[.075,0],[.07,.02],[.03,.04],[.026,.09],[.045,.105],[.045,.118],[.025,.13],[.018,.17],[.034,.19],[.03,.208],[0,.22]],14)
  for(let i=0;i<4;i++)s.at(0,.185,0,i*Math.PI/2,()=>{s.tube(P.metal,[[0,0,.02],[0,.004,.12]],.009,6);s.ball(P.metal,0,.004,.128,.017,8)})
  const flat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}),matcap=tamm.matcap(),shine=new T.MeshMatcapMaterial({vertexColors:true,fog:false,matcap,side:T.DoubleSide})
  const d=new Mold(o);d.lathe(0xf0b54a,0,0,0,[[.036,0],[.036,.012],[.014,.026],[.012,.07],[.024,.086],[.02,.104],[0,.112]],14)
  const e=new Mold(o);e.ball(0xffffff,0,0,0,BALL,phone?10:16)
  return {ring,numbers:new T.MeshBasicMaterial({map:strip(),fog:false,color:0xf2e6d2,side:T.DoubleSide}),pockets:m.mesh(flat,up,'Pesad'),brass:s.mesh(shine,null,'Ratas'),marker:d.mesh(shine,null,'Tähis'),ball:e.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false}),(p,n)=>{const k=Math.min(1,.74+.4*Math.max(0,n[1]*.8+n[0]*.3));return [k,k,k]},'Kuul'),
    shade:new T.Mesh(new T.CircleGeometry(BALL*1.25,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.42,depthWrite:false,fog:false}))}
}
// {g, turn(a), ball, shade, marker}: everything hangs in g, the middle of the wheel on the table.
export function wheel(root,phone){
  kit??=make(phone);const g=new T.Group(),rotor=new T.Group(),like=m=>{const q=new T.Mesh(m.geometry,m.material);q.userData.own=q.userData.shared=true;q.castShadow=q.receiveShadow=false;q.name=m.name;return q}
  const numbers=new T.Mesh(kit.ring,kit.numbers);numbers.userData.own=numbers.userData.shared=true;numbers.name='Numbrid';rotor.add(numbers,like(kit.pockets),like(kit.brass))
  const ball=like(kit.ball),shade=like(kit.shade),marker=like(kit.marker);shade.renderOrder=3;marker.visible=false;g.add(rotor,ball,shade,marker);g.name='Rulett';root.add(g)
  return {g,rotor,ball,shade,marker}
}
