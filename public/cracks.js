import {T} from './art.js'

// Project a trace endpoint onto the nearest facade facing its origin.
export function facadeAt(x,y,z,fromX,fromZ,walls){
  let nearest=.25,spot
  for(const b of walls){
    if(b.key||b.h<y||(b.base??-Infinity)>y)continue
    if(b.line){
      if(x<b.minX-1||x>b.maxX+1||z<b.minZ-1||z>b.maxZ+1)continue
    }else if(Math.hypot(b.x-x,b.z-z)>(b.w+b.d)/2+1)continue
    const line=b.line||[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[
      b.x+(i*b.w*b.c+j*b.d*b.s)/2,b.z+(j*b.d*b.c-i*b.w*b.s)/2])
    for(let i=0;i<line.length;i++){
      const [u,v]=line[i],[X,Z]=line[(i+1)%line.length],dx=X-u,dz=Z-v
      const len=Math.hypot(dx,dz)
      if(len<.15)continue
      const along=((x-u)*dx+(z-v)*dz)/len
      if(along<0||along>len)continue
      const depth=((x-u)*dz-(z-v)*dx)/len
      if(Math.abs(depth)>=nearest)continue
      const side=Math.sign((fromX-u)*dz-(fromZ-v)*dx)
      if(!side)continue
      const nx=side*dz/len,nz=-side*dx/len
      const trim=b.trim&&nx*b.c-nz*b.s>.99?b.trim:.032
      nearest=Math.abs(depth)
      spot={wall:b,x:x+nx*(trim-depth*side),y,z:z+nz*(trim-depth*side),angle:Math.atan2(nx,nz)}
    }
  }
  return spot
}

function chip(){
  const c=document.createElement('canvas');c.width=c.height=128
  const g=c.getContext('2d')
  g.translate(64,64);g.lineJoin='round'
  for(let i=0;i<7;i++){
    g.rotate(.898)
    g.beginPath();g.moveTo(0,0);g.lineTo(22,i%2?7:-5);g.lineTo(30,0)
    g.lineTo(42+i%3*9,8-i*2)
    if(i%2){g.moveTo(22,7);g.lineTo(28,16);g.lineTo(40,20)}
    g.lineWidth=4;g.strokeStyle='#fae1ac';g.stroke()
    g.lineWidth=2.6;g.strokeStyle='#302838';g.stroke()
  }
  for(const [color,r] of [['#ffe2b7',16],['#67574a',13],['#242334',9]]){
    g.beginPath();g.fillStyle=color
    for(let i=0;i<11;i++){
      const a=i*2*Math.PI/11,s=r*(i%2?.78:1)
      g.lineTo(Math.cos(a)*s,Math.sin(a)*s)
    }
    g.fill()
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}

export function scars(root){
  const marks=[],plane=new T.PlaneGeometry()
  let material
  return {
    add(now,walls,x,z,X,Y,Z){
      if(![x,z,X,Y,Z].every(Number.isFinite))return
      const s=facadeAt(X,Y,Z,x,z,walls)
      if(!s)return
      const mark=new T.Mesh(plane,material??=chip())
      mark.name='Pragu'
      mark.position.set(s.x,Y,s.z);mark.rotation.y=s.angle;mark.rotateZ(X+Z)
      mark.scale.setScalar(.68)
      root.add(mark)
      marks.push({mark,wall:s.wall,until:now+90})
      if(marks.length>64)marks.shift().mark.removeFromParent()
    },
    trim(now,walls){
      for(let i=marks.length-1;i>=0;i--){
        const {until,wall,mark}=marks[i]
        if(now<until&&walls.includes(wall))continue
        mark.removeFromParent();marks.splice(i,1)
      }
    }
  }
}