// B2113: how the trailers of the long-haul drivers look (haul-rules.js loads), in the trailer's own frame: the pin at z 0, its nose at −1.25,
// its back at 12.3, the ground at y 0. Each is one baked body, three axles that turn, its legs, the hoses and the lamps: nine draws at most.
// All firms on them are made up.
import {T,box,cyl,orb,spire,group,bake,sign,dispose} from './art.js'
import {lift} from './road-layers.js'
import {T as M,yard,toWorld,headOut} from './haul-rules.js'
import {outside,floor} from './game.js'

const dark=0x2b3038,steel=0x8e979f,ink=0x202838,red=0x7a1b1f,cream=0xe9e3d3,teal=0x1f6f78,signal=0xb86a18
const mid=(M.from+M.to)/2,long=M.to-M.from
function chassis(o,skirt=true){
  for(const d of [-1,1])box(o,dark,d*.48,1,mid+.7,.16,.3,long-1.6)
  for(let z=.2;z<12;z+=1.5)box(o,dark,0,1,z,2.2,.12,.14)
  box(o,ink,0,1.1,M.from+.5,2.4,.16,1);cyl(o,steel,0,.98,0,.12,.2,.12)
  if(skirt)for(const d of [-1,1]){box(o,steel,d*1.17,.62,4.2,.05,.1,3.4);box(o,steel,d*1.17,.92,4.2,.05,.1,3.4);for(const z of [2.7,5.7])box(o,steel,d*1.17,.8,z,.06,.5,.07)}
  // The back: bumper, dark lamps, the plate.
  box(o,ink,0,.62,M.to-.12,2.36,.16,.14);box(o,dark,0,.95,M.to-.06,2.44,.24,.1);box(o,0xf2f3f4,0,.95,M.to+.001,.52,.12,.02)
  for(const d of [-1,1]){box(o,red,d*.98,.95,M.to,.42,.15,.03);box(o,signal,d*.66,.95,M.to,.18,.15,.03);box(o,ink,d*1.12,.42,9.9,.04,.55,.03)}
  for(const d of [-1,1])for(const z of [1.2,4,7,10.4])box(o,signal,d*1.252,1.16,z,.02,.07,.16)
}
const bodies={
  tent(o){
    box(o,cream,0,2.6,mid,2.48,2.62,long-.1);box(o,0xf6f2e6,0,3.93,mid,2.4,.05,long-.2)
    for(const d of [-1,1]){box(o,teal,d*1.247,1.46,mid,.02,.34,long-.12);for(let z=-.7;z<12.2;z+=1.43){box(o,0xcfc7b3,d*1.25,2.72,z,.012,2.3,.05);box(o,dark,d*1.26,1.36,z,.012,.2,.05)}}
    doors(o,0xd9d2bf)
  },
  kylm(o){
    box(o,0xf4f6f7,0,2.6,mid,2.5,2.66,long-.06);for(const d of [-1,1]){box(o,0xd9dee2,d*1.252,1.34,mid,.015,.1,long-.1);box(o,0xd9dee2,d*1.252,3.86,mid,.015,.1,long-.1)}
    // The cooler on the nose, and berries nobody could overlook.
    box(o,0x4b545e,0,2.9,M.from-.18,1.9,1.5,.42);for(let i=0;i<5;i++)box(o,ink,0,2.45+i*.2,M.from-.4,1.6,.06,.03)
    for(const d of [-1,1])for(const [z,s] of [[1.6,1],[3.5,.75],[9.9,.9]]){
      orb(o,0xd2303a,d*1.26,2.55,z,.06,1.15*s,1.05*s);orb(o,0xd2303a,d*1.26,2.2,z,.06,.8*s,.62*s)
      for(const a of [-.7,0,.7])box(o,0x3c8f3f,d*1.29,2.55+.62*s,z+a*.42*s,.03,.14*s,.4*s).rotation.x=a
      for(const [y,k] of [[.2,-.22],[.2,.22],[-.12,0],[-.4,.12]])box(o,0xf5d76a,d*1.292,2.55+y*s,z+k*s,.02,.07,.05)
    }
    doors(o,0xe6eaed)
  },
  klaas(o){
    flat(o)
    // Panes on two slanting racks, with straps.
    for(const d of [-1,1])for(let z=0;z<11.8;z+=2.95){for(let i=0;i<4;i++){const q=box(o,[0x9fc9d3,0xb6dbe2,0x8bbac6,0xc6e6ea][i],d*(.38+i*.1),2.6,z+1.3,.035,2.35,2.6);q.rotation.z=d*.16}box(o,0xc98a25,d*.95,1.52,z+1.3,.3,.18,2.5)}
    for(let z=-.2;z<12.2;z+=2.95){for(const d of [-1,1]){const q=box(o,steel,d*.2,2.6,z,.1,2.6,.1);q.rotation.z=d*.16;box(o,0xe0a02c,d*.72,2.75,z+1.45,.02,2.3,.07).rotation.z=d*.16}box(o,steel,0,3.86,z,.5,.08,.1)}
    box(o,steel,0,2.6,M.from+.12,2.4,2.5,.08);for(const x of [-.8,0,.8])box(o,dark,x,2.6,M.from+.18,.07,2.5,.06)
  },
  paak(o){
    const l=long-1.1;cyl(o,0xdfe4e8,0,2.42,mid,2.4,l,2.3).rotation.x=Math.PI/2
    for(const e of [-1,1])orb(o,0xcfd6db,0,2.42,mid+e*l/2,2.28,2.18,.9)
    for(let z=.9;z<12;z+=2.7)cyl(o,0xb7c0c7,0,2.42,z,2.44,.1,2.34).rotation.x=Math.PI/2
    for(const d of [-1,1]){box(o,0x3f7fb0,d*1.19,2.42,mid,.05,.46,l-.5);for(let z=1.4;z<11.6;z+=1.9)box(o,dark,d*.62,1.28,z,.5,.32,.18)}
    // The walkway with its manholes and the ladder at the back.
    box(o,steel,0,3.6,mid,.7,.05,l-.8);for(const z of [2.2,5.6,9]){cyl(o,steel,0,3.7,z,.52,.18,.52);cyl(o,dark,0,3.8,z,.4,.04,.4)}
    for(const x of [-.24,.24])box(o,steel,x,2.4,M.to-.12,.05,2.6,.05);for(let y=1.3;y<3.7;y+=.32)box(o,steel,0,y,M.to-.12,.48,.04,.05)
    box(o,0x4a5560,-.9,1,M.to-.7,.4,.5,.8)
  },
  palk(o){
    const bark=[0x6d4a30,0x7a5638,0x5d4029],wood=0xe0b27a
    box(o,steel,0,2.3,M.from+.15,2.4,2.2,.1);for(let i=0;i<5;i++)box(o,dark,-1+i*.5,2.3,M.from+.22,.06,2.1,.06)
    for(const z of [.4,3.2,5.2,7.6,9.6,11.7]){box(o,dark,0,1.26,z,2.46,.16,.18);for(const d of [-1,1])box(o,steel,d*1.18,2.45,z,.1,2.35,.12)}
    for(const [a,b,seed] of [[-.7,5.6,1],[5.9,12.05,5]]){
      const r=.22
      for(let row=0,k=seed;row<5;row++)for(let i=0;i<5-(row%2);i++,k++){
        const s=1-((k*7)%5)*.05,x=(i-(4-(row%2))/2)*.45,y=1.56+row*.4,l=b-a-((k*11)%7)*.08
        cyl(o,bark[k%3],x,y,(a+b)/2,r*2*s,l,r*2*s).rotation.x=Math.PI/2
        for(const e of [-1,1])cyl(o,wood,x,y,(a+b)/2+e*(l/2+.004),r*1.72*s,.02,r*1.72*s).rotation.x=Math.PI/2
      }
    }
  },
  loom(o){
    const side=0xb9483e,slat=0xd8dde0
    box(o,0x3a2f28,0,2.4,mid,2.2,2.2,long-.3);box(o,side,0,1.52,mid,2.5,.62,long-.06);box(o,side,0,3.72,mid,2.5,.34,long-.06);box(o,0xe5e2da,0,3.92,mid,2.44,.06,long-.1)
    for(const d of [-1,1]){
      for(let z=M.from+.1;z<12.3;z+=1.68)box(o,side,d*1.2,2.65,z,.1,2,.16)
      for(const y of [2.02,2.5,2.98,3.4])box(o,slat,d*1.235,y,mid,.03,.13,long-.2)
      // Who looks out: heads between the slats, each its own.
      for(let i=0;i<7;i++){
        const z=.1+i*1.72+(d>0?.4:0),y=2.27+((i*5)%3)*.03,c=i%3===0?0x2b2623:i%3===1?0x8a4f2c:0xe9e4da
        box(o,c,d*1.24,y,z,.34,.3,.3);box(o,i%3===2?0x2b2623:0xe9e4da,d*1.42,y-.03,z,.1,.2,.2);box(o,0xd99a92,d*1.475,y-.07,z,.03,.11,.18)
        for(const e of [-1,1]){box(o,c,d*1.2,y+.1,z+e*.22,.06,.08,.16);box(o,ink,d*1.4,y+.08,z+e*.12,.04,.05,.04)}
      }
    }
    for(let y=1.4;y<3.6;y+=.3)box(o,0x9aa3ab,0,y,M.to-.02,2.3,.05,.03);box(o,side,0,2.55,M.to-.05,2.4,2.4,.05)
  }
}
const flat=o=>{box(o,0x7b5a3c,0,1.26,mid,2.48,.14,long-.04);for(const d of [-1,1])box(o,teal,d*1.245,1.24,mid,.03,.2,long-.04)}
const doors=(o,c)=>{box(o,c,0,2.6,M.to-.01,2.4,2.5,.03);box(o,ink,0,2.6,M.to+.008,.035,2.4,.02);for(const d of [-1,1]){for(const x of [.3,.86])box(o,0x5c646c,d*x,2.55,M.to+.03,.04,2.3,.03);for(const y of [1.7,2.6,3.5])box(o,dark,d*1.19,y,M.to+.012,.08,.12,.03)}}
const words={tent:'OTSE JA EDASI',kylm:'MAASIKAS EI OOTA',paak:'PIIM'}

// The lamps that burn: plain light, one material each, shared by all.
let lamp=null
function lamps(){
  if(lamp)return lamp
  const quads=(list)=>{const at=[],index=[];for(const [x,y,w,h,z=M.to+.03] of list){const b=at.length/3;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])at.push(x+u*w/2,y+v*h/2,z);index.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(index);g.computeBoundingSphere();return g}
  const glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false})
  return lamp={red:[quads([[-.98,.95,.4,.13],[.98,.95,.4,.13]]),glow(0xff3b30)],left:[quads([[-.66,.95,.17,.13]]),glow(0xffa21f)],right:[quads([[.66,.95,.17,.13]]),glow(0xffa21f)],white:[quads([[-.3,.72,.2,.1],[.3,.72,.2,.1]]),glow(0xfff6dc)]}
}
// {g, set(o)}: g stands with its pin at the origin; o: {legs 0 down … 1 up, hoses 0…3, red, left, right, white, lean, lie, roll: metres driven}.
export function trailer(parent,kind){
  const g=group(parent),o=group(g);g.name='haagis';g.rotation.order='YXZ'
  const body=group(o);chassis(body,kind!=='paak');(bodies[kind]||bodies.tent)(body);if(kind==='palk')box(body,0xd2262c,0,1.62,M.to+.02,.4,.3,.02);bake(body,'haul-'+kind)
  const wheels=[7.6,8.9,10.2].map(z=>{const a=group(o,0,.5,z);for(const d of [-1,1]){for(const [x,w] of [[1.03,.36]]){cyl(a,0x191b1f,d*x,0,0,1,w,1).rotation.z=Math.PI/2;cyl(a,0xc9d0d6,d*x,0,0,.58,w+.014,.58).rotation.z=Math.PI/2;cyl(a,0x596068,d*x,0,0,.28,w+.06,.28).rotation.z=Math.PI/2}for(let i=0;i<4;i++)box(a,0x596068,d*1.22,0,0,.02,.5,.07).rotation.x=i*Math.PI/4}return bake(a,'haul-telg')})
  const legs=group(o,0,0,1.6);for(const d of [-1,1]){box(legs,0x59626b,d*.86,.62,0,.13,1.1,.13);box(legs,ink,d*.86,.05,0,.34,.1,.3)}box(legs,steel,0,.78,0,1.7,.08,.08);box(legs,steel,1.06,.95,0,.3,.05,.05);box(legs,steel,1.2,.85,0,.04,.24,.04);bake(legs,'haul-jalad')
  const hoses=[0xc0262c,0x2257a8,0xe0b020].map((c,i)=>{const h=group(o,(i-1)*.22,1.32,-.95);for(const [y,z,r] of [[.1,-.2,.7],[-.06,-.55,0],[.1,-.9,-.7]])cyl(h,c,0,y,z,.045,.44,.045).rotation.x=Math.PI/2+r;box(h,ink,0,.2,0,.09,.1,.08);h.visible=false;return bake(h,'haul-voolik'+i)})
  if(words[kind])for(const d of [-1,1]){const s=sign(o,words[kind],d*1.262,kind==='paak'?2.42:2.85,kind==='kylm'?6.8:mid,kind==='paak'?2.2:kind==='kylm'?4.6:6.6,kind==='paak'?.4:.82,kind==='tent'?'#e9e3d3':kind==='paak'?'#3f7fb0':'#f4f6f7',kind==='tent'?'#1f6f78':kind==='paak'?'#ffffff':'#b32530');s.rotation.y=d*Math.PI/2;if(kind==='paak')s.position.x=d*1.225}
  const L=lamps(),on={};for(const k in L){const m=on[k]=new T.Mesh(...L[k]);m.visible=false;m.userData.shared=true;o.add(m)}
  let was=0
  return {g,o,set(q){
    legs.position.y=.42*q.legs;for(let i=0;i<3;i++)hoses[i].visible=i<q.hoses
    for(const k in on)on[k].visible=!!q[k]
    const turn=(q.roll-was)/.5;was=q.roll;if(turn&&Math.abs(turn)<9)for(const a of wheels)a.rotation.x-=turn
    // Leaning it hangs on its springs; lying it has gone over the edge of its wheels.
    const a=q.lie?-q.lie*1.5*(q.fall??1):q.lean||0,x=q.lie?q.lie*1.25:0,y=q.lie?0:.9
    o.rotation.z=a;o.position.set(x-(x*Math.cos(a)-y*Math.sin(a)),y-(x*Math.sin(a)+y*Math.cos(a)),0)
  },drop(){for(const k in on)on[k].removeFromParent();dispose(g)}}
}

// The driver's lines behind the trailer in the picture of the camera: green far, yellow, red near; half a metre is told by the bars.
let lines=null
export function guide(){
  if(lines)return lines
  const at=[],rgb=[],index=[],quad=(x0,x1,z0,z1,c)=>{const b=at.length/3;for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){at.push(x,0,z);rgb.push(...c)}index.push(b,b+2,b+1,b,b+3,b+2)}
  const green=[.1,.8,.25],yellow=[1,.72,.05],hot=[1,.1,.06]
  for(const [a,b,c] of [[.05,1,hot],[1,3,yellow],[3,7,green]])for(const d of [-1,1]){quad(d*1.25-.05,d*1.25+.05,a,b,c);quad(d*1.25-d*.6,d*1.25,b-.08,b,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(index)
  lines=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,depthTest:false,side:T.DoubleSide,toneMapped:false}));lines.renderOrder=20;lines.name='Tagakaamera jooned';lines.frustumCulled=false;lines.visible=false
  return lines
}
// The bay one has to reach, lit on the ground: its two sides, how far one may go, and the way in. q: the place, null puts it out.
let mark=null
export function bayMark(q,bay=0){
  if(!q){if(mark)mark.visible=false;return}
  if(!mark){
    const at=[],index=[];for(const [x0,x1,z0,z1] of [[-1.75,-1.5,.2,15],[1.5,1.75,.2,15],[-1.75,1.75,14.8,15.05],[-.4,.4,3,3.25],[-.4,.4,6,6.25],[-.4,.4,9,9.25],[-.4,.4,12,12.25]]){const b=at.length/3;at.push(x0,0,z0,x1,0,z0,x1,0,z1,x0,0,z1);index.push(b,b+2,b+1,b,b+3,b+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(index)
    mark=new T.Mesh(g,new T.MeshBasicMaterial({color:0x3ddc7a,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-400,toneMapped:false}));mark.name='Laadimissilla koht'
  }
  if(mark.parent!==outside)outside.add(mark)
  const u=yard.bays[bay],a=toWorld(q,u,yard.dock),b=toWorld(q,u,yard.dock-15),y=floor(a.x,a.z),e=floor(b.x,b.z)
  // From the dock towards the street: its z runs out of the yard.
  mark.visible=true;mark.position.set(a.x,y+lift.surface+.05,a.z);mark.rotation.set(-Math.atan2(e-y,15),headOut(q)+Math.PI,0,'YXZ')
}
