import {T} from './art.js'

// Each strip repeats horizontally. The window count follows the wall length,
// so a corner always lands between two windows. One shared atlas for all tiles.
function streetAtlas(){
  const c=document.createElement('canvas')
  c.width=512;c.height=1024
  const ctx=c.getContext('2d')
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function glass(x,y,w,h,warm){
    rect('#222136',x-6,y-7,w+12,h+14)
    const grad=ctx.createLinearGradient(x,y,x+w/3,y+h)
    grad.addColorStop(0,warm?'#b67048':'#32405d')
    grad.addColorStop(.57,warm?'#ffd389':'#6385ac')
    grad.addColorStop(1,warm?'#614454':'#293351')
    rect(grad,x,y,w,h)
    ctx.fillStyle='#fffbfe29'
    ctx.beginPath();ctx.moveTo(x+w*.6,y);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x,y+h*.63);ctx.fill()
    rect('#322e41',x,y+h*.31,w,5)
    rect('#252538',x+w*.48,y,5,h)
    rect('#0004',x,y,w,9)
  }
  for(let strip=0;strip<8;strip++){
    ctx.save();ctx.translate(0,strip*128)
    const color=['#ce7760','#ede0bb','#98bdb3','#e6b461','#8da6c2','#d3c3b4','#676477','#52586e'][strip]
    rect(color,0,0,512,128)
    if(strip<6)for(let y=0;y<128;y+=8){
      rect('#311f3421',0,y,512,1)
      if(!strip)for(let x=y%16?0:12;x<512;x+=24)rect('#ffe7c344',x,y,1,8)
    }
    if(strip<7)for(let i=0;i<4;i++){
      const x=i*128,w=strip===4?113:strip===6?104:54
      const shop=strip===6,y=shop?22:24,h=shop?90:72
      const left=x+64-w/2
      rect('#38213e44',left-7,y-7,w+20,h+20)
      glass(left,y,w,h,shop?i%2:i===2&&strip%2)
      rect('#eadfd2',left-9,y+h+5,w+18,5)
      if(shop){
        rect('#32283b',x,0,128,19)
        rect(i<2?'#b62d3e':'#247163',x,4,128,12)
        rect('#ffe5a0',x+18,32,14,6);rect('#ffe5a0',x+87,32,14,6)
      }
    }
    rect('#30294062',0,0,512,7);rect('#ffffff61',0,122,512,4)
    ctx.restore()
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,flatShading:true})
}
let material
export function facades(){
  const xyz=[],uv=[],indices=[]
  function wall(a,b,low,high,strip,bays){
    const n=xyz.length/3,top=1-(strip+.02)/8,bottom=1-(strip+.98)/8
    xyz.push(a[0],low,a[1],b[0],low,b[1],a[0],high,a[1],b[0],high,b[1])
    uv.push(0,bottom,bays/4,bottom,0,top,bays/4,top)
    indices.push(n,n+2,n+1,n+1,n+2,n+3)
  }
  return {
    add(line,y,h,seed){
      const floors=T.MathUtils.clamp(Math.round(h/3.35),1,60),rise=h/floors
      const style=h>28?4:seed%6,roof=y+h
      const points=line.map(([x,z])=>new T.Vector2(x,z))
      if(points[0].equals(points.at(-1)))points.pop()
      const start=xyz.length/3
      for(const tri of T.ShapeUtils.triangulateShape(points,[]))indices.push(...tri.map(i=>start+i))
      for(const {x,y:z} of points){xyz.push(x,roof,z);uv.push(0,.0625)}
      for(let i=0;i<points.length;i++){
        const a=line[i],b=line[(i+1)%points.length]
        const width=points[i].distanceTo(points[(i+1)%points.length])
        if(width<.01)continue
        const bays=Math.max(1,Math.round(width/3.3))
        wall(a,b,y-4,y,7,1)
        if(width<1.6||h<2.6){wall(a,b,y,roof,7,1);continue}
        for(let j=0;j<floors;j++){
          const bottom=y+j*rise
          wall(a,b,bottom,bottom+rise,j===0&&h>8?6:style,bays)
        }
        wall(a,b,roof,roof+.21,7,1)
      }
    },
    finish(root){
      if(!xyz.length)return
      const geo=new T.BufferGeometry()
      geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
      const m=new T.Mesh(geo,material??=streetAtlas())
      m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;root.add(m)
    }
  }
}