// B2432: the snow drifting low over open roads (snow-drift-rules.js): one still strip of ground for each wisp, laid anew only when a wisp begins; the
// running snow on it is the shader's (weather-paint.js driftMaterial).
import {T} from './art.js'
import {CELL,SIDE,SLOTS,ROWS,LASTS,LONG,WIDE,drifts,pace,cellOf,turnOf,wisp} from './snow-drift-rules.js'
import {driftMaterial,driftUniforms as u} from './weather-paint.js'
import {forecast} from './weather.js'
import {strength,air,blow} from './wind-rules.js'
import {citySeconds} from './clock.js'
import {now} from './season.js'
import {paving} from './surface.js'
import {roofAt} from './view.js'
import {G,onFrame,testApi,w,p,net,town,scene,camera} from './game.js'

const A=ROWS*2,held=new Float64Array(SLOTS*3).fill(NaN),turn={},one={},state={amount:0,laid:0,shown:0,on:true}
let mesh=null,place,strip,live
function make(){
  const g=new T.BufferGeometry(),index=new Uint16Array(SLOTS*(ROWS-1)*6);let o=0
  for(let k=0;k<SLOTS;k++)for(let r=0;r<ROWS-1;r++){const a=k*A+r*2;for(const i of [0,1,2,1,3,2])index[o++]=a+i}
  place=new T.BufferAttribute(new Float32Array(SLOTS*A*3),3).setUsage(T.DynamicDrawUsage);strip=new T.BufferAttribute(new Float32Array(SLOTS*A*4),4).setUsage(T.DynamicDrawUsage);live=new T.BufferAttribute(new Float32Array(SLOTS*A),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',place);g.setAttribute('strip',strip);g.setAttribute('live',live);g.setIndex(new T.BufferAttribute(index,1))
  mesh=new T.Mesh(g,driftMaterial);mesh.name='snow drift';mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh)
}
// Lays slot k's wisp: along the wind, on the ground, if a road lies there in the open.
function lay(k,i,j,n,from,amount){
  wisp(i,j,n,one);const {x,z}=one,ex=x+air.x*LONG,ez=z+air.z*LONG,base=town.height(x,z),strong=Math.min(1,amount*(.75+.55*blow(x,z)))
  const open=one.seed<strong&&town.current(x,z)&&town.current(ex,ez)&&!!paving(x+air.x*LONG*.5,z+air.z*LONG*.5)&&!(roofAt(x,z)>base+.3)&&!(roofAt(ex,ez)>base+.3)&&!(roofAt(x-air.x*5,z-air.z*5)>base+2.5)
  const much=open?.45+.55*strong:0,t=from%3600,off=k*A
  for(let r=0;r<ROWS;r++){
    const a=r/(ROWS-1),cx=x+air.x*LONG*a,cz=z+air.z*LONG*a
    for(let s=0;s<2;s++){
      const v=off+r*2+s,e=(s*2-1)*WIDE*.5,px=cx-air.z*e,pz=cz+air.x*e
      place.array[v*3]=px-mesh.position.x;place.array[v*3+1]=open?town.height(px,pz)+.12:0;place.array[v*3+2]=pz-mesh.position.z
      strip.array.set([a,s*2-1,t,one.seed*17],v*4);live.array[v]=much
    }
  }
  state.laid++
}
onFrame(510.5,()=>{
  if(!scene||!camera||!town)return
  const city=state.on&&!w.game&&p.room==='city'&&now.season==='winter',seconds=city?citySeconds(net.now(),net.epoch):0,f=city?forecast(seconds,now.season):null
  const wind=f?strength(f):0,amount=f?drifts(wind,f.snow?f.rain:0)*((G.quality||0)>2?.6:1):0
  state.amount=amount
  if(amount<.03){if(mesh)mesh.visible=false;return}
  if(!mesh)make()
  const {x,z}=camera.position
  // The mesh's own place follows in great steps: then everything is laid again.
  if(Math.hypot(x-mesh.position.x,z-mesh.position.z)>200){mesh.position.set(Math.round(x),0,Math.round(z));mesh.updateMatrixWorld?.();held.fill(NaN)}
  let fresh=false
  for(let k=0;k<SLOTS;k++){
    const i=cellOf(k%SIDE,x),j=cellOf(k/SIDE|0,z),o=k*3;turnOf(i,j,seconds,turn)
    if(held[o]===i&&held[o+1]===j&&held[o+2]===turn.n)continue
    held[o]=i;held[o+1]=j;held[o+2]=turn.n;lay(k,i,j,turn.n,turn.from,amount);fresh=true
  }
  if(fresh)place.needsUpdate=strip.needsUpdate=live.needsUpdate=true
  u.driftLook.value.set(seconds%3600,LASTS,pace(wind),CELL*SIDE/2)
  mesh.visible=true
})
testApi({snowDrift:state})
