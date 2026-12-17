// B1408: the inside of the coaches, drawn as the passenger sees it from the window seat and from the aisle: soft seats
// in the operator's cloth, a wooden floor, lockers with reading lights, curtains, a driver, screens with the next
// stop, and the counter with the free coffee machine in the middle. Built only for the coach you ride (coach-inside.js);
// from outside the glass is dark. The plan (seats, aisle, counter) is cabins[8] in buswalk-rules.js.
// The light is worked out here once and painted into the corners, so the cabin needs no lamps of its own.
import {T,group} from './art.js'
import {cabin} from './buswalk-rules.js'
import {operators} from './coach-rules.js'
import {emblem} from './coach-art.js'

const c=cabin(8),F=c.floor,W=1.2,front=-6.7,back=6.55,rail=3.45
export const bar=c.bar
// Where the cup stands under the spout.
export const spout={x:.6,y:F+1.02,z:1.5}
const mix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k)
const V=(x,y,z)=>new T.Vector3(x,y,z)

// Light at p on a face looking along n: two warm strips along the ceiling, daylight from the windows on both
// sides, less of it down between the seats.
const strips=[-.36,.36].map(x=>[x,3.4]),panes=[-W,W].map(x=>[x,2.5])
function light(p,n,out){
  const from=([x,y],reach)=>{const dx=x-p.x,dy=y-p.y,l=Math.hypot(dx,dy)||1;return Math.max(0,(n.x*dx+n.y*dy)/l)/(1+l*l*reach)}
  let warm=0,cool=0
  for(const s of strips)warm+=from(s,.55)
  for(const s of panes)cool+=from(s,.9)
  const low=Math.max(0,Math.min(1,(p.y-F)/.75)),open=Math.abs(p.x)<.24?1:.5+.5*low
  // A little more on faces that look ahead than back, so that the rounded edges along z read as round.
  const base=.36+.1*n.y-.05*n.z
  return out.setRGB((base*.98+warm*.5+cool*.3)*open,(base*.97+warm*.46+cool*.32)*open,(base+warm*.4+cool*.36)*open)
}
// A heap of triangles that end up in one mesh. bare: it glows by itself, so no light is worked out.
const heap=(bare=false)=>({bare,at:[],tint:[],uv:[],index:[]})
const L=new T.Color(),p=V(),n=V(),turn=new T.Matrix3()
// geo into the heap, moved by m, in colour paint. uv: metres to one picture, laid on by the face's main direction.
function put(h,geo,m,paint,uv=0){
  const {position,normal}=geo.attributes,own=geo.index,k=new T.Color(paint);turn.getNormalMatrix(m)
  const first=h.at.length/3
  for(let i=0,e=own?own.count:position.count;i<e;i++)h.index.push(first+(own?own.getX(i):i))
  for(let j=0;j<position.count;j++){
    p.fromBufferAttribute(position,j).applyMatrix4(m);n.fromBufferAttribute(normal,j).applyMatrix3(turn).normalize()
    if(h.bare)L.setRGB(1,1,1);else light(p,n,L)
    h.at.push(p.x,p.y,p.z);h.tint.push(k.r*L.r,k.g*L.g,k.b*L.b)
    if(!uv)continue
    const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z)
    if(y>=x&&y>=z)h.uv.push(p.x/uv,p.z/uv);else if(x>=z)h.uv.push(p.z/uv,p.y/uv);else h.uv.push(p.x/uv,p.y/uv)
  }
}
const places=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))
// A box with round edges of radius r, 108 triangles.
const made=new Map()
export function soft(w,h,d,r){
  const key=[w,h,d,r].join()
  if(made.has(key))return made.get(key)
  const geo=new T.BoxGeometry(1,1,1,3,3,3),a=geo.attributes.position,b=geo.attributes.normal
  const on=(v,s)=>[-s/2,-s/2+r,s/2-r,s/2][Math.round((v+.5)*3)],core=(v,s)=>Math.max(-s/2+r,Math.min(s/2-r,v))
  for(let i=0;i<a.count;i++){
    const q=V(on(a.getX(i),w),on(a.getY(i),h),on(a.getZ(i),d)),k=V(core(q.x,w),core(q.y,h),core(q.z,d)),o=q.sub(k).normalize()
    b.setXYZ(i,o.x,o.y,o.z);k.addScaledVector(o,r);a.setXYZ(i,k.x,k.y,k.z)
  }
  made.set(key,geo);return geo
}
const cube=new T.BoxGeometry(1,1,1)
const pillow=(h,paint,x,y,z,w,t,d,r=.03,o={})=>put(h,soft(w,t,d,r),places(x,y,z,o.rx,o.ry,o.rz),paint,o.uv)
const slab=(h,paint,x,y,z,w,t,d,o={})=>put(h,cube,places(x,y,z,o.rx,o.ry,o.rz).scale(V(w,t,d)),paint,o.uv)
const round=(h,paint,x,y,z,top,foot,t,o={})=>put(h,new T.CylinderGeometry(top,foot,t,o.n||12),places(x,y,z,o.rx,o.ry,o.rz),paint)
// A shape in x and y drawn out along z. Its faces look to the middle of the cabin; gentle bends come out round.
function run(h,line,z0,z1,paint,uv=0){
  const ways=line.slice(1).map(([x,y],i)=>{
    const [a,b]=line[i],l=Math.hypot(x-a,y-b)||1,w=V((y-b)/l,-(x-a)/l,0)
    return w.x*-(x+a)/2+w.y*(2.4-(y+b)/2)<0?w.negate():w
  })
  const geo=new T.BufferGeometry(),at=[],out=[]
  const bend=(i,j)=>ways[j]&&ways[i].dot(ways[j])>.7?ways[i].clone().add(ways[j]).normalize():ways[i]
  ways.forEach((w,i)=>{
    const [a,b]=line[i],[x,y]=line[i+1],u=bend(i,i-1),v=bend(i,i+1)
    for(const [q,r,z,k] of [[a,b,z0,u],[x,y,z0,v],[x,y,z1,v],[a,b,z0,u],[x,y,z1,v],[a,b,z1,u]]){at.push(q,r,z);out.push(k.x,k.y,k.z)}
  })
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('normal',new T.Float32BufferAttribute(out,3))
  put(h,geo,new T.Matrix4(),paint,uv)
}
const mirrored=line=>line.map(([x,y])=>[-x,y])
// A flat picture: w × t, facing along ry (0 = to the back of the coach), the picture upright.
function card(h,x,y,z,w,t,ry=0,paint=0xffffff,rx=0){
  const m=places(x,y,z,rx,ry),k=new T.Color(paint),first=h.at.length/3;h.index.push(first,first+1,first+2,first,first+2,first+3)
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    p.set((u-.5)*w,(v-.5)*t,0).applyMatrix4(m);h.at.push(p.x,p.y,p.z);h.tint.push(k.r,k.g,k.b);h.uv.push(u,v)
  }
}
// A curtain drawn to the side at z, tied in the middle.
function drape(h,side,z,paint){
  const rows=[[2.96,.3],[2.6,.25],[2.36,.14],[2.2,.2],[2.02,.23]],cells=12,at=[],out=[]
  const q=(r,i)=>{const [y,w]=rows[r],u=i/cells;return V(side*(1.135+.022*Math.cos(u*Math.PI*6)),y,z+(u-.5)*w)}
  for(let r=0;r<rows.length-1;r++)for(let i=0;i<cells;i++){
    const a=q(r,i),b=q(r,i+1),c=q(r+1,i+1),d=q(r+1,i),face=b.clone().sub(a).cross(d.clone().sub(a)).normalize()
    if(face.x*side>0)face.negate()
    for(const k of [a,b,c,a,c,d]){at.push(k.x,k.y,k.z);out.push(face.x,face.y,face.z)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('normal',new T.Float32BufferAttribute(out,3))
  put(h,geo,new T.Matrix4(),paint);slab(h,0xf4efe2,side*1.12,2.36,z,.05,.03,.16)
}

// Pictures.
function picture(w,h,draw){
  const e=document.createElement('canvas');e.width=w;e.height=h;draw(e.getContext('2d'),w,h)
  const map=new T.CanvasTexture(e);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const css=q=>'#'+new T.Color(q).getHexString()
function weave(o){
  const map=picture(128,128,(x,w,h)=>{
    x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.fillStyle=css(mix(o.body,0x1c212b,.45));x.fillRect(0,0,w,h)
    x.lineCap='round'
    // Short slanted dashes in the operator's colours over a fine thread.
    for(const [u,v,c] of [[22,24,o.stripe],[86,52,mix(o.body,0xffffff,.45)],[44,86,o.rest],[108,112,o.stripe],[70,8,mix(o.body,0xffffff,.45)]]){
      x.strokeStyle=css(c);x.lineWidth=7;x.globalAlpha=.8;x.beginPath();x.moveTo(u-9,v+9);x.lineTo(u+9,v-9);x.stroke()
    }
    x.globalAlpha=.05;x.strokeStyle='#fff';x.lineWidth=1
    for(let i=0;i<h;i+=4){x.beginPath();x.moveTo(0,i+.5);x.lineTo(w,i+.5);x.stroke()}
    x.globalAlpha=1
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;return map
}
function planks(){
  const map=picture(256,256,(x,w,h)=>{
    for(let i=0;i<6;i++){
      const u=i*w/6,tone=[.96,.86,1,.9,.8,.93][i]
      x.fillStyle=`rgb(${178*tone|0},${132*tone|0},${90*tone|0})`;x.fillRect(u,0,w/6,h)
      x.strokeStyle='rgba(80,48,24,.22)';x.lineWidth=1.2
      for(let k=0;k<5;k++){x.beginPath();for(let v=0;v<=h;v+=16)x.lineTo(u+6+k*8+Math.sin(v/h*Math.PI*2+i*2+k)*2.5,v);x.stroke()}
      x.fillStyle='rgba(50,28,12,.55)';x.fillRect(u,0,1.5,h);x.fillRect(u,(i*97)%h,w/6,1.5)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;return map
}
const menu=o=>picture(256,192,(x,w,h)=>{
  x.fillStyle='#12161d';x.fillRect(0,0,w,h);x.fillStyle=css(o.stripe);x.fillRect(0,0,w,40)
  x.fillStyle='#12161d';x.font='900 25px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('TASUTA KOHV',w/2,21)
  // A cup with steam.
  x.fillStyle='#fff';x.beginPath();x.roundRect(84,96,74,56,[4,4,24,24]);x.fill();x.strokeStyle='#fff';x.lineWidth=8;x.beginPath();x.arc(160,116,15,-1.4,1.5);x.stroke()
  x.fillStyle='#6b3d1f';x.beginPath();x.ellipse(121,99,32,6,0,0,Math.PI*2);x.fill()
  x.lineWidth=5;x.strokeStyle='#cfd6df';x.lineCap='round'
  for(const u of [102,121,140]){x.beginPath();x.moveTo(u,84);x.bezierCurveTo(u-9,75,u+9,65,u,55);x.stroke()}
  x.fillStyle='#cfd6df';x.font='700 18px DM, Arial';x.fillText('aseta tops · vajuta',w/2,174)
})
const banner=o=>picture(768,96,(x,w,h)=>{
  x.fillStyle=css(o.body);x.fillRect(0,0,w,h);x.fillStyle=css(o.stripe);x.fillRect(0,h-8,w,8)
  x.fillStyle='#fff';x.font='900 52px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('KOHV ON TASUTA',w/2,45)
})
const badge=o=>picture(256,160,(x,w,h)=>{x.fillStyle=css(o.body);x.fillRect(0,0,w,h);x.strokeStyle=css(o.stripe);x.lineWidth=8;x.strokeRect(4,4,w-8,h-8);emblem(x,o,w/2,h/2,.95)})

const plain=0xe9e5dc,dark=0x23272f,metal=0xb9bec6,shade=0xcfcac0
function chair(hard,cloth,x,o){
  const aisle=-Math.sign(x),lean={rx:.12},soft=mix(o.body,0x1c212b,.3)
  pillow(cloth,0xffffff,x,F+.43,-.02,.4,.15,.48,.055,{uv:.34})
  pillow(cloth,0xffffff,x,F+.83,.235,.39,.72,.13,.055,{...lean,uv:.34})
  for(const d of [-1,1])pillow(hard,soft,x+d*.18,F+.75,.185,.07,.56,.16,.034,lean)
  pillow(hard,soft,x,F+1.16,.275,.34,.24,.12,.055,lean)
  pillow(hard,o.rest,x,F+1.175,.275,.3,.2,.135,.055,lean)
  pillow(hard,0x3a404b,x,F+.8,.31,.4,.78,.05,.024,lean)
  // Behind it, for the one who sits there: a folded table, a net and the frame of the screen.
  slab(hard,0xd9d6ce,x,F+.68,.335,.33,.2,.02,lean);slab(hard,0x8d939d,x,F+.79,.35,.06,.02,.02,lean)
  slab(hard,0x2a2f38,x,F+.47,.315,.33,.15,.03,lean);slab(hard,metal,x,F+.545,.328,.33,.012,.03,lean)
  slab(hard,0x0d1016,x,F+.97,.366,.27,.165,.02,lean)
  for(const d of Math.abs(x)<.6?[aisle,-aisle]:[aisle])pillow(hard,0x2f343e,x+d*.213,F+.63,.06,.035,.045,.36,.016)
  slab(hard,dark,x,F+.28,.02,.34,.16,.34);slab(hard,0x4a505b,x,F+.1,.04,.07,.2,.3)
}
function shell(hard,cloth,floor,glow,o){
  const grey=0xdad6cd,edge=mix(o.body,0xffffff,.1)
  // Floor: planks all over, a light line along the aisle and a dark step well by the door.
  slab(floor,0xffffff,0,F-.02,(front+back)/2,2*W,.04,back-front,{uv:1.1})
  for(const d of [-1,1])slab(glow,o.stripe,d*.235,F+.006,.7,.014,.012,11)
  slab(hard,0x2b2f37,.74,F+.004,-6.18,.88,.012,.86);slab(glow,o.stripe,.74,F+.014,-5.75,.88,.012,.025);slab(glow,o.stripe,.74,F+.014,-6.16,.88,.012,.018)
  for(const d of [-1,1]){
    const side=l=>d>0?l:mirrored(l),from=d>0?-4.95:front
    run(hard,side([[1.13,F],[1.13,F+.09],[W,F+.12]]),from,back,0x4b505a)
    run(cloth,side([[W,F+.12],[W,F+.52]]),from,back,0xffffff,.34)
    run(hard,side([[W,F+.52],[W-.02,F+.54],[W-.045,F+.6],[W-.1,F+.64],[W-.1,F+.67],[W,F+.69]]),from,back,grey)
    // Lockers over the seats, their rail, the row of lamps beneath.
    run(hard,side([[W,2.97],[.8,2.97],[.71,3],[.665,3.07],[.66,3.18],[.69,3.25]]),-5.2,back,plain)
    run(glow,side([[.735,2.968],[.705,2.985]]),-5.2,back,o.stripe)
    slab(hard,metal,d*.655,3.055,.7,.018,.018,11.6)
    for(let z=-3.6;z<back;z+=1.72){slab(hard,0x9d988d,d*.658,3.14,z,.008,.2,.012);slab(hard,metal,d*.652,3.1,z-.86,.012,.02,.14)}
    // Window posts with curtains, the blind rolled up on top.
    for(let z=-5.75;z<back-.1;z+=1.9){
      if(d>0&&z<-5){continue}
      pillow(hard,grey,d*1.175,2.47,z,.07,1.08,.15,.025)
      for(const s of [-1,1])if(z+s*.25<back-.1&&(d<0||z+s*.25>-4.8))drape(hard,d,z+s*.23,edge)
    }
    slab(hard,0x33383f,d*1.17,2.925,(from+back)/2,.05,.07,back-from)
  }
  // The ceiling between the lockers, with the two strips of light.
  const vault=[[.69,3.23],[.62,3.33],[.5,3.39],[.3,3.43],[0,rail]]
  run(hard,[...vault,...mirrored(vault.slice(0,-1)).reverse()],front+.2,back,plain)
  for(const d of [-1,1]){
    run(glow,(l=>d>0?l:mirrored(l))([[.46,3.382],[.34,3.404]]),-5,back-.2,0xfff3dc)
    for(let z=-4.2;z<back-1;z+=2.4)slab(hard,0xa9a499,0,rail-.008,z,.3,.012,.5)
  }
  // The back wall: cloth below, a wide window above, and what has to hang there.
  slab(cloth,0xffffff,0,F+.45,back,2*W,.9,.05,{uv:.34});pillow(hard,grey,0,F+.93,back-.06,2*W,.07,.2,.03)
  for(const d of [-1,1])pillow(hard,grey,d*1.1,2.6,back,.22,.8,.08,.03)
  pillow(hard,grey,0,3.16,back-.02,2*W,.42,.1,.04)
  round(hard,0xd5262b,-.12,F+.5,back-.1,.06,.06,.34);round(hard,dark,-.12,F+.71,back-.1,.02,.035,.08)
  slab(hard,0x1f8f4d,.14,F+.6,back-.05,.17,.17,.05);slab(hard,0xffffff,.14,F+.6,back-.08,.1,.032,.02);slab(hard,0xffffff,.14,F+.6,back-.08,.032,.1,.02)
}
function cockpit(hard,cloth,glow,o){
  const d=-1
  for(const s of [-1,1])pillow(hard,0x3a3f48,s*1.15,2.5,front+.02,.12,1.95,.16,.04)
  pillow(hard,0x3a3f48,0,3.36,front+.1,2*W,.34,.36,.08)
  // Dashboard with the dials in front of the driver and the wheel.
  pillow(hard,0x2c3038,0,1.93,-6.42,2.3,.44,.5,.1);pillow(hard,0x262a31,0,1.55,-6.5,2.3,.5,.3,.06)
  pillow(hard,0x1f232a,-.6,2.2,-6.3,.66,.2,.26,.07)
  for(const [x,w,q] of [[-.74,.1,0x9fe8ff],[-.6,.12,o.stripe],[-.46,.1,0x9fe8ff]])slab(glow,q,x,2.215,-6.165,w,.05,.004)
  pillow(hard,0x1f232a,.1,2.22,-6.3,.36,.2,.06,.03,{rx:-.2})
  put(hard,new T.TorusGeometry(.23,.02,6,22),places(-.6,2.17,-5.98,-.95),0x15181d);slab(hard,0x15181d,-.6,2.17,-5.98,.4,.04,.02,{rx:-.95});round(hard,0x2a2f38,-.6,2.02,-6.1,.03,.04,.34,{rx:.6})
  // The driver, seen from behind most of the time: cap, shirt, vest, both hands on the wheel.
  const y=F+.04
  pillow(cloth,0xffffff,-.6,y+.4,-5.5,.48,.16,.48,.06,{uv:.34});pillow(cloth,0xffffff,-.6,y+.82,-5.24,.46,.78,.14,.06,{uv:.34,rx:.08});pillow(hard,o.rest,-.6,y+1.25,-5.2,.3,.22,.13,.05,{rx:.08})
  slab(hard,dark,-.6,y+.17,-5.46,.36,.34,.36)
  pillow(hard,0x2b3347,-.6,y+.78,-5.44,.4,.56,.24,.1);pillow(hard,0xe8c39e,-.6,y+1.22,-5.46,.19,.25,.21,.09)
  pillow(hard,o.body,-.6,y+1.34,-5.46,.23,.1,.24,.045);slab(hard,dark,-.6,y+1.3,-5.6,.18,.02,.1);pillow(hard,0x3d2a1d,-.6,y+1.2,-5.38,.2,.16,.1,.045)
  for(const s of [-1,1]){
    pillow(hard,0xeef1f6,-.6+s*.235,y+.86,-5.53,.11,.14,.36,.05,{rx:.25});pillow(hard,0xeef1f6,-.6+s*.2,y+.84,-5.79,.09,.09,.24,.04,{rx:-.12,ry:s*.18})
    pillow(hard,0xe8c39e,-.6+s*.18,y+.87,-5.93,.07,.07,.09,.03);pillow(hard,0x2b3347,-.6+s*.1,y+.5,-5.68,.15,.15,.5,.06)
  }
  // Screens between the driver, the door and the first rows.
  pillow(cloth,0xffffff,-.72,F+.5,-4.95,.9,.84,.05,.024,{uv:.34});pillow(hard,metal,-.72,F+.95,-4.95,.92,.04,.06,.018)
  pillow(cloth,0xffffff,.7,F+.42,-4.86,.86,.68,.05,.024,{uv:.34});pillow(hard,metal,.7,F+.79,-4.86,.88,.04,.06,.018)
  // The door: frame, two rails to hold.
  for(const z of [-6.2,-4.98])pillow(hard,0x3a3f48,1.17,2.3,z,.09,2,.12,.035)
  pillow(hard,0x3a3f48,1.17,3.12,-5.6,.1,.34,1.3,.04)
  for(const z of [-6.02,-5.16])round(hard,o.stripe,1.09,2,z,.018,.018,1)
  // The monitor over the aisle's right side, and the mirrors outside the windscreen.
  pillow(hard,0x15181d,.44,3.05,-4.99,.5,.31,.05,.022,{rx:.14})
  for(const s of [-1,1]){pillow(hard,dark,s*1.36,2.75,front-.12,.2,.4,.12,.05);slab(hard,dark,s*1.28,3,front-.06,.2,.04,.04)}
}
function counter(hard,wood,glow,o){
  const {x,z}=bar,top=F+.94,w=1.46
  slab(hard,0x2b2f37,x+.12,F+.05,z,.72,.1,w-.08)
  pillow(wood,0xd9b48c,x+.11,F+.5,z,.8,.82,w,.02,{uv:.7});pillow(hard,0x2a2d33,x+.1,top-.015,z,.86,.05,w+.04,.02)
  // Doors, handles and the round hole of the bin.
  const face=x+.11-.4-.004
  for(const s of [-.24,.24])slab(hard,0x5a3c22,face,F+.5,z+s,.008,.74,.01)
  for(const s of [-.3,.3])slab(hard,metal,face-.012,F+.76,z+s,.02,.02,.16)
  round(hard,metal,face-.004,F+.7,z,.085,.085,.012,{rz:Math.PI/2,n:20});round(hard,0x0e1116,face-.011,F+.7,z,.066,.066,.012,{rz:Math.PI/2,n:20})
  slab(glow,o.stripe,face-.003,F+.105,z,.008,.014,w-.06)
  // The machine: a dark body, a steel front, the niche with the spout and the tray, beans on top.
  const m=spout.z,q=.9
  pillow(hard,0x31363f,q,top+.36,m,.5,.7,.54,.05);pillow(hard,0xc9cdd3,q-.245,top+.5,m,.04,.38,.48,.018)
  slab(hard,0x11141a,q-.254,top+.18,m,.02,.26,.34)
  for(const s of [-1,1])pillow(hard,0xc9cdd3,q-.275,top+.17,m+s*.2,.08,.3,.07,.025)
  pillow(hard,0x15181d,spout.x,top+.315,m,.13,.06,.16,.024);for(const s of [-.022,.022])round(hard,metal,spout.x,top+.275,m+s,.008,.006,.04)
  pillow(hard,0x1b1f26,spout.x,top+.025,m,.2,.04,.34,.014);for(let i=-3;i<=3;i++)slab(hard,0x7d838d,spout.x,top+.048,m+i*.04,.15,.006,.012)
  pillow(hard,0x4d2f1a,q+.02,top+.8,m,.3,.16,.32,.04);pillow(hard,0x15181d,q+.02,top+.895,m,.33,.04,.35,.018)
  // Paper cups upside down, lids, a jar of spoons, sugar, and a bowl of sweets.
  for(const [i,u] of [[0,.98],[1,.85]]){
    for(let k=0;k<7-i*2;k++)round(hard,k%2?0xf4efe4:0xe6ddcb,.62,top+.06+k*.035,u,.038,.05,.1)
    round(hard,o.stripe,.62,top+.02,u,.054,.054,.02)
  }
  for(let k=0;k<5;k++)round(hard,0xf7f7f5,.64,top+.018+k*.014,.69,.052,.054,.011)
  round(hard,0xb9c7cf,.86,top+.07,1.02,.05,.045,.13);for(let k=0;k<5;k++)slab(hard,0xc8a271,.85+Math.cos(k*1.3)*.02,top+.16,1.02+Math.sin(k*1.3)*.02,.008,.12,.014,{rx:Math.sin(k*2)*.18,rz:Math.cos(k*2)*.18})
  pillow(hard,0x8a5a34,.88,top+.04,.68,.2,.07,.24,.02);for(let k=0;k<9;k++)slab(hard,[0xffffff,o.stripe,0xf1e3c4][k%3],.82+(k%3)*.06,top+.09,.6+(k/3|0)*.08,.045,.03,.06,{ry:k})
}
// The whole inside for operator ref. Returns the group and what moves in it.
export function furnish(root,ref,paintScreen){
  const o=operators[ref]||operators.KT,g=group(root),hard=heap(),cloth=heap(),floor=heap(),glow=heap(true)
  const maps={cloth:weave(o),wood:planks(),badge:badge(o),menu:menu(o),banner:banner(o)}
  const wood=heap(),tags=heap(),screens=heap()
  shell(hard,cloth,floor,glow,o);cockpit(hard,cloth,glow,o);counter(hard,wood,glow,o)
  const shaded=[],basic=(extra={})=>{const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...extra});return m}
  const paint=basic(),fabric=basic({map:maps.cloth}),boards=basic({map:maps.wood}),bright=basic(),tag=basic({map:maps.badge})
  shaded.push(paint,fabric,boards,tag)
  const geometry=h=>{
    const geo=new T.BufferGeometry();geo.setIndex(h.index);geo.setAttribute('position',new T.Float32BufferAttribute(h.at,3));geo.setAttribute('color',new T.Float32BufferAttribute(h.tint,3))
    if(h.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(h.uv,2))
    geo.computeBoundingSphere();return geo
  }
  const mesh=(h,m)=>{const q=new T.Mesh(geometry(h),m);q.userData.own=true;g.add(q);return q}
  // The seats of one side are the same in every row.
  const at=new T.Matrix4()
  for(const d of [-1,1]){
    const rows=[...new Set(c.seats.filter(s=>s.x*d>0).map(s=>s.z))],a=heap(),b=heap()
    for(const s of c.seats.filter(s=>s.z===rows[0]&&s.x*d>0))chair(a,b,s.x,o)
    for(const [h,m] of [[a,paint],[b,fabric]]){
      const list=new T.InstancedMesh(geometry(h),m,rows.length);rows.forEach((z,i)=>list.setMatrixAt(i,at.makeTranslation(0,0,z)))
      list.userData.own=true;list.computeBoundingSphere();g.add(list)
    }
  }
  for(const s of c.seats){
    card(tags,s.x,F+1.18,s.z+.352,.25,.15,0,0x9a9a9a,.12)
    card(screens,s.x,F+.97,s.z+.379,.245,.14,0,0xffffff,.12)
    // Over every seat a reading lamp and a vent.
    const x=s.x*(Math.abs(s.x)>.6?1.06:1.95),u=s.z-.2
    slab(hard,0xbdb8ae,x,2.966,u,.2,.012,.2);slab(glow,0xfff0cf,x-.04,2.957,u,.05,.008,.05);round(hard,dark,x+.05,2.96,u,.026,.026,.012,{n:10})
  }
  card(screens,.44,3.05,-4.962,.46,.27,0,0xffffff,.14);card(screens,.1,2.225,-6.262,.31,.15,0,0xffffff,-.2)
  mesh(hard,paint);mesh(cloth,fabric);mesh(floor,boards);mesh(wood,boards);mesh(glow,bright);mesh(tags,tag)
  for(const [map,x,y,z,w,h] of [[maps.menu,.632,F+1.5,spout.z,.3,.22],[maps.banner,.65,3.12,spout.z,1.3,.15]]){
    const sign=heap();card(sign,x,y,z,w,h,-Math.PI/2);mesh(sign,basic({map}))
  }
  // Glass in the door.
  const pane=new T.Mesh(new T.PlaneGeometry(1.1,1.75),new T.MeshBasicMaterial({color:0x2a4a5c,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}))
  pane.userData.own=true;pane.position.set(1.17,F+.9,-5.59);pane.rotation.y=Math.PI/2;g.add(pane)
  // The screens all show one picture, drawn again when the text changes.
  const e=document.createElement('canvas');e.width=512;e.height=288
  const show=new T.CanvasTexture(e);show.colorSpace=T.SRGBColorSpace;show.anisotropy=4;mesh(screens,basic({map:show}))
  // Cup, stream and steam under the spout while the machine runs.
  const cup=group(g,spout.x,spout.y,spout.z),part=(geo,color,y,extra={})=>{const q=new T.Mesh(geo,new T.MeshBasicMaterial({color,...extra}));q.userData.own=true;q.position.y=y;cup.add(q);return q}
  part(new T.CylinderGeometry(.044,.033,.1,16,1,true),0xd9cfbd,.02,{side:T.DoubleSide});part(new T.CylinderGeometry(.0445,.04,.045,16,1,true),o.body,.02)
  const drink=part(new T.CircleGeometry(.038,16),0x5a3218,0),stream=part(new T.CylinderGeometry(.005,.004,.17,6),0x6b3d1f,.11);drink.rotation.x=-Math.PI/2
  const steam=[0,1,2].map(i=>part(new T.IcosahedronGeometry(.022,1),0xffffff,.1,{transparent:true,opacity:.3,depthWrite:false}))
  cup.visible=false
  g.traverse(q=>{q.castShadow=q.receiveShadow=false})
  let said=''
  return {g,
    // Full light by day; at night the cabin is dimmed and the strips and screens glow.
    day(k){for(const m of shaded)m.color.setRGB(.36+.64*k,.35+.65*k,.46+.54*k);bright.color.setScalar(.8+.2*k)},
    tell(q){const key=JSON.stringify(q);if(key===said)return;said=key;paintScreen(e.getContext('2d'),o,q);show.needsUpdate=true},
    // share of the cup that is full, null when the machine stands.
    pour(share,t=0){
      cup.visible=share!=null
      if(share==null)return
      drink.position.y=-.022+.08*share;drink.scale.setScalar(.8+.2*share);stream.visible=share>.02&&share<.98
      steam.forEach((q,i)=>{const u=(t*.6+i/3)%1;q.position.set(Math.sin(i*2+t*2)*.012,.08+u*.16,Math.cos(i*3+t)*.012);q.scale.setScalar(.5+u*1.4);q.material.opacity=.32*(1-u)*share})
    },
    size:()=>{let n=0;g.traverse(q=>{if(q.isMesh)n+=(q.geometry.index?.count??q.geometry.attributes.position.count)/3*(q.count??1)});return Math.round(n)}
  }
}
// The picture on the screens: the operator, the next stop, when it comes and the way so far.
export function paintScreen(x,o,{next,wait,end,arrive,share,clock}){
  const w=512,h=288,g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,css(mix(o.body,0x0c1018,.25)));g.addColorStop(1,css(mix(o.body,0x0c1018,.65)))
  x.fillStyle=g;x.fillRect(0,0,w,h);x.textBaseline='middle';x.textAlign='left'
  x.fillStyle='#ffffff';x.font='italic 900 34px DM, Arial';x.fillText(o.company.toUpperCase(),24,36,330)
  x.textAlign='right';x.font='800 36px DM, Arial';x.fillText(clock,w-24,36);x.textAlign='left'
  x.fillStyle=css(o.stripe);x.fillRect(24,62,w-48,4)
  x.globalAlpha=.75;x.fillStyle='#ffffff';x.font='700 22px DM, Arial';x.fillText(wait?'Peatus':'Järgmine peatus',24,92);x.globalAlpha=1
  x.font='900 46px DM, Arial';x.fillText(next,24,132,w-48)
  x.fillStyle=css(o.stripe);x.font='800 27px DM, Arial';x.fillText(end+' · '+arrive,24,182,w-48)
  x.lineCap='round';x.lineWidth=10;x.strokeStyle='rgba(255,255,255,.28)';x.beginPath();x.moveTo(34,236);x.lineTo(w-34,236);x.stroke()
  x.strokeStyle=css(o.stripe);x.beginPath();x.moveTo(34,236);x.lineTo(34+(w-68)*share,236);x.stroke()
  x.fillStyle='#ffffff';x.beginPath();x.arc(34+(w-68)*share,236,12,0,Math.PI*2);x.fill()
}
