// B1787: the player's umbrella, of the same make and size as the passers-by's (weather-npc.js: the stick stands up from
// the hand, the canopy over it, a wider flat cone upwards when the wind has turned it), with ribs, a crook and a canopy
// that can carry a pattern. All eight are painted on one sheet and drawn with one material; each is one mesh.
import {T} from './art.js'
import {kinds,LEVELS} from './umbrella-rules.js'

// ---- The shape: loose triangles, each corner with its place on the umbrella's own square of the sheet (0..1, the canopy
// seen from above; the corners of the square hold the plain colours of the rest).
export const top=1.09,radius=.75,deep=.27
const R=.47,spots={metal:[.045,.045],wood:[.955,.045],white:[.045,.955],black:[.955,.955]}
const canopyAt=(t,inverted)=>inverted?top-.13+.34*t**1.4:top-deep*t**1.75
const shapes=new Map()
export function shape(id,inverted=false){
  const key=id+(inverted?'-out':'')
  if(shapes.has(key))return shapes.get(key)
  const at=[],uv=[]
  const tri=(...v)=>{for(const [x,y,z,u,w] of v){at.push(x,y,z);uv.push(u,w)}}
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)}
  const wide=inverted?.78:1,rings=4,cuts=2
  const point=(t,k)=>{ // t: from the middle to the rim; k: round, in ribs
    const i=Math.floor(k),f=k-i,a=i*Math.PI/4,b=a+Math.PI/4,pull=1-.09*4*f*(1-f)*t*t
    const x=(Math.cos(a)*(1-f)+Math.cos(b)*f)*pull*t,z=(Math.sin(a)*(1-f)+Math.sin(b)*f)*pull*t
    return [x*radius*wide,canopyAt(t,inverted)+.022*4*f*(1-f)*t*t,z*radius*wide,.5+x*R,.5+z*R]
  }
  for(let k=0;k<8*cuts;k++)for(let r=0;r<rings;r++){
    const a=point(r/rings,k/cuts),b=point((r+1)/rings,k/cuts),c=point((r+1)/rings,(k+1)/cuts),d=point(r/rings,(k+1)/cuts)
    if(r)quad(a,d,c,b);else tri(a,c,b)
  }
  // Tubes: the stick with its tip, the crook under the hand, the struts from the stick to the ribs.
  const tube=(a,b,w,spot,n=4)=>{
    const d=new T.Vector3().subVectors(b,a).normalize(),u=new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize(),v=new T.Vector3().crossVectors(d,u)
    const c=(p,i)=>{const q=i/n*Math.PI*2;return [p.x+w*(u.x*Math.cos(q)+v.x*Math.sin(q)),p.y+w*(u.y*Math.cos(q)+v.y*Math.sin(q)),p.z+w*(u.z*Math.cos(q)+v.z*Math.sin(q)),...spots[spot]]}
    for(let i=0;i<n;i++)quad(c(a,i),c(a,i+1),c(b,i+1),c(b,i))
  }
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  tube(V(0,.05,0),V(0,top+.07,0),.015,'metal')
  tube(V(0,-.09,0),V(0,.09,0),.021,'wood',5)
  let last=V(0,-.09,0)
  for(let i=1;i<=4;i++){const q=i*Math.PI/4,n=V(0,-.09-.05*Math.sin(q),.05*(1-Math.cos(q)));tube(last,n,.019,'wood',5);last=n}
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,t=.55,y=canopyAt(t,inverted)-.012,r=t*radius*wide
    tube(V(0,inverted?top-.3:top-.36,0),V(Math.cos(a)*r,y,Math.sin(a)*r),.006,'metal',3)
  }
  if(id===8){ // the frog looks forward from the top of its head
    const ball=(x,y,z,r,spot)=>{
      const g=new T.IcosahedronGeometry(r,1),p=g.attributes.position
      for(let i=0;i<p.count;i++){at.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);uv.push(...spots[spot])}
      g.dispose()
    }
    const t=.52,y=canopyAt(t,inverted)+.055
    for(const d of [-1,1]){ball(d*.2,y,-.24,.092,'white');ball(d*.2,y+.022,-.306,.048,'black')}
  }
  const s={at:new Float32Array(at),uv:new Float32Array(uv)};shapes.set(key,s)
  return s
}
const columns=4,rows=2,cell=256
// Its square on the sheet: column and row.
const square=id=>[(id-1)%columns,Math.floor((id-1)/columns)]
const geometries=new Map()
export function geometry(id,inverted=false){
  const key=id+(inverted?'-out':'')
  if(!geometries.has(key)){
    const {at,uv}=shape(id,inverted),[i,j]=square(id),g=new T.BufferGeometry(),on=new Float32Array(uv.length)
    for(let k=0;k<uv.length;k+=2){on[k]=(i+uv[k])/columns;on[k+1]=1-(j+uv[k+1])/rows}
    g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('uv',new T.BufferAttribute(on,2))
    g.computeVertexNormals();g.boundingSphere=new T.Sphere(new T.Vector3(0,.55,0),.95)
    geometries.set(key,g)
  }
  return geometries.get(key)
}

// ---- The sheet. Each paints its square of n pixels; forward (-z) is up.
const wedge=(c,n,i,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(n/2,n/2);c.arc(n/2,n/2,n*.5,i*Math.PI/4,(i+1)*Math.PI/4+.01);c.fill()}
const full=(c,n,color)=>{c.fillStyle=color;c.beginPath();c.arc(n/2,n/2,n*.5,0,7);c.fill()}
const dot=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function cornflower(c,x,y,r,turn){
  for(let i=0;i<9;i++){
    c.save();c.translate(x,y);c.rotate(turn+i*Math.PI*2/9);c.fillStyle=i%2?'#3f63d8':'#2c4cc0'
    c.beginPath();c.moveTo(0,0);c.lineTo(-r*.27,-r*.8);c.lineTo(-r*.1,-r*.72);c.lineTo(0,-r);c.lineTo(r*.1,-r*.72);c.lineTo(r*.27,-r*.8);c.fill();c.restore()
  }
  dot(c,x,y,r*.27,'#5b2a86');dot(c,x,y,r*.12,'#c79be8')
}
const paint={
  1(c,n){full(c,n,'#24262f');for(let i=0;i<8;i+=2)wedge(c,n,i,'#2b2e39')},
  2(c,n){full(c,n,'#f5bd16');for(let i=0;i<8;i+=2)wedge(c,n,i,'#fac92e')},
  3(c,n){full(c,n,'#c4242b');for(let i=0;i<8;i+=2)wedge(c,n,i,'#d13038')},
  4(c,n){full(c,n,'rgba(205,232,245,.34)');c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=n*.03;ring(c,n,.452)},
  5(c,n){
    full(c,n,'#e2558a')
    for(const [r,k,size] of [[0,1,.034],[.15,6,.032],[.27,10,.036],[.385,14,.038]])for(let i=0;i<k;i++){const a=(i+(k%4?.5:0))*Math.PI*2/k;dot(c,n/2+Math.cos(a)*r*n,n/2+Math.sin(a)*r*n,size*n,'#fff6ee')}
  },
  6(c,n){['#d9333b','#ee7f22','#f7cf2f','#4cab4c','#2fa3b8','#2f63c4','#5a3fa8','#a53d97'].forEach((q,i)=>wedge(c,n,i,q))},
  7(c,n){
    full(c,n,'#f6f3e6')
    c.strokeStyle='#5d9a55';c.lineWidth=n*.012
    for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;c.beginPath();c.moveTo(n/2+Math.cos(a)*n*.13,n/2+Math.sin(a)*n*.13);c.quadraticCurveTo(n/2+Math.cos(a+.2)*n*.22,n/2+Math.sin(a+.2)*n*.22,n/2+Math.cos(a)*n*.3,n/2+Math.sin(a)*n*.3);c.stroke()}
    for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;cornflower(c,n/2+Math.cos(a)*n*.315,n/2+Math.sin(a)*n*.315,n*.105,a+Math.PI/2)}
    cornflower(c,n/2,n/2,n*.1,0)
  },
  8(c,n){
    full(c,n,'#58ad3f');for(let i=0;i<8;i+=2)wedge(c,n,i,'#64ba49')
    for(const [x,y,r] of [[.3,.66,.035],[.68,.7,.045],[.5,.79,.03],[.2,.5,.03],[.8,.52,.028]])dot(c,x*n,y*n,r*n,'#3f8f2e')
    // The mouth and the nostrils at the front, under the eyes.
    c.strokeStyle='#2c5a21';c.lineWidth=n*.02;c.lineCap='round';c.beginPath();c.arc(n/2,n*.5,n*.385,Math.PI*1.32,Math.PI*1.68);c.stroke()
    dot(c,.465*n,.2*n,n*.011,'#2c5a21');dot(c,.535*n,.2*n,n*.011,'#2c5a21')
  }
}
function ring(c,n,r){c.beginPath();for(let i=0;i<=8;i++)c.lineTo(n/2+Math.cos(i*Math.PI/4)*n*r,n/2+Math.sin(i*Math.PI/4)*n*r);c.stroke()}
export function paintSquare(c,id,n){
  c.save();paint[id](c,n)
  // The seams over the ribs.
  c.strokeStyle=id===4?'rgba(255,255,255,.8)':'rgba(20,20,40,.28)';c.lineWidth=n*.008
  for(let i=0;i<8;i++){c.beginPath();c.moveTo(n/2,n/2);c.lineTo(n/2+Math.cos(i*Math.PI/4)*n*.47,n/2+Math.sin(i*Math.PI/4)*n*.47);c.stroke()}
  for(const [spot,color] of [['metal','#7d828c'],['wood','#7a4b2a'],['white','#fbfaf3'],['black','#15161c']]){c.fillStyle=color;const [u,v]=spots[spot];c.fillRect((u<.5?0:.91)*n,(v<.5?0:.91)*n,n*.09,n*.09)}
  c.restore()
}
let sheet=null
function texture(){
  if(sheet)return sheet
  const canvas=document.createElement('canvas');canvas.width=columns*cell;canvas.height=rows*cell
  const c=canvas.getContext('2d')
  for(const {id} of kinds){const [i,j]=square(id);c.save();c.beginPath();c.rect(i*cell,j*cell,cell,cell);c.clip();c.translate(i*cell,j*cell);paintSquare(c,id,cell);c.restore()}
  sheet=new T.CanvasTexture(canvas);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4
  return sheet
}
// One material for all, and one for each step of see-through (LEVELS) for the see-through umbrella and one near the
// camera; all of these share their program. One pass, so it stays one draw call.
const materials=[]
export function material(id,level=LEVELS){
  const clear=id===4||level<LEVELS,i=clear?level:0
  return materials[i]??=new T.MeshStandardMaterial({map:texture(),side:T.DoubleSide,flatShading:true,roughness:.62,
    transparent:clear,opacity:clear?level/LEVELS:1,forceSinglePass:true})
}

// ---- A picture of one for the choice: the same triangles laid on a small canvas, seen a little from above.
export function portrait(canvas,id){
  const n=canvas.width,c=canvas.getContext('2d'),{at,uv}=shape(id),tile=document.createElement('canvas'),size=192
  tile.width=tile.height=size;paintSquare(tile.getContext('2d'),id,size)
  const tip=.42,turn=.2,C=Math.cos(tip),S=Math.sin(tip),k=n*.74,list=[]
  for(let i=0;i<at.length;i+=9){
    const p=[0,1,2].map(j=>{
      const x0=at[i+3*j],y=at[i+3*j+1]-.5,z0=at[i+3*j+2],x=x0*Math.cos(turn)-z0*Math.sin(turn),z=x0*Math.sin(turn)+z0*Math.cos(turn)
      // The front (-z) towards the one who looks.
      return {x:n/2-x*k,y:n*.5-(y*C-z*S)*k,d:y*S+z*C,u:uv[(i/3+j)*2]*size,v:uv[(i/3+j)*2+1]*size}
    })
    const e=[0,1,2].map(q=>at[i+3+q]-at[i+q]),f=[0,1,2].map(q=>at[i+6+q]-at[i+q]),m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...m)||1
    list.push({p,d:p.reduce((s,q)=>s+q.d,0),shade:Math.abs(m[0]*.35+m[1]*.85-m[2]*.4)/l})
  }
  list.sort((a,b)=>b.d-a.d);c.clearRect(0,0,n,n)
  for(const {p:[a,b,e],shade} of list){
    const den=(b.u-a.u)*(e.v-a.v)-(e.u-a.u)*(b.v-a.v),mx=(a.x+b.x+e.x)/3,my=(a.y+b.y+e.y)/3
    c.save();c.beginPath()
    for(const q of [a,b,e]){const l=Math.hypot(q.x-mx,q.y-my)||1,g=1+.6/l;c.lineTo(mx+(q.x-mx)*g,my+(q.y-my)*g)}
    c.closePath()
    if(Math.abs(den)<1e-3){ // one plain colour
      const [r,g,h,o]=tile.getContext('2d').getImageData(Math.min(size-1,a.u|0),Math.min(size-1,a.v|0),1,1).data
      c.fillStyle=`rgba(${r},${g},${h},${o/255})`;c.fill()
    }else{
      c.clip()
      const A=((b.x-a.x)*(e.v-a.v)-(e.x-a.x)*(b.v-a.v))/den,B=((b.y-a.y)*(e.v-a.v)-(e.y-a.y)*(b.v-a.v))/den
      const D=((e.x-a.x)*(b.u-a.u)-(b.x-a.x)*(e.u-a.u))/den,E=((e.y-a.y)*(b.u-a.u)-(b.y-a.y)*(e.u-a.u))/den
      c.transform(A,B,D,E,a.x-A*a.u-D*a.v,a.y-B*a.u-E*a.v);c.drawImage(tile,0,0)
    }
    c.restore();c.save();c.beginPath();for(const q of [a,b,e])c.lineTo(q.x,q.y);c.closePath()
    c.fillStyle=`rgba(12,16,40,${(id===4?.12:.42)*(1-Math.min(1,shade))})`;c.fill();c.restore()
  }
}
