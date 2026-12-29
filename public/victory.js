// B1004: the War of Independence Victory Column (Vabadussõja võidusammas) at the west end of Vabaduse
// väljak: a shaft of glass blocks with the Cross of Liberty on top. Place and height are from
// OpenStreetMap (59.43404 N, 24.74306 E); it faces the square with Harjumägi behind it. B1481, B2078: its size is from the
// ALS point cloud (tools/pack-vabaduse.py), metres above the sea: the base 21.8, the shaft 3.0 by 2.7 m up to 38.2, the
// cross with a span of 5.65 m up to 44.9, on the terrace at 21.3, 3 m in front of the wall that holds the upper terrace
// (24.2 m) with its parapet at 25.2 m. The panes, their fixings, the medallion and the words on the wall behind are from
// photographs. It shines from within after dark, by the city's lamps' clock (litLevel), with no light of its own.
import {T,group,box,sign,litLevel} from './art.js'
import {owns} from './venues.js'
import {late} from './build-steps.js'

export const column={name:'Vabadussõja võidusammas',x:501.95,z:488.5,a:1.297,height:23.6}
// Metres above the terrace: the base, the shaft (wide, deep, top) and the cross: its middle, how far its arms reach up and
// to the sides, its heads (wide, long) and depth; the wall behind.
export const parts={base:{w:6.6,d:4.7,top:.52},shaft:{w:3,d:2.7,top:16.92},cross:{centre:20.57,up:3.03,side:2.825,head:2.64,long:.86,deep:2.3,bar:1.6},wall:{back:3.44,length:21.8,top:3.9}}

function canvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
// One pane, 1.5 m wide and 2.05 m high, drawn four times with a little difference: greenish glass, its joints and the
// fixings near its corners.
const panes=()=>canvas(512,512,x=>{
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const X=i*256,Y=j*256,g=x.createLinearGradient(X,Y,X,Y+256);g.addColorStop(0,['#d3dccd','#d9e0cf','#cfdaca','#dbe2d3'][i*2+j]);g.addColorStop(1,['#c6d1c0','#ccd5c3','#c4cfbd','#cfd8c6'][i*2+j])
    x.fillStyle=g;x.fillRect(X,Y,256,256)
    x.fillStyle='rgba(74,90,80,.55)';x.fillRect(X,Y,256,4);x.fillStyle='rgba(74,90,80,.32)';x.fillRect(X,Y,4,256)
    x.fillStyle='rgba(74,90,80,.16)';x.fillRect(X,Y+4,256,9)
    for(const u of [34,222])for(const v of [44,212]){x.fillStyle='rgba(70,84,76,.5)';x.beginPath();x.arc(X+u,Y+v,5,0,7);x.fill();x.fillRect(X+u-13,Y+v-1.5,26,3)}
  }
})
// The round middle of the cross: a raised sword and the letter E.
const medal=()=>canvas(256,256,x=>{
  x.fillStyle='#a3b0a6';x.beginPath();x.arc(128,128,126,0,7);x.fill()
  x.fillStyle='#dfe6da';x.beginPath();x.arc(128,128,110,0,7);x.fill()
  x.fillStyle=x.strokeStyle='#74867c'
  x.beginPath();x.moveTo(84,38);x.lineTo(95,58);x.lineTo(95,158);x.lineTo(73,158);x.lineTo(73,58);x.fill()
  x.fillRect(54,158,60,13);x.fillRect(77,171,14,34);x.beginPath();x.arc(84,210,10,0,7);x.fill()
  x.fillRect(132,72,20,112);for(const y of [72,118,164])x.fillRect(132,y,62,20)
})
// Lit from within: by day a breath of its own, after dark a steady white; its map keeps the panes' joints.
function glowing(map){
  const m=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,roughness:.32})
  m.onBeforeCompile=s=>{
    s.uniforms.litLevel=litLevel
    s.fragmentShader='uniform float litLevel;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=mix(.1,.8,litLevel);')
  }
  m.customProgramCacheKey=()=>'b2078'
  return m
}
// Boxes [x, y, z of the middle, w, h, d] in one shape, their panes in metres: k of them along each metre.
export function blocks(list,ku,kv){
  const pos=[],nor=[],uv=[]
  for(const [x,y,z,w,h,d] of list){
    const g=new T.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),side=Math.abs(n.getX(i))>.5,flat=Math.abs(n.getY(i))>.5
      pos.push(X+x,Y+y,Z+z);nor.push(n.getX(i),n.getY(i),n.getZ(i));uv.push((side?Z/d*w:X)*ku,(flat?Z:Y+y)*kv)
    }
  }
  const g=new T.BufferGeometry();for(const [name,a,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(new Float32Array(a),size));return g
}
// The Cross of Liberty: four arms with broad heads, a rib along each, and the foot it stands with on the shaft.
export function cross(){
  const {centre:c,up,side,head:h,long:l,deep:d,bar:b}=parts.cross,foot=parts.shaft.top-c,low=1.1
  return [[0,c+(up+foot)/2,0,b,up-foot,d*.72],[0,c,0,2*side,b,d*.72],
    [0,c+up-l/2,0,h,l,d],[side-l/2,c,0,l,h,d],[l/2-side,c,0,l,h,d],[0,foot+c+.2,0,h,.4,d],[0,foot+c+.6,0,h*.8,.4,d*.9],
    [0,c+up-l-.12,0,h*.78,.24,d*.86],[side-l-.12,c,0,.24,h*.78,d*.86],[l+.12-side,c,0,.24,h*.78,d*.86],
    [0,c+(low+up-l)/2,0,.5,up-l-low+.4,d*.86],[0,c-(low-foot)/2+.2,0,.5,-foot-low+.4,d*.86],[(low+side-l)/2,c,0,side-l-low+.4,.5,d*.86],[-(low+side-l)/2,c,0,side-l-low+.4,.5,d*.86]]
}

// Drawn by the tile it stands in.
export function* victory(t,solid){ // B1982: in steps
  const {x,z,a}=column
  if(!owns(t.x,t.z,x,z))return
  t.keep.push([x,z,13])
  const y=t.height(x,z),g=group(t.g,x,y,z,a)
  const put=(geo,mat,px=0,py=0,pz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=m.receiveShadow=true;m.userData.own=true;g.add(m);return m}
  // Its base of grey granite reaches below the ground, because the terrace drops a little towards the front.
  const {base,shaft,cross:X,wall}=parts
  box(g,0x7f8385,0,base.top/2-.4,0,base.w,base.top+.8,base.d);t.solids.push(solid(x,z,base.w,base.d,y+base.top,a))
  t.solids.push(solid(x,z,shaft.w,shaft.d,y+column.height,a))
  if(late())yield
  const glass=glowing(panes());glass.map.wrapS=glass.map.wrapT=T.RepeatWrapping
  if(late())yield
  put(blocks([[0,(shaft.top+base.top)/2,0,shaft.w,shaft.top-base.top,shaft.d]],1/3,1/4.1),glass)
  put(blocks(cross(),1/3,1/4.1),glass)
  const disc=new T.CylinderGeometry(1.12,1.12,X.deep*.96,32,1,true).rotateX(Math.PI/2);put(disc,glass,0,X.centre)
  if(late())yield
  const face=glowing(medal());for(const side of [1,-1])put(new T.CircleGeometry(1.12,32),face,0,X.centre,side*X.deep*.48).rotation.y=side<0?Math.PI:0
  if(late())yield
  // The dark granite wall that holds the foot of Harjumägi, with the words on it south of the column.
  const {back,length,top}=wall
  box(g,0x3d4044,0,(top-1.6)/2,-back,length,top+1.6,.7);box(g,0x55595d,0,top+.05,-back,length+.3,.14,.95)
  sign(g,'EESTI VABADUSSÕDA',-6.1,3.32,.37-back,6.4,.7,'#00000000','#f1f3f2')
  if(late())yield
  sign(g,'1918–1920',-6.1,2.6,.37-back,3.6,.7,'#00000000','#f1f3f2')
  t.solids.push(solid(x-Math.sin(a)*back,z-Math.cos(a)*back,length,.7,y+top+.1,a))
}
