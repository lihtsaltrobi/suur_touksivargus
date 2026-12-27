// B1705: what can cast into the sun's near shadow map (shadow-rules.js nearList). three.js used to find it by walking
// the whole scene each frame, testing every shown object, for some fifty draws; that walk was most of the shadow pass.
// Now csm.js hands three.js a stand-in for the scene that holds only these, and three.js walks each one as before (its
// children too, its own test against the map's box, its layers and castShadow), so the picture is the same:
// - what stands still (its matrix and all its parents' frozen, freeze.js) and may reach into a box `margin` m larger
//   than the map's, gathered every so many frames, and at once when the map has moved or turned too far for that box;
//   what is never culled always; instances (whose ball changes with them) out of that box are watched each frame and
//   listed once their ball changes into it;
// - what moves (a group whose own matrix is composed each frame) where it is in this frame, looked at as a ball round
//   its origin. The groups that hold such things are looked into every frame, so a walker or a car added to them
//   is there at once. An actor unseen.js has put away for the frame (its limbs taken off) draws nothing and is left out.
// Each entry is checked as still shown each frame (a hidden parent hides it, as in three.js's walk).
// B1805: the same walk lists what stands still and may cast into the far map (far: {o, radius}, shown or not), so the
// cheap far map of the lower tiers needs no walk of its own (2.4 ms at each drawing).
import {T} from './art.js'
import {spots,spotOf,SEEN,KIDS} from './freeze.js'
import {away} from './put-away.js'
import {nearList as rule,regather,ball,split,caster,cheapLeast} from './shadow-rules.js'

const draws=o=>o.isMesh||o.isLine||o.isPoints
const crowd=o=>!!(o.isInstancedMesh||o.isBatchedMesh)
// Drawn as three.js decides each frame: instances (their ball changes with them) and what is never culled.
const own=o=>crowd(o)||draws(o)&&!o.frustumCulled
const at=new T.Vector3(),centre=new T.Vector3(),ballOf=new T.Sphere()
// Still in the scene and shown.
export function shown(o,scene){
  for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
  return false
}
// The ball three.js culls a thing by, in its own space (Frustum.intersectsObject): its own when it has one (a walker's
// skinned mesh, a tile's merged geometry, instances), else its geometry's.
function local(o){
  if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere?.();return o.boundingSphere}
  const g=o.geometry
  if(!g)return null
  if(!g.boundingSphere)g.computeBoundingSphere()
  return g.boundingSphere
}
// The larger box's six planes (normal, constant; one nearCasters() at a time), and whether a thing's ball may reach into it (as
// Sphere.applyMatrix4 and Frustum.intersectsSphere, without their objects: this runs for every still thing).
const box=new Float64Array(24)
function grow(frustum,margin){
  for(let i=0;i<6;i++){const p=frustum.planes[i];box[i*4]=p.normal.x;box[i*4+1]=p.normal.y;box[i*4+2]=p.normal.z;box[i*4+3]=p.constant+margin}
}
function hits(o){
  const s=local(o)
  if(!s)return false
  const r0=s.radius
  if(!(r0>=0))return false
  const m=o.matrixWorld.elements,{x,y,z}=s.center
  const wx=m[0]*x+m[4]*y+m[8]*z+m[12],wy=m[1]*x+m[5]*y+m[9]*z+m[13],wz=m[2]*x+m[6]*y+m[10]*z+m[14]
  const r=r0*Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]))
  for(let i=0;i<24;i+=4)if(box[i]*wx+box[i+1]*wy+box[i+2]*wz+box[i+3]<-r)return false
  return true
}

// A thing's radius in metres as the far maps judge it: its geometry's ball, scaled.
export function radiusOf(o){
  const g=o.geometry
  if(!g.boundingSphere)g.computeBoundingSphere()
  return (g.boundingSphere?.radius||0)*o.matrixWorld.getMaxScaleOnAxis()
}

export function nearCasters(scene){
  const far=[],still=[],watched=[],holders=[],seen=new WeakMap(),measured=new WeakMap(),shape=new WeakMap(),holding=new Map()
  const stand={visible:true,layers:new T.Layers(),children:[],traverse:f=>scene.traverse(f)}
  // watched/still/shown: instances watched, still things listed, of them shown; holders, movers (looked at this frame),
  // always (handed over without a ball); listed: what three.js walks; gathers, gathered (things looked at), gatherMs.
  const stats={watched:0,still:0,shown:0,always:0,holders:0,movers:0,listed:0,gathers:0,gathered:0,gatherMs:0}
  let last=null
  // The farthest any part of a moving thing has been from its origin, in metres: Infinity when that cannot be known,
  // below 0 when nothing in it has been seen to draw yet (an actor unseen.js has put away, a group being filled).
  // A thing that draws itself is measured again when its geometry is swapped.
  function farthest(o){
    const e=o.matrixWorld.elements,x=e[12],y=e[13],z=e[14]
    let far=seen.get(o)??-1
    const walk=q=>{
      if(far===Infinity)return
      if(own(q)){far=Infinity;return}
      if(draws(q)){
        const s=local(q)
        if(s&&s.radius>=0){
          centre.copy(s.center).applyMatrix4(q.matrixWorld)
          const d=Math.hypot(centre.x-x,centre.y-y,centre.z-z)+s.radius*q.matrixWorld.getMaxScaleOnAxis()
          if(d>far)far=d
        }else if(s&&!(s.radius<0))far=Infinity // NaN: a broken ball, which three.js never culls away either
      }
      const list=q.children
      for(let i=0;i<list.length;i++)walk(list[i])
    }
    walk(o)
    if(draws(o))shape.set(o,o.geometry)
    seen.set(o,far);measured.set(o,stats.gathers)
    return far
  }
  // The moving things a group holds: of a still one those that move, of a moving one all.
  function hold(o,all){
    let h=holding.get(o)
    if(!h){h={o,all,n:0,end:null,kids:[],seats:[],reach:[]};holding.set(o,h);holders.push(h)}
    fill(h)
  }
  function fill(h){
    const list=h.o.children
    h.kids.length=h.seats.length=h.reach.length=0;h.n=list.length;h.end=list[list.length-1]
    for(const c of list){
      if(!h.all&&!c.matrixAutoUpdate)continue
      const known=seen.get(c)
      const far=known>=0&&stats.gathers-measured.get(c)<rule.again?known:farthest(c)
      if(split(rule,far,draws(c)))hold(c,true)
      else{
        // B1982: its place in the matrix walk's table (freeze.js spots); not of one that draws itself, whose shape may be swapped.
        h.kids.push(c);h.seats.push(h.all||draws(c)?-1:spotOf(c));h.reach.push(far)
      }
    }
  }
  // Instances that stand still but out of the larger box: their ball as it was, so a change to them (more instances,
  // others moved, its ball made anew) is seen.
  function watch(o){
    const s=o.boundingSphere
    watched.push({o,s,x:s?.center.x,y:s?.center.y,z:s?.center.z,r:s?.radius})
  }
  const changed=w=>{const s=w.o.boundingSphere;return s!==w.s||!s||s.radius!==w.r||s.center.x!==w.x||s.center.y!==w.y||s.center.z!==w.z}
  // Every still thing that may reach into the larger box, and the groups that hold moving things.
  function gather(frustum){
    const t=performance.now()
    still.length=holders.length=watched.length=far.length=0;holding.clear()
    grow(frustum,rule.margin)
    let n=0
    const walk=o=>{
      let held=false
      const list=away.get(o)||o.children // B1837: a tile unseen.js left out of this picture
      n+=list.length
      for(let i=0;i<list.length;i++){
        const c=list[i]
        if(c.matrixAutoUpdate){held=true;continue}
        if(c.isMesh){
          const flag=c.userData.farShadow,instanced=!!c.isInstancedMesh
          if(flag===true)far.push({o:c,radius:Infinity})
          else if(c.castShadow&&flag!==false&&!instanced){const radius=radiusOf(c);if(caster({flag,instanced,radius},cheapLeast))far.push({o:c,radius})}
        }
        if(c.isMesh||c.isLine||c.isPoints){
          if(!c.frustumCulled){still.push(c);continue}
          if(crowd(c)){if(hits(c))still.push(c);else watch(c);continue}
          if(hits(c)){still.push(c);continue}
        }
        if(c.children.length||away.has(c))walk(c)
      }
      if(held)hold(o,false)
    }
    walk(scene)
    stats.gathers++;stats.gatherMs=performance.now()-t;stats.gathered=n
  }
  // The stand-in for the scene, holding what may cast into the map in this frame. light: the sun, its shadow's
  // matrices made for this frame; frame: the frame's number. B1837: `moving`, an array, takes what moves apart from the
  // rest (the stand-in then holds what stands still, or nothing when `still` is off), for the kept map of csm.js.
  // B1982: the lists are written over and cut to their length last: emptied first, their memory was thrown away and got anew each picture.
  function list(light,frame,moving=null,standing=true){
    const shadow=light.shadow,cam=shadow.camera
    shadow.updateMatrices(light)
    const frustum=shadow.getFrustum()
    at.setFromMatrixPosition(light.target.matrixWorld)
    const e=light.matrixWorld.elements,dx=e[12]-at.x,dy=e[13]-at.y,dz=e[14]-at.z,distance=Math.hypot(dx,dy,dz)||1
    const now={at:{x:at.x,y:at.y,z:at.z},way:{x:dx/distance,y:dy/distance,z:dz/distance},distance,
      reach:Math.max(cam.right,-cam.left,cam.top,-cam.bottom),near:cam.near,far:cam.far}
    if(regather(rule,frame,last,now)){gather(frustum);last={...now,frame}}
    const out=stand.children;let n=0
    // B1982: only for a map that takes what stands still: a change is as good to see then.
    if(standing)for(let i=0;i<watched.length;i++){
      const w=watched[i]
      if(!changed(w))continue
      // Changed: in the larger box it is listed from now on, else watched as it is now.
      if(hits(w.o)){still.push(w.o);watched[i]=watched[watched.length-1];watched.pop();i--}
      else{const s=w.o.boundingSphere;w.s=s;w.x=s?.center.x;w.y=s?.center.y;w.z=s?.center.z;w.r=s?.radius}
    }
    if(standing)for(let i=0;i<still.length;i++){const o=still[i];if(shown(o,scene)&&(o.spot===undefined||spots.gone[o.spot]!==-spots.turn))out[n++]=o}
    stats.shown=n
    const to=moving||out;let m=moving?0:n
    let movers=0,always=0
    for(const h of holders){
      if(!shown(h.o,scene))continue
      // three.js adds at the end: a group whose length or last child changed, or that lost one of its moving things,
      // is looked into again.
      const list=h.o.children
      const own=spotOf(h.o);let fresh=!h.o.crowds&&list.length===h.n&&list[list.length-1]===h.end
      // (Whether each still hangs here is in the table, but for those the walk has not written.)
      if(fresh)for(let i=0;i<h.kids.length;i++){const s=h.seats[i];if(s>=0&&spots.at[s]===spots.now?spots.home[s]!==own:h.kids[i].parent!==h.o){fresh=false;break}}
      if(!fresh)fill(h)
      for(let i=0;i<h.kids.length;i++){
        const s=h.seats[i]
        if(s>=0&&spots.on&&spots.at[s]===spots.now){
          if((spots.is[s]&(SEEN|KIDS))!==(SEEN|KIDS))continue
          const r=h.reach[i]
          if(r>=0&&r!==Infinity){
            ballOf.center.set(spots.x[s],spots.y[s],spots.z[s]);ballOf.radius=ball(rule,r)
            if(!frustum.intersectsSphere(ballOf)){movers++;continue}
          }
        }
        const k=h.kids[i]
        if(!k.visible)continue
        // A group with nothing in it draws nothing (an actor unseen.js has put away for this frame).
        const self=draws(k)
        if(!self&&!k.children.length)continue
        movers++
        const known=seen.get(k)
        const reach=known===undefined||known<0||self&&shape.get(k)!==k.geometry?farthest(k):known,r=ball(rule,reach)
        h.reach[i]=reach
        if(r!==Infinity){
          ballOf.center.setFromMatrixPosition(k.matrixWorld);ballOf.radius=r
          if(!frustum.intersectsSphere(ballOf))continue
        }else always++
        to[m++]=k
      }
    }
    if(to.length!==m)to.length=m
    if(moving&&out.length!==n)out.length=n
    stats.watched=watched.length;stats.still=still.length;stats.holders=holders.length;stats.movers=movers;stats.always=always;stats.listed=out.length
    return stand
  }
  // stand: the stand-in (the probes compare what three.js draws from it with the whole scene); forget(): gather anew.
  return {list,stats,stand,far,forget(){last=null}}
}
