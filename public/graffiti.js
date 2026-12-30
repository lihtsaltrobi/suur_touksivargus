import {T,colors,dispose} from './art.js'

// Intersect the player's facing direction with wall segments at chest height.
export function wallSpot(p,walls){
  const y=p.y+1.35,fx=-Math.sin(p.a),fz=-Math.cos(p.a)
  let best=2.6,spot
  for(const b of walls){
    if(b.key||b.h<y+.5||(b.base??-Infinity)>y-.5)continue
    if(b.line){
      if(p.x<b.minX-3||p.x>b.maxX+3||p.z<b.minZ-3||p.z>b.maxZ+3)continue
    }else if(Math.hypot(p.x-b.x,p.z-b.z)>3+(b.w+b.d)/2)continue
    const points=b.line||[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[
      b.x+(i*b.w*b.c+j*b.d*b.s)/2,b.z+(j*b.d*b.c-i*b.w*b.s)/2])
    for(let i=0;i<points.length;i++){
      const a=points[i],c=points[(i+1)%points.length],x=a[0],z=a[1],X=c[0],Z=c[1]
      const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
      const cross=fx*dz-fz*dx
      if(!len||Math.abs(cross)<.01)continue
      const t=((x-p.x)*dz-(z-p.z)*dx)/cross
      const u=((x-p.x)*fz-(z-p.z)*fx)/cross
      if(t<.05||t>=best||u<0||u>1)continue
      best=t
      spot=null
      // Even a narrow or edge-on wall blocks painting through to another one; bars and netting (bare, B2104) hold no paint.
      if(b.bare||Math.abs(cross)<.45*len||Math.min(u,1-u)*len<1.12)continue
      const nx=-Math.sign(cross)*dz/len,nz=Math.sign(cross)*dx/len
      const offset=b.trim&&nx*b.c-nz*b.s>.99?b.trim:.024
      spot={x:p.x+fx*t+nx*offset,y,z:p.z+fz*t+nz*offset,a:Math.atan2(nx,nz)||0}
    }
  }
  return spot
}

export function paintTag(canvas,tag){
  canvas.width=512;canvas.height=224
  const c=canvas.getContext('2d')
  c.translate(255,111);c.rotate(-.08);c.transform(1,0,-.17,1,0,0)
  c.textAlign='center';c.lineJoin='round'
  const color='#'+colors[tag.color].toString(16).padStart(6,'0')
  c.fillStyle=color
  for(let i=0;i<36;i++){
    const a=2.4*i
    c.beginPath();c.arc(199*Math.cos(a),63*Math.sin(a),2+i%5,0,2*Math.PI);c.fill()
  }
  const text=tag.text.trim().replace(/\s+/g,' ')
  const words=text.split(' ')
  let split=1
  for(let i=2;i<words.length;i++){
    const balance=n=>Math.abs(words.slice(0,n).join(' ').length-text.length/2)
    if(balance(i)<balance(split))split=i
  }
  const lines=words.length===1?[ [text,112,35,color] ]:[
    [words.slice(0,split).join(' '),91,5,color],[words.slice(split).join(' '),64,65,'#fff5ce']]
  for(const [text,size,top,fill] of lines){
    c.font='1000 '+size+'px DM, sans-serif'
    c.strokeStyle='#25183e';c.lineWidth=19;c.strokeText(text,0,top,426)
    c.lineWidth=5;c.strokeStyle='#fff5ce';c.strokeText(text,0,top,426)
    c.fillStyle=fill;c.fillText(text,0,top,426)
  }
}

function stencil(tag){
  const canvas=document.createElement('canvas')
  paintTag(canvas,tag)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(2.2,.96),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  mesh.userData.own=true;mesh.name='graffiti'
  mesh.rotation.y=tag.a;mesh.position.set(tag.x,tag.y,tag.z)
  return mesh
}

export function paintWalls(root,net){
  const drawn=new Map()
  return (p,walls)=>{
    const keep=new Set(),now=net.now()
    for(const tag of net.tags){
      if(now>=tag.expires||Math.hypot(p.x-tag.x,p.z-tag.z)>90)continue
      // Skip missing facades while a tile streams or when fallback data differs.
      const spot=wallSpot({x:tag.x+Math.sin(tag.a),z:tag.z+Math.cos(tag.a),a:tag.a,y:tag.y-1.35},walls)
      if(!spot||Math.hypot(tag.x-spot.x,tag.z-spot.z)>.1)continue
      keep.add(tag.id)
      if(!drawn.has(tag.id)){
        const mesh=stencil(tag)
        root.add(mesh);drawn.set(tag.id,mesh)
      }
    }
    for(const [id,mesh] of drawn)if(!keep.has(id)){dispose(mesh);drawn.delete(id)}
  }
}