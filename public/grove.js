// One instanced draw per species in each quarter of the tile.
import {T} from './art.js'
import {offPage,late,finish} from './build-steps.js'
import {gust} from './wind-rules.js'
import {apart,tints,treeLook,treeReach} from './repeat-rules.js'
import {form,look as seasonLook,crownColour,evergreen,SPRING,SNOW,CROWN} from './tree-rules.js'
import {now} from './season.js'
import {SPECS,TREE_SWAP,simpler,standInShare} from './lod-rules.js'
import {noise,turning} from './fade-art.js'
import {treeParts} from './tree-model.js'
import {shades} from './shadow-rules.js'
import {backLit,LEAF,tint as tinted} from './back-light-rules.js'

// B1277: the parts of a tree are wood (trunk, branches, berries) or crown. Only a crown takes the tree's tint and its
// autumn colour (treeCrown 1); the wood keeps its bark. Its shading: 'cone' a conifer's tiers, dark inside; 'round' a
// broadleaf crown from its low tone at the foot (lo) to its top tone at the sunlit top (hi); 'low' a trunk or bush,
// darker at the foot.
// B1712: a crown takes its hue from the palette (tree-rules.js CROWN, docs/art-direction.md), two tones a broadleaf
// crown and one a conifer; the species' own colour of a part only makes it lighter or darker than the species'
// middle (LIGHT), so each kind keeps its clumps and silhouette without a lime of its own.
const lum=c=>.3*c.r+.59*c.g+.11*c.b
const LIGHT={round:lum(new T.Color(0x52a035)),cone:lum(new T.Color(0x207447))}
const low=new T.Color(CROWN.low),top=new T.Color(CROWN.top),conifer=new T.Color(CROWN.spruce)
// B1825: the shapes come from Blender (tools/blender/trees.py); the file has the bark's colours and the crown's tones, the
// crown's hue stays the palette's here. Near and far take the same two heights for the low and the top tone, so nothing
// changes colour in the swap.
const treeGeometry=(kind,distant,season)=>modelled(kind,distant,season)||handBuilt(kind,distant,season)
function modelled(kind,distant=false,season='summer'){
  const {turned,fresh,snow}=seasonLook(kind,season),green=evergreen(kind),bare=season==='winter'&&!green
  const parts=treeParts(kind,bare,distant),near=treeParts(kind,bare)
  if(!parts||!near)return null
  const points=[],colors=[],crowns=[],lies=[],c=new T.Color(),spring=new T.Color(SPRING.colour),white=new T.Color(SNOW)
  let lo=Infinity,hi=-Infinity
  if(near.crown)for(let i=1;i<near.crown.at.length;i+=3){lo=Math.min(lo,near.crown.at[i]);hi=Math.max(hi,near.crown.at[i])}
  for(const [part,{at,tone}] of Object.entries(parts)){
    if(part==='berries'&&season==='spring')continue
    const leafy=part==='crown'
    for(let i=0;i<at.length;i+=3){
      points.push(at[i],at[i+1],at[i+2])
      if(!leafy)c.fromArray(tone,i)
      else{
        const t=Math.min(CROWN.most,Math.max(green?.4:CROWN.least,tone[i]*2))
        if(green)c.copy(conifer);else c.copy(low).lerp(top,T.MathUtils.smoothstep(at[i+1],lo+(hi-lo)*.05,hi))
        c.multiplyScalar(t)
        if(turned)c.setScalar(Math.min(1.25,.92*lum(c)/LIGHT.round)) // the tree's autumn colour (its instance colour) does the hue
        else if(fresh)c.lerp(spring.setHex(SPRING.colour).multiplyScalar(t),kind==='birch'?SPRING.birch:SPRING.share)
      }
      c.toArray(colors,colors.length)
      crowns.push(leafy?1:0);lies.push(tone[i+1])
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  // Snow on what faces up: on bare wood and on a conifer's boughs, there where the model says it lies (green of a crown's colour).
  if(snow){
    const normal=geo.attributes.normal
    for(let i=0;i<crowns.length;i++)if(!green||crowns[i]){
      const up=green?T.MathUtils.smoothstep(normal.getY(i),.2,.6)*lies[i]*.85:T.MathUtils.smoothstep(normal.getY(i),.3,.68)*(distant?.3:snow)
      if(up>0)c.fromArray(colors,i*3).lerp(white,up).toArray(colors,i*3)
    }
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('treeCrown',new T.Float32BufferAttribute(crowns,1))
  return geo
}
// The shapes of before B1825, where the file could not be had.
function handBuilt(kind,distant=false,season='summer'){
  const points=[],colors=[],crowns=[],snowy=[]
  const {bare,turned,fresh,snow}=seasonLook(kind,season)
  const neutral=new T.Color(),spring=new T.Color(SPRING.colour)
  let lo=2.7,hi=6.1,drift=null
  function add(shape,x,y,z,tint,twist=0,tilt=0,part='crown',mode=part==='crown'?'round':'low'){
    const geo=shape.index?shape.toNonIndexed():shape
    geo.rotateZ(tilt).rotateY(twist).translate(x,y,z)
    const pos=geo.attributes.position,base=new T.Color(tint),leafy=part==='crown'&&base.g>Math.max(base.r,base.b) // not a winter bush's twigs
    const shade=leafy?Math.min(CROWN.most,Math.max(CROWN.least,lum(base)/LIGHT[mode==='cone'?'cone':'round'])):1
    for(let i=0;i<pos.count;i++){
      const height=pos.getY(i)
      points.push(pos.getX(i),height,pos.getZ(i))
      const color=base.clone()
      // Shade the inside of a conifer's tier and a bush's foot; a broadleaf crown from its low to its top tone.
      if(leafy&&mode!=='cone')color.copy(low).lerp(top,mode==='round'?T.MathUtils.smoothstep(height,lo,hi):.5).multiplyScalar(shade)
      else if(leafy)color.copy(conifer).multiplyScalar(shade)
      if(mode==='cone')color.multiplyScalar(.62+.52*T.MathUtils.smoothstep(height,y-1,y+1))
      else if(mode!=='round')color.multiplyScalar(.52+.48*T.MathUtils.smoothstep(height,0,1.9))
      if(part==='crown'&&turned){
        // A grey of the same lightness: the tree's autumn colour (its instance colour) does the hue.
        const light=(.3*color.r+.59*color.g+.11*color.b)/(.3*base.r+.59*base.g+.11*base.b||1)
        color.copy(neutral.setScalar(Math.min(1.25,.92*light)))
      }else if(part==='crown'&&fresh)color.lerp(neutral.copy(spring).multiplyScalar(shade),kind==='birch'?SPRING.birch:SPRING.share)
      color.toArray(colors,colors.length)
      crowns.push(part==='crown'?1:0)
      snowy.push(drift??(snow&&(part==='crown'?!bare:bare)?snow:0))
    }
  }
  // A branch of length len from x,y,z, leaning tilt from upright towards twist; r0 at its foot, r1 at its tip.
  function limb(x,y,z,len,r0,r1,tilt,twist,tint,sides=4){
    const out=-Math.sin(tilt)*len/2
    add(new T.CylinderGeometry(r1,r0,len,sides,1,true),x+out*Math.cos(twist),y+Math.cos(tilt)*len/2,z-out*Math.sin(twist),tint,twist,tilt,'wood')
  }
  const along=(x,y,z,len,tilt,twist)=>[x-Math.sin(tilt)*len*Math.cos(twist),y+Math.cos(tilt)*len,z+Math.sin(tilt)*len*Math.sin(twist)]
  const birch=kind==='birch'
  if(bare){
    // B1277: winter. A bare crown of branches and twigs; the snow lies on their upper sides.
    const b=bareForm[kind]||bareForm.broadleaf,[r0,r1,trunk]=b.trunk
    add(new T.CylinderGeometry(r1,r0,trunk,distant?4:6,1,true),0,trunk/2,0,b.bark,0,0,'wood')
    const n=distant?3:b.limbs,mid=(b.from+b.to)/2+b.len*.55,mass=new T.Color(b.twig).multiplyScalar(.72).getHex()
    for(let i=0;i<n;i++){
      const twist=i*2.4+.3,y=b.from+(b.to-b.from)*i/Math.max(1,n-1),tilt=b.tilt*(.8+.4*((i*7)%5)/4),len=b.len*(.85+.3*((i*3)%4)/3)
      limb(0,y,0,len,b.r,b.r*.45,tilt,twist,b.twig,distant?3:4)
      if(distant)continue
      for(const d of [-1,0,1]){
        const [px,py,pz]=along(0,y,0,len*(.5+.12*(d+1)),tilt,twist)
        limb(px,py,pz,len*(.45+.08*d),b.r*.5,b.r*.2,tilt+d*.42+b.droop,twist+d*.55,b.twig,3)
      }
    }
    // The fine twigs as one sparse, darker mass: a few thin sticks criss-crossing the crown, so a bare tree reads
    // from a street away. Far off it is a dark silhouette of the crown with a dusting of snow.
    drift=distant?.25:null
    if(distant){
      const f=farForm[kind]||farForm.broadleaf
      add(new T.IcosahedronGeometry(1).scale(f.crown[0]*.85,f.crown[1]*.8,f.crown[2]*.85),0,f.y,0,0x4e443c,0,0,'wood')
    }else for(let i=0;i<10;i++){
      const a=i*2.39996,r=b.len*(.35+.4*((i*5)%7)/6),y=mid+b.len*(((i*3)%5)/4-.5)*.8
      add(new T.BoxGeometry(.045,b.len*.9,.045),Math.cos(a)*r,y,Math.sin(a)*r,mass,a,.5+((i*7)%5)*.25,'wood')
    }
    drift=null
    if(!distant){
      limb(0,trunk-.1,0,b.len*.7,b.r*.8,b.r*.3,.12,1.1,b.twig)
      if(birch)for(let i=0;i<6;i++){
        const angle=i*2.4,r=.2-i*.012
        add(new T.BoxGeometry(.17,.067,.04),Math.sin(angle)*r,.37+i*.4,Math.cos(angle)*r,0x46363b,angle,.12,'wood')
      }
      if(kind==='rowan')for(const [x,y,z] of [[.9,3.2,.4],[-.7,3.5,.5],[.2,3.1,-.9]])add(new T.OctahedronGeometry(.2),x,y,z,0xc8281a,0,0,'wood')
    }
  }else if(distant){
    // B1345: keep the species' silhouette, wind and colour gradient. Fine
    // branches and bark marks are smaller than a pixel this far away.
    if(kind==='bush'){
      add(new T.IcosahedronGeometry(1).scale(2.05,.95,1.8),.2,.83,0,0x679c40,0,0,'crown','low')
    }else if(kind==='pine'){
      add(new T.CylinderGeometry(.16,.27,4.4,4,1,true),0,2.2,0,0x8a4a2e,0,0,'wood')
      add(new T.IcosahedronGeometry(1).scale(2.3,1.15,2),0,4.85,0,0x2f6a3c,0,0,'crown','cone')
    }else{
      const f=farForm[kind]||farForm.broadleaf
      add(new T.CylinderGeometry(f.trunk[0],f.trunk[1],f.trunk[2],4,1,true),f.lean,f.ty??f.trunk[2]/2,0,f.bark,0,0,'wood',kind==='spruce'?'cone':'low')
      if(kind==='spruce'){
        add(new T.ConeGeometry(1.7,3.5,6,1,true),0,2.65,0,0x207447,0,0,'crown','cone')
        add(new T.ConeGeometry(1.22,3.15,6,1,true),0,4.42,0,0x318749,.62,0,'crown','cone')
      }else{
        lo=f.lo??lo;hi=f.hi??hi
        add(new T.IcosahedronGeometry(1).scale(...f.crown),0,f.y,.2,f.colour)
      }
    }
  }else if(kind==='bush'){
    const twig=season==='winter'
    add(new T.IcosahedronGeometry(1.3,0).scale(1.4,.75,1.4),0,.75,0,twig?0x5e4c40:0x4f8a3a,0,0,'crown','low')
    add(new T.IcosahedronGeometry(.9,0).scale(1.2,.85,1.3),.7,.95,-.3,twig?0x75604e:0x86b347,.7,0,'crown','low')
  }else if(kind==='spruce'){
    add(new T.CylinderGeometry(.13,.21,3,6,1,true),0,1.35,0,0x904933,0,0,'wood','cone')
    for(let i=0;i<4;i++){
      const radius=1.69-.29*i
      add(new T.ConeGeometry(radius,2.4,8),0,2.1+i*.9,0,[0x105342,0x207447,0x418749,0x78a647][i],i*.31,0,'crown','cone')
    }
  }else if(kind==='pine'){
    // Mänd: a tall bare trunk, rust-orange high up, a few stubs and a full crown of irregular layered clumps over
    // the top two fifths of the tree.
    add(new T.CylinderGeometry(.17,.28,3,6,1,true),0,1.5,0,0x6e4a36,0,0,'wood')
    add(new T.CylinderGeometry(.12,.17,2,6,1,true),0,3.95,0,0xc0703a,0,0,'wood','cone')
    for(const [y,twist,len] of [[2.5,.4,.8],[3.2,2.6,.9],[3.6,4.6,1]])limb(0,y,0,len,.08,.04,1.15,twist,0x8a5236)
    for(const [x,y,z,sx,sy,sz,c,t] of [[.2,4.2,.1,2.3,.85,2,0x2c6438,.3],[-.35,4.9,-.2,2,.8,1.75,0x356f3e,1.1],
      [.25,5.55,.15,1.5,.7,1.35,0x3f8044,2],[1.45,4.55,-.6,1.2,.6,1.05,0x2f6a3c,.7],[-1.3,4.15,.8,1.1,.55,1,0x336c3c,2.6]])
      add(new T.IcosahedronGeometry(1).scale(sx,sy,sz),x,y,z,c,t,0,'crown','cone')
  }else if(kind==='broadleaf'||birch){
    add(new T.CylinderGeometry(.13,.21,3,6,1,true),0,1.35,0,birch?0xfff5e4:0x904933,0,0,'wood')
    if(birch)for(let i=0;i<6;i++){
      const angle=i*2.4,r=.2-i*.012
      add(new T.BoxGeometry(.17,.067,.04),Math.sin(angle)*r,.37+i*.4,Math.cos(angle)*r,0x46363b,angle,.12,'wood')
    }
    for(const d of [-1,1]){
      add(new T.CylinderGeometry(.07,.135,1.63,5,1,true),d*.46,2.49,0,birch?0xeedcd3:0x753a2c,0,-d*.76,'wood')
      add(new T.IcosahedronGeometry(1.48).scale(1,.87,1),d*.87,3.83+d*.18,0,0x51a637,d*.8)
    }
    add(new T.IcosahedronGeometry(1.57).scale(1.03,.96,1.12),0,4.72,-.09,0x6ab22d,.32)
    add(new T.IcosahedronGeometry(1.19),.08,4.02,1.01,0x389540,-.37)
  }else if(kind==='linden'){
    // Pärn: a dark trunk and a tall egg of a crown.
    add(new T.CylinderGeometry(.14,.22,2.8,6,1,true),0,1.4,0,0x5b4636,0,0,'wood')
    for(const d of [-1,1])limb(d*.1,2.3,0,1.4,.1,.06,.55,d>0?0:Math.PI,0x5b4636,5)
    lo=2.6;hi=6.5
    add(new T.IcosahedronGeometry(1.55).scale(1.05,1.45,1.05),0,4.25,0,0x4f9a35,.2)
    add(new T.IcosahedronGeometry(1.05),.15,5.55,.1,0x6ab22d,.9)
    add(new T.IcosahedronGeometry(1),.75,3.55,.6,0x3f8a3a,-.4)
    add(new T.IcosahedronGeometry(.95),-.7,3.7,-.55,0x46923a,1.3)
  }else if(kind==='maple'){
    // Vaher: a short trunk forking into a wide, round crown.
    add(new T.CylinderGeometry(.14,.22,2.5,6,1,true),0,1.25,0,0x6a5040,0,0,'wood')
    for(const d of [-1,1])limb(0,2.2,0,1.5,.11,.06,.72,d>0?.3:3.4,0x6a5040,5)
    lo=2.5;hi=6
    add(new T.IcosahedronGeometry(1.72).scale(1.25,1,1.2),0,4.05,0,0x5aa838,.4)
    add(new T.IcosahedronGeometry(1.05),1.25,3.65,.45,0x4c9a34,-.3)
    add(new T.IcosahedronGeometry(1.05),-1.2,3.75,-.4,0x52a036,1.1)
    add(new T.IcosahedronGeometry(1.1),.1,5.1,.2,0x78b83a,.6)
  }else if(kind==='oak'){
    // Tamm: a thick, short trunk, heavy limbs and a broad, low crown of lumps.
    add(new T.CylinderGeometry(.22,.36,2.3,7,1,true),0,1.15,0,0x5e4a3a,0,0,'wood')
    for(const [twist,tilt] of [[.2,1],[2.3,.95],[4.3,1.05]])limb(0,2.1,0,1.9,.16,.09,tilt,twist,0x5e4a3a,5)
    lo=2.4;hi=5.8
    for(const [x,y,z,r,c,t] of [[1.35,3.8,.1,1.45,0x3f7f2e,.2],[-1.3,3.9,-.2,1.4,0x467f30,1.4],[.1,4.25,1.1,1.35,0x4a8a32,2.2],
      [-.1,4.2,-1.15,1.3,0x427e2e,.9]])add(new T.IcosahedronGeometry(r).scale(1.15,.78,1.1),x,y,z,c,t)
    add(new T.IcosahedronGeometry(1.3).scale(1.1,.8,1.1),0,4.85,0,0x5a9a38,.5)
  }else if(kind==='rowan'){
    // Pihlakas: a slim grey trunk, a small round crown and bunches of red berries.
    add(new T.CylinderGeometry(.08,.13,2.8,5,1,true),0,1.4,0,0x7a6a5a,0,0,'wood')
    lo=2.8;hi=5.6
    add(new T.IcosahedronGeometry(1.3).scale(1,.9,1),0,4,0,0x5a9e3a,.3)
    add(new T.IcosahedronGeometry(.95),.5,4.8,-.2,0x72b040,1)
    add(new T.IcosahedronGeometry(.85),-.6,3.7,.5,0x4e9436,-.6)
    if(season!=='spring')for(const [x,y,z] of [[1.15,3.6,.4],[-.85,3.85,.85],[.3,3.45,-1.15],[-.4,4.4,-.9]])
      add(new T.OctahedronGeometry(.21),x,y,z,0xd8301c,0,0,'wood')
  }else if(kind==='willow'){
    // Paju: a short leaning trunk, a wide dome and a silvery curtain hanging round it.
    add(new T.CylinderGeometry(.16,.27,2.4,6,1,true),0,1.15,0,0x6a5a48,0,-.12,'wood')
    for(const d of [-1,1])limb(.15,2.2,0,1.5,.11,.06,.6,d>0?.2:3.3,0x6a5a48,5)
    lo=1.8;hi=5.4
    add(new T.IcosahedronGeometry(1.5).scale(1.4,.78,1.4),.25,4.3,0,0x8fb05a,.3)
    add(new T.CylinderGeometry(1.75,2.55,2.7,9,1,true),.25,2.95,0,0x9bba62,.2)
    add(new T.IcosahedronGeometry(1.05),.4,4.95,.2,0xa6c46e,.8)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  // Snow on what faces up: a little on the conifers, more on the bare branches and a bush.
  const normal=geo.attributes.normal,white=new T.Color(SNOW),c=new T.Color()
  for(let i=0;i<snowy.length;i++)if(snowy[i]){
    const up=T.MathUtils.smoothstep(normal.getY(i),.25,.8)*snowy[i]
    if(up>0)c.fromArray(colors,i*3).lerp(white,up).toArray(colors,i*3)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('treeCrown',new T.Float32BufferAttribute(crowns,1))
  return geo
}
// B1277: the bare winter crowns: trunk [foot, top radius, height], bark and twig colours, limbs between heights
// from..to leaning tilt, of length len and radius r; droop bends the twigs down (a birch's hang).
const bareForm={
  broadleaf:{trunk:[.21,.13,3.1],bark:0x6e4a38,twig:0x5a4234,limbs:5,from:2.2,to:3.3,tilt:.62,len:2.3,r:.128,droop:0},
  birch:{trunk:[.17,.1,3.8],bark:0xf2ebe0,twig:0x4a3438,limbs:6,from:2.2,to:3.8,tilt:.42,len:2.1,r:.09,droop:.5},
  linden:{trunk:[.22,.14,3],bark:0x4e3e32,twig:0x4a3a30,limbs:6,from:2.3,to:3.6,tilt:.45,len:2.5,r:.12,droop:0},
  maple:{trunk:[.22,.14,2.6],bark:0x5e4a3c,twig:0x56443a,limbs:5,from:2,to:3,tilt:.75,len:2.3,r:.135,droop:0},
  oak:{trunk:[.36,.22,2.4],bark:0x4e4036,twig:0x4a3c32,limbs:5,from:1.9,to:2.5,tilt:1,len:2.6,r:.21,droop:-.2},
  rowan:{trunk:[.13,.08,2.8],bark:0x6e6052,twig:0x5e4e44,limbs:4,from:2.2,to:2.9,tilt:.5,len:1.5,r:.075,droop:0},
  willow:{trunk:[.27,.16,2.4],bark:0x5e5040,twig:0x9a8a3a,limbs:7,from:2,to:2.6,tilt:.4,len:2.4,r:.105,droop:.8}
}
// B1277: the distant shapes of the new species: trunk [top, foot, height], bark, crown scale, height and colour.
const farForm={
  broadleaf:{trunk:[.13,.21,3.3],ty:1.5,bark:0x904933,crown:[2.45,1.92,1.94],y:4.1,colour:0x60ae34,lean:0},
  birch:{trunk:[.13,.21,3.3],ty:1.5,bark:0xfff5e4,crown:[2.45,1.92,1.94],y:4.1,colour:0x60ae34,lean:0},
  spruce:{trunk:[.13,.21,3.3],ty:1.5,bark:0x904933,lean:0},
  linden:{trunk:[.14,.22,3.2],bark:0x5b4636,crown:[1.75,2.3,1.75],y:4.4,colour:0x56a036,lean:0,lo:2.6,hi:6.5},
  maple:{trunk:[.14,.22,2.8],bark:0x6a5040,crown:[2.35,1.8,2.25],y:4.15,colour:0x5aa838,lean:0,lo:2.5,hi:6},
  oak:{trunk:[.22,.36,2.6],bark:0x5e4a3a,crown:[2.9,1.6,2.5],y:4.1,colour:0x4a8a32,lean:0,lo:2.4,hi:5.8},
  rowan:{trunk:[.08,.13,3],bark:0x7a6a5a,crown:[1.45,1.3,1.45],y:4.1,colour:0x5a9e3a,lean:0,lo:2.8,hi:5.6},
  willow:{trunk:[.16,.27,2.6],bark:0x6a5a48,crown:[2.45,1.95,2.45],y:3.75,colour:0x93b45e,lean:.1,lo:1.8,hi:5.4}
}

// B1259: the wind, set every frame by wind.js. The shadows move with the crowns.
export const wind={time:{value:0},power:{value:0}}
// B1251: the sun behind a crown shines through its leaves, not through its wood or the snow on it.
const leaf={thin:'vLeaf*(1.-smoothstep(.45,.8,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))/max(.001,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))))',tint:tinted(LEAF)}
function swaying(material,blend=false){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uWindTime:wind.time,uWind:wind.power})
    // B1277: the instance colour (the tree's tint, its autumn colour) on the crown only where treeCrown says so.
    s.vertexShader='uniform float uWindTime;uniform float uWind;attribute float treeCrown;varying float vLeaf;\n'+gust+'\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      #if defined(USE_COLOR)&&defined(USE_INSTANCING_COLOR)
        vColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,treeCrown);
      #endif
      vLeaf=treeCrown;`).replace('#include <project_vertex>',`
      #ifdef USE_INSTANCING
        // The wind blows one way for the whole city, so turn it into the tree's own axes.
        vec3 ax=instanceMatrix[0].xyz,az=instanceMatrix[2].xyz;
        vec2 push=gust(instanceMatrix[3].xz,transformed.y*instanceMatrix[1].y,transformed,uWindTime,uWind);
        transformed.x+=dot(ax.xz,push)/dot(ax,ax);transformed.z+=dot(az.xz,push)/dot(az,az);
      #endif
      #include <project_vertex>`)
    if(material.isMeshStandardMaterial){s.fragmentShader='varying float vLeaf;\n'+s.fragmentShader;backLit(s,leaf)}
    if(blend){
      // A stable screen-space threshold. Exactly one of the two models can
      // write a given pixel, so the shared part never becomes translucent.
      s.vertexShader='attribute float treeFade; varying float vFade;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vFade=treeFade;')
      s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float noise=${noise()};
        if((noise<abs(vFade))==(vFade>0.))discard;`)
      turning(s) // B1315: the pattern turns each frame with TAA on (fade-art.js)
    }
  }
  material.customProgramCacheKey=()=>(blend?'b1346b1277':'b1259b1277')+(material.isMeshStandardMaterial?'b1251':'')
  return material
}
// B1216: a 150 m group can touch the sun's 68 m shadow map with
// only one tree in reach. Keep the trees that can shade what the
// map shows (B1986: shadow-rules.js shades) first in the same
// buffers. Only the shadow pass draws this shorter list.
function swap(attribute,i,j){
  const {array,itemSize:n}=attribute
  for(let k=0;k<n;k++){
    const a=i*n+k,b=j*n+k,v=array[a]
    array[a]=array[b];array[b]=v
  }
}
// B1346: while they change only, draw both silhouettes in one
// instanced call. Only one signed byte per vertex changes over it.
function paired(full,simple){
  const g=new T.BufferGeometry()
  for(const name of ['position','normal','color','treeCrown']){
    const a=full.attributes[name].array,b=simple.attributes[name].array
    const both=new Float32Array(a.length+b.length)
    both.set(a);both.set(b,a.length)
    g.setAttribute(name,new T.BufferAttribute(both,full.attributes[name].itemSize))
  }
  g.setAttribute('treeFade',new T.Int8BufferAttribute(g.attributes.position.count,1,true))
  return g
}
// B1837: whether a wood may be drawn in the swap's material now, or its program is still being made (unseen.js sets it).
// paint(): that material.
export const swaps={ready:null,paint:()=>fadePaint??=swaying(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),true)}
function treeRange(mesh,season){
  const total=mesh.count,full=mesh.geometry
  let simple,pair,lastZoom
  // art.dispose releases the current shape. Release any other shapes here.
  mesh.addEventListener('dispose',()=>{
    for(const shape of [full,simple,pair])if(shape&&shape!==mesh.geometry)shape.dispose()
  })
  if(!full.boundingBox)full.computeBoundingBox()
  const tallest=full.boundingBox.max.y,wide=Math.max(full.boundingBox.max.x,-full.boundingBox.min.x,full.boundingBox.max.z,-full.boundingBox.min.z)
  let near=total,lastX=Infinity,lastZ=Infinity,lastMark,lastFull,closest=Infinity,looked=-Infinity
  const turn={}
  // B1215: the far cascades (csm.js) take every tree of the group.
  mesh.onBeforeShadow=(r,o,c,light)=>{mesh.count=light?.userData.cascade?total:near}
  mesh.onAfterShadow=()=>{mesh.count=total}
  // B1640: whole up to `upTo` m (lod-rules.js: where a tree is still big in the picture, 105 m at least), then the
  // silhouettes. B1838: the two cross-fade over TREE_SWAP seconds and are done, also when the camera stops half way.
  // now: seconds; without it, or when the camera jumped or did not look here a while, they swap at once.
  // sunlit: the near shadow map's box (shadow-rules.js nearBox); without one every tree casts into it.
  mesh.userData.treeRange=({x,y=0,z},sunlit,zoom=false,upTo=SPECS.tree.floor[0],now=null)=>{
    const mark=sunlit?.mark,moved=(x-lastX)**2+(z-lastZ)**2
    const fresh=now===null||!(moved<900)||now-looked>.5
    looked=now??-Infinity
    if(zoom===lastZoom&&mark===lastMark&&upTo===lastFull&&moved<4){if(mesh.geometry===pair)dress(zoom,upTo,now,fresh);return}
    lastX=x;lastZ=z;lastMark=mark;lastZoom=zoom;lastFull=upTo
    const a=mesh.instanceMatrix.array
    // B1982: counted in numbers of this function's own: each write to one that outlives it made an object, two for every tree.
    let changed=false,n=0,least=Infinity
    for(let i=0;i<total;i++){
      const dx=a[i*16+12]-x,dz=a[i*16+14]-z
      const d2=dx*dx+dz*dz
      if(d2<least)least=d2
      const tall=a[i*16+5]
      if(sunlit&&!shades(sunlit,dx,a[i*16+13]-y,dz,tallest*tall,wide*Math.sqrt(a[i*16]*a[i*16]+a[i*16+2]*a[i*16+2])))continue
      if(i!==n){
        swap(mesh.instanceMatrix,i,n);swap(mesh.instanceColor,i,n)
        changed=true
      }
      n++
    }
    near=n;closest=least
    dress(zoom,upTo,now,fresh)
    mesh.castShadow=near>0
    if(changed)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
  // The shape the group is drawn in now.
  function dress(zoom,upTo,now,fresh){
    const far=!zoom&&simpler(Math.sqrt(closest),!fresh&&!!turn.on,upTo,SPECS.tree.slack)
    const f=standInShare(turn,far,now??0,fresh||zoom,TREE_SWAP)
    mesh.material=paint
    if(f===0)mesh.geometry=full
    else{
      if(!simple){
        const key=mesh.name+'|'+season+'-far'
        if(!shapes.has(key))shapes.set(key,treeGeometry(mesh.name,true,season))
        simple=shapes.get(key).clone()
      }
      if(f===1)mesh.geometry=simple
      else{
        pair??=paired(full,simple)
        swaps.paint()
        // Not ready yet: this once the wood swaps at once.
        if(swaps.ready&&!swaps.ready(mesh,fadePaint,pair)){mesh.geometry=far?simple:full;mesh.userData.distant=far;return}
        const fade=pair.attributes.treeFade
        const share=Math.round(f*127)
        if(fade.array[0]!==share){
          const n=full.attributes.position.count
          fade.array.fill(share,0,n);fade.array.fill(-share,n)
          fade.needsUpdate=true
        }
        mesh.geometry=pair;mesh.material=fadePaint
      }
    }
    mesh.userData.distant=mesh.geometry===simple // B1708: these go into one mesh for all the tiles (tile-join.js)
  }
}

const shapes=new Map(),tint=new T.Color()
let paint,shade,fadePaint
// The kind of a tree [x,z,chosen]: the land cover's or place's choice (verges.js, tree-rules.js), else one of three
// picked by where it stands.
export function species(x,z,chosen){
  const seed=Math.abs(Math.round(x)*31+Math.round(z)*17)%11
  return chosen||(seed===1||seed===2?'spruce':seed===3||seed===6?'birch':'broadleaf')
}
// The quarter of a 300 m tile a tree stands in (edges at ±150): each kind has one wood a quarter.
export const quarter=(x,z)=>Math.floor((x+150)/150)+','+Math.floor((z+150)/150)
// B1982: one kind's trees of a quarter from their finished numbers, which a tile worker may have made (street-side.js).
export function wood(q){
  const {kind,season,matrix,colours}=q,shape=kind+'|'+season
  paint??=swaying(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}))
  shade??=swaying(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  if(!shapes.has(shape))shapes.set(shape,treeGeometry(kind,false,season))
  const mesh=new T.InstancedMesh(shapes.get(shape).clone(),paint,0) // B1385: see batch()
  mesh.count=matrix.length/16;mesh.instanceMatrix=new T.InstancedBufferAttribute(matrix,16);mesh.instanceColor=new T.InstancedBufferAttribute(colours,3)
  mesh.userData.tileGeometry=true
  mesh.name=kind
  mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=shade;mesh.userData.farShadow=true
  mesh.userData.join='tree '+shape
  if(offPage())mesh.userData.wood=q
  else treeRange(mesh,season)
  return mesh
}
// B1277: season, the look to build (season.js now.season; the tests pass their own).
export const grove=(...a)=>finish(growing(...a))
// B1982: a few trees at a time, for the tile build (verges.js): a wooded tile's took up to 19 ms in one go.
export function* growing(root,trees,ground,collide,season=now.season){
  if(!trees.length)return
  const groups=new Map(),pose=new T.Object3D()
  // A tree is [x,z], or [x,z,kind,size] where the land cover chose it (landcover-rules.js).
  const sorted=([x,z,chosen,size=1])=>{
    const kind=species(x,z,chosen)
    // B1385: a wood of its own for every square, so those out of sight are not drawn. B1401: the quarters of a
    // 300 m tile (edges at ±150), not 100 m squares that cut it in 16: a forest tile in 4 kinds made 64 draws.
    const key=kind+','+quarter(x,z)
    if(!groups.has(key))groups.set(key,{kind,places:[]})
    groups.get(key).places.push([x,z,size])
  }
  for(let i=0;i<trees.length;i++){if(i%16===15&&late())yield;sorted(trees[i])}
  for(const {kind,places} of groups.values()){
    if(late())yield
    const matrix=new Float32Array(places.length*16),colours=new Float32Array(places.length*3)
    // B1287: neighbours of a species never share a tint while one is left, and each has a turn and width of its own.
    // B1277: and in autumn each its own of the species' colours, neighbours different ones (tree-rules.js crownColour).
    const variants=apart(places,(tints[kind]||tints.broadleaf).length,treeReach,kind.length),{tall,wide}=form[kind]||form.broadleaf
    const stand=([x,z,size],i)=>{
      const y=ground(x,z),h=(3+Math.abs(x*1.7+z)%2+2)*size*tall-2,look=treeLook(x,z,kind,variants[i])
      const width=wide*look.width*Math.sqrt(size),colour=crownColour(kind,season,variants[i],look.tint)
      pose.position.set(x,y,z);pose.rotation.y=look.turn;pose.scale.set(width,(h+2)/6,width)
      pose.updateMatrix()
      pose.matrix.toArray(matrix,i*16)
      tint.setHex(colour).multiplyScalar(look.bright).toArray(colours,i*3)
      if(kind!=='bush')collide(x,z,y+h+2)
      // B1284: a contact pad round the trunk (contact-pads.js); B1267: the kind, ground and height shed leaves (leaves.js),
      // B1277: and its crown's colour, which its leaves take.
      if(kind!=='bush')(root.userData.trunks??=[]).push([x,z,width,kind,y,h+2,colour])
    }
    for(let i=0;i<places.length;i++){if(i%8===0&&late())yield;stand(places[i],i)}
    if(late())yield
    root.add(wood({kind,season,matrix,colours}))
  }
}
