// B1554: a small splash of blood where a blow lands: a few drops fly off away from the attacker and fall,
// and a dark spot stays on the ground for a while. Cartoonish and brief; off when hit effects are off (hitfx.js).
import {T,dispose} from './art.js'
import {fxLevel} from './hitfx.js'
import {onFrame,scene,floor,net,testApi,seldom} from './game.js'

const drops=[],spots=[],mat=new T.MeshBasicMaterial({color:0xa50d16}),spotMat=new T.MeshBasicMaterial({color:0x5c0a0e,transparent:true,opacity:.8,depthWrite:false})
const dropGeo=new T.BoxGeometry(.05,.05,.05),spotGeo=new T.CircleGeometry(.22,10)
// at is where the struck person stands, a the attacker's facing (the attacker looks along -sin a, -cos a).
export function splat(at,a){
  if(fxLevel()==='off'||!at||!Number.isFinite(at.x))return
  const y0=(at.y??floor(at.x,at.z))+1.5,dx=-Math.sin(a),dz=-Math.cos(a)
  for(let i=0;i<7;i++){
    const m=new T.Mesh(dropGeo,mat),s=1.2+Math.random()*1.6,side=(Math.random()-.5)*1.6
    m.position.set(at.x,y0,at.z);scene.add(m)
    drops.push({m,vx:dx*s+dz*side,vz:dz*s-dx*side,vy:1+Math.random()*1.6,t:0})
  }
  falling()
  if(drops.length>70)for(const d of drops.splice(0,drops.length-70))dispose(d.m)
}
const falling=onFrame(333,dt=>{
  if(!drops.length&&!spots.length)return seldom
  dt=Math.min(dt,.05)
  for(let i=drops.length;i--;){
    const d=drops[i],m=d.m;d.t+=dt;d.vy-=9.8*dt
    m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt
    const g=floor(m.position.x,m.position.z)
    if(m.position.y<=g+.02||d.t>1.5){
      if(spots.length<24&&Math.random()<.5){const s=new T.Mesh(spotGeo,spotMat);s.rotation.x=-Math.PI/2;s.scale.setScalar(.4+Math.random()*.6);s.position.set(m.position.x,g+.03,m.position.z);scene.add(s);spots.push({s,at:net.now()})}
      dispose(m);drops.splice(i,1)
    }
  }
  while(spots.length&&net.now()-spots[0].at>9000)dispose(spots.shift().s)
})
export const blood=()=>({drops:drops.length,spots:spots.length})
testApi({blood})
