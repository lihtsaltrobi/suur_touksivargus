// B1686: when programs made ahead (precompile.js) are ready. Pure, so node tests can ask.
// A program is done when the driver has built it (isReady(), KHR_parallel_shader_compile; true at once without the
// extension) or when it has been released meanwhile (three.js clears .program on destroy). Past until, waiting stops.
export const built=q=>!q?.program||q.isReady()
export const settled=(programs,now,until)=>now>=until||programs.every(built)
// Whether any of the waits (functions returning true once ready) is still waiting; asks each until one says no.
export const pending=waits=>!waits.every(ready=>ready())
// B1686: the skylight tiers (skylight-rules.js tierOf) the game can switch to while playing, other than the one in
// use: these are made ahead. The graphics tiers change no other program (bloom, AO and TAA draw into a target three.js
// treats as the screen, csm.js keeps its cascades' lights and turns them off instead).
export const tiers=['ibl','hemi']
export const others=tier=>tiers.filter(t=>t!==tier)
// B1837: what of a mesh, besides its material, decides the program it is drawn with (three.js getParameters).
export const kindOf=o=>[o.isInstancedMesh,o.instanceColor,o.isSkinnedMesh,o.receiveShadow,o.geometry?.morphAttributes?.position].map(v=>v?1:0).join('')
// B1982: under which kind drawable() (precompile.js) keeps the program of a mesh in a material. A see-through copy (userData.seeThrough:
// its original) has another one than its original, which the trees' swap (grove.js) may have had made on its own: taken for the same, the
// copy's was made, and waited for, in the picture that first drew it (0.7 to 1.2 s on a phone's settings).
export const madeAs=(o,m)=>kindOf(o)+(m.userData.seeThrough?'s':'')
// B1837: the side a thing's shadow is drawn with, as three.js's shadow pass sets it on the depth material: the back of a
// one-sided surface (0 front, 1 back, 2 both), unless its material says otherwise.
export const castSide=m=>m.shadowSide??[1,0,2][m.side]
// B1837: whether a change of the lights gives a material (or one of a list) another program: three.js asks for a new one
// only for these (materialNeedsLights). An unlit one compiled in another light would keep that program when the light is
// put back, and the next frame that draws it would wait for it.
export const relit=m=>Array.isArray(m)?m.some(relit):!!m&&!!(m.isMeshLambertMaterial||m.isMeshToonMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial||m.isShadowMaterial||m.isShaderMaterial&&m.lights===true)
// B1686: the combinations of n variants to compile ahead, as lists of their indices: each alone first (the likelier
// switch), then the pairs and so on, up to all of them together. The empty one is the state in use.
export function combos(n){
  const out=[]
  for(let mask=1;mask<1<<n;mask++){const set=[];for(let i=0;i<n;i++)if(mask&1<<i)set.push(i);out.push(set)}
  return out.sort((a,b)=>a.length-b.length)
}
// B1837: a program is not free on first use even when the driver built it long ago: three.js then asks for its uniforms and
// attributes, and that answer comes from the graphics process only after everything queued before it (0.03 to 0.13 s in
// the drawing of a frame, when a new kind of thing came into view on a drive). So the first questions are asked behind the
// loading screen, all in a row: only the first of a row waits. In play it does not help: one a frame, between the frames,
// each waited anew, 3.8 s in half a minute instead of 0.5.
// Asks (ask) those of programs not in known yet for at most ms; true once all have been asked.
export function meet(programs,known,ask,ms=30,clock=()=>performance.now()){
  const until=clock()+ms
  for(const q of programs){
    if(!q.program||known.has(q))continue
    if(clock()>=until)return false
    known.add(q);ask(q)
  }
  return true
}
// B1982: whether a thing is the scene or stands in it, so its lights are among the scene's already.
export const standsIn=(o,scene)=>{for(;o;o=o.parent)if(o===scene)return true;return false}
