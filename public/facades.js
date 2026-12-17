import {edge as wallEdge,registerWalls} from './occlusion.js'
import {T} from './art.js'
import {snowy} from './winter.js'
import {maskFor,glowing} from './lit-windows.js'
import {own} from './night-rules.js'

// B1456: churches get stone walls with tall arched windows (strip 16) under a steep dark roof, never balconies.
export const churchKinds=new Set(['church','cathedral','chapel'])
export const STRIPS=17
export function architecture(line,h,address){
  const [x,z]=line[0],seed=Math.abs(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663))
  const kind=address?.[4],material=address?.[5]
  const oldTown=Math.hypot((x-640)*1.3,z+90)<535
  let style=[0,1,2,3,5,8,9,10,11][seed%9]
  if(churchKinds.has(kind))return {style:16,shop:false,roof:7,pitched:true,church:true}
  if(kind==='industrial'||kind==='warehouse'||kind==='garage')style=12
  else if(kind==='office'||material==='glass'||h>30)style=4
  else if(material==='wood')style=8+seed%2
  else if(material==='brick')style=0
  else if(oldTown)style=10+seed%2
  else if(kind==='apartments'||material==='concrete'||h>=15)style=seed%2?5:13
  else if(kind==='house'||kind==='detached')style=[0,1,3,8,9][seed%5]
  const shop=kind==='retail'||kind==='commercial'||(!kind&&h>8&&seed%5===0)
  return {style,shop,roof:oldTown?14:[14,15,7][seed%3],pitched:h>=4&&h<15&&![4,5,12,13].includes(style)&&seed%5!==0}
}

// Use a ridge only on a near-rectangular plan. Sample the same two
// slopes for the character's feet; complex footprints keep their flat roof.
export function pitchedRoof(points,h,top,steep=false){
  if(points.length!==4)return
  let [a,b,c,d]=points
  if(a.distanceTo(b)>a.distanceTo(d))[a,b,c,d]=[b,c,d,a]
  const width=a.distanceTo(b),length=a.distanceTo(d)
  if(width<4||length>50||a.clone().add(c).sub(b).sub(d).length()>.24)return
  const dx=(b.x-a.x)/width,dz=(b.y-a.y)/width
  if(Math.abs((d.x-a.x)*dx+(d.y-a.y)*dz)>.2)return
  const rise=steep?Math.min(width*.4,h*.4):Math.min(width*.17,2.7,h*.29)
  const left=a.clone().lerp(b,.5),right=c.clone().lerp(d,.5)
  const height=(x,z)=>top-rise*Math.min(1,Math.abs((x-left.x)*dx+(z-left.y)*dz)*2/width)
  return {height,eaves:top-rise,triangles:[[a,b,left],[d,c,right],[a,left,d],[left,right,d],[b,c,left],[left,c,right]]}
}

// Each strip repeats horizontally. The window count follows the wall length,
// so a corner always lands between two windows. One shared atlas for all tiles.
function streetAtlas(){
  const c=document.createElement('canvas')
  c.width=512;c.height=STRIPS*128
  const ctx=c.getContext('2d'),light=maskFor(c) // B1224: where the glass is
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function flowers(x,y){
    rect('#4c433b',x-24,y,48,11)
    rect('#b85436',x-23,y,46,8)
    rect('#e27742',x-25,y-1,50,4)
    for(let i=0;i<7;i++){
      const dx=x-21+i*7,dy=y-7-5*(i%3)
      rect(i%2?'#386435':'#6a8a32',dx-4,dy,9,y-dy)
      rect(i%2?'#ffc033':'#ff5740',dx-2,dy-3,6,6)
    }
  }
  function glass(x,y,w,h,warm){
    rect('#fff4dd',x-6,y-6,w+12,h+16)
    rect('#22334f',x-6,y-7,w+12,h+13)
    const grad=ctx.createLinearGradient(x,y,x+w/3,y+h)
    grad.addColorStop(0,warm?'#b67048':'#123663')
    grad.addColorStop(.57,warm?'#ffd389':'#4284be')
    grad.addColorStop(1,warm?'#614454':'#153956')
    rect(grad,x,y,w,h)
    ctx.fillStyle='#fffbfe29'
    ctx.beginPath();ctx.moveTo(x+w*.6,y);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x,y+h*.63);ctx.fill()
    if(warm){
      rect('#663845',x+w*.74,y,2,h*.33)
      rect('#ffce61',x+w*.74-6,y+h*.29,14,7)
      rect('#fff8c4',x+w*.74-3,y+h*.29+6,8,4)
    }else{
      // Reflections of neighbouring roof lines behind the glass.
      for(let j=0;j<6;j++){
        const dy=h*(.12+((j*7+Math.round(x))%5)*.043)
        rect('#0c284859',x+j*w/6,y+h-dy,w/6,dy)
      }
    }
    rect('#322e41',x,y+h*.31,w,5)
    rect('#252538',x+w*.48,y,5,h)
    rect('#101d3c66',x,y,w,9);rect('#0f234445',x,y,5,h)
    light.pane(x,y,w,h,[[x,y+h*.31,w,5],[x+w*.48,y,5,h]])
  }
  for(let strip=0;strip<STRIPS;strip++){
    ctx.save();ctx.translate(0,strip*128);light.g.save();light.g.translate(0,strip*128)
    const color=['#ce7760','#ede0bb','#98bdb3','#e6b461','#8da6c2','#d3c3b4','#676477','#52586e',
      '#5d9393','#c37352','#f4bd8d','#ebdda6','#9aabb5','#c6cdc0','#b34433','#397a76','#ddd5c3'][strip]
    rect(color,0,0,512,128)
    if(strip===8||strip===9||strip===0)for(let y=0;y<128;y+=8){
      rect('#311f3421',0,y,512,1)
      if(!strip)for(let x=y%16?0:12;x<512;x+=24)rect('#ffe7c344',x,y,1,8)
    }
    if(strip===12)for(let x=0;x<512;x+=13)rect('#19293c42',x,0,3,128)
    if(strip===4||strip===13||strip===5)for(let x=0;x<512;x+=128)rect('#2837517a',x,0,4,128)
    if(strip===5||strip===13){
      rect('#45374260',0,1,512,6)
      rect('#fff4d6',0,7,512,3)
      rect('#352b3d66',0,113,512,9)
      rect('#fff6de',0,114,512,3)
    }
    if(strip===10||strip===11)rect('#fff4cf',0,10,512,7)
    // Church: limestone courses and one tall round-arched window a bay, leaded in small panes.
    if(strip===16){
      for(let y=0;y<128;y+=10){rect('#b9ae9840',0,y,512,1);for(let x=(y/10%2)*20;x<512;x+=40)rect('#b9ae9833',x,y,1,10)}
      for(let i=0;i<4;i++){
        const x=i*128+64,arch=(r,top,bottom)=>{ctx.beginPath();ctx.moveTo(x-r,bottom);ctx.lineTo(x-r,top+r);ctx.arc(x,top+r,r,Math.PI,0);ctx.lineTo(x+r,bottom);ctx.fill()}
        ctx.fillStyle='#bfb49c';arch(21,10,118)
        ctx.fillStyle='#2c3644';arch(15,17,112)
        for(let y=40;y<112;y+=12)rect('#7b8590',x-15,y,30,1)
        rect('#7b8590',x-1,30,2,82)
        light.pane(x-15,32,30,80,[[x-1,32,2,80]])
        rect('#cfc6b0',x-24,112,48,5)
      }
    }
    if(strip!==7&&strip<14)for(let i=0;i<4;i++){
      const x=i*128,w=[64,54,76,45,115,84,104,0,51,59,38,47,94,83][strip]
      const shop=strip===6,y=shop?22:strip===12?30:strip===4?9:25,h=shop?90:strip===12?32:strip===4?107:strip>=10?81:69
      const left=x+64-w/2
      rect('#38213e44',left-7,y-7,w+20,h+20)
      glass(left,y,w,h,shop?i%2:i===2&&strip%2)
      rect('#47345352',left-8,y+h+11,w+20,5)
      rect('#fff4da',left-9,y+h+5,w+18,6)
      if(strip===8||strip===9)for(const edge of [x+9,x+100]){
        rect('#f6e5bb',edge,y-5,19,h+10)
        for(let l=0;l<h;l+=7)rect('#8d534e',edge+3,y+l,13,4)
      }
      if(strip===10||strip===11){
        rect('#fff4cf',left-13,y-8,w+26,7);rect('#fff4cf',x+57,y-14,14,18)
      }
      if((strip===5||strip===13)&&i%2){
        rect('#393c51',x+6,76,116,39)
        rect(strip===5?'#d39966':'#5399b4',x+8,80,112,30)
        rect('#ffffff65',x+8,81,112,4)
        rect('#152c4566',x+8,101,112,9)
        for(let j=12;j<118;j+=26)rect('#383048',x+j,78,3,34)
        rect('#f6ecd4',x+4,74,120,4);light.dark([x+4,74,120,41])
        if(i===1)flowers(x+42,80)
      }
      if((strip===8||strip===9||strip===1)&&i===2)flowers(x+64,94)
      if(shop){
        for(let j=0;j<2;j++){
          rect('#372734',x+14,81+j*17,100,4);light.dark([x+14,81+j*17,100,4])
          for(let k=0;k<8;k++)rect(['#ffd576','#db6548','#e6a544'][(i+j+k)%3],x+16+12*k,71+j*17,9,10)
        }
        rect('#32283b',x,0,128,19)
        for(let k=0;k<8;k++)rect(k%2?'#fff5cd':i<2?'#c23938':'#247163',x+16*k,3,16,14)
        rect('#ffe5a0',x+18,32,14,6);rect('#ffe5a0',x+87,32,14,6)
      }
    }
    const shade=ctx.createLinearGradient(0,0,0,128)
    shade.addColorStop(0,'#1b2b5560');shade.addColorStop(.21,'#29355100')
    shade.addColorStop(.96,'#fff6d600');shade.addColorStop(1,'#fff7dd80')
    rect(shade,0,0,512,128)
    ctx.restore();light.g.restore()
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return glowing(snowy(new T.MeshStandardMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true}),'roof'),light.texture(),STRIPS,6) // B891: snow on roofs
}
let material
export function facades(){
  const xyz=[],uv=[],indices=[],tones=[],rooms=[],edges=[]
  function wall(a,b,low,high,strip,bays,base=false){
    const n=xyz.length/3,top=1-(strip+.02)/STRIPS,bottom=1-(strip+.98)/STRIPS
    xyz.push(a[0],low,a[1],b[0],low,b[1],a[0],high,a[1],b[0],high,b[1])
    // Cool occlusion at street level fades out towards the first floor.
    for(let i=0;i<4;i++)if(base&&i<2)tones.push(.48,.57,.72);else tones.push(1,1,1)
    uv.push(0,bottom,bays/4,bottom,0,top,bays/4,top)
    const room=1+Math.floor(own(a[0]+b[0]+low*.37,a[1]+b[1])*900);rooms.push(room,room,room,room)
    indices.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  // A projecting canopy and front valance. Reuse the striped border of
  // the shop texture so all awnings stay in the shared building draw.
  function canopy(a,b,top,width,bays,side){
    const dx=(b[1]-a[1])*side*.67/width,dz=(a[0]-b[0])*side*.67/width
    const n=xyz.length/3
    for(const [offset,drop,v,light] of [[0,0,.03,1],[1,.31,.095,.93],[1,.49,.125,.7]]){
      for(const p of [a,b]){
        xyz.push(p[0]+dx*offset,top-drop,p[1]+dz*offset)
        uv.push(p===a?0:bays/4,1-(6+v)/STRIPS)
        tones.push(light,light,light);rooms.push(0)
      }
    }
    for(const i of [n,n+2])indices.push(i,i+2,i+1,i+1,i+2,i+3)
  }
  return {
    // B951: holes are courtyards, left open in the roof and walled like the outline.
    // B1413: cover holds runs [first edge, count, neighbour's height] of edges against another step of the
    // same house (edges count on from the outline through the holes); look is the house's line, height and
    // address, so all its steps share one style.
    add(line,y,h,address,holes=[],cover,look){
      const {style,shop,roof:color,pitched,church}=architecture(look?.line||line,look?.h||h,look?look.address:address)
      const hidden=new Map()
      for(let k=0;cover&&k<cover.length;k+=3)for(let e=cover[k];e<cover[k]+cover[k+1];e++)hidden.set(e,cover[k+2])
      const ring=l=>{const p=l.map(([x,z])=>new T.Vector2(x,z));if(p[0].equals(p.at(-1)))p.pop();return p}
      const points=ring(line),yards=holes.map(ring)
      const slope=pitched&&!holes.length&&pitchedRoof(points,h,y+h,church),roof=slope?.eaves??y+h
      // A church window runs some 8 m up the wall instead of one floor.
      const floors=T.MathUtils.clamp(Math.round((roof-y)/(church?8:3.35)),1,60),rise=(roof-y)/floors
      const flat=!slope&&T.ShapeUtils.triangulateShape(points,yards),all=[...points,...yards.flat()]
      const triangles=slope?slope.triangles:flat.map(t=>t.map(i=>all[i]))
      for(const tri of triangles)for(const p of tri){
        indices.push(xyz.length/3);tones.push(1,1,1);rooms.push(0)
        xyz.push(p.x,slope?slope.height(p.x,p.y):roof,p.y);uv.push(.5,1-(color+.5)/STRIPS)
      }
      const outer=ring(line),side=T.ShapeUtils.isClockWise(outer)?-1:1
      let edge=0
      for(const points of [outer,...yards])for(let i=0;i<points.length;i++){
        const a=[points[i].x,points[i].y],b=[points[(i+1)%points.length].x,points[(i+1)%points.length].y]
        const width=points[i].distanceTo(points[(i+1)%points.length]),next=hidden.get(edge++)
        // Against a higher step the wall is inside it; against a lower one only the floors above it show.
        if(width<.01||next>=h)continue
        if(next===undefined&&width>=7&&roof>y+2.6)edges.push(wallEdge(a,b,y-4,roof,width))
        const bays=Math.max(1,Math.round(width/(church?4.5:3.3)))
        if(next===undefined)wall(a,b,y-4,y,7,1)
        if(width<1.6||h<2.6){wall(a,b,y,roof,7,1);continue}
        for(let j=0;j<floors;j++){
          const bottom=y+j*rise
          if(bottom+rise>y+(next??-1)+.01)wall(a,b,bottom,bottom+rise,j===0&&shop?6:style,bays,j===0)
        }
        if(points===outer&&next===undefined&&shop&&width>3&&rise>=3)canopy(a,b,y+rise-.08,width,bays,side)
        wall(a,b,roof,roof+(slope?.09:.21),color,1)
      }
      return slope?.height
    },
    finish(root){
      if(!xyz.length)return
      const geo=new T.BufferGeometry()
      geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
      geo.setAttribute('room',new T.Float32BufferAttribute(rooms,1))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
      const m=new T.Mesh(geo,material??=streetAtlas())
      m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;root.add(m)
      registerWalls(root,m,edges)
    }
  }
}
