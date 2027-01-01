// B2079: what the yacht "Merineitsi" looks like, drawn from the same boxes one walks on (yacht-rules.js parts), so nothing is seen that is
// not there, with the hull's skin, the windows, the rooms and what stands in them. Three meshes: the ship from outside, with dark
// windows from afar; the glass one sees through and the rooms, only from near; the hot tub's water. Loaded when one first comes near a yacht.
import {T,litLevel,bake,group,box,cyl,orb,sign,piece} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {estonia} from './flags-rules.js'
import {parts,half,level as L,tub,pad,helm} from './yacht-rules.js'
import {lamps as lights,paintShip,shipPaint,shiny,waterLight} from './yacht-light.js'

const white=0xf7f7f3,shade=0xdfe3e6,teak=0xc58f56,seam=0x8f6236,steel=0xc4ccd3,dark=0x1c2430,cloth=0xe9e2d3,navy=0x25406b,wood=0x7a4a2b,pale=0xb88a5c,black=0x14171c,brass=0xc9a24b
const pane=new T.MeshStandardMaterial({color:0x5b8196,transparent:true,opacity:.3,roughness:.12,metalness:.3,side:T.DoubleSide,depthWrite:false})
const sea=new T.MeshStandardMaterial({color:0x54c9dd,transparent:true,opacity:.72,roughness:.1,emissive:0x1f8fa8,emissiveIntensity:.35})
const warm=new T.MeshBasicMaterial({color:0xffe6b0})
const shape=c=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.flat(),3));g.computeVertexNormals();return g}
// ---- The hull: rings along z, each a line from the rail down to the keel.
const rake=z=>Math.max(0,Math.min(1,(-6-z)/20))
function line(z){ // [half the width, height] from the bulwark's top to the keel
  const w=half(Math.min(z,20.5)),k=rake(z),up=z<-14?(-14-z)/12*.75:0
  return [[w+.03+k*.12,L.main+.12+up],[w+.03,L.main-.35],[w*(1-.05*k)-.02,2],[w*(1-.42*k)-.1,.35],[w*(1-.5*k)-.14,.05],[w*(.8-.5*k),-1.2],[.05,-2.2]]
}
// The stem leans forward: the lower a point, the further aft it is at the bow.
const lean=(z,y)=>z+rake(z)**3*Math.max(0,L.main-y)*1.15
function skin(from,to,s){ // the strakes between two of the line's points
  const out=[],zs=[];for(let z=-26;z<20.99;z+=z<-6?1:2.25)zs.push(z);zs.push(21)
  for(let i=1;i<zs.length;i++){
    const a=line(zs[i-1]),b=line(zs[i])
    for(let k=from;k<to;k++){
      const p=[[s*a[k][0],a[k][1],lean(zs[i-1],a[k][1])],[s*a[k+1][0],a[k+1][1],lean(zs[i-1],a[k+1][1])],[s*b[k+1][0],b[k+1][1],lean(zs[i],b[k+1][1])],[s*b[k][0],b[k][1],lean(zs[i],b[k][1])]]
      out.push(...(s>0?[p[0],p[2],p[1],p[0],p[3],p[2]]:[p[0],p[1],p[2],p[0],p[2],p[3]]))
    }
  }
  return shape(out)
}
const slab=(o,c,x,y0,y1,z,w,d)=>box(o,c,x,(y0+y1)/2,z,w,y1-y0,d)
const lying=b=>(b.w>b.d?'x':'z')
// A wall with windows: the sill, the band of glass, the lintel and the posts between the panes.
function glazed(b,put,glass,y0,y1){
  const long=Math.max(b.w,b.d),along=lying(b),n=Math.max(1,Math.round(long/1.9)),W=b.w,D=b.d
  put(b.x,b.base,b.base+y0,b.z,W,D);put(b.x,b.base+y1,b.top,b.z,W,D)
  for(let i=0;i<=n;i++){const u=-long/2+long*i/n,at=Math.max(-long/2+.06,Math.min(long/2-.06,u));along==='x'?put(b.x+at,b.base+y0,b.base+y1,b.z,.12,D):put(b.x,b.base+y0,b.base+y1,b.z+at,W,.12)}
  glass(b.x,(b.base*2+y0+y1)/2,b.z,W>D?W:.05,y1-y0,D>W?D:.05)
}
function outside(o,color,far){
  for(const s of [-1,1]){piece(o,skin(0,3,s),color);piece(o,skin(3,4,s),0x8c2f2f);piece(o,skin(4,6,s),0x2a3440)}
  // The transom, the ports of the cabins, a stripe under the rail.
  slab(o,color,0,-1.5,L.main+.1,20.8,9.7,.3);slab(o,0x2a3440,0,-1.6,0,23.4,8.6,5);slab(o,color,0,.1,L.platform-.12,23.35,9.4,5.3)
  for(const s of [-1,1])for(const z of [-11.5,-8.6,-5.4,-2.6,.4,5,8,11,14,17]){const w=half(z);box(o,shiny.port,s*(w+(z<-6?-.03*(-6-z)/6:0)),1.75,z,.09,.5,1.3)}
  for(const s of [-1,1])for(let z=-14;z<20;z+=2)box(o,shiny.strip,s*(half(z+1)+.045),L.main-.26,z+1,.05,.07,2.02)
  for(const b of parts){
    const h=b.top-b.base,y=(b.top+b.base)/2
    if(b.kind==='deck'){
      box(o,teak,b.x,b.top-.03,b.z,b.w,.06,b.d);box(o,white,b.x,b.base+.07,b.z,b.w,.14,b.d)
    }else if(b.kind==='roof'){box(o,white,b.x,y,b.z,b.w,h,b.d);box(o,color===0xf5f5f7?navy:color,b.x,y,b.z+b.d/2+.02,b.w*.98,h*.5,.05)}
    else if(b.kind==='teak'){box(o,teak,b.x,b.top-.04,b.z,b.w,.08,b.d);box(o,white,b.x,b.base+.12,b.z,b.w-.02,.28,b.d-.02)}
    else if(b.kind==='stair'){
      if(b.base<1&&b.z<0)continue // the cabin stairs are with the rooms
      const n=Math.round(h/.19)
      for(let i=0;i<n;i++)box(o,i%2?teak:pale,b.x,b.base+h*(i+.5)/n-.06,b.z+b.up*(-b.d/2+b.d*(i+.5)/n),b.w,.1,b.d/n+.1)
      const t=box(o,white,b.x,y-.28,b.z,b.w*.9,.16,Math.hypot(h,b.d));t.rotation.x=-b.up*Math.atan2(h,b.d)
      for(const s of [-1,1]){const r=box(o,steel,b.x+s*(b.w/2-.03),y+.95,b.z,.05,.05,Math.hypot(h,b.d));r.rotation.x=-b.up*Math.atan2(h,b.d)}
    }else if(b.kind==='rail'){
      const along=lying(b),long=Math.max(b.w,b.d),n=Math.max(1,Math.round(long/1.5))
      for(const [k,t] of [[1,.07],[.66,.035],[.34,.035]])along==='x'?box(o,k===1?wood:steel,b.x,b.base+k-.02,b.z,long,t,t):box(o,k===1?wood:steel,b.x,b.base+k-.02,b.z,t,t,long)
      for(let i=0;i<n;i++){const u=-long/2+long*(i+.5)/n;along==='x'?box(o,steel,b.x+u,y,b.z,.045,h,.045):box(o,steel,b.x,y,b.z+u,.045,h,.045)}
    }else if(b.kind==='house'){
      const wide=Math.max(b.w,b.d)>1.6,put=(x,y0,y1,z,w,d)=>slab(o,white,x,y0,y1,z,w,d)
      if(wide)glazed(b,put,(x,y,z,w,h,d)=>far&&box(o,shiny.pane,x,y,z,Math.max(.1,w),h,Math.max(.1,d)),b.base>5?.95:.7,b.base>5?2.3:2.1)
      else box(o,white,b.x,y,b.z,b.w,h,b.d)
    }else if(b.kind==='house-over')box(o,white,b.x,y,b.z,b.w,h,b.d)
    else if(b.kind==='winch'){cyl(o,steel,b.x-.3,b.base+.4,b.z,.4,.8,.4);cyl(o,steel,b.x+.35,b.base+.3,b.z,.5,.6,.5);box(o,dark,b.x,b.base+.08,b.z-1.2,.3,.12,2.4)}
    else if(b.kind==='sunbed'){box(o,white,b.x,b.base+.13,b.z,b.w,.26,b.d);for(let i=0;i<4;i++)box(o,i%2?navy:cloth,b.x-b.w/2+.5+i,b.base+.34,b.z,.96,.16,b.d-.06)}
    else if(b.kind==='lounger'){box(o,wood,b.x,b.base+.12,b.z,b.w,.1,b.d);box(o,cloth,b.x,b.base+.26,b.z,b.w-.05,.18,b.d-.05);box(o,navy,b.x-Math.sign(b.x)*-.7,b.base+.42,b.z,.4,.14,b.d-.14)}
    else if(b.kind==='tub')box(o,white,b.x,y,b.z,b.w,h,b.d)
    else if(b.kind==='step')box(o,b.d<1?teak:0x7fd6e4,b.x,y,b.z,b.w,h,b.d)
  }
  for(const s of [-1,1]){box(o,teak,tub.x+s*(tub.r-.12),L.upper+tub.rim+.02,tub.z,.3,.05,tub.r*2+.06);box(o,teak,tub.x,L.upper+tub.rim+.02,tub.z+s*(tub.r-.12),tub.r*2-.48,.05,.3)}
  // Planks, the landing pad, the posts under the upper deck.
  for(let x=-4.5;x<=4.5;x+=.5)for(const [y,z0,z1] of [[L.main,10,20.4],[L.upper,-2.8,8.3]])if(Math.abs(x)<4.8&&!(y===L.upper&&x<-3.5))box(o,seam,x,y+.003,(z0+z1)/2,.025,.012,z1-z0)
  cyl(o,0x3b444d,pad.x,L.main+.012,pad.z,pad.r*2,.03,pad.r*2);cyl(o,white,pad.x,L.main+.018,pad.z,pad.r*2-.5,.03,pad.r*2-.5);cyl(o,0x3b444d,pad.x,L.main+.024,pad.z,pad.r*2-.9,.03,pad.r*2-.9)
  for(const x of [-1,1])box(o,white,pad.x+x,L.main+.045,pad.z,.5,.02,3.2);box(o,white,pad.x,L.main+.045,pad.z,1.6,.02,.5)
  for(const s of [-1,1])for(const z of [8.1])cyl(o,steel,s*4.5,(L.main+L.upper)/2-.1,z,.12,L.upper-L.main-.2,.12)
  // Over the bridge: the arch, the radar, the domes, the mast with its lights, two loungers' umbrella.
  box(o,white,0,L.roof+.5,-4,5.4,.18,1.3);for(const s of [-1,1])box(o,white,s*2.6,L.roof+.25,-4,.2,.6,1.3)
  cyl(o,steel,0,L.roof+1.5,-4,.16,2,.16);box(o,white,0,L.roof+2.1,-4,2.2,.16,.24);for(const s of [-1,1])orb(o,white,s*1.7,L.roof+.95,-4,.9,.9,.9)
  orb(o,0xf64b34,0,L.roof+2.65,-4,.16,.16,.16);for(const s of [-1,1])orb(o,s<0?0xf64b34:0x28ca9c,s*3.08,L.upper+.5,-8.3,.14,.2,.2)
  cyl(o,steel,3.3,L.upper+1.2,5,.06,2.4,.06);cyl(o,navy,3.3,L.upper+2.4,5,2.6,.12,2.6);cyl(o,cloth,3.3,L.upper+2.5,5,1.3,.14,1.3)
  // Strips of light under the edges of the upper deck and of the bridge's roof, and the small lamps round the landing pad.
  for(const s of [-1,1]){box(o,shiny.strip,s*4.9,L.upper-.23,-.3,.06,.05,17.2);box(o,shiny.strip,s*3.5,L.roof-.23,-5.7,.06,.05,6.9)}
  box(o,shiny.strip,0,L.upper-.23,8.38,9.7,.05,.06);box(o,shiny.strip,0,L.roof-.23,-2.22,6.9,.05,.06);box(o,shiny.strip,0,L.platform+.2,20.63,6.2,.05,.05)
  for(let i=0;i<12;i++){const a=(i+.5)*Math.PI/6;box(o,shiny.pad,pad.x+Math.sin(a)*(pad.r-.12),L.main+.05,pad.z+Math.cos(a)*(pad.r-.12),.16,.04,.16)}
  // A flag at the stern.
  cyl(o,wood,0,L.main+1.1,20.5,.06,2.2,.06);// (its cloth: yachtModel)
  // The table and the bench under the upper deck, by the aft door.
  return o
}
function rooms(o){
  for(const b of parts){
    const h=b.top-b.base,y=(b.top+b.base)/2
    switch(b.kind){
      case 'inner':case 'inner-over':
        if(h<1.2&&b.kind==='inner'){box(o,wood,b.x,b.top-.03,b.z,Math.max(.1,b.w),.07,Math.max(.1,b.d));const along=lying(b),long=Math.max(b.w,b.d);for(let u=-long/2+.1;u<long/2;u+=.45)along==='x'?box(o,steel,b.x+u,y,b.z,.04,h,.04):box(o,steel,b.x,y,b.z+u,.04,h,.04)}
        else{box(o,0xf0eadd,b.x,y,b.z,b.w,h,b.d);if(b.kind==='inner')box(o,wood,b.x,b.base+.45,b.z,b.w+.03,.9,b.d+.03)}
        break
      case 'carpet':box(o,0x3d5a80,b.x,y,b.z,b.w,h,b.d);box(o,white,b.x,L.main-.24,-9.7,7.4,.03,7.4);break
      case 'stair':if(b.base<1&&b.z<0){const n=14;for(let i=0;i<n;i++)box(o,i%2?wood:pale,b.x,b.base+h*(i+.5)/n-.05,b.z+b.up*(-b.d/2+b.d*(i+.5)/n),b.w,.1,b.d/n+.08)}break
      case 'bed':{
        box(o,wood,b.x,b.base+.16,b.z,b.w,.32,b.d);box(o,white,b.x,b.base+.42,b.z,b.w-.06,.24,b.d-.06);box(o,navy,b.x,b.base+.5,b.z+.35,b.w-.02,.14,b.d-.75)
        for(const s of [-1,1])box(o,0xffffff,b.x+s*.5,b.base+.6,b.z-b.d/2+.35,.75,.16,.42)
        box(o,wood,b.x,b.base+.6,b.z-b.d/2-.03,b.w+.1,1.2,.08);for(const s of [-1,1])if(b.w<2.2||s<0){cyl(o,brass,b.x+s*(b.w/2+.16),b.base+.62,b.z-b.d/2+.2,.05,.5,.05);cyl(o,shiny.shade,b.x+s*(b.w/2+.16),b.base+.95,b.z-b.d/2+.2,.24,.24,.24)}
        break}
      case 'wardrobe':box(o,wood,b.x,y,b.z,b.w,h,b.d);box(o,pale,b.x,y,b.z,b.w*.9,h*.92,b.d+.03);box(o,brass,b.x,y,b.z,.04,.4,b.d+.08);break
      case 'table':box(o,wood,b.x,b.top-.05,b.z,b.w,.1,b.d);for(const s of [-1,1])box(o,brass,b.x+s*b.w*.33,b.base+.35,b.z,.14,.7,.5)
        for(const x of [-1.2,0,1.2])for(const s of [-1,1]){cyl(o,white,b.x+x,b.top+.015,b.z+s*.35,.3,.03,.3);cyl(o,0x9fdcff,b.x+x+.22,b.top+.09,b.z+s*.25,.07,.18,.07)}
        cyl(o,navy,b.x,b.top+.12,b.z,.2,.24,.2);orb(o,0x4c8f4f,b.x,b.top+.36,b.z,.42,.34,.42);break
      case 'chair':{const s=b.z<-9.7?-1:1;box(o,cloth,b.x,b.top-.06,b.z,b.w,.12,b.d);box(o,cloth,b.x,b.top+.3,b.z+s*.22,b.w,.6,.08);for(const u of [-1,1])for(const v of [-1,1])box(o,wood,b.x+u*.2,b.base+.2,b.z+v*.2,.05,.4,.05);break}
      case 'sofa':{const up=b.base>5;box(o,up?navy:cloth,b.x,b.base+.2,b.z,b.w,.34,b.d);box(o,up?0x36568c:0xf4eee2,b.x,b.base+.42,b.z,b.w-.08,.1,b.d-.08)
        const back=b.w>b.d?[b.x,b.z-b.d/2+.1,b.w,.2]:[b.x+Math.sign(b.x)*(b.w/2-.1),b.z,.2,b.d];box(o,up?navy:cloth,back[0],b.base+.62,back[1],back[2],.5,back[3])
        for(const s of [-1,1])b.w>b.d?box(o,navy,b.x+s*.75,b.base+.62,b.z,.4,.3,.14):box(o,navy,b.x+Math.sign(b.x)*.2,b.base+.62,b.z+s*b.d*.36,.14,.3,.4);break}
      case 'low':box(o,wood,b.x,b.top-.04,b.z,b.w,.08,b.d);box(o,brass,b.x,b.base+.18,b.z,b.w*.5,.36,b.d*.5);box(o,0xf64b34,b.x+.2,b.top+.03,b.z-.3,.3,.05,.22);cyl(o,white,b.x-.2,b.top+.08,b.z+.4,.24,.16,.24);break
      case 'bar':box(o,wood,b.x,y-.04,b.z,b.w,h-.08,b.d);box(o,0x22282f,b.x,b.top-.03,b.z,b.w+.16,.07,b.d+.1);box(o,brass,b.x-b.w/2-.06,b.base+.22,b.z,.05,.05,b.d)
        for(const [i,c] of [0xb7e4c7,0xffd166,0xf28482].entries())cyl(o,c,b.x,b.top+.08,b.z-.9+i*.75,.09,.16,.09);break
      case 'shelf':box(o,wood,b.x,y,b.z,b.w,h,b.d);for(let k=0;k<3;k++){box(o,pale,b.x-.14,b.base+1.12+k*.42,b.z,.2,.04,b.d-.1);for(let i=0;i<9;i++)cyl(o,[0x2e6b57,0x8c2f2f,0xc9a24b,0x9fdcff,0x5b2a86][(i*3+k)%5],b.x-.16,b.base+1.28+k*.42,b.z-1.5+i*.37,.09,.28,.09)}break
      case 'stool':cyl(o,steel,b.x,b.base+.35,b.z,.07,.7,.07);cyl(o,steel,b.x,b.base+.02,b.z,.4,.04,.4);cyl(o,navy,b.x,b.top-.04,b.z,.42,.1,.42);break
      case 'console':
        box(o,white,b.x,y-.08,b.z,b.w,h-.16,b.d);const t=box(o,black,b.x,b.top-.04,b.z,b.w-.1,.08,b.d+.02);t.rotation.x=.12
        for(const [i,c] of [shiny.screen,shiny.screen2,shiny.screen,shiny.screen2].entries())box(o,c,b.x-1.65+i*1.1,b.top+.16,b.z-.12,.7,.38,.05).rotation.x=-.2
        break
    }
  }
  // Floors of the rooms, the ceilings' edges, the wheel, the captain's chair, pictures on the walls, a rug.
  box(o,0xa9713f,0,L.main+.008,3,7.26,.016,7.86);box(o,0xa9713f,0,L.main+.008,-8.62,7.26,.016,5.4);box(o,0xa9713f,-.95,L.main+.008,-3.5,5.4,.016,4.9);box(o,0x7d2231,-1.6,L.main+.02,1.6,3.2,.02,4)
  box(o,0x5a6673,0,L.upper+.008,-5.8,5.86,.016,5.46)
  const w=helm,ring=group(o,w.x,w.y+1.2,w.z-.42);ring.rotation.x=-.35
  for(let i=0;i<8;i++){const a=i*Math.PI/4,q=box(ring,wood,Math.cos(a+.39)*.3,Math.sin(a+.39)*.3,0,.06,.27,.06);q.rotation.z=a+.39;const r=box(ring,brass,Math.cos(a)*.2,Math.sin(a)*.2,0,.42,.035,.035);r.rotation.z=a}
  box(o,dark,1.2,w.y+1.2,w.z-.6,.1,.34,.1);orb(o,0xf64b34,1.2,w.y+1.4,w.z-.6,.14,.14,.14)
  for(const [x,y,z,c] of [[-3.6,L.main+1.35,6.3,0x2f6f8f],[3.6,L.main+1.35,-10.3,0xb5563c]]){box(o,brass,x,y,z,.05,.8,.9);box(o,c,x-Math.sign(x)*.03,y,z,.04,.66,.76)}
  return o
}
export {nearestLamps} from './yacht-light.js'
// B2187: the cabins' three doors. A leaf turns into its cabin as somebody comes and shuts behind them; it is only drawn, nobody is held up by it.
const doorways=[[-.75,-10.6,-9.5,-1],[-.75,-4.7,-3.6,-1],[.75,-9.9,-8.8,1]],leaf=new T.BoxGeometry(.05,2.1,1).toNonIndexed()
function doors(root){
  const n=leaf.attributes.position.count,at=new Float32Array(n*9),up=new Float32Array(n*9),col=new Float32Array(n*9),c=new T.Color(pale).toArray(),geo=new T.BufferGeometry(),open=[0,0,0]
  for(let i=0;i<n*3;i++)col.set(c,i*3)
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(up,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('aGlow',new T.BufferAttribute(new Float32Array(n*3),1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.6,-7),6)
  const P=leaf.attributes.position.array,N=leaf.attributes.normal.array
  const lay=k=>{
    const [x,z0,z1,to]=doorways[k],w=z1-z0,a=to*open[k]*1.65,cs=Math.cos(a),sn=Math.sin(a)
    for(let i=0;i<n;i++){const o=(k*n+i)*3,u=P[i*3],v=(P[i*3+2]+.5)*w;at[o]=x+u*cs+v*sn;at[o+1]=L.lower+.03+1.05+P[i*3+1];at[o+2]=z0-u*sn+v*cs;up[o]=N[i*3]*cs+N[i*3+2]*sn;up[o+1]=N[i*3+1];up[o+2]=-N[i*3]*sn+N[i*3+2]*cs}
  }
  for(const k of [0,1,2])lay(k)
  const m=new T.Mesh(geo,shipPaint());root.add(m)
  return {m,tick(dt,folk){
    let moved=false
    doorways.forEach(([x,z0,z1],k)=>{
      const to=folk.some(q=>q.y<1.6&&Math.hypot(q.x-x,q.z-(z0+z1)/2)<1.5)?1:0,was=open[k]
      if(was===to)return
      open[k]=to>was?Math.min(1,was+dt*3):Math.max(0,was-dt*1.6);lay(k);moved=true
    })
    if(moved){geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}
  }}
}
// The ship at the root's place. show(near): whether one is near enough to see into it; tick(t): the tub's water and the lights.
export function yachtModel(root,color){
  const o=group(root);o.name='Jaht Merineitsi'
  flag({on:o,at:[0,L.main+2.17,20.5],size:[1.05,.66],mast:.03,look:estonia,moves:true,high:6})
  const far=paintShip(bake(outside(group(o),color,true),'yacht-far'+color)),near=paintShip(bake(outside(group(o),color,false),'yacht'+color)),inner=paintShip(bake(rooms(group(o)),'yacht-rooms')),onSea=waterLight(o),leaves=doors(o)
  const glass=group(o),ends=[]
  for(const b of parts)if(b.kind==='house'&&Math.max(b.w,b.d)>1.6)glazed(b,()=>{},(x,y,z,w,h,d)=>ends.push([x,y,z,w,h,d]),b.base>5?.95:.7,b.base>5?2.3:2.1)
  const corners=[]
  for(const [x,y,z,w,h,d] of ends){const a=w>d?[w/2,0]:[0,d/2],p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+a[0]*u,y+h/2*v,z+a[1]*u]);corners.push(p[0],p[1],p[2],p[0],p[2],p[3])}
  const win=new T.Mesh(shape(corners),pane);win.renderOrder=3;glass.add(win)
  const water=new T.Mesh(new T.PlaneGeometry(tub.r*2-.46,tub.r*2-.46,6,6),sea);water.rotation.x=-Math.PI/2;water.position.set(tub.x,L.upper+.5,tub.z);o.add(water)
  // The lamps in the ceilings: they shine by themselves, so the rooms are not black at night.
  const lamps=group(o),bulbs=[]
  for(const {x,y,z} of lights.filter(l=>l.panel)){const s=.17;bulbs.push([x-s,y,z-s],[x+s,y,z-s],[x+s,y,z+s],[x-s,y,z-s],[x+s,y,z+s],[x-s,y,z+s])}
  lamps.add(new T.Mesh(shape(bulbs),warm))
  // The name on both sides and at the stern; after dark it is lit as a plate is, not brighter than the windows.
  const back='#'+color.toString(16).padStart(6,'0'),ink=color>0x808080?'#1d2b44':'#f3ead2',plates=[],plate=(...a)=>{const s=sign(o,...a,back,ink,false,{own:true});plates.push(s.material);return s}
  for(const side of [1,-1]){const s=plate('MERINEITSI',side*(half(13)+.06),2.35,13,3.4,.62);s.rotation.y=side*Math.PI/2}
  plate('MERINEITSI',0,2.35,20.97,3.6,.62);plate('TALLINN',0,1.75,20.97,1.6,.36)
  const at=water.geometry.attributes.position,rest=Float32Array.from(at.array)
  for(const m of [far,near,inner])m.traverse(q=>{q.frustumCulled=true})
  return Object.assign(o,{
    show(close){far.visible=!close;near.visible=inner.visible=glass.visible=lamps.visible=leaves.m.visible=close;water.visible=close},
    doors:leaves.tick,
    // The light on the water: eye is the camera in the ship's frame.
    glow(eye,t){onSea.tick(eye,t);const k=litLevel.value;for(const m of plates)m.color.setRGB(1-.25*k,1-.42*k,1-.6*k)},
    tick(t){for(let i=0;i<at.count;i++)at.array[i*3+2]=Math.sin(t*5+rest[i*3]*7+rest[i*3+1]*5)*.025;at.needsUpdate=true}
  })
}
