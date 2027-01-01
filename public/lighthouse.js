// B2378: going up the lighthouses of Hiiumaa on foot (lighthouse-rules.js). Their walls below stop one as any wall; up the stair and out on the gallery the tower itself keeps one
// inside its rails, and tells the camera how far it may stand back.
import {G,w,p,town,onFrame,testApi,seldom} from './game.js'
import {toast} from './hud.js'
import {terrain} from './streets.js'
import * as R from './lighthouse-rules.js'

let at=null,seen=null
const spot=[0,0],eye={arm:(q,vx,vz)=>{if(!at)return Infinity;const [u,v]=R.local(at,q.x,q.z),c=Math.cos(at.a),s=Math.sin(at.a);return R.arm(at,u,v,q.y-base,vx*c-vz*s,vx*s+vz*c)}}
let base=0
// What one sees from up there.
const views={
  kopu:'Kõpu tuletorn on põlenud aastast 1531. Ümberringi on metsaga kaetud poolsaar ja selle taga igas suunas meri.',
  ristna:'Ristna tuletorn, 1874. Lääne pool on ainult avameri, all kivine nina ja surfarite rand.',
  tahkuna:'Tahkuna tuletorn, 1875. Valge malmtorn. Põhja pool lõpeb Hiiumaa ja algab Läänemeri.'
}
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.ride&&!G.passenger
function leave(){if(G.tower===eye)G.tower=null;at=null}
onFrame(221,()=>{
  if(!free()){if(at)leave();return seldom}
  const near=R.towers.find(q=>Math.abs(q.x-p.x)<q.way+6&&Math.abs(q.z-p.z)<q.way+6)
  if(!near){if(at)leave();return seldom}
  const t=town.current(near.x,near.z);if(!t?.grid)return
  base=t.beaconFloors?.of===t.grid&&t.beaconFloors[near.id]!==undefined?t.beaconFloors[near.id]:R.floorOf(near,(x,z)=>terrain(t,x,z))
  const [u,v]=R.local(near,p.x,p.z),y=p.y-.09-base,now=R.where(near,u,v,y)
  if(!at){if(now==='out'||now==='stair'&&y>1.2)return;at=near;G.tower=eye}
  const k=R.keep(at,u,v,y,spot);if(!k||now==='out'&&y<1)return leave()
  if(Math.abs(k[0]-u)>1e-6||Math.abs(k[1]-v)>1e-6){const q=R.at(at,k[0],k[1]);p.x=q.x;p.z=q.z}
  if(now==='gallery'&&seen!==at.id){seen=at.id;toast(views[at.id])}
})
testApi({lighthouse:{rules:R,get at(){return at?.id||null},get base(){return base}}})
