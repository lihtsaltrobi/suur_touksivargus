// B2092: the world under the sea's surface. While the eye is below it nothing of the town is drawn: the scene's own things are put out
// of the picture after everything else of the frame is done, and are back before the next one begins, so nobody ever sees the town's
// underside. What is drawn instead (deep-art.js) is the water, the floor, the plants, the animals and the hulls above (deep-rules.js
// says where they are). Nothing of it is loaded, kept or worked out while one is on land or on the water without a submarine.
import * as T from './kit/shaded.js'
import {isWebGPU} from './renderer-rules.js'
import {waterline,ships} from './yacht.js'
import {afloat} from './ships.js'
import {mineOf} from './own-craft-state.js'
import {boats,quay,surface} from './boat-rules.js'
import {daylightAt,sunWay} from './clock.js'
import {skyNow} from './view.js'
import {tide} from './sea.js'
import {today} from './weather.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,w,p,net,scene,camera,renderer,seldom} from './game.js'

let R=null,A=null,asked=false,made=null
// Those who may go under ask for it early: the files, the programs and the first squares of the floor are ready before the splash.
export function prepare(){
  if(asked)return !!made
  asked=true
  Promise.all([import('./deep-rules.js'),import('./deep-art.js')]).then(([r,a])=>{R=r;A=a;make()},e=>{asked=false;console.warn('deep',e)})
  return false
}
export const rules=()=>R
export const art=()=>A
export const root=()=>made?.root
// Lamps in the water, the nearest two: set anew in every picture by sub.js.
const lamps=[]
export function lamp(x,y,z,wx,wy,wz,s){const l=lamps[lamps.n]||(lamps[lamps.n]={});l.x=x;l.y=y;l.z=z;l.wx=wx;l.wy=wy;l.wz=wz;l.s=s;lamps.n++}
lamps.n=0
// What the fish keep away from: {x,y,z,r}.
export const scares=[];scares.n=0
export function scare(x,y,z,r){const s=scares[scares.n]||(scares[scares.n]={});s.x=x;s.y=y;s.z=z;s.r=r;scares.n++}

const reach=()=>G.quality>=2?2:3 // squares to every side
const share=()=>G.quality>=2?.5:G.quality>=1?.75:1
function make(){
  const g=new T.Group();g.name='Vee all';g.visible=false;scene.add(g)
  const material=A.floorMaterial(),squares=[]
  for(let i=0;i<49;i++){const s=new A.Square(material);s.o.receiveShadow=s.o.castShadow=false;g.add(s.o);squares.push(s)}
  const dome=A.dome(),top=A.ceiling(),motes=A.motes(G.quality>=2?320:700)
  g.add(dome,top,motes)
  const many={raim:46*5,kilu:60*4,ahven:9*6,tursk:3*5,lohe:4*5,lest:3*6,meduus:14*6,hyljes:4},fish={}
  for(const [k,n] of Object.entries(many)){
    const wag={raim:11,kilu:13,ahven:7,tursk:5,lohe:9,lest:3,hyljes:4}[k],o=new T.InstancedMesh(A.animals[k](),A.body({wag:wag||false,shine:['raim','kilu','lohe'].includes(k)?.8:.15,both:k==='meduus'}),n)
    o.frustumCulled=false;o.count=0;o.name=R.kinds[k].name;o.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(o);fish[k]=o
  }
  const hulls=new T.InstancedMesh(A.hull(),A.body({shine:.1}),24);hulls.frustumCulled=false;hulls.count=0;hulls.name='Laevakered';hulls.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(hulls)
  const foam=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),A.bubble(),MOST);foam.frustumCulled=false;foam.renderOrder=5;foam.count=0;foam.name='Mullid';foam.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(foam)
  made={root:g,squares,dome,top,motes,fish,hulls,foam,shoals:[],cell:'',t:0,parts:[dome,top,motes,hulls,foam,...Object.values(fish)]}
}
// The programs, once the first square is there: behind the back of whoever still sails on the surface.
let warm=0
function warmUp(){
  if(warm||!made.squares[0].o.visible)return
  warm=1
  const was=[];made.root.traverse(o=>{if(o.isInstancedMesh&&!o.count){was.push(o);o.count=1}})
  const v=made.root.visible;made.root.visible=true
  const done=()=>{warm=1.5}
  try{Promise.resolve(renderer.compileAsync(made.root,camera,scene)).then(done,done)}catch{done()}
  made.root.visible=v;for(const o of was)o.count=0
}
// A program's first use and a square's points on their way to the card stop the picture for a moment, all of them together for a
// quarter of a second just as one goes under. So while one still sails, one piece a picture is drawn ahead: three points of it, under
// the opaque sea where nobody sees them.
let tried=0,shown=null
const was={start:0,count:0,cull:true,many:0,at:new T.Vector3()},hid=[]
// B2212: what others hang into the root (boats, wrecks, the grab) is drawn ahead as well: meshes, however deep in groups.
export function parts(...list){made?.parts.push(...list)}
// A corner of a triangle in a paint: its program is ready before the first thing that wears it is seen.
export function probe(material){
  const g=new T.BufferGeometry();for(const k of ['position','normal','color'])g.setAttribute(k,new T.Float32BufferAttribute([0,0,0,.01,0,0,0,.01,0],3))
  const o=new T.Mesh(g,material);o.name='Proov';o.visible=false;made.root.add(o);parts(o);return o
}
function ahead(sea){
  const M=made;let o=M.parts[tried];if(o)tried++;else{warm=2;for(const s of M.squares)if(s.fresh){s.fresh=false;o=s.o;break}}
  let r=o;while(r&&r!==M.root)r=r.parent
  if(!r)return
  const g=o.geometry;shown=o;was.start=g.drawRange.start;was.count=g.drawRange.count;was.cull=o.frustumCulled;was.many=o.count;was.at.copy(o.position)
  for(let k=o;k!==M.root;k=k.parent)for(const q of k.parent.children){hid.push(q,q.visible);q.visible=q===k}
  if(!o.matrixAutoUpdate);else if(o.parent===M.root)o.position.set(camera.position.x,sea-60,camera.position.z)
  g.setDrawRange(0,3);o.frustumCulled=false;if(o.isInstancedMesh)o.count=1
  M.root.visible=true
}
function unshow(){
  const o=shown;shown=null;o.geometry.setDrawRange(was.start,was.count);o.frustumCulled=was.cull;o.position.copy(was.at);if(o.isInstancedMesh)o.count=was.many
  for(let i=0;i<hid.length;i+=2)hid[i].visible=hid[i+1];hid.length=0;made.root.visible=false
}
// The squares round a place; the nearest that is missing is made, one a picture (more while nobody sees them).
const free=[]
function lay(x,z,sea,much=1){
  const c=R.cell,r=reach(),ci=Math.floor(x/c),cj=Math.floor(z/c),most=share(),span=2*r+1
  for(let n=0;n<much;n++){
    let best=null,d=1e9
    for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){
      let has=false;for(const s of made.squares)if(s.i===i&&s.j===j){has=true;break}
      if(has)continue
      const e=Math.hypot((i+.5)*c-x,(j+.5)*c-z);if(e<d){d=e;best=[i,j]}
    }
    if(!best)break
    let spare=null,far=-1
    for(let k=0;k<span*span;k++){const s=made.squares[k];if(s.i===null){spare=s;break}const e=Math.max(Math.abs(s.i-ci),Math.abs(s.j-cj));if(e>r&&e>far){far=e;spare=s}}
    if(!spare)break
    spare.fill(best[0],best[1],sea,most);spare.fresh=true
  }
  for(const s of made.squares)if(s.i!==null&&s.o.position.y!==sea){s.o.position.y=sea;s.o.updateMatrix();s.o.updateMatrixWorld(true)}
}

// ---- The animals: the shoals near the eye, each fish worked out from the clock.
const m=new T.Matrix4(),e=m.elements,at={x:0,z:0,a:0,up:0}
function put(o,x,y,z,a,tilt,s,roll=0){
  const n=o.count;if(n>=o.instanceMatrix.count)return
  const c=Math.cos(a)*s,k=Math.sin(a)*s,b=Math.cos(tilt),d=Math.sin(tilt),q=o.instanceMatrix.array,i=n*16,cr=Math.cos(roll),sr=Math.sin(roll)
  // Turned by a about y, then tilted about its own x, then rolled about its own z.
  const xx=c,xz=-k,yx=k*d,yy=b*s,yz=c*d,zx=k*b,zy=-d*s,zz=c*b
  q[i]=xx*cr+yx*sr;q[i+1]=yy*sr;q[i+2]=xz*cr+yz*sr;q[i+3]=0
  q[i+4]=yx*cr-xx*sr;q[i+5]=yy*cr;q[i+6]=yz*cr-xz*sr;q[i+7]=0
  q[i+8]=zx;q[i+9]=zy;q[i+10]=zz;q[i+11]=0
  q[i+12]=x;q[i+13]=y;q[i+14]=z;q[i+15]=1
  o.count=n+1
}
function swim(sea){
  const c=camera.position,W=R.wood,ci=Math.floor(c.x/W),cj=Math.floor(c.z/W),key=ci*7919+cj
  if(made.cell!==key){made.cell=key;made.shoals.length=0;for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const s=R.shoalOf(i,j);if(s)made.shoals.push(s)}}
  for(const k in made.fish)made.fish[k].count=0
  const t=net.now()/1000,part=share()
  for(const s of made.shoals){
    const k=R.kinds[s.kind],o=made.fish[s.kind];R.swimming(s,t,at)
    if(Math.hypot(at.x-c.x,at.z-c.z)>95)continue
    const flat=s.kind==='lest',jelly=s.kind==='meduus',base=flat?0:Math.max(1.2,R.depthAt(at.x,at.z)-at.up),n=Math.max(1,Math.round(k.many*(k.many>20?part:1)))
    // How the floor leans there, so that not every fish has to ask for it.
    const floor=flat?0:R.depthAt(at.x,at.z),gx=flat?0:(R.depthAt(at.x+4,at.z)-floor)/4,gz=flat?0:(R.depthAt(at.x,at.z+4)-floor)/4
    for(let i=0;i<n;i++){
      const h1=R.hash(s.seed,i,1),h2=R.hash(s.seed,i,2),h3=R.hash(s.seed,i,3),h4=R.hash(s.seed,i,4),r=k.spread*Math.sqrt(h1),turn=h2*6.283+(jelly?0:Math.sin(t*.23+h3*9)*.5)
      const along=Math.sin(turn)*r*(jelly?1:1.7),side=Math.cos(turn)*r+Math.sin(t*(.5+h4)+h3*20)*.25,ca=Math.cos(at.a),sa=Math.sin(at.a)
      let x=at.x+ca*side-sa*along,z=at.z-sa*side-ca*along,y=flat?-R.depthAt(x,z)+.06:-base+(h3-.5)*k.spread*(jelly?1.6:.8)+Math.sin(t*.7+h2*40)*.12,a=at.a+(h4-.5)*(jelly?6:.3)+Math.sin(t*1.3+h1*30)*.08
      for(let q=0;q<scares.n;q++){
        const f=scares[q],dx=x-f.x,dy=y+sea-f.y,dz=z-f.z,l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l>f.r||l<.01)continue
        const go=(f.r-l)*.85/l;x+=dx*go;z+=dz*go;y=Math.min(-.5,y+(flat?0:dy*go));a+=(Math.atan2(-dx,-dz)-a)*Math.min(1,(f.r-l)/f.r)
      }
      if(!flat){y=Math.min(y,-.5);const low=.6-floor-gx*(x-at.x)-gz*(z-at.z);if(y<low)y=low}
      const size=k.long*(.78+.44*h4)
      if(jelly){const beat=Math.sin(t*1.6+h1*9),sq=size*(1+.1*beat);put(o,x,y+beat*.05,z,a,Math.sin(t*.3+h2*9)*.35,sq)}
      else put(o,x,y,z,a,flat?0:Math.sin(t*.5+h2*12)*.09,size,s.kind==='hyljes'?Math.sin(t*.35)*.7:0)
    }
  }
  for(const k in made.fish){const o=made.fish[k];o.position.y=sea;o.visible=o.count>0;if(o.count){const a=o.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,o.count*16);a.needsUpdate=true}}
}
// ---- Bubbles: they rise, wobble and burst at the surface.
const MOST=90,rising=Array.from({length:MOST},()=>({x:0,y:0,z:0,s:0,t:0}));let next=0
export function bubble(x,y,z,s){const b=rising[next++%MOST];b.x=x;b.y=y;b.z=z;b.s=s;b.t=0}
function rise(sea,dt){
  const o=made.foam;o.count=0
  for(const b of rising){
    if(!b.s)continue
    b.t+=dt;b.y+=dt*(1.1+b.s*4);b.x+=Math.sin(b.t*5+b.s*90)*dt*.35;if(b.y>sea-.1||b.t>14){b.s=0;continue}
    put(o,b.x,b.y,b.z,0,0,b.s*(1+Math.min(1,b.t*.3)))
  }
  o.visible=o.count>0;if(o.count)o.instanceMatrix.needsUpdate=true
}
// ---- The hulls over one's head.
function hull(x,z,a,long,wide,deep,o){
  const n=o.count;if(n>=o.instanceMatrix.count||Math.hypot(x-camera.position.x,z-camera.position.z)>150+long/2)return
  const c=Math.cos(a),s=Math.sin(a),q=o.instanceMatrix.array,i=n*16
  q[i]=c*wide;q[i+1]=0;q[i+2]=-s*wide;q[i+3]=0;q[i+4]=0;q[i+5]=deep;q[i+6]=0;q[i+7]=0;q[i+8]=s*long;q[i+9]=0;q[i+10]=c*long;q[i+11]=0;q[i+12]=x;q[i+13]=.1;q[i+14]=z;q[i+15]=1
  o.count=n+1
}
export const draught=long=>long>90?6.5:long>30?3.2:1.1
function above(sea){
  const o=made.hulls;o.count=0
  for(const s of ships.values())if(s.pose)hull(s.pose.x,s.pose.z,s.pose.a,52,10.4,3.2,o)
  for(const l of afloat())for(const s of l)hull(s.x,s.z,s.a,s.length,s.beam,draught(s.length),o)
  for(const q of w.others)if(q.boat&&boats[q.boat]&&!boats[q.boat].sub){const b=boats[q.boat];hull(q.x,q.z,q.a,b.length,b.beam,1.1,o)}
  for(const v of mineOf(net.state,'boat'))if(v.owner==null&&!(v.wear>=3)&&!boats[v.type].sub){const b=boats[v.type];hull(v.x,v.z,v.a,b.length,b.beam,1.1,o)}
  for(const v of quay.moored)hull(v.x,v.z,v.a,boats[v.type].length,boats[v.type].beam,1.1,o)
  o.position.y=sea;o.visible=o.count>0;if(o.count){const a=o.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,o.count*16);a.needsUpdate=true}
}

// ---- Below or above.
const lampNames=[['dLampA','dWayA'],['dLampB','dWayB']]
export const near={on:false,x:0,z:0} // sub.js: somebody of this page is in a submarine here: the floor is kept ready
const kept=[],way=new T.Vector3()
let below=false,splash=null
function wash(){ // the water that runs over the eye as it goes through the surface
  if(!splash){splash=document.createElement('div');splash.id='deepwash';renderer.domElement.after(splash)}
  splash.animate([{opacity:.95},{opacity:.6,offset:.35},{opacity:0}],{duration:650,easing:'ease-out'})
}
onFrame(1.2,()=>{ // before anything of the new picture asks what is to be seen
  if(shown)unshow()
  if(!kept.length)return
  for(const o of kept)o.visible=true
  kept.length=0;if(made)made.root.visible=false
})
onFrame(990,dt=>{
  const city=!w.game&&p.room==='city',sea=waterline(),c=camera.position,under=city&&!!made&&c.y<sea&&(near.on||below)&&warm>=2
  if(made&&near.on&&!under){lay(near.x,near.z,sea,1);warmUp();if(warm>1)ahead(sea)}
  if(under!==below){below=under;G.deep=under;if(city)wash();sound.drown(under);if(under&&!lookedAt)lookedAt=performance.now()}
  if(!under){lamps.n=0;scares.n=0;return made?undefined:seldom}
  const u=A.u,day=daylightAt(G.minutes)
  u.dTime.value=(net.now()/1000)%4096;u.dSea.value=sea;u.dDay.value=.03+.97*day*(1-.45*(today.cloud||0))
  const s=sunWay(G.minutes);way.set(s.x,Math.max(.35,s.y)*1.35,s.z).normalize();u.dSun.value.copy(way)
  u.dSky.value.copy(skyNow.zenith).lerp(scene.fog.color,.5).multiplyScalar(1.15)
  for(const [k,to] of lampNames){
    let best=-1,d=1e9;for(let i=0;i<lamps.n;i++){const l=lamps[i],q=l.used?1e9:Math.hypot(l.x-c.x,l.y-c.y,l.z-c.z);if(q<d){d=q;best=i}}
    if(best<0||d>120){u[k].value.w=0;continue}
    const l=lamps[best];l.used=true;u[k].value.set(l.x,l.y,l.z,l.s);u[to].value.set(l.wx,l.wy,l.wz)
  }
  for(let i=0;i<lamps.n;i++)lamps[i].used=false
  lay(c.x,c.z,sea,1);for(const s of made.squares)s.fresh=false
  swim(sea);above(sea);rise(sea,dt)
  made.dome.position.copy(c);made.top.position.set(c.x,sea,c.z)
  lamps.n=0;scares.n=0
  for(const o of scene.children)if(o.visible&&!o.isLight&&o!==made.root){o.visible=false;kept.push(o)}
  made.root.visible=true
})
let lookedAt=0
export const sunk=()=>below
testApi({deep:{get below(){return below},get made(){return made},get rules(){return R},get art(){return A},near,prepare,get warm(){return warm},
  // For pictures and measuring: the eye down there without a submarine.
  ready:()=>!!made&&warm>=2&&made.squares.filter(s=>s.i!==null).length>=(2*reach()+1)**2}})
