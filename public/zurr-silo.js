// B1781: inside Kalju's silo („Udune foto“, part 3): a room of one's own (rooms.js), dark but for the torch in one's hand. No
// lamp of the renderer is used, so nothing is compiled anew for it: the walls, the jars and Zurr are meshes whose corners are
// coloured every frame by how squarely the torch falls on them (zurr-rules.js lightOn).
import {way} from './room-door.js'
import {T,group,box,cyl,orb} from './art.js'
import {solid} from './shapes.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {enter,exit} from './rooms.js'
import {headingOf} from './facing.js'
import {G,camera,ui,w} from './game.js'
import {zurr,jar,dispose} from './zurr-art.js'
import {say} from './vargamae-people.js'
import {said} from './zurr-lines.js'
import * as R from './zurr-rules.js'

const inner=4.05,high=8,room={id:'zurri-silo'}
export const live={h:null,on:false} // for the checks
let v=null,shell=null,man=null,lights=[],talk=null,done=false,chew=0,shy=0
const dir=new T.Vector3(),pose={x:0,y:R.eyeHeight,z:0,a:0,pitch:0,dx:0,dy:0,dz:-1}

// ---- One mesh of everything in a group, its colours ours to change. faint: what shows without any light.
const m4=new T.Matrix4(),c=new T.Color(),at=new T.Vector3()
function darkened(g,faint){
  g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),pos=[],nor=[],base=[],index=[],n3=new T.Matrix3()
  g.traverseVisible(o=>{
    if(!o.isMesh)return
    const {position:q,normal:n,color:k}=o.geometry.attributes,own=o.geometry.index,from=pos.length/3;m4.multiplyMatrices(inv,o.matrixWorld);n3.getNormalMatrix(m4);c.set(o.material.color||0xffffff)
    for(let i=0;i<q.count;i++){
      at.fromBufferAttribute(q,i).applyMatrix4(m4);pos.push(at.x,at.y,at.z);at.fromBufferAttribute(n,i).applyMatrix3(n3).normalize();nor.push(at.x,at.y,at.z)
      base.push(c.r*(k?k.getX(i):1),c.g*(k?k.getY(i):1),c.b*(k?k.getZ(i):1))
    }
    for(let i=0;i<(own?own.count:q.count);i++)index.push(from+(own?own.getX(i):i))
  })
  const geo=new T.BufferGeometry(),paint=new T.BufferAttribute(new Float32Array(pos.length),3);paint.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',paint);geo.setIndex(index)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));mesh.userData.own=true;mesh.frustumCulled=false
  return {mesh,pos:new Float32Array(pos),nor:new Float32Array(nor),base:new Float32Array(base),paint,faint,shown:true}
}
// The torch at pose falls on one such mesh, which stands at x, z turned by a.
const near=Math.cos(R.beam.inner),wide=Math.cos(R.beam.outer)
function shine(o,x=0,y=0,z=0,a=0){
  const s=Math.sin(a),k=Math.cos(a),wx=pose.x-x,wz=pose.z-z,px=wx*k-wz*s,pz=wx*s+wz*k,py=pose.y-.25-y,dx=pose.dx*k-pose.dz*s,dz=pose.dx*s+pose.dz*k,dy=pose.dy
  const {pos,nor,base,paint,faint}=o,out=paint.array
  for(let i=0;i<pos.length;i+=3){
    const lx=pos[i]-px,ly=pos[i+1]-py,lz=pos[i+2]-pz,l=Math.sqrt(lx*lx+ly*ly+lz*lz)||1,on=(lx*dx+ly*dy+lz*dz)/l
    let b=faint+(on>0?.03*on:0)
    if(on>wide){const u=on>near?1:(on-wide)/(near-wide),f=Math.abs(lx*nor[i]+ly*nor[i+1]+lz*nor[i+2])/l;b+=u*u*(.25+.75*f)*2.1/(1+.05*l*l)}
    out[i]=base[i]*b;out[i+1]=base[i+1]*b*.96;out[i+2]=base[i+2]*b*.82
  }
  paint.needsUpdate=true
}
function build(){
  const g=group(v.root)
  // The round wall close enough woven for the torch's edge to be round too, darker upwards; the floor of old silage.
  const wall=new T.CylinderGeometry(inner,inner,high,112,44,true).translate(0,high/2,0),ground=new T.RingGeometry(.02,inner,72,22).rotateX(-Math.PI/2)
  const plain=(geo,color)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));g.add(m);return m}
  plain(wall,0x8f9592);plain(ground,0x7d6a45);plain(new T.CircleGeometry(inner,48).rotateX(Math.PI/2).translate(0,high,0),0x343a3c)
  for(let y=1.3;y<high;y+=1.3){const r=new T.TorusGeometry(inner-.02,.035,5,96).rotateX(Math.PI/2).translate(0,y,0);plain(r,0x6b716f)}
  box(g,0x7a4b33,0,1.05,inner-.08,1.3,2.1,.08);box(g,0xaab2b6,-.45,1.05,inner-.14,.08,.26,.05)
  // Shelves for the jars, straw in heaps, the empty jars in rows as tidy as only he does it.
  for(const j of R.jars){const l=Math.hypot(j.x,j.z),b=box(g,0x8a6b4a,j.x*(1+.12/l),j.y-.06,j.z*(1+.12/l),.62,.05,.4);b.rotation.y=headingOf(j.x,j.z);jar(g,j.x,j.y-.03,j.z,1.35,false)}
  for(let i=0;i<14;i++){const a=2.2+i*.13;jar(g,Math.sin(a)*3.55,0,Math.cos(a)*3.55,1.1,false)}
  for(let i=0;i<9;i++){const a=i*2.4;orb(g,0xb39a5c,Math.sin(a)*2.9,.02,Math.cos(a)*2.4-.4,1.1,.24,.8)}
  shell=darkened(g,.012);dispose(g);v.root.add(shell.mesh)
  const o=zurr(v.root);man={g:o.g,high:1.95,id:'zurr',bubble:null,until:0};o.inner.updateWorldMatrix(true,true)
  for(const e of o.eyes)e.visible=false
  man.dark=darkened(o.inner,.012);dispose(o.inner);man.g.add(man.dark.mesh)
  // His eyes are there before he is.
  man.eyes=[-1,1].map(s=>{const e=group(man.g,s*.19,1.04,-.27),lamp=(color,z,r)=>{const m=new T.Mesh(new T.SphereGeometry(r,12,8),new T.MeshBasicMaterial({color}));m.position.z=z;m.userData.own=true;e.add(m)};lamp(0xd8cfa0,0,.085);lamp(0x120c14,-.06,.045);return e})
  man.g.visible=false
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;v.solids.push(solid(Math.sin(a)*(inner+.35),Math.cos(a)*(inner+.35),1.9,.9,high,a))}
}
function side(q){const a=headingOf(q.x-pose.x,q.z-pose.z)-pose.a,d=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(d)<.6?'otse ees':Math.abs(d)>2.4?'selja taga':d>0?'vasakul':'paremal'}
room.manifest={name:'Kalju silo',peaceful:true,firstPerson:true}
room.enter=o=>{v=o;live.h=R.hunt();live.on=true;done=false;chew=G.elapsed+2;shy=0;v.warp(0,2.7);build();way(v,0,inner-.1,Math.PI,{half:.65,draw:false});toast('Taskulamp põleb · pööra pead')}
room.exit=()=>{v=null;shell=man=null;lights=[];live.on=false}
room.tick=dt=>{
  const h=live.h,q=v.p,t=G.elapsed
  camera.getWorldDirection(dir);Object.assign(pose,{x:q.x,z:q.z,a:headingOf(dir.x,dir.z),pitch:Math.asin(dir.y),dx:dir.x,dy:dir.y,dz:dir.z})
  const what=ui.modal?'':R.look(h,pose,Math.min(.1,dt||.016)),nook=R.nooks[h.nook]
  if(what==='jar'||what==='out'){sound.tick();toast('Tühi purk · „'+R.jars[h.seen.length-1].label+'“')}
  if(what==='out'){sound.rustle(.5);man.g.position.set(nook.x,0,nook.z)}
  if(what==='shy'){sound.rustle(.4);say(man,said.eyes.list[shy++%said.eyes.list.length],3)}
  if(t>chew&&!h.out){chew=t+4.5;sound.munch()}
  if(man.bubble&&t>man.until)say(man,'')
  if(h.out){
    man.g.visible=true;const k=man.g.position,dx=nook.x-k.x,dz=nook.z-k.z,l=Math.hypot(dx,dz)
    if(l>.05){k.x+=dx/l*Math.min(l,2.6*dt);k.z+=dz/l*Math.min(l,2.6*dt);k.y=.05*Math.abs(Math.sin(t*11))}else k.y=0
    man.g.rotation.y=l>.3?headingOf(dx,dz):headingOf(pose.x-k.x,pose.z-k.z)
    const shut=t%3.7<.12;for(const e of man.eyes)e.scale.y=shut?.1:1
    shine(man.dark,k.x,k.y,k.z,man.g.rotation.y)
  }
  shine(shell)
  if(done){done=false;setTimeout(()=>{if(w.game===room)exit()});return 'Silo'}
  if(R.mayTalk(h,pose)&&!ui.modal)v.prompt('E','Räägi',()=>talk(man.g))
  else if(q.z>2.9&&!ui.modal)v.prompt('E','Mine välja',()=>exit())
  return h.out?R.lightOn(pose,nook)>.5&&Math.hypot(pose.x-nook.x,pose.z-nook.z)<4?'Silo · lase valgus maha, siis saab rääkida':'Silo · keegi seisab '+side(nook)+' · mine lähemale':'Silo · valgusta purke '+h.seen.length+' / '+R.jars.length+' · krõmps, '+side(R.nooks[Math.floor(t/13)%R.nooks.length])
}
// say_(figure): begins the talk with Zurr. close(): it is done, out into the day.
export function visit(speak){talk=speak;enter(room)}
export const close=()=>{done=true}
