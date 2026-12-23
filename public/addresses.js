import {T,cyl} from './art.js'
import {post} from './props-rules.js'
import {thing,stand} from './thing-rules.js'
import {late} from './build-steps.js'
import {underDeck} from './grades.js'
import {walkWidth} from './kerb-rules.js'

// The small map's label widths: measuring them was most of the time its names took.
const widths=new Map()
export function mapNames(c,tiles,X,Y,large){
  const {width:w,height:h}=c.canvas,used=new Set(),boxes=[],choices=[]
  function offer(a,b,name){
    const x=X(a,b),y=Y(a,b),r=Math.hypot(x-w/2,y-h/2)
    if(name&&x>0&&x<w&&y>16&&y<h-16&&(large||r<w/2-20))choices.push({x,y,r,name})
  }
  for(const t of tiles.values()){
    for(const [x,z,name] of t.names)offer(x,z,name)
    if(!t.names.length)for(const way of t.ways)if(way.name)offer(...way.line[0],way.name)
  }
  c.save()
  c.font=large?'700 14px DM':'800 21px DM';c.textAlign='center';c.textBaseline='middle'
  c.lineWidth=large?4:6;c.lineJoin='round';c.strokeStyle='#1a2a3a';c.fillStyle='#fffbeb'
  for(const {x,y,name} of choices.sort((a,b)=>a.r-b.r)){
    if(used.has(name))continue
    let wide=large?undefined:widths.get(name)
    if(wide===undefined){
      wide=c.measureText(name).width
      if(!large&&globalThis.document?.fonts?.status==='loaded'){if(widths.size>2000)widths.clear();widths.set(name,wide)}
    }
    const half=wide/2+6
    if(x<half||x>w-half)continue
    if(!large&&Math.hypot(Math.abs(x-w/2)+half,y-h/2)>w/2-17)continue
    if(Math.abs(x-w/2)<half+24&&Math.abs(y-h/2)<(large?28:43))continue
    if(boxes.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<(large?21:34)))continue
    c.strokeText(name,x,y);c.fillText(name,x,y)
    boxes.push({x,y,half});used.add(name)
    if(used.size>=(large?32:3))break
  }
  c.restore()
}

// Prefer the wall facing the nearest sample of the building's own street.
export function frontage(line,[cx,cz,street,number],names,y){
  let road,d=Infinity,best,score=-Infinity
  for(const p of names)if(p[2]===street){
    const r=Math.hypot(p[0]-cx,p[1]-cz)
    if(r<d){road=p;d=r}
  }
  const winding=Math.sign(line.reduce((s,[x,z],i)=>i?s+line[i-1][0]*z-line[i-1][1]*x:s,0))
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
    if(len<2)continue
    const nx=winding*(v-z)/len,nz=winding*(x-u)/len
    const value=road?(nx*(road[0]-cx)+nz*(road[1]-cz))/d+Math.min(len,12)*.02:len
    if(value>score){
      score=value
      best={x:(x+u)/2+nx*.09,z:(z+v)/2+nz*.09,y:y+2.18,nx,nz,text:number,w:Math.min(1.8,.53+number.length*.25),h:.68}
    }
  }
  return best
}

// One atlas and one draw call per tile. Front and back of a street sign
// use opposite tangents so text reads correctly from both pavements.
// walk(way): how far past a carriageway's edge its pavement runs: with it the post stands behind the pavement (B1771).
export function safePost(t,x,z,inside,distance,walk=null){
  if(Math.abs(x-t.x)>145||Math.abs(z-t.z)>145||Math.hypot(x,z)<35)return false
  if(t.solids.some(o=>inside(o,x,z,1.3))||t.rails.some(line=>distance(line,x,z)<3))return false
  let curb=false
  for(const way of t.ways){
    const {line,width}=way
    if(width<3)continue
    const clearance=distance(line,x,z)-width/2
    const past=walk?walk(way):0
    if(clearance<1.05+past)return false
    if(clearance<=2.25+past)curb=true
  }
  return curb
}

export function* streetSigns(t,inside,distance){
  const signs=[],posts=[]
  t.posts=posts
  // B1771: by a viaduct (within 40 m) no name stands under the deck or against its ramp's wall, nor on the asphalt of the
  // pavement at the road's edge: behind the pavement, or, where that is taken, nowhere.
  const grades=t.grid&&t.grades?.length?t.grades:null,behind=w=>w.width>=6?walkWidth(w)-.8:0
  next:for(const [a,b,text,angle] of t.names){
    if(late())yield
    if(signs.length>=24||posts.some(([x,z])=>Math.hypot(a-x,b-z)<39))continue
    const nx=Math.sin(angle),nz=Math.cos(angle)
    const viaduct=!!grades&&underDeck(grades,a,b,40)
    for(const offset of viaduct?[7,8,6,9,10,11,12]:[5,4,6,7,8,9])for(const side of [1,-1]){
      const x=a+side*nx*offset,z=b+side*nz*offset
      if(viaduct&&underDeck(grades,x,z,2.5)||!safePost(t,x,z,inside,distance,viaduct?behind:null))continue
      const y=t.height(x,z)
      const q=stand(t,thing('sign',x,y,z),[cyl(t.g,0x38435a,x,y+1.36,z,.088,2.85,.088)],post(x,z,.1,y+3)) // B936, B1384
      signs.push({x,z,y:y+2.64,text,nx,nz,w:Math.min(4,1+text.length*.16),h:.57,post:true,thing:q})
      posts.push([x,z]);continue next
    }
  }
  signs.push(...t.plates)
  if(!signs.length)return
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.width=1024;canvas.height=48*Math.ceil(signs.length/4)
  const xyz=[],uv=[],indices=[]
  for(const [i,{x,y,z,nx,nz,w,h,text,post,thing:q,street,corner}] of signs.entries()){
    if(late())yield
    if(q)q.plate={from:xyz.length/3,count:8}
    const a=i%4*256,b=Math.floor(i/4)*48
    c.fillStyle=post||corner?'#185190':'#142944';c.fillRect(a,b,256,48)
    c.lineWidth=2;c.strokeStyle='#fef8e4';c.strokeRect(a+4,b+3,248,42)
    c.fillStyle='#fff';c.textAlign='center'
    if(street||corner){
      // B1280: the address plate (its street over the number) and the corner plate (shop-sign-rules.js): the letters
      // drawn as much wider in the cell as the plate is narrower than it, so they keep their shape on the wall.
      const k=256/48/(w/h)
      c.save();c.translate(a+128,b);c.scale(k,1)
      if(street){c.font='bold 14px sans-serif';c.fillText(street,0,17,228/k);c.font='bold 25px sans-serif';c.fillText(text,0,41,228/k)}
      else{c.font='bold 27px sans-serif';c.fillText(text,0,34,228/k)}
      c.restore()
    }else{c.font='bold 34px sans-serif';c.fillText(text,a+128,b+36,232)}
    for(const side of post?[1,-1]:[1]){
      const n=xyz.length/3
      for(const v of [-1,1])for(const u of [-1,1]){
        xyz.push(x+side*(nx*.055+u*nz*w/2),y+v*h/2,z+side*(nz*.055-u*nx*w/2))
        uv.push((a+128+u*127)/1024,1-(b+24-v*23)/canvas.height)
      }
      indices.push(n,n+1,n+2,n+2,n+1,n+3)
    }
  }
  const geo=new T.BufferGeometry(),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map}))
  for(const {thing:q} of signs)if(q)q.plate.mesh=mesh
  mesh.name='street-signs';mesh.userData.own=true;t.g.add(mesh)
}
