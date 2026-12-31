// B1215: cascaded shadow maps (shadow-rules.js). The sun (view.js) keeps its own map round the player as the near
// cascade; behind it one or two black directional lights of the same way carry further maps ahead of the camera, out
// to the fog. Every lit material takes the sun's shadow from all of them (csmShadow, patched into three.js's chunks
// here), while the black lights add no light and are passed over in the shader. Their maps are drawn less often and
// only with the big casters: single meshes of a few metres and more (houses, buses) and what is marked
// userData.farShadow (the trees, grove.js). ao.js, wet.js, cloudshade.js and unseen.js keep using the sun's own map.
// B1805: every quality tier has the farthest map; from tier 2 it is drawn about once a second instead of 15 times
// (shadow-rules.js cheap), so a house's shadow stands on the road 150 m ahead there too.
// B1705: the sun's own map, drawn every frame, no longer walks the whole scene either: nearcast.js lists its casters.
import {T} from './art.js'
import {rests,keptFor,lead,renew,kitsCast,near,cascadesFor,finer,plan,texel,axes,snap,centre,depth,biases,due,stirs,noted,caster,gather,off,patchPars,patchVertexPars,patchVertex,patchLights,fullScene,waitsTurn} from './shadow-rules.js'
import {level,roomy} from './quality.js'
import {isWebGPU} from './renderer-rules.js'
import {nearCasters,radiusOf,shown} from './nearcast.js'
import {casting} from './tiny.js'
import {keptDepth,slimColor} from './kept-depth.js'
import {G,p,w,town,onFrame,testApi,camera as eye} from './game.js'
import {open as shadeOf,close as shadeAll} from './shade-seen.js'
import {whole as wholeScene} from './draw-list.js'
import {known} from './light-list.js'
import {casting as casts,inRuns} from './gathered.js'
import {away} from './put-away.js'
import {Row} from './rows.js'
import {keep as kept,step,ahead,castChoice,castDue} from './keep-rules.js'

T.forWebGL(({ShaderChunk:C})=>{
  C.shadowmap_pars_fragment=patchPars(C.shadowmap_pars_fragment)
  C.shadowmap_pars_vertex=patchVertexPars(C.shadowmap_pars_vertex);C.shadowmap_vertex=patchVertex(C.shadowmap_vertex)
  C.lights_fragment_begin=patchLights(C.lights_fragment_begin)
})

const outside=new T.Matrix4().set(...off),look=new T.Vector3(),way=new T.Vector3(),offset=new T.Vector3()
const parts=[],stats={near:{calls:0,triangles:0},cascades:[],rest:true}
let frame=0,built=[near],nearOf=null
onFrame(600,()=>{kept.frame=++frame})

// B1705: the near map drawn from a list of its casters (nearcast.js); with this on, the whole scene as before.
let whole=(()=>{try{return fullScene(localStorage.getItem('nearShadow'),location.search)}catch{return false}})()
let found=[],placed=-1 // collect()'s; the frame the further maps were last placed in
let seeking=null,sought=0 // B1982: the next `found`, being made in parts, and how many things the last look went through
const PARTS=8
// Makes the cascades the tier the game starts on asks for, behind the sun, and takes over the drawing of the shadow
// maps of the scene. Returns the cascades' lights.
export function cascades(scene,sun,renderer){
  const gpu=isWebGPU(renderer)
  built=cascadesFor(level());if(roomy()){built=built.map(finer);sun.shadow.mapSize.set(built[0].size,built[0].size);sun.shadow.radius=built[0].radius}
  sun.shadow.camera.userData.cascade=0
  if(!gpu)slimColor(sun.shadow) // B1982
  for(let i=1;i<built.length;i++){
    const s=built[i],light=known(new T.DirectionalLight(0x000000,0))
    light.name='Varjukaskaad '+i
    light.castShadow=true;light.shadow.autoUpdate=false;light.shadow.needsUpdate=false
    light.shadow.mapSize.set(s.size,s.size);light.shadow.radius=s.radius
    Object.assign(light.shadow.camera,{left:-s.reach,right:s.reach,top:s.reach,bottom:-s.reach})
    light.shadow.camera.userData.cascade=i
    if(!gpu){slimColor(light.shadow);scene.add(light)} // B1674: WebGPU reads the further maps without a light in the scene
    parts.push({light,spec:s,last:null,on:false,list:[],where:new Map()})
    stats.cascades.push({calls:0,triangles:0,draws:0})
  }
  // B1674: what differs between the two: how a map is drawn from a list, and how the kept picture is laid under it.
  const own=gpu?renderer.sunShadows([{light:sun,spec:built[0]},...parts]):null
  const sm=renderer.shadowMap,render=sm.render,info=renderer.info.render
  const draw=own?own.draw:(lights,root,camera)=>render.call(sm,lights,root,camera)
  // The far maps are drawn from this stand-in for the scene, holding only their casters.
  const only={visible:true,layers:new T.Layers(),children:[],traverse:f=>scene.traverse(f)}
  const mobile={...only,layers:new T.Layers(),children:[]} // B1982: and what moves, for the near map
  const casters=nearOf=nearCasters(scene)
  stats.near.casters=casters.stats
  let foundAt=-1
  const seeing=new T.Frustum(),seenBy=new T.Matrix4(),along=new T.Vector3()
  const nearList=[],others=[],dueList=[],lit=[],moving=[],cast=new Row(),layer=own?own.layer:keptDepth(renderer)
  if(own){
    // The maps are drawn once a frame, before the first picture of the scene in it.
    const all=[sun,...parts.map(p=>p.light)];let at=-1
    scene.onBeforeRender=(r,s,camera)=>{
      if(renderer.info.frame===at||!sm.enabled||!sun.castShadow)return
      at=renderer.info.frame;maps(all,camera);own.tell()
    }
  }else sm.render=function(lights,root,camera){
    wholeScene() // B1982: three.js has found what is in the picture
    if(!this.autoUpdate&&!this.needsUpdate)return // B1982: the rest of a picture (slices.js)
    if(root!==scene||!lights.length)return draw(lights,root,camera)
    maps(lights,camera)
  }
  // B1982: the movers whose shadow nobody can see are left out where the map is drawn for the game's own picture, and anew for each.
  function seenOf(camera){
    if(camera!==eye||w?.game||p.room!=='city'||G.indoor||G.quality>=3)return
    seeing.setFromProjectionMatrix(seenBy.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
    shadeOf(seeing.planes,camera.position,along.subVectors(sun.target.position,sun.position).normalize(),sun.shadow.camera.far-sun.shadow.camera.near)
  }
  function maps(lights,camera){
    const root=scene
    nearList.length=dueList.length=0
    for(const l of lights)if(!l.shadow.camera.userData.cascade)nearList.push(l)
    const keep=!whole&&!w?.game?keptFor(G.quality):null
    if(parts.length){
      snapSun(sun)
      if(keep)anchor(sun,keep,layer.ready(sun.shadow.map))
      else held.last=null
      if(placed!==frame){placed=frame;place(sun,camera,dueList,!!keep&&held.renew)}
    }
    let a=info.calls,t=info.triangles
    // The sun's own map from its casters; any other light that casts (none now) by the whole scene.
    const idle=!sm.enabled||!gpu&&!sm.autoUpdate&&!sm.needsUpdate||!sun.shadow.autoUpdate&&!sun.shadow.needsUpdate
    if(whole||idle||!nearList.includes(sun))draw(nearList,root,camera)
    else{
      others.length=0
      for(const l of nearList)if(l!==sun)others.push(l)
      if(keep&&parts.length)casting(G.quality,()=>{
        // B1837: what stands still is drawn now and then and kept (shadow-rules.js keptBy), what moves every frame over it.
        // B1982: on the lowest tiers those are drawn every other frame; the map stands as it was in between.
        if(!held.renew&&stats.rest&&rests(G.quality,frame))return
        seenOf(camera)
        const stand=casters.list(sun,frame,moving,held.renew,step),list=stand.children;shadeAll()
        if(held.renew){
          if(!kitsCast(G.quality)){let n=0;for(const o of list)if(!o.userData.facadeKit)list[n++]=o;list.length=n}
          inRuns(list);draw([sun],stand,camera)
        }
        // B1982: only what casts of them. On a stage of their own: the still ones' list is kept to be written over (nearcast.js).
        cast.at=mobile.children;cast.begin();for(let i=0;i<moving.length;i++)casts(moving[i],cast)
        const movers=cast.cut()
        inRuns(movers)
        layer.under(sun.shadow.map,held.renew,()=>draw([sun],mobile,camera))
      })
      else draw([sun],casters.list(sun,frame),camera)
      if(others.length)draw(others,root,camera)
    }
    stats.near.calls=info.calls-a;stats.near.triangles=info.triangles-t
    // B1982: it took a millisecond and more in one picture of twenty: now a part in each of the pictures before.
    if(foundAt>=0&&!whole&&using?.some(s=>s&&s!==built[0]&&!s.still)){
      if(!seeking&&frame-foundAt>=gather-PARTS)seeking=collect(scene)
      if(seeking?.on(Math.ceil(sought/(PARTS-1)))){found=seeking.out;sought=seeking.n;foundAt=frame;seeking=null}
    }
    if(dueList.length){
      // The cheap map's come with the near map's (nearcast.js); only the full ones, or the fallback, walk the scene.
      if(foundAt<0||frame-foundAt>=(whole?gather:gather*3)){if(whole||dueList.some(p=>!p.spec.still)){const s=collect(scene);s.on(Infinity);found=s.out;sought=s.n;foundAt=frame;seeking=null}}
      for(const part of dueList){
        if(!part.last)continue // redraw() came while an earlier map was drawn: this one's turn is the next frame
        const list=only.children=part.list;list.length=0
        if(part.spec.calm)noted(part.where,part.spec,part.last.at,found)
        // B1982: under WebGPU what stands is chosen once for some drawings of the map (keep-rules.js castDue) and played from recordings.
        const c=gpu&&!whole&&kept.on&&!part.spec.still&&!w?.game&&renderer.bundles?.on?part.choice??=castChoice():null
        if(c){
          c.anew=castDue(c,part.last.at,found)||!renderer.bundles.castSteady(c)
          if(c.anew){
            c.at=part.last.at;c.way=ahead(step);c.from=found;c.least=part.spec.least;c.moving.length=c.loose.length=0;c.set.clear()
            for(const f of found)if(f.radius>=part.spec.least){if(f.moves)c.moving.push(f.o);else if(shown(f.o,scene)){c.set.add(f.o);list.push(f.o)}}
          }else for(const o of c.loose)if(shown(o,scene))list.push(o)
          for(const o of c.moving)if(shown(o,scene))list.push(o)
          kept.cast=c
        }else for(const f of part.spec.still&&!whole?casters.far:found)if(f.radius>=part.spec.least&&shown(f.o,scene))list.push(f.o)
        stats.walked=(stats.walked||0)+list.length
        // What casts only far off (trees with none near) casts here.
        for(const o of list)if(!o.castShadow){o.castShadow=true;lit.push(o)}
        inRuns(list);a=info.calls;t=info.triangles
        try{draw([part.light],only,camera)}
        finally{kept.cast=null;for(const o of lit)o.castShadow=false;lit.length=0}
        const s=stats.cascades[parts.indexOf(part)];s.calls=info.calls-a;s.triangles=info.triangles-t;s.draws++
        list.length=0
      }
      dueList.length=0
    }
    // three.js puts each map's matrix in the shader after this: a cascade that is off maps everything outside it.
    for(const part of parts)if(!part.on)part.light.shadow.matrix.copy(outside)
  }
  return parts.map(p=>p.light)
}
// The sun's map snapped to its texels, so its edges do not crawl as the player walks.
function snapSun(sun){
  const t=sun.target.position,step=texel(near)
  offset.subVectors(sun.position,t);way.copy(offset).normalize()
  const s=snap(t,way,step)
  if(s.x===t.x&&s.y===t.y&&s.z===t.z)return
  t.set(s.x,s.y,s.z);sun.position.copy(t).add(offset)
  sun.updateMatrixWorld();sun.target.updateMatrixWorld()
}
// B1837: on the tiers that keep the still things' map the sun stays where that was drawn until it is drawn again.
// held.renew: whether it is now. have: whether the kept map is there. mark: the city its list knew (nearcast.js made).
const held={last:null,renew:false,tier:-1,mark:0,far:0,lead:0,at:new T.Vector3(),from:new T.Vector3()}
function anchor(sun,keep,have){
  const at=sun.target.position
  way.subVectors(sun.position,at).normalize()
  const far=sun.shadow.camera.far
  if(!have||held.tier!==G.quality||held.mark!==nearOf?.made||held.far!==far)held.last=null
  const now={at,way}
  held.renew=renew(keep,frame,held.last,now,held.lead)
  if(held.renew){
    const on=lead(keep,step);held.lead=on?.long||0
    if(on){
      const s=snap({x:at.x+on.x,y:at.y,z:at.z+on.z},way,texel(near));offset.subVectors(sun.position,at)
      at.set(s.x,s.y,s.z);sun.position.copy(at).add(offset);sun.updateMatrixWorld();sun.target.updateMatrixWorld()
    }
    held.at.copy(at);held.from.copy(sun.position);held.tier=G.quality;held.mark=nearOf?.made;held.far=far
    held.last={at:{x:at.x,y:at.y,z:at.z},way:{x:way.x,y:way.y,z:way.z},frame}
    return
  }
  at.copy(held.at);sun.position.copy(held.from)
  sun.updateMatrixWorld();sun.target.updateMatrixWorld()
}
// B1769: the sun's farthest map in use, as it was last drawn: its light, or null (ao.js looks for sunlit places in it).
export const farthest=()=>{const p=parts.at(-1);return p?.on&&p.light.shadow.map?p.light:null}
// B1837: a shadow left out while its program was being built (patient.js): the maps that are kept are drawn anew.
export function redraw(){placed=-1;held.last=null;for(const p of parts)p.last=null}
// Each cascade in use set ahead of this camera along the sun's way; those whose turn it is go on the list to draw.
let using=null,usedTier=null,marked=0
// busy: the near map's still part is drawn anew in this picture.
function place(sun,camera,list,busy=false){
  if(usedTier!==G.quality){usedTier=G.quality;using=plan(built,usedTier).slice(1)}
  // B1805: a tile built or gone: the cheap map, drawn rarely, takes its houses at once.
  let mark=0
  if(town?.tiles)for(const t of town.tiles.values())mark+=t.built||0
  if(mark!==marked){marked=mark;nearOf?.want(mark)}
  way.subVectors(sun.position,sun.target.position).normalize()
  camera.getWorldDirection(look)
  for(const [i,part] of parts.entries()){
    const spec=using[i],light=part.light,shadow=light.shadow
    // Off in the rooms and minigames, and on a tier that does not want it.
    if(!spec||w?.game){if(part.on){part.on=false;part.last=null}continue}
    if(part.spec!==spec){part.spec=spec;part.last=null;shadow.radius=spec.radius}
    const at=snap(centre(camera.position,look,spec.ahead,sun.target.position.y),way,texel(spec))
    const now={at,way:{x:way.x,y:way.y,z:way.z},mark:spec.still&&!whole&&nearOf?nearOf.made:mark,stirred:!spec.calm||stirs(part.where,spec,at,found)}
    if(!(part.owed&&part.on&&part.last)&&!due(spec,frame,part.on?part.last:null,now))continue
    // B1982: one of the maps in a picture: two of them, or one and the near map's still part, made it 3 to 6 ms longer. It waits a picture or two.
    if(waitsTurn(part,busy||list.length>0))continue
    part.owed=0;part.on=true;part.last={...now,frame}
    const box=depth(spec.reach,way.y),cam=shadow.camera,b=biases(spec,box)
    if(cam.near!==box.near||cam.far!==box.far){cam.near=box.near;cam.far=box.far;cam.updateProjectionMatrix()}
    shadow.normalBias=b.normalBias;shadow.bias=b.bias;shadow.intensity=sun.shadow.intensity
    light.target.position.set(at.x,at.y,at.z)
    light.position.set(at.x+way.x*box.distance,at.y+way.y*box.distance,at.z+way.z*box.distance)
    light.updateMatrixWorld();light.target.updateMatrixWorld()
    shadow.needsUpdate=true
    list.push(part)
  }
}
// The meshes that may cast into a far map, with their radius in metres, from what is shown.
// on(most): goes through so many things more; true: all of it has been looked at.
function collect(scene){
  const out=[],stack=[scene],moving=[false],least=Math.min(...parts.map(p=>p.spec.least)),self={out,n:0,on(most){
    const until=self.n+most
    while(stack.length&&self.n<until){
      const o=stack.pop();let moves=moving.pop();self.n++
      if(!o.visible)continue
      moves||=o.matrixAutoUpdate&&o!==scene
      if(o.isMesh&&(o.castShadow||o.userData.farShadow)){
        const flag=o.userData.farShadow,instanced=!!o.isInstancedMesh
        let radius=0
        if(!instanced&&flag==null)radius=radiusOf(o)
        if(caster({flag,instanced,radius},least)){out.push({o,radius:flag===true?Infinity:radius,moves});continue}
      }
      const kids=away.get(o)||o.children // B1982: a tile left out of the picture still casts into it
      for(let i=kids.length;i--;){stack.push(kids[i]);moving.push(moves)}
    }
    return !stack.length
  }}
  return self
}
testApi({csm:{stats,get whole(){return whole},set whole(v){whole=!!v;nearOf?.forget()},get near(){return nearOf},get parts(){return parts.map(p=>({name:p.light.name,on:p.on,spec:p.spec,at:p.last?.at,size:p.light.shadow.mapSize.x}))},axes}})
