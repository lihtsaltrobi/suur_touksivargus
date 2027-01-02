// B2432: the lightning as one sees it (thunder-rules.js): the bolt, built anew for each strike, and the clouds it lights from inside (weather-paint.js).
import {T} from './art.js'
import {boltOf,JOINTS,TWIGS,BENDS} from './thunder-rules.js'
import {high} from './clouds-rules.js'
import {boltMaterial,boltUniforms,cloudUniforms,jump} from './weather-paint.js'
import {strike,today} from './weather.js'
import {onFrame,testApi,w,p,town,scene,camera} from './game.js'

const SPANS=JOINTS-1+TWIGS*(BENDS-1)
let mesh=null,built=NaN,where=NaN,was=0
function make(){
  const g=new T.BufferGeometry(),index=new Uint16Array(SPANS*6)
  for(let k=0;k<SPANS;k++)index.set([0,1,2,1,3,2].map(i=>k*4+i),k*6)
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(SPANS*12),3));g.setAttribute('way',new T.BufferAttribute(new Float32Array(SPANS*12),3));g.setAttribute('edge',new T.BufferAttribute(new Float32Array(SPANS*8),2))
  g.setIndex(new T.BufferAttribute(index,1))
  mesh=new T.Mesh(g,boltMaterial);mesh.name='lightning';mesh.frustumCulled=false;mesh.renderOrder=5;mesh.visible=false;scene.add(mesh)
}
// From within the clouds down; a far one a little higher, as the haze hides the clouds it comes from.
function build(){
  const {position,way,edge}=mesh.geometry.attributes,land=town.current(strike.x,strike.z)?town.height(strike.x,strike.z):0
  let k=0
  for(const line of boltOf(strike.seed,Math.max(high[0]+30,.28*strike.d)-land))for(let i=1;i<line.length;i++,k++){
    const a=line[i-1],b=line[i]
    for(let v=0;v<4;v++){const q=v<2?a:b,o=k*4+v;position.setXYZ(o,q.x,q.y,q.z);way.setXYZ(o,b.x-a.x,b.y-a.y,b.z-a.z);edge.setXY(o,v%2*2-1,q.w)}
  }
  position.needsUpdate=way.needsUpdate=edge.needsUpdate=true
  mesh.position.set(strike.x,land,strike.z)
}
onFrame(526.6,()=>{
  if(!scene||!camera||!town)return
  // How much brighter or darker the whole picture is than the last one (taa.js).
  jump.value=Math.min(1,4*Math.abs(today.flash-was));if(jump.value<.05)jump.value=0;was=today.flash
  const on=!w.game&&p.room==='city'&&strike.light>.004,c=cloudUniforms.cloudFlash.value
  c.w=on?strike.light:0
  // Drawn, though as nothing (boltLight 0), all through a storm: made at the first strike it would come too late for it, and hold that picture up.
  const storm=!w.game&&p.room==='city'&&strike.storm
  if(storm&&!mesh)make()
  boltUniforms.boltLight.value=0;if(mesh)mesh.visible=storm
  if(!on)return
  c.x=strike.x-strike.eye.x;c.y=strike.z-strike.eye.z;c.z=300
  if(!strike.ground||!mesh)return
  if(built!==strike.n||where!==strike.x){built=strike.n;where=strike.x;build()}
  boltUniforms.boltLight.value=Math.min(1,strike.light*1.5)
})
testApi({strike})
