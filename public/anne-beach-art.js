// B1785: the shapes of the beach at the Anne canal: the crocodile and the boa made in Blender (tools/blender/anne.py,
// models/anne.glb), each one mesh bent here by code, the leads and the scarf, and what stands on the shore, built with the
// tile that holds it. The file is asked for only by a player who comes near (anne-beach.js).
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {group,box,cyl,orb,spire,sign,lit,batch} from './art.js'
import {rgb} from './ski-model.js'
import {LAMP} from './lit-rules.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {terrain} from './streets.js'
import {now} from './season.js'
import {world,turn,sand,clear,owns,hole,tub} from './anne-beach-rules.js'

export const colours={green:0x5f8f3a,dark:0x3c6330,light:0x86ad4b,belly:0xe9dfa6,pink:0xe07f86,tooth:0xfffbef,eye:0xffd23c,pupil:0x16181c,
  tan:0xcf9f63,brown:0x6b3f26,cream:0xf0dcae,rust:0xa84a2c,red:0xd23a2c,white:0xf5f1e6,blue:0x2368c4,gold:0xe8b53a,tongue:0x2a1c22}
// As in tools/blender/anne.py, in the game's frame (the front towards -z).
export const hinge=[0,.118,-.20],hips={legfl:[-.095,.085,-.12],legfr:[.095,.085,-.12],legbl:[-.095,.085,.17],legbr:[.095,.085,.17]}
export const pieces={croc:['croc','head','jaw','legfl','legfr','legbl','legbr','collar'],boa:['boa','tongue','ring']}
export const winterPieces={croc:[...pieces.croc,'hat'],boa:['boa','tongue','scarf']}
let found=null,asked=null
export const load=()=>asked??=(async()=>{
  try{
    const url=new URL('./models/anne.glb',import.meta.url);let data
    if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
    else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
    const {scene}=await new GLTFLoader().parseAsync(data,''),map=new Map()
    scene.updateMatrixWorld(true)
    scene.traverse(m=>{
      if(!m.isMesh)return
      const [name,colour]=m.name.split('_'),g=m.geometry.clone().applyMatrix4(m.matrixWorld).toNonIndexed()
      if(!(colour in colours))throw Error('no colour '+m.name)
      if(!map.has(name))map.set(name,[])
      map.get(name).push([colour,g.attributes.position.array])
    })
    found=map
  }catch(e){console.warn('The animals of the Anne canal did not load:',e?.message||e);asked=null}
  return !!found
})()
export const piece=name=>found?.get(name)||[]
export const names=()=>[...found?.keys()||[]]
const skin=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8});skin.name='Anne kanal'
const cloth=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,side:T.DoubleSide});cloth.name='Rihm ja sall'
// The pieces in one mesh: `rest` keeps the corners as they were modelled, `part` which piece each belongs to.
function mesh(list,radius){
  const rest=[],tint=[],part=[]
  list.forEach((name,k)=>{for(const [colour,at] of piece(name)){const c=rgb(colours[colour]);for(let i=0;i<at.length;i+=3){rest.push(at[i],at[i+1],at[i+2]);tint.push(...c);part.push(k)}}})
  const g=new T.BufferGeometry(),position=new T.Float32BufferAttribute(rest.slice(),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',position);g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals()
  g.boundingSphere=new T.Sphere(new T.Vector3(),radius)
  const m=new T.Mesh(g,skin);m.castShadow=m.receiveShadow=true;m.userData.tileGeometry=true
  return {mesh:m,position,rest:Float32Array.from(rest),part:Uint8Array.from(part)}
}
// Muki: bend({t, tail: how far the tail beats, beat: how fast, open: the mouth 0-1, swim: 1 the legs lie back, 0 they
// stand, step: the walk's phase, stride: how far, look: the head to a side}).
export function crocodile(ice){
  const m=mesh((ice?winterPieces:pieces).croc,1.1),{rest,part,position}=m,out=position.array
  const list=(ice?winterPieces:pieces).croc,kind=list.map(n=>n==='head'||n==='hat'?1:n==='jaw'?2:hips[n]?3:0),hip=list.map(n=>hips[n])
  m.mesh.name='Krokodill Muki'
  return {mesh:m.mesh,bend({t=0,tail=.1,beat=3,open=0,swim=0,step=0,stride=0,look=0}){
    const up=.16+.34*open,down=.30*open,cu=Math.cos(up*open),su=Math.sin(up*open),cd=Math.cos(down),sd=Math.sin(-down),cl=Math.cos(look),sl=Math.sin(look)
    const legs=hip.map((h,k)=>{
      if(!h)return null
      const front=h[2]<0,diagonal=(h[0]<0)===front
      // Folded back along the body when it swims, else a step in the pairs that lie across.
      const a=swim*(front?1.05:.85)+stride*.42*Math.sin(step+(diagonal?0:Math.PI)),lift=stride*.022*Math.max(0,Math.cos(step+(diagonal?0:Math.PI)))+swim*.02,s=h[0]<0?-1:1
      return {h,c:Math.cos(a*s),s:Math.sin(a*s),lift}
    })
    for(let i=0,n=0;i<rest.length;i+=3,n++){
      let x=rest[i],y=rest[i+1],z=rest[i+2];const k=kind[part[n]]
      if(k===1||k===2){
        const c=k===1?cu:cd,s=k===1?su:sd,Y=y-hinge[1],Z=z-hinge[2]
        y=hinge[1]+Y*c-Z*s;z=hinge[2]+Y*s+Z*c
        const dz=z-hinge[2];z=hinge[2]+dz*cl-x*sl;x=x*cl+dz*sl
      }else if(k===3){
        const l=legs[part[n]],X=x-l.h[0],Z=z-l.h[2]
        x=l.h[0]+X*l.c+Z*l.s;z=l.h[2]-X*l.s+Z*l.c;y+=l.lift
      }
      // The body from the shoulders back beats from side to side, most at the tip of the tail.
      const q=z+.02
      if(q>0&&k!==1&&k!==2)x+=tail*(q*1.35)**1.7*Math.sin(t*beat-q*4.2)
      out[i]=x;out[i+1]=y;out[i+2]=z
    }
    position.needsUpdate=true
  }}
}
// Sall: laid along a spine of `joints` points [x,y,z,…] in the mesh's own frame, the nose first, `gap` m apart.
export const joints=64,long=2.5,gap=long/(joints-1)
export function snake(ice){
  const m=mesh((ice?winterPieces:pieces).boa,7),{rest,part,position}=m,out=position.array,spine=new Float32Array(joints*3)
  const side=new Float32Array(joints*3),rise=new Float32Array(joints*3),tongue=(ice?winterPieces:pieces).boa.indexOf('tongue')
  m.mesh.name='Boa Sall'
  return {mesh:m.mesh,spine,bend(flick=0){
    // The frame along the body, carried on from the nose without twisting.
    let ux=0,uy=1,uz=0
    for(let k=0;k<joints;k++){
      const a=Math.max(0,k-1)*3,b=Math.min(joints-1,k+1)*3
      let tx=spine[a]-spine[b],ty=spine[a+1]-spine[b+1],tz=spine[a+2]-spine[b+2];const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l
      const d=ux*tx+uy*ty+uz*tz;ux-=tx*d;uy-=ty*d;uz-=tz*d;const e=Math.hypot(ux,uy,uz)||1;ux/=e;uy/=e;uz/=e
      // forwards × up = to the right
      rise[k*3]=ux;rise[k*3+1]=uy;rise[k*3+2]=uz
      side[k*3]=ty*uz-tz*uy;side[k*3+1]=tz*ux-tx*uz;side[k*3+2]=tx*uy-ty*ux
    }
    const f=[spine[0]-spine[3],spine[1]-spine[4],spine[2]-spine[5]].map(v=>v/gap)
    for(let i=0,n=0;i<rest.length;i+=3,n++){
      const x=rest[i],y=rest[i+1],z=part[n]===tongue?rest[i+2]*flick:rest[i+2],s=Math.max(0,Math.min(joints-1.001,z/gap)),k=Math.floor(s),w=s-k,j=k*3,q=j+3,ahead=Math.max(0,-z)
      for(let c=0;c<3;c++)out[i+c]=spine[j+c]*(1-w)+spine[q+c]*w+(side[j+c]*(1-w)+side[q+c]*w)*x+(rise[j+c]*(1-w)+rise[q+c]*w)*y+f[c]*ahead
    }
    position.needsUpdate=true
  }}
}
// The leads and the scarf: bands that hang between two points, all in one mesh. bands: [{width, colours, parts}]
export function strands(bands){
  const total=bands.reduce((s,b)=>s+b.parts,0),at=new Float32Array(total*18),tint=new Float32Array(total*18)
  let n=0
  for(const b of bands)for(let k=0;k<b.parts;k++)for(let v=0;v<6;v++,n+=3)tint.set(rgb(b.colours[Math.floor(k/(b.every||1))%b.colours.length]),n)
  const g=new T.BufferGeometry(),position=new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',position);g.setAttribute('color',new T.BufferAttribute(tint,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(at.length).fill(.577),3))
  g.boundingSphere=new T.Sphere(new T.Vector3(),14)
  const m=new T.Mesh(g,cloth);m.castShadow=true;m.name='Rihmad';m.userData.tileGeometry=true
  let from=0;const starts=bands.map(b=>{const s=from;from+=b.parts*18;return s})
  // From a to b, sagging `slack` metres in the middle, never under low(x,z).
  return {mesh:m,hang(i,a,b,slack,low){
    const {parts,width}=bands[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,sx=-dz/l*width/2,sz=dx/l*width/2
    let o=starts[i],px,py,pz
    for(let k=0;k<=parts;k++){
      const f=k/parts,x=a.x+dx*f,z=a.z+dz*f,y=Math.max(a.y+(b.y-a.y)*f-slack*4*f*(1-f),k===0||k===parts?-1e9:low(x,z))
      if(k){at.set([px-sx,py,pz-sz,px+sx,py,pz+sz,x+sx,y,z+sz,px-sx,py,pz-sz,x+sx,y,z+sz,x-sx,y,z-sz],o);o+=18}
      px=x;py=y;pz=z
    }
    position.needsUpdate=true
  }}
}

// ---- What stands on the shore, by the season; built with its tile.
const sandMat=new T.MeshStandardMaterial({color:0xe4d19e,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
floors.push(t=>{
  if(!owns(t))return
  for(const c of clear)t.keep.push([c.x,c.z,c.r])
  const ice=now.season==='winter',base=t.height(world(0,3).x,world(0,3).z),o=world(0,0),g=group(t.g,o.x,base,o.z,turn)
  const y=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base}
  // A post at u, v and what is on it: a group whose +z looks along the shore's -v, out over the water.
  const at=(u,v,a=0)=>group(g,u,y(u,v),-v,a)
  const wall=(u,v,w,d,h)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,t.height(q.x,q.z)+h,turn))}
  if(!ice)beach(t)
  chair(at(ice?1.4:3.2,ice?9.4:7.8),ice);wall(ice?1.4:3.2,ice?9.4:7.8,1.1,1.1,2)
  board(at(-12.5,6.4),ice?['TALISUPLUS','Loomad ainult','rihma otsas']:['ANNE KANALI RAND','Koerad ei tohi','siin ujuda']);wall(-12.5,6.4,1.7,.15,1.9)
  if(ice){
    hotTub(at(tub.u,tub.v));wall(tub.u,tub.v,1.6,1.6,1)
    opening(at(hole.u,hole.v),y(hole.u,hole.v));wall(hole.u,hole.v,2.7,2.7,1)
    seat(at(7.6,-2.9))
    for(const [u,v] of [[-7.7,5.6],[-3.3,3.1],[6.9,-6.6],[1.4,-3.4]])lantern(at(u,v))
  }else{
    for(const [u,v,a,c] of [[11.5,4.6,.1,0xe8434a],[-15.5,4.2,-.2,0x2f8fd8],[14.2,5.4,.05,0xf2c230]]){const q=at(u,v,a);box(q,c,0,.05,0,.95,.03,1.9);box(q,0xffffff,0,.052,.6,.95,.03,.14)}
    const q=at(12.6,5.2);cyl(q,0xdcdcdc,0,1.1,0,.05,2.2,.05);spire(q,0xe8434a,0,2.25,0,2.3,.55,2.3)
    const bag=at(-9.6,2.6);box(bag,0x2f6fb0,0,.2,0,.5,.32,.3);box(bag,0xf5f1e6,0,.38,0,.4,.05,.2);cyl(bag,0xd9a35b,.5,.12,.1,.3,.24,.3) // Uudo's bag and a bucket of herring
    for(let i=0;i<4;i++)orb(bag,0xb8c4cc,.45+i*.04,.26,.04+i*.04,.05,.05,.2)
  }
  batch(g)
})
// The sand on the ground's own triangles, from a little under the water up the bank.
function beach(t){
  const pos=[],idx=[],nu=38,nv=9
  for(let i=0;i<=nu;i++)for(let k=0;k<=nv;k++){
    const u=sand.u0+(sand.u1-sand.u0)*i/nu,v=sand.low+(Math.max(.4,sand.edge(u))-sand.low)*k/nv,q=world(u,v)
    pos.push(q.x-t.x,terrain(t,q.x,q.z)+.045,q.z-t.z)
  }
  for(let i=0;i<nu;i++)for(let k=0;k<nv;k++){const a=i*(nv+1)+k,b=a+1,c=a+nv+1,d=c+1;idx.push(a,b,c,b,d,c)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
  const m=new T.Mesh(geo,sandMat);m.receiveShadow=true;m.userData.tileGeometry=true;m.name='Anne kanali rand';m.position.set(t.x,0,t.z);t.g.add(m)
}
const wood=0x9c6b42,white=0xf5f1e6,red=0xd23a2c,snow=0xf4f8ff,iceBlue=0xbfe2f0
// The lifeguard's high chair, facing the water (+z here).
function chair(g,ice){
  for(const x of [-.4,.4])for(const z of [-.4,.4])cyl(g,white,x,.75,z,.08,1.5,.08)
  box(g,red,0,1.5,0,.95,.08,.9);box(g,red,0,1.95,-.42,.95,.8,.07)
  for(const x of [-.45,.45])box(g,white,x,1.78,0,.07,.07,.85)
  for(const h of [.4,.8,1.15])box(g,white,0,h,.42,.8,.07,.06)
  if(ice){box(g,snow,0,1.59,0,.9,.12,.8);box(g,snow,0,2.38,-.42,.98,.1,.14)}
  else{cyl(g,0xff7a1e,.52,1.1,0,.5,.1,.5).rotation.z=Math.PI/2}
}
function board(g,[title,...lines]){
  for(const x of [-.75,.75])cyl(g,wood,x,.95,0,.09,1.9,.09)
  box(g,white,0,1.45,0,1.66,.9,.05)
  // Read from the land and from the water alike.
  for(const s of [1,-1]){const f=group(g,0,0,0,s>0?0:Math.PI);sign(f,title,0,1.72,.04,1.5,.24,'#1b5e9a','#ffffff');lines.forEach((l,i)=>sign(f,l,0,1.42-i*.24,.04,1.4,.22,'#f5f1e6','#23303c'))}
}
// The hot tub: staves in a ring with two hoops, warm water, a step, a stove pipe with a glowing door and a plank for the tea.
function hotTub(g){
  const {r,h,water}=tub,n=18
  cyl(g,wood,0,h*.42,0,r*1.94,h*.84,r*1.94)
  for(let i=0;i<n;i++){const a=2*Math.PI*i/n;box(g,i%2?0xa87448:0x935f38,Math.sin(a)*r,h/2,Math.cos(a)*r,2*Math.PI*r/n+.02,h,.09).rotation.y=a}
  for(const y of [.24,.7])for(let i=0;i<n;i++){const a=2*Math.PI*(i+.5)/n;box(g,0x4a5058,Math.sin(a)*(r+.05),y,Math.cos(a)*(r+.05),2*Math.PI*r/n+.05,.07,.03).rotation.y=a}
  cyl(g,0x58b4c4,0,water-.02,0,r*1.92,.05,r*1.92)
  for(const [x,y,w] of [[1.12,.22,.5],[1.0,.5,.34]])box(g,wood,x,y,0,w,.1,.8)
  box(g,wood,1.3,.1,0,.1,.2,.7);box(g,wood,1.14,.25,.35,.08,.5,.08);box(g,wood,1.14,.25,-.35,.08,.5,.08)
  cyl(g,0x3a4048,-.35,.55,-1.12,.42,1.1,.42);cyl(g,0x3a4048,-.35,1.7,-1.12,.16,1.5,.16);cyl(g,0x2b3036,-.35,2.48,-1.12,.28,.08,.28)
  lit(g,0xff8a2a,LAMP,-.35,.42,-1.34,.2,.16,.03)
  for(const s of [-1,1])lit(g,0xff8a2a,LAMP,-.35+s*.215,.42,-1.12,.03,.16,.2)
  box(g,0xc98f5a,.1,h+.05,-.62,1.1,.05,.24);cyl(g,red,.35,h+.14,-.62,.1,.13,.1);cyl(g,0x2368c4,.1,h+.14,-.62,.1,.13,.1) // the plank across the edge, two mugs
}
// The hole in the ice: dark water with blocks of cut ice round it, a ladder and a rope on three sides.
function opening(g){
  const {r}=hole,n=16
  cyl(g,0xe6f3f8,0,.012,0,r*2.3,.02,r*2.3);cyl(g,0x173f52,0,.02,0,r*2,.03,r*2)
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n
    if(Math.cos(a)<-.72)continue // the way out, towards the shore (-z here)
    const b=box(g,i%3?iceBlue:snow,Math.sin(a)*(r+.17),.09+.03*(i%2),Math.cos(a)*(r+.17),.56,.2+.06*(i%2),.26);b.rotation.y=a+.12*(i%3-1)
  }
  const q=r+.42
  for(const [x,z] of [[-q,-q],[q,-q],[-q,q],[q,q]]){cyl(g,red,x,.5,z,.07,1,.07);orb(g,white,x,1.02,z,.1,.1,.1)}
  for(let k=0;k<8;k++){const c=k%2?red:white,s=q*2/8;box(g,c,-q+s*(k+.5),.84,q,s,.05,.03);box(g,c,-q,.84,-q+s*(k+.5),.03,.05,s);box(g,c,q,.84,-q+s*(k+.5),.03,.05,s)}
  for(const x of [-.28,.28])cyl(g,0xb9c2ca,x-.6,.55,r-.02,.05,1.15,.05)
  for(const h of [.18,.5,.82])box(g,0xb9c2ca,-.6,h,r-.02,.56,.05,.05)
}
// Miralda's stool with a sheepskin and the basket of yarn.
function seat(g){
  for(const x of [-.2,.2])for(const z of [-.2,.2])cyl(g,wood,x,.2,z,.05,.4,.05)
  box(g,wood,0,.42,0,.52,.06,.52);box(g,0xf3ead8,0,.47,0,.6,.06,.6)
  cyl(g,0xb98a52,-.72,.14,.1,.46,.28,.46);for(const [x,z,c] of [[-.82,.06,red],[-.64,.02,0x2368c4],[-.7,.2,white]])orb(g,c,x,.31,z,.2,.18,.2)
}
function lantern(g){
  box(g,0x2b3036,0,.03,0,.24,.05,.24);lit(g,0xffb45e,LAMP,0,.17,0,.15,.22,.15);spire(g,0x2b3036,0,.36,0,.3,.14,.3)
}
