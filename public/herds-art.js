// B1800: the shapes of the herds (herds.js): each kind standing, grazing, lying and in the steps of its walk, all drawn as
// instanced meshes in the shared painted material, so a herd is a draw for each pose in use, and one plain shape for all of a
// kind far away. The horse is tools/blender/horse.py's, the cow and the sheep those of Lapitalu (wildlife.glb), bent here.
import * as T from './kit/shaded.js'
import {bakedGeometry,painted} from './art.js'
import {wildlife,beast} from './wildlife-model.js'
import {horses,posed,farShape,tints} from './horse-model.js'
import {stride} from './horse-gait.js'
import {sendUsed} from './effect-view.js'
import {hash} from './herd-rules.js'
import {crowds} from './put-away.js'
import {posed as cowPose} from './cow-model.js'

export const steps=12,runs=10,ready=()=>horses()&&wildlife()
const poses=['stand','graze','lie',...Array.from({length:steps},(_,i)=>'walk'+i)]
// The animals of wildlife.glb are one piece each: their legs (z of the fore and the hind ones, half the space between them), the belly's height,
// the neck (where it starts, how far it reaches down for grass, how far it turns) and how deep they sink when they lie.
const builds={
  lehm:{fore:-.20,hind:.92,x:.17,belly:.62,neck:[-.36,1.12,1.62,1.62],sink:.55,stride:1.25,lift:.13},
  lammas:{fore:-.22,hind:.42,x:.13,belly:.36,neck:[-.36,.86,2.05,1.32],sink:.30,stride:.72,lift:.08}
}
const base=(kind,tag)=>{const root=new T.Group(),g=new T.Group();g.rotation.y=Math.PI;root.add(g);beast(g,kind,tag);return bakedGeometry([root])}
// B2206: the two sleeps of a cow on her feet, with the joints of the figure that takes her place when one stands by her.
const asleep={doze:.3,sleep:.8}
function bent(kind,pose){
  if(asleep[pose])return cowPose({depth:asleep[pose]})
  const geo=base(kind,0xffd23f),b=builds[kind],a=geo.attributes.position.array,at=pose.startsWith('walk')?+pose.slice(4)/steps:-1
  const [n0,ny,reach,turn]=b.neck
  for(let i=0;i<a.length;i+=3){
    let x=a[i],y=a[i+1],z=a[i+2]
    const leg=y<b.belly&&Math.abs(x)<b.x*2.1&&(Math.abs(z-b.fore)<.24?0:Math.abs(z-b.hind)<.24?1:-1)
    if(at>=0&&leg>=0&&leg!==false){
      // Shares of the walk as in horse-gait.js: a leg on the ground goes back evenly, then swings forward lifted.
      const side=x>0,ph=(at-(leg?side?.5:0:side?.75:.25)+1)%1,duty=.62,go=b.stride*duty,k=1-Math.max(0,y)/b.belly
      const f=ph<duty?go*(.5-ph/duty):go*(-.5+(ph-duty)/(1-duty)),h=ph<duty?0:b.lift*Math.sin(Math.PI*(ph-duty)/(1-duty))
      z-=f*k;y+=h*k
    }
    if(pose==='graze'&&z<n0&&y>b.belly){
      // The neck longer and turned down about where it leaves the shoulders, the turn growing along it.
      const l=n0-z,u=Math.min(1,l/.24),r=turn*u,d=l*(1+(reach-1)*u),h=y-ny,s=Math.sin(r),c=Math.cos(r)
      z=n0-(d*c+h*s);y=Math.max(.02,ny-d*s+h*c)
    }
    if(pose==='lie'){
      // The body down on the grass, the legs folded flat under and beside it.
      if(leg>=0&&leg!==false){const k=1-Math.max(0,y)/b.belly;z+=(leg?-.42:.34)*k;x*=1+.75*k;y=.03+Math.max(0,b.belly-b.sink-.03)*(1-k)+.05*(1-k)}
      else y-=b.sink
      y=Math.max(.015,y)
    }
    a[i]=x;a[i+1]=y;a[i+2]=z
  }
  geo.computeVertexNormals();return geo
}
function horsePose(pose){
  if(pose==='stand')return posed(0,0,{t:1})
  if(pose==='graze')return posed(0,0,{graze:1})
  if(pose==='lie')return posed(0,0,{lie:1})
  if(pose.startsWith('run'))return posed(6.4,+pose.slice(3)/runs)
  return posed(1.2,+pose.slice(4)/steps)
}
// ---- One instanced mesh for each kind and pose, made when it is first wanted.
const white=new T.Color(0xffffff),shades=tints.map(c=>new T.Color(c)),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),where=new T.Vector3(),size=new T.Vector3()
export function pools(max=220,farMax=700){
  const group=new T.Group();group.name='Karjad'
  const all=crowds(group)
  const made=new Map()
  function pool(kind,pose){
    const key=kind+':'+pose;let mesh=made.get(key)
    if(mesh)return mesh
    const far=pose==='far',geo=far?farShape({lehm:'farcow',lammas:'farsheep',hobune:'farhorse'}[kind]):kind==='hobune'?horsePose(pose):bent(kind,pose),most=far?farMax:max
    mesh=new T.InstancedMesh(geo,painted,most)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,white);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=!far;mesh.receiveShadow=true;mesh.name='Kari '+key
    all.add(mesh);made.set(key,mesh);return mesh
  }
  return {group,made,
    // All shapes ahead of time, one at a time (a few ms each): next() until it returns false.
    next(){for(const kind of ['lehm','lammas','hobune'])for(const pose of [...poses,...(kind==='lehm'?Object.keys(asleep):[]),...(kind==='hobune'?Array.from({length:runs},(_,i)=>'run'+i):[]),'far'])if(!made.has(kind+':'+pose)){pool(kind,pose);return true}return false},
    clear(){all.clear();for(const mesh of made.values()){mesh.count=0;mesh.visible=false}},
    add(kind,pose,x,y,z,a,scale,tint){
      const mesh=pool(kind,pose),i=mesh.count
      if(i>=mesh.instanceMatrix.count)return
      mesh.setMatrixAt(i,m.compose(where.set(x,y,z),q.setFromAxisAngle(up,a),size.setScalar(scale)))
      mesh.setColorAt(i,kind==='hobune'?shades[tint%shades.length]:white);mesh.count=i+1;all.use(mesh)
    },
    done(){for(const mesh of made.values())if(mesh.count)sendUsed(mesh.count,mesh.instanceMatrix,mesh.instanceColor)}}
}
const names={walk:Array.from({length:steps},(_,i)=>'walk'+i),run:Array.from({length:runs},(_,i)=>'run'+i)}
const horseRun=stride(6.4),horseWalk=stride(1.2)
// The step of the walk after way metres at speed v.
export function step(kind,way,v){
  const run=kind==='hobune'&&v>3,long=kind==='hobune'?run?horseRun:horseWalk:builds[kind].stride*(v>1.5?1.9:1),list=run?names.run:names.walk,u=way/long
  return list[Math.floor((u-Math.floor(u))*list.length)]
}
export const sizeOf=(h,i)=>.93+.14*hash(h.i^i*31,h.j,30)
export const tintOf=(h,i)=>Math.floor(hash(h.i^i*31,h.j,31)*tints.length)
