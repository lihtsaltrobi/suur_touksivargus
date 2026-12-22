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
