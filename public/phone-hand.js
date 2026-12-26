// B1799: the hand with the phone before the eye (tools/blender/phone_hand.py, models/phone-hand.glb): one mesh of hand,
// sleeve and phone, in the player's own skin and clothes, drawn only while the phone is up. It has a small picture of its
// own (as large as the hand on the screen, smoothed 4x), laid over the finished frame: so walls never cut into it, the
// effects of the city do not smear it, and a photo taken with the phone does not show it. The light is worked out here
// for each corner whenever the day changes: no lamp, shadow or shader of the city is touched.
// Everything is in px of the screen: the glass is phone-view-rules.js `wide` across, its middle the origin.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {colors} from './art.js'
import {fitOf,kits,shades} from './appearance.js'
import {skinTones} from './join-tabs-rules.js'
import {perMetre,wide,eye} from './phone-view-rules.js'
import {built} from './precompile-rules.js'
import {ask} from './gpu-patient.js'

// ---- The colours: as person-art.js dresses the figure. sleeve null: a bare arm.
export function lookOf(look=0,profile={}){
  const kit=kits[profile.kit]?.[1]!=null?kits[profile.kit]:null,coat=kit?kit[1]:profile.coat??colors[look%colors.length]
  const [top,tint]=kit?[kit[3]?3:1,0]:fitOf(profile),cloth=shades[tint]?.[1]??coat,bare=[1,2,3,8].includes(top)
  return {skin:skinTones[profile.skin??look%4]??skinTones[0],sleeve:bare?null:cloth,cuff:top===5?0xeeeae2:null}
}

// ---- The shape. A strip of quads between two rings of points has corners of its own, so its edges stay crisp.
const ring=(w,h,r,out,z,n=7)=>{
  const pts=[]
  for(const [sx,sy,from] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=n;i++){
    const a=(from+i/n)*Math.PI/2;pts.push([sx*(w/2-r)+Math.cos(a)*(r+out),sy*(h/2-r)+Math.sin(a)*(r+out),z])
  }
  return pts
}
export function phoneShape(h){
  const pos=[],index=[],area=[],r=46,add=(name,pts)=>{const at=pos.length/3;for(const p of pts){pos.push(...p);area.push(name)}return at}
  const strip=(name,a,b)=>{const n=a.length,i=add(name,a),j=add(name,b);for(let k=0;k<n;k++){const l=(k+1)%n;index.push(i+k,j+k,j+l,i+k,j+l,i+l)}}
  const rows=[['glass',0,-1],['case',3.5,-2],['case',6,-7],['case',6,-36],['case',-2,-45]].map(([name,out,z])=>[name,ring(wide,h,r,out,z)])
  const face=add('glass',rows[0][1]);for(let k=1;k<rows[0][1].length-1;k++)index.push(face,face+k,face+k+1)
  for(let i=1;i<rows.length;i++)strip(rows[i][0],rows[i-1][1],rows[i][1])
  // The keys on its right side.
  for(const [y,l] of [[h*.22,64],[h*.335,64]]){
    const x=wide/2+5,a=[[x,y-l/2,-14],[x,y+l/2,-14],[x,y+l/2,-29],[x,y-l/2,-29]],b=a.map(([x,y,z],i)=>[x+4,y+(i%3?-3:3),z+(i<2?-2:2)])
    strip('key',b,a);const at=add('key',b);index.push(at,at+2,at+1,at,at+3,at+2)
  }
  return {pos,index,area}
}
let made=null,loading=null
// The hand's pieces from the file, [{area,pos,index}] in metres.
export async function pieces(){
  const url=new URL('./models/phone-hand.glb',import.meta.url);let data
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  else{const r=await fetch(url,{priority:'high',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
  const {scene}=await new GLTFLoader().parseAsync(data,''),list=[],v=new T.Vector3();scene.updateMatrixWorld(true)
  scene.traverse(m=>{
    if(!m.isMesh)return
    const p=m.geometry.attributes.position,pos=[]
    for(let i=0;i<p.count;i++)pos.push(...v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld))
    list.push({area:m.name.split('_')[0],pos,index:[...m.geometry.index.array]})
  })
  return list
}
// A failed load is forgotten, so that the next call tries again.
export const load=(read=pieces)=>loading??=read().then(list=>made=list).catch(e=>{loading=null;console.warn('The hand with the phone did not load, the plain phone stands in:',e?.message||e);return null})
export const ready=()=>!!made
// Hand and phone as one shape for a page h px high.
export function shape(h,bare,list=made){
  const {pos,index,area}=phoneShape(h)
  for(const q of list){
    if(bare&&q.area!=='skin'&&q.area!=='nail')continue
    const at=pos.length/3
    for(let i=0;i<q.pos.length;i+=3)pos.push(q.pos[i]*perMetre,q.pos[i+1]*perMetre-h/2,q.pos[i+2]*perMetre)
    for(let i=0;i<q.pos.length/3;i++)area.push(q.area)
    for(const i of q.index)index.push(at+i)
  }
  const geo=new T.BufferGeometry();geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(pos.length),3,true));geo.userData.area=area
  return geo
}

// ---- The light, for each corner: the sky from above left, the shade behind the phone, after dark the glow of its screen.
const c=new T.Color(),sky=new T.Color(),glow=new T.Color(0x9fc4ff),tones={glass:0x05070b,case:0x596377,key:0x7d879b}
export function light(geo,look,{day,room}){
  const {position:p,normal:n,color}=geo.attributes,{area}=geo.userData,h=720,out=color.array
  if(room)sky.setRGB(.78,.72,.64);else sky.setRGB(.17,.20,.30).lerp(c.setRGB(1.06,1.02,.95),day)
  const dark=1-Math.min(1,Math.max(sky.r,.2)),albedo={}
  for(const a of new Set(area)){
    const tone=c.set(tones[a]??(a==='sleeve'?look.sleeve:a==='cuff'?look.cuff??look.sleeve:look.skin)??0xffffff)
    if(a==='cuff'&&!look.cuff)tone.multiplyScalar(.72)
    if(a==='nail')tone.lerp(sky.clone().set(0xffd9cf),.34)
    albedo[a]=tone.toArray()
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),t=albedo[area[i]],own=area[i]==='glass'
    const body=own||area[i]==='case'||area[i]==='key',lit=Math.max(0,-.40*nx+.52*ny+.76*nz),dx=Math.max(0,Math.abs(x)-wide/2),dy=Math.max(0,Math.abs(y)-h/2)
    // Darker towards the back of the phone and where flesh lies against the case; flesh in the shade is redder.
    const shade=body?1:(.42+.58*Math.min(1,Math.max(0,(z+165)/140)))*(.62+.38*Math.min(1,Math.max(0,(dx-4)/34)))
    const l=(body?.45+.55*lit:.30+.66*lit)*shade,warm=area[i]==='skin'||area[i]==='nail'?.22*(1-Math.min(1,l*1.15)):0
    const near=Math.exp(-Math.hypot(dx,dy)/95),g=own?0:near*dark*(.06+.5*Math.max(0,.45*nz-Math.sign(x)*(dx>0?.8:0)*nx+(z>-20?.15:0)))
    c.setRGB(t[0]*(sky.r*l*(1+warm)+glow.r*g),t[1]*(sky.g*l*(1-warm*.6)+glow.g*g),t[2]*(sky.b*l*(1-warm)+glow.b*g)).convertLinearToSRGB()
    out[i*3]=255*Math.min(1,c.r);out[i*3+1]=255*Math.min(1,c.g);out[i*3+2]=255*Math.min(1,c.b)
  }
  color.needsUpdate=true
}

// ---- Drawing.
const scene=new T.Scene(),view=new T.PerspectiveCamera(50,1,200,eye*2.5)
scene.name='phone hand';view.position.z=eye
export const rig=new T.Group();rig.rotation.order='ZYX';scene.add(rig)
const skin=new T.ShaderMaterial({name:'phoneHand',vertexColors:true,side:T.DoubleSide,toneMapped:false,
  vertexShader:'varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'})
const flat=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
const over=new T.ShaderMaterial({name:'phoneHandOver',uniforms:{map:{value:null},at:{value:new T.Vector4()}},depthTest:false,depthWrite:false,toneMapped:false,transparent:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'uniform vec4 at;varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(mix(at.xy,at.zw,q),0.,1.);}',
  fragmentShader:'uniform sampler2D map;varying vec2 q;void main(){gl_FragColor=texture2D(map,q);}'})
const quad=new T.Mesh(new T.PlaneGeometry(2,2),over);quad.frustumCulled=false;flat.add(quad)
let mesh=null,made4='',lit='',target=null,drawn='',held={calls:0,triangles:0}
const old=new T.Color(),size=new T.Vector2()
// Dressed for this player and window; the light is made anew when it has changed enough to see.
export function dress(look,h,now){
  const key=JSON.stringify([h,look])
  if(key!==made4){mesh?.geometry.dispose();mesh?.removeFromParent();mesh=new T.Mesh(shape(h,look.sleeve==null),skin);mesh.frustumCulled=false;rig.add(mesh);made4=key;lit=''}
  const l=[Math.round(now.day*40),!!now.room].join()
  if(l!==lit){lit=l;light(mesh.geometry,look,now);drawn=''}
}
// Lays the hand over the frame. rect: the part of the window it may touch, [x0,y0,x1,y1] in px from the top left.
export function draw(renderer,{width,height},rect){
  const ratio=renderer.getPixelRatio(),[x0,y0,x1,y1]=rect.map(Math.round),w=Math.max(1,Math.round((x1-x0)*ratio)),h=Math.max(1,Math.round((y1-y0)*ratio))
  const before=renderer.getRenderTarget(),auto=renderer.autoClear,info={...renderer.info.render},alpha=renderer.getClearAlpha();renderer.getClearColor(old)
  held={calls:0,triangles:0};renderer.autoClear=false
  const count=()=>{held.calls+=renderer.info.render.calls;held.triangles+=renderer.info.render.triangles}
  try{
    const key=[...rig.position.toArray(),...rig.quaternion.toArray(),rig.scale.x,x0,y0,w,h,width,height].join()
    if(!target){target=new T.WebGLRenderTarget(w,h,{samples:4,generateMipmaps:false});target.texture.name='phone hand';drawn=''}
    if(target.width!==w||target.height!==h){target.setSize(w,h);drawn=''}
    // Held still it is the same picture as in the last frame.
    if(key!==drawn){
      drawn=key
      view.fov=2*Math.atan(height/2/eye)*180/Math.PI;view.aspect=width/height;view.setViewOffset(width,height,x0,y0,x1-x0,y1-y0);view.updateProjectionMatrix()
      renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,view);count()
    }
    over.uniforms.map.value=target.texture;over.uniforms.at.value.set(x0/width*2-1,1-y1/height*2,x1/width*2-1,1-y0/height*2)
    renderer.setRenderTarget(before);renderer.render(flat,lens);count()
  }finally{renderer.setRenderTarget(before);renderer.setClearColor(old,alpha);renderer.autoClear=auto;Object.assign(renderer.info.render,info)}
}
// B1982: whether the two small shaders are built, asked for by the first call: the first drawing of the hand stopped the
// frame for them. After dress().
let asked=0
export function prepared(renderer){
  // B1674: under WebGPU a program is made by drawing with it: once, off the screen, without waiting (gpu-patient.js).
  if(renderer.isWebGPURenderer){
    if(!asked){asked=1;const y=rig.position.y;rig.position.y=-9999;ask(()=>draw(renderer,{width:innerWidth,height:innerHeight},[0,0,8,8])).then(()=>{asked=2});rig.position.y=y;drawn=''}
    return asked===2
  }
  if(!asked){
    asked=performance.now()+300 // no question before that: the answer waits for all that is queued (precompile.js quiet)
    const before=renderer.getRenderTarget(),small=new T.WebGLRenderTarget(1,1)
    try{renderer.setRenderTarget(small);renderer.compile(scene,view);renderer.setRenderTarget(null);renderer.compile(flat,lens)}
    finally{renderer.setRenderTarget(before);small.dispose()}
  }
  return performance.now()>=asked&&[skin,over].every(m=>built(renderer.properties.get(m).currentProgram))
}
export function free(){target?.dispose();target=null;drawn=''}
export const facts=()=>({...held,target:target&&[target.width,target.height],corners:mesh?.geometry.attributes.position.count||0})
// Where the corners of the glass are on the screen, px from the top left: top left, top right, bottom right, bottom left.
const v=new T.Vector3()
export function corners(width,height,h){
  rig.updateMatrixWorld(true)
  return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>{
    v.set(a*wide/2,b*h/2,0).applyMatrix4(rig.matrixWorld);const k=eye/(eye-v.z);return [width/2+v.x*k,height/2-v.y*k]
  })
}
