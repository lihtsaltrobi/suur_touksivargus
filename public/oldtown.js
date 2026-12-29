// B1012: the old town's houses with their real roofs, plastered fronts and small windows, the wall towers
// in limestone and the church spires. city.js calls draw() instead of facades.js for every packed house.
import {moving} from './freeze.js'
import {T} from './art.js'
import {vertexNormals} from './vertex-normals.js'
import {late,finish} from './build-steps.js'
import {snowy} from './winter.js'
import {within} from './roadway.js'
import {maskFor,glowing} from './lit-windows.js'
import {own,HOME,SHOP} from './night-rules.js'
import {oldTownRooms} from './room-rules.js'
import {roofHeight,kinds,covers,fronts,row,roofTone,frontTone,slopeOf,stoneTone,spires,toomas,toomasAt,toomasTurn} from './oldtown-rules.js'
import {wind} from './grove.js'
import {grimy} from './grime.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {seedOf} from './material-variety-rules.js'
import {OLD_TOWN} from './grime-rules.js'
import {worn} from './wear.js'
import {kindIndex,OLD_TOWN_KIND,code as wearCode} from './wear-rules.js'
import {relieved} from './relief.js'
import {stands} from './stand-in.js'
import {OLD_TOWN as RELIEF} from './relief-rules.js'
import {wallDetails} from './facade-details.js'
import {clearOfPlaces} from './facade-kits-rules.js'
import {oldTownPipe} from './utilities.js'
import {paper,brief,dry} from './paper.js'
import {Pile} from './piles.js'
import {floats,indexed} from './pile-art.js'
import {edge,registerWalls} from './occlusion.js'

const rows=Object.keys(row).length
// One strip per kind of wall, four bays wide. The plaster stays pale: each house tints it.
function* wallAtlas(){
  const c=paper(512,rows*128),light=maskFor(c) // B1224: where the glass is
  if(late())yield
  yield* paintWalls(c,light)
  const map=texture(c),glow=light.texture()
  brief([map,glow],()=>{light.blank();finish(paintWalls(c,light))}) // B1982
  return [map,glow]
}
function* paintWalls(c,light){
  const g=c.getContext('2d'),rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  let n=7;const random=()=>(n=n*16807%2147483647)/2147483647
  const strip=(k,paint)=>{g.save();g.beginPath();g.rect(0,k*128,512,128);g.clip();g.translate(0,k*128);light.g.save();light.g.translate(0,k*128);paint();g.restore();light.g.restore()}
  const rest=function*(){if(late()){dry(g);dry(light.g);yield}} // B1982: a strip a step
  function plaster(){
    rect('#f3f1ec',0,0,512,128)
    for(let i=0;i<70;i++)rect(random()<.5?'#d9d3c81c':'#ffffff2e',random()*512,random()*128,14+random()*60,6+random()*22)
  }
  function pane(x,y,w,h,bars,lit){
    const grad=g.createLinearGradient(x,y,x+w,y+h)
    if(lit){grad.addColorStop(0,'#f3c272');grad.addColorStop(1,'#a8683a')}else{grad.addColorStop(0,'#41566b');grad.addColorStop(.5,'#22303f');grad.addColorStop(1,'#33475a')}
    g.fillStyle=grad;g.fillRect(x,y,w,h)
    rect('#f5f0e4',x+w/2-1.5,y,3,h)
    for(let i=1;i<bars;i++)rect('#f5f0e4',x,y+h*i/bars-1,w,2)
    light.pane(x,y,w,h,[[x+w/2-1.5,y,3,h],...Array.from({length:bars-1},(_,i)=>[x,y+h*(i+1)/bars-1,w,2])])
  }
  function sash(x,y,w,h,bars,lit){rect('#5b4d4333',x-6,y-4,w+14,h+12);rect('#fbf8f0',x-5,y-5,w+10,h+10);pane(x,y,w,h,bars,lit);rect('#cfc8ba',x-8,y+h+5,w+16,5)}
  const four=f=>{for(let i=0;i<4;i++)f(i*128+64,i)}
  const pointed=(x,y,w,h)=>{g.beginPath();g.moveTo(x-w/2,y+h);g.lineTo(x-w/2,y+w*.7);g.quadraticCurveTo(x-w/2,y+w*.2,x,y);g.quadraticCurveTo(x+w/2,y+w*.2,x+w/2,y+w*.7);g.lineTo(x+w/2,y+h);g.closePath()}
  strip(row.plain,plaster)
  // Six-pane sashes in a plain white frame.
  yield* rest();strip(row.sash,()=>{plaster();four((x,i)=>sash(x-19,30,38,66,3,i===2))})
  // Baroque: taller windows under a small hood, a band at the floor line.
  yield* rest();strip(row.hood,()=>{plaster();rect('#ffffff',0,118,512,6);rect('#b8b0a255',0,124,512,4);four((x,i)=>{sash(x-20,28,40,72,4,i===1);rect('#fffdf6',x-29,14,58,7);rect('#9a928455',x-29,21,58,3)})})
  // Medieval: pairs of small windows with a stone cross in a limestone frame.
  yield* rest();strip(row.cross,()=>{plaster();four((x,i)=>{rect('#b9ad98',x-27,32,54,60);for(const [u,v] of [[-22,37],[3,37],[-22,66],[3,66]]){rect(i===3&&v>50?'#e2a85c':'#27333f',x+u,v,19,v>50?21:24);rect('#6d7780',x+u+9,v,1,v>50?21:24);light.pane(x+u,v,19,v>50?21:24,[[x+u+9,v,1,24]])}})})
  // Wooden shutters beside narrow windows.
  yield* rest();strip(row.shutter,()=>{plaster();four((x,i)=>{sash(x-14,34,28,58,3,i===0);for(const u of [-36,18]){rect('#4d6a58',x+u,30,18,66);for(let y=34;y<94;y+=6)rect('#3a5244',x+u+2,y,14,2)}})})
  // Ground floors: a vaulted door and arched windows, and a shop front.
  yield* rest();strip(row.door,()=>{plaster();rect('#b9ad98',0,108,512,20);four((x,i)=>{
    if(i!==1){rect('#b9ad98',x-23,38,46,60);pane(x-18,43,36,50,3,i===2);return}
    g.fillStyle='#b5a88f';pointed(x,14,64,114);g.fill();g.fillStyle='#4a3023';pointed(x,24,46,104);g.fill()
    for(const u of [-15,-7,1,9])rect('#6d4a35',x+u,50,5,78);rect('#c9a24a',x+13,86,4,6)
  })})
  yield* rest();strip(row.shop,()=>{plaster();rect('#8d8270',0,112,512,16);four((x,i)=>{
    const w=i===2?34:88;rect('#3b2f2a',x-w/2-6,24,w+12,i===2?104:86);pane(x-w/2,30,w,i===2?94:74,2,i===1)
    if(i!==2){rect(['#8c3331','#2f5a4a','','#31456b'][i],x-w/2-9,14,w+18,12);rect('#f0dca6',x-18,18,36,3)}
  })})
  // A loft: one hatch with a beam above it, as on the merchants' storehouses.
  yield* rest();strip(row.loft,()=>{plaster();four((x,i)=>{if(i%2)return;rect('#b9ad98',x-19,34,38,60);rect('#5d4030',x-15,38,30,56);rect('#3d291f',x-1,38,2,56);rect('#3d291f',x-4,16,8,10)})})
  function stone(){
    rect('#d8d0bc',0,0,512,128)
    for(let y=0;y<128;y+=12)for(let x=-(y%24);x<512;){const w=20+random()*34;rect(['#cfc6af','#e0d9c6','#c4baa2','#d9d0ba'][random()*4|0],x+1,y+1,w-2,10);x+=w}
  }
  yield* rest();strip(row.stone,stone)
  yield* rest();strip(row.slit,()=>{stone();four((x,i)=>{if(i%2)return;rect('#b0a58c',x-11,38,22,50);rect('#1d2026',x-4,44,8,38)})})
  // Church windows run the whole height of the nave.
  yield* rest();strip(row.gothic,()=>{plaster();four(x=>{
    g.fillStyle='#c9bfa9';pointed(x,10,48,104);g.fill();g.fillStyle='#2b3a4c';pointed(x,17,36,92);g.fill()
    rect('#c9bfa9',x-7,30,2,79);rect('#c9bfa9',x+5,30,2,79);for(let y=42;y<108;y+=14)rect('#5d6b78',x-18,y,36,1)
  })})
  yield* rest();strip(row.belfry,()=>{plaster();four((x,i)=>{if(i%2)return;g.fillStyle='#b9ad98';pointed(x,30,44,74);g.fill();g.fillStyle='#25262c';pointed(x,36,32,64);g.fill();for(let y=58;y<100;y+=7)rect('#56504a',x-16,y,32,3)})})
  // The Town Hall's open gallery of pointed arches towards the square.
  yield* rest();strip(row.arcade,()=>{stone();four(x=>{g.fillStyle='#b5a88f';pointed(x,20,104,118);g.fill();g.fillStyle='#2c2a2c';pointed(x,30,88,110);g.fill();rect('#4a4440',x-40,104,80,24)})})
}
// Pantiles for the red roofs and standing seams for the metal ones; both repeat every 3 metres.
function roofTexture(tiles){
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d');g.fillStyle='#f2f2f2';g.fillRect(0,0,256,256)
  let n=11;const random=()=>(n=n*16807%2147483647)/2147483647
  if(tiles)for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){
    const v=205+random()*50|0;g.fillStyle=`rgb(${v},${v-6},${v-10})`;g.fillRect(x,y,32,32)
    g.fillStyle='#5a3a3455';g.fillRect(x,y,5,32);g.fillStyle='#ffffff30';g.fillRect(x+13,y,8,32);g.fillStyle='#3a222066';g.fillRect(x,y+27,32,5)
  }else for(let x=0;x<256;x+=64){g.fillStyle='#00000030';g.fillRect(x,0,4,256);g.fillStyle='#ffffff60';g.fillRect(x+4,0,3,256)}
  return texture(c)
}
function texture(c){
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
let materials
// B960: the normal out of a wall of an Old Town house: the side of it that no block of the house covers.
function outward(house,a,b,width){
  if(width<1.6||!house.blocks?.length)return null
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nx=(b[1]-a[1])/width,nz=-(b[0]-a[0])/width
  const under=(x,z)=>house.blocks.some(bl=>within(bl.line,x,z))
  if(!under(mx+nx*.3,mz+nz*.3))return under(mx-nx*.3,mz-nz*.3)?[nx,nz]:null
  return under(mx-nx*.3,mz-nz*.3)?null:[-nx,-nz]
}
// B1472: Vana Toomas, one shared shape for every build of the tile; it turns as it is drawn.
let vane
function toomasVane(root,x,y,z){
  vane??={geo:new T.ExtrudeGeometry(toomas.parts.map(p=>new T.Shape(p.map(([u,v])=>new T.Vector2(u,v)))),{depth:.05,bevelEnabled:false}).translate(0,0,-.025),
    pin:new T.CylinderGeometry(.03,.03,toomas.spindle+.1,6).translate(0,-toomas.spindle/2,0),
    copper:new T.MeshStandardMaterial({color:0x35584a,metalness:.45,roughness:.55,side:T.DoubleSide})}
  const g=new T.Group(),figure=new T.Mesh(vane.geo,vane.copper)
  g.position.set(x,y,z);g.name='Vana Toomas';figure.castShadow=true
  g.add(figure,new T.Mesh(vane.pin,vane.copper));root.add(moving(g)) // B1703: it turns inside the frozen tile (freeze.js)
  figure.onBeforeRender=()=>{g.rotation.y=toomasTurn(wind.time.value,wind.power.value)}
}
// B1245: rooms behind their windows too.
const lights=Array.from({length:rows},(_,k)=>k===row.shop?SHOP:k===row.gothic?[0,0,.35,1]:HOME)
const walled=([map,panes])=>stands(relieved(worn(varied(wetted(grimy(glowing(new T.MeshStandardMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true,roughness:.95}),panes,lights,oldTownRooms(Object.keys(row),lights))),'building'),'building'),'oldwall',rows),RELIEF,rows),'wall') // B1229: stone courses and lime plaster in relief; B1244, B1238; B1234: streaks, moss
// B1982: in steps, for the tile's build.
export function* looks(){
  if(materials)return materials
  const walls=walled(yield* wallAtlas());if(late())yield
  const tiled=roofTexture(true);if(late())yield
  const seamed=roofTexture(false);if(late())yield
  return materials??=[walls,
  varied(wetted(snowy(new T.MeshStandardMaterial({map:tiled,side:T.DoubleSide,flatShading:true,vertexColors:true,roughness:.9}),'tiles'),'building'),'building'),
  varied(wetted(snowy(new T.MeshStandardMaterial({map:seamed,side:T.DoubleSide,flatShading:true,vertexColors:true,roughness:.7}),'roof'),'building'),'building')]
}

export function* pantiles(){return typeof document==='undefined'?undefined:(yield* looks())[1]} // B2142: the red roofs' own, for what is built among them

// Collects the houses of one tile; finish() makes one mesh for the walls and one for each kind of roof.
// B960: kits collects the 3D window reveals and doors (facade-kits.js), when given.
// B1982: made here and not where the house is drawn: a house's solid outlives its tile (the neighbours' doors, what has toppled by it),
// and this kept the kits, the tile and its neighbours in their turn.
export const above=(height,y0)=>(x,z)=>{const h=height(x,z);return h===undefined?undefined:h+y0}
export function oldTown(kits=null){
  let floorAt=null
  const parts=[0,1,2].map(()=>({xyz:new Pile(),uv:new Pile(),tone:new Pile(),index:new Pile(),room:new Pile(),dirt:new Pile(),seed:new Pile(),wear:new Pile()})),colour=new T.Color()
  // B1243: the walls' grime (grime.js): the house's ground height and its strength, the town wall's the strongest.
  // B1238: and the house's own seed (material-variety-rules.js), its tone, wear and gloss.
  // B1234: and its wear (wear-rules.js): the top of its walls, its kind, and for a storey quad its bays and whether
  // another storey stands over it.
  let foot=0,grime=0,seed=0,wearTop=0,wearKind=0,wc=0
  const put=(part,x,y,z,u,v,rgb,shade=1,room=0)=>{part.xyz.push(x,y,z);part.room.push(room);part.dirt.push(foot,grime);part.seed.push(seed);part.wear.push(wearTop,wc,0);part.uv.push(u,v);part.tone.push(rgb[0]*shade,rgb[1]*shade,rgb[2]*shade);return part.xyz.length/3-1}
  const tone=hex=>colour.set(hex).toArray()
  const walls=parts[0],vanes=[],edges=[] // edges: B1982, the walls wide enough to hide what is behind them
  function quad(a,b,low,high,strip,bays,paint,base){
    const top=1-(strip+.02)/rows,bottom=1-(strip+.98)/rows,s=base?.72:1
    const n=1+Math.floor(own(a[0]+b[0]+low*.37,a[1]+b[1])*900)
    wc=wearCode(wearKind,bays,true,high<wearTop-.3)
    const i=put(walls,a[0],low,a[1],0,bottom,paint,s,n);put(walls,b[0],low,b[1],bays/4,bottom,paint,s,n)
    put(walls,a[0],high,a[1],0,top,paint,1,n);put(walls,b[0],high,b[1],bays/4,top,paint,1,n)
    walls.index.push(i,i+2,i+1);walls.index.push(i+1,i+2,i+3)
    wc=wearCode(wearKind)
  }
  // A round body from its outline [height, radius], eight-sided like the real spires.
  function turned(part,ox,y0,oz,outline,paint,uv,sides=8){
    const at=part.xyz.length/3
    outline.forEach(([y,r],i)=>{for(let k=0;k<=sides;k++){const a=(k+.5)/sides*Math.PI*2;put(part,ox+Math.cos(a)*r,y0+y,oz+Math.sin(a)*r,...uv(k/sides,y,i),paint)}})
    for(let i=0;i+1<outline.length;i++)for(let k=0;k<sides;k++){const n=at+i*(sides+1)+k,m=n+sides+1;part.index.push(n,m,n+1);part.index.push(n+1,m,m+1)}
  }
  return {
    // The spires that stand on a house, from its floor up.
    crown(house){
      const y0=house.ground
      for(const s of spires){
        if(!s.outline||!house.blocks.some(b=>within(b.line,s.x,s.z)))continue
        if(s.stone)turned(walls,s.x,y0,s.z,s.stone,tone(frontTone(house)),(u,y)=>[u*2,1-(row.stone+.5)/rows])
        turned(parts[2],s.x,y0,s.z,s.outline,tone(roofTone(house,s.cover)),(u,y)=>[u*4,y/4])
        const top=s.outline.at(-1)[0],gold=tone(0xd9a93c)
        turned(parts[2],s.x,y0,s.z,[[top-.4,.05],[top,.45],[top+.4,.05]],gold,()=>[.5,.5],6)
        if(s.toomas){const at=toomasAt(s);vanes.push([at.x,y0+at.y,at.z])}
        if(s.cross){turned(parts[2],s.x,y0,s.z,[[top,.1],[s.cross,.1]],gold,()=>[.5,.5],4);turned(parts[2],s.x,y0,s.z,[[s.cross-1.3,.8],[s.cross-1.1,.8]],gold,()=>[.5,.5],4)}
      }
    },
    pavements(floor){floorAt=floor}, // B1964: the ground with its kerbs, for the pipes' feet
    // Returns the roof's height under a pair of feet, as facades.js does.
    draw(house){return finish(this.drawing(house))},
    *drawing(house){
      const {x:ox,z:oz,kind}=house,y0=house.ground,paint=tone(frontTone(house)),slope=slopeOf(house),rock=slope&&tone(stoneTone(house,row.stone))
      foot=y0;grime=kind===kinds.fort?OLD_TOWN.fort:OLD_TOWN.house;seed=seedOf(ox,oz)
      wearKind=kindIndex(kind===kinds.fort?OLD_TOWN_KIND.fort:OLD_TOWN_KIND.house);wc=wearCode(wearKind);wearTop=y0
      for(let i=5;i<house.walls.length;i+=7)wearTop=Math.max(wearTop,y0+house.walls[i]/10)
      for(let i=0;i<house.walls.length;i+=7){
        if(late())yield
        const [ax,az,bx,bz,low,high,blind]=house.walls.slice(i,i+7).map((v,k)=>k<6?v/10:v)
        const a=[ox+ax,oz+az],b=[ox+bx,oz+bz],width=Math.hypot(ax-bx,az-bz)
        if(low<.5)quad(a,b,y0-4,y0+low,kind===kinds.fort||slope?row.stone:row.plain,1,slope?rock:paint,true)
        const n=kits&&kind!==kinds.fort&&kind!==kinds.church?outward(house,a,b,width):null
        const rows=fronts(house,width,low,high,blind)
        if(width>=5&&high-low>2)edges.push(edge(a,b,low<.5?y0-4:y0+low,y0+high,width))
        for(const f of rows){
          quad(a,b,y0+f.low,y0+f.high,f.row,f.bays,slope&&(f.row===row.stone||f.row===row.slit)?rock:paint,f.low<.5)
          if(n){kits.house(y0,grime,seed);wallDetails(kits,{a,b,low:y0+f.low,high:y0+f.high,strip:f.row,bays:f.bays,n,foot:y0,old:true,free:(x,z,m)=>clearOfPlaces(x,z,house.blocks[0]?.line||[],kits.places,within)&&!kits.blocked?.(x+m[0]*1.6,z+m[1]*1.6)})}
        }
        // B1279: a downpipe at a corner of a share of the walls, and nothing more in the Old Town.
        if(n&&!blind&&low<.5)oldTownPipe(kits,{a,b,n,y:y0,rows,ground:floorAt?(x,z)=>floorAt(x,z,y0):undefined})
      }
      const plain=kind===kinds.fort?row.stone:row.plain,mid=1-(plain+.5)/rows
      for(let i=0;i<house.gables.length;i+=9){
        const g=house.gables.slice(i,i+9).map(v=>v/10),n=walls.xyz.length/3
        for(let k=0;k<9;k+=3)put(walls,ox+g[k],y0+g[k+1],oz+g[k+2],.1,mid,paint)
        walls.index.push(n,n+1,n+2)
      }
      const p=[0,1,2].map(()=>new T.Vector3()),e=new T.Vector3(),n=new T.Vector3(),s=new T.Vector3()
      for(let i=0;i<house.roofs.length;i+=10){
        if(i%40===30&&late())yield
        const cover=house.roofs[i],part=parts[cover===covers.tiles?1:2]
        p.forEach((q,k)=>q.fromArray(house.roofs,i+1+k*3).multiplyScalar(.1))
        n.subVectors(p[1],p[0]).cross(e.subVectors(p[2],p[0])).normalize();const down=n.y<0;if(down)n.negate()
        // u runs along the eaves and v down the slope, so the rows of tiles lie level.
        if(n.y>.995)e.set(1,0,0);else e.set(n.z,0,-n.x).normalize()
        s.crossVectors(n,e)
        const t=tone(roofTone(house,cover)),at=part.xyz.length/3
        for(const q of p)put(part,ox+q.x,y0+q.y,oz+q.z,q.dot(e)/3,q.dot(s)/3,t)
        // B2006: wound so that the slope looks up: the data winds most of them the other way, and the snow (winter.js) and the
        // rain (wet.js), which go by the corners' normal, then took the roofs for ceilings.
        if(down)part.index.push(at,at+2,at+1);else part.index.push(at,at+1,at+2)
      }
      this.crown(house)
      return above(roofHeight(house),y0)
    },
    finish(root){finish(this.meshes(root))},
    // B1734: as steps of the tile's build, each mesh in the scene once it is whole.
    *meshes(root){
      for(const v of vanes)toomasVane(root,...v)
      for(const [k,part] of parts.entries()){
        if(!part.index.length)continue
        yield
        const geo=new T.BufferGeometry();geo.setIndex(indexed(part.index))
        geo.setAttribute('position',floats(part.xyz,3))
        geo.setAttribute('color',floats(part.tone,3))
        if(late())yield
        if(!k)geo.setAttribute('room',floats(part.room,1))
        if(!k)geo.setAttribute('grime',floats(part.dirt,2))
        if(!k)geo.setAttribute('wearAt',floats(part.wear,3)) // B1234
        if(late())yield
        geo.setAttribute('variety',floats(part.seed,1))
        geo.setAttribute('uv',floats(part.uv,2))
        for(const l of Object.values(part))l.clear() // B1837: in the geometry now, and a house's roofAt would keep them
        yield* vertexNormals(geo)
        const m=new T.Mesh(geo,(yield* looks())[k]);m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;root.add(m)
        if(!k)registerWalls(root,m,edges)
      }
    }
  }
}
