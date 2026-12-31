// B977: the traffic signs of a tile (signs-rules.js): give way and stop at the side roads, speed limits where they change,
// one-way and no entry, no stopping and no parking. Toy-like plates on grey poles by the kerb: every plate of a tile
// is a quad pair (face and grey back) in one mesh on one shared picture of all the signs, the poles are cylinders the
// tile's batch() puts among its other instanced posts, so a tile's signs add one draw call. A pole with its plates is
// a thing (thing-rules.js 'sign') a car knocks over like a lamp post; the lamps and adverts placed after keep clear.
import {hanger} from './hung.js'
import {T,cyl} from './art.js'
import {thing,stand} from './thing-rules.js'
import {post} from './props-rules.js'
import {place} from './street-model.js'
import {SIGN,CODE,LIMITS,PLACE,plateLimit,limitSpots,onewaySpots,parkSpots,pointSpots,settling,poles} from './signs-rules.js'
import {builtUp} from './speeding-rules.js'
import {warnings} from './speed-checks-rules.js' // B1695
import {town,testApi} from './game.js'
import {late} from './build-steps.js'
import {inTheWay} from './track-way.js' // B2139
import {harbourGround} from './ferry-harbour-rules.js' // B2320

const CELL=128,COLS=8,ROWS=4
// The picture's cells: the faces by kind, the limits, then the grey backs by shape.
const FACE={[SIGN.give]:0,[SIGN.stop]:1,[SIGN.noEntry]:2,[SIGN.noStop]:3,[SIGN.noPark]:4,[SIGN.oneway]:5,[SIGN.onewayEnd]:6,[SIGN.camera]:26}
const LIMIT0=7,BACK={triangle:22,octagon:23,circle:24,square:25}
const cellOf=(kind,value)=>kind===SIGN.limit?LIMIT0+LIMITS.indexOf(plateLimit(value)):FACE[kind]
const backOf=kind=>kind===SIGN.give?BACK.triangle:kind===SIGN.stop?BACK.octagon:kind===SIGN.oneway||kind===SIGN.onewayEnd||kind===SIGN.camera?BACK.square:BACK.circle
let shared=null
function material(){
  if(shared)return shared
  const c=document.createElement('canvas');c.width=CELL*COLS;c.height=CELL*ROWS
  const g=c.getContext('2d'),red='#d3202a',blue='#1f5bb5',white='#f6f6f2',grey='#9aa0a6'
  const at=n=>[n%COLS*CELL,Math.floor(n/COLS)*CELL]
  const tri=(x,y,inset)=>{g.beginPath();g.moveTo(x+8+inset*1.7,y+14+inset);g.lineTo(x+120-inset*1.7,y+14+inset);g.lineTo(x+64,y+118-inset*2);g.closePath();g.fill()}
  const oct=(x,y,r)=>{g.beginPath();for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;g.lineTo(x+64+Math.cos(a)*r,y+64+Math.sin(a)*r)}g.closePath();g.fill()}
  const disc=(x,y,r)=>{g.beginPath();g.arc(x+64,y+64,r,0,Math.PI*2);g.fill()}
  const square=(x,y,inset)=>{g.beginPath();g.roundRect(x+8+inset,y+8+inset,112-inset*2,112-inset*2,10);g.fill()}
  const bar=(x,y,w,from,to)=>{g.strokeStyle=red;g.lineWidth=w;g.lineCap='butt';g.beginPath();g.moveTo(x+from[0],y+from[1]);g.lineTo(x+to[0],y+to[1]);g.stroke()}
  const ring=(x,y,inner)=>{g.fillStyle=red;disc(x,y,58);g.fillStyle=inner;disc(x,y,44)}
  const arrow=(x,y)=>{g.fillStyle=white;g.beginPath();g.moveTo(x+64,y+20);g.lineTo(x+94,y+56);g.lineTo(x+74,y+56);g.lineTo(x+74,y+108);g.lineTo(x+54,y+108);g.lineTo(x+54,y+56);g.lineTo(x+34,y+56);g.closePath();g.fill()}
  let [x,y]=at(FACE[SIGN.give]);g.fillStyle=red;tri(x,y,0);g.fillStyle=white;tri(x,y,12)
  ;[x,y]=at(FACE[SIGN.stop]);g.fillStyle=white;oct(x,y,60);g.fillStyle=red;oct(x,y,55)
  g.fillStyle=white;g.font='bold 34px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',x+64,y+66)
  ;[x,y]=at(FACE[SIGN.noEntry]);g.fillStyle=white;disc(x,y,60);g.fillStyle=red;disc(x,y,57);g.fillStyle=white;g.fillRect(x+22,y+54,84,20)
  ;[x,y]=at(FACE[SIGN.noStop]);ring(x,y,blue);bar(x,y,10,[30,30],[98,98]);bar(x,y,10,[98,30],[30,98])
  ;[x,y]=at(FACE[SIGN.noPark]);ring(x,y,blue);bar(x,y,10,[30,30],[98,98])
  ;[x,y]=at(FACE[SIGN.oneway]);g.fillStyle=white;square(x,y,0);g.fillStyle=blue;square(x,y,4);arrow(x,y)
  ;[x,y]=at(FACE[SIGN.onewayEnd]);g.fillStyle=white;square(x,y,0);g.fillStyle=blue;square(x,y,4);arrow(x,y);bar(x,y,11,[20,108],[108,20])
  // B1695: a speed camera ahead: its box on a post, and the rays of its look.
  ;[x,y]=at(FACE[SIGN.camera]);g.fillStyle=white;square(x,y,0);g.fillStyle=blue;square(x,y,4);g.fillStyle=white
  g.fillRect(x+24,y+34,52,34);g.fillRect(x+76,y+43,12,16);g.fillRect(x+46,y+68,9,38);g.fillStyle=blue;g.beginPath();g.arc(x+50,y+51,10,0,Math.PI*2);g.fill()
  g.strokeStyle=white;g.lineWidth=5;for(const d of [-14,0,14]){g.beginPath();g.moveTo(x+94,y+51+d*.5);g.lineTo(x+110,y+51+d*1.3);g.stroke()}
  LIMITS.forEach((v,i)=>{
    const [x,y]=at(LIMIT0+i);g.fillStyle=white;disc(x,y,60);ring(x,y,white)
    g.fillStyle='#111';g.font='bold '+(v>=100?40:52)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(v),x+64,y+67)
  })
  g.fillStyle=grey
  ;[x,y]=at(BACK.triangle);tri(x,y,0)
  ;[x,y]=at(BACK.octagon);oct(x,y,60)
  ;[x,y]=at(BACK.circle);disc(x,y,60)
  ;[x,y]=at(BACK.square);square(x,y,0)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  // Unlit, as reflective sheeting looks; a touch below white so it does not glare in the sun.
  shared=new T.MeshBasicMaterial({map,alphaTest:.5,color:0xe8e8e8})
  return shared
}

// Where the plates of a tile go: the junctions' give way and stop (junction, signs-rules.js junctionSigns), the map's
// other signs (t.signs), the limits, one-way streets and parking bans of the tile's streets, settled on free spots and
// onto poles. nodes: the tile's street network (traffic.js network); crossing: the 611 spots (crossings-rules.js);
// covered(x, z, way, margin): another carriageway's asphalt there (streets.js asphalt); inside(b, x, z, pad): a house.
// near: the blocks of the tiles around (blocksAround), which only the page knows.
export function blocksAround(t){
  const blocks=[]
  for(const o of town?.tiles?.values?.()||[])if(o!==t&&o.blocks&&Math.abs(o.x-t.x)<=300&&Math.abs(o.z-t.z)<=300)blocks.push(...o.blocks)
  return blocks
}
export function* signPoles(t,junction,crossing,nodes,covered,inside,near=blocksAround(t)){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const blocks=[...t.blocks||[],...near]
  const defaultAt=(x,z)=>builtUp(blocks,x,z)?50:90
  const ways=t.ways||[],mapped=t.signs||[]
  const wanted=[...junction,...warnings(t.cameras||[],ways)] // B1982: in steps
  yield;wanted.push(...pointSpots(mapped,ways))
  if(late())yield
  wanted.push(...onewaySpots(ways,nodes))
  for(const way of ways){if(late())yield;wanted.push(...limitSpots([way],nodes,defaultAt))}
  if(late())yield
  wanted.push(...parkSpots(ways))
  yield
  const free=(x,z,way)=>own(x,z)&&!covered(x,z,way,-.3)&&!t.solids?.some(b=>inside(b,x,z,.4))&&
    !t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<1.2)&&!(t.stops||[]).some(s=>Math.hypot(s[0]-x,s[1]-z)<6)&&!inTheWay(t,x,z,.5)&&!harbourGround(x,z)
  return poles(yield* settling(wanted,free),crossing)
}
// Its geometry goes with the tile; the picture and material are shared by every tile.
const hang=hanger('road signs',(t,geo)=>{
  const mesh=new T.Mesh(geo,material())
  mesh.name='Liiklusmärgid';mesh.userData.tileGeometry=true;mesh.castShadow=false;mesh.receiveShadow=false
  t.g.add(mesh);return mesh
},function*(){material();yield})
// Draws the poles into the tile: a cylinder each (batched with the tile's posts), the plates in one mesh.
export function* signArt(t,list,ground){
  if(!list.length)return null
  const xyz=[],uv=[],index=[],w=PLACE.plate/2
  const cell=n=>[n%COLS*CELL,Math.floor(n/COLS)*CELL]
  for(const pole of list){
    if(late())yield
    const y=ground(pole.x,pole.z),{x,z,a}=pole,nx=Math.sin(a),nz=Math.cos(a)
    const stick=place(t.g,'signpole',{x,y,z,a,scale:[1,pole.top,1]})||cyl(t.g,0x8d9196,x,y+pole.top/2,z,.07,pole.top,.07) // B1825
    const q=stand(t,thing('sign',x,y,z),[stick],post(x,z,.08,y+pole.top))
    q.plate={from:xyz.length/3,count:pole.plates.length*8}
    for(const plate of pole.plates){
      for(const side of [1,-1]){
        const [cu,cv]=cell(side>0?cellOf(plate.kind,plate.value):backOf(plate.kind)),n=xyz.length/3,off=side>0?.06:.045
        for(const v of [-1,1])for(const u of [-1,1]){
          xyz.push(x+nx*off*side+u*side*nz*w,y+plate.y+v*w,z+nz*off*side-u*side*nx*w)
          uv.push((cu+64+u*62)/(CELL*COLS),1-(cv+64-v*62)/(CELL*ROWS))
        }
        index.push(n,n+1,n+2,n+2,n+1,n+3)
      }
    }
    pole.thing=q
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeBoundingSphere()
  const mesh=yield* hang(t,geo)
  for(const pole of list)pole.thing.plate.mesh=mesh
  t.roadSigns=list
  return mesh
}
// For the check and the tests: the loaded tiles' poles and plates by sign code, and the poles near x, z.
testApi({roadSigns:(x,z,r=Infinity)=>{
  const out={poles:0,plates:0,kinds:{},near:[]}
  for(const t of town.tiles.values())for(const p of t.roadSigns||[]){
    out.poles++
    for(const q of p.plates){out.plates++;const k=CODE[q.kind]+(q.kind===SIGN.limit?':'+q.value:'');out.kinds[k]=(out.kinds[k]||0)+1}
    if(x!=null&&Math.hypot(p.x-x,p.z-z)<r)out.near.push({x:p.x,z:p.z,a:p.a,plates:p.plates.map(q=>CODE[q.kind]+(q.value?':'+q.value:'')),fallen:!!p.thing?.was})
  }
  return out
}})
