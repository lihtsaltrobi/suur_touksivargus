// B1686: when programs made ahead (precompile.js) are ready. Pure, so node tests can ask.
// A program is done when the driver has built it (isReady(), KHR_parallel_shader_compile; true at once without the
// extension) or when it has been released meanwhile (three.js clears .program on destroy). Past until, waiting stops.
export const built=q=>!q?.program||q.isReady()
export const settled=(programs,now,until)=>now>=until||programs.every(built)
// B1732: three.js asks for a program's uniforms and attributes when it first draws with it, each a round trip to the
// graphics process: twenty programs met at once in a frame cost 20 ms each on a busy machine. Asked here instead, a few
// a call: at most ms of them, then false until none is left. Empties the list.
export function meet(programs,ms=4,clock=()=>performance.now()){
  const until=clock()+ms
  while(programs.length){
    if(clock()>=until)return false
    const q=programs.pop()
    if(q?.program)q.getUniforms()
  }
  return true
}
// Whether any of the waits (functions returning true once ready) is still waiting; asks each until one says no.
export const pending=waits=>!waits.every(ready=>ready())
// B1686: the skylight tiers (skylight-rules.js tierOf) the game can switch to while playing, other than the one in
// use: these are made ahead. The graphics tiers change no other program (bloom, AO and TAA draw into a target three.js
// treats as the screen, csm.js keeps its cascades' lights and turns them off instead).
export const tiers=['ibl','hemi']
export const others=tier=>tiers.filter(t=>t!==tier)
// B1686: the combinations of n variants to compile ahead, as lists of their indices: each alone first (the likelier
// switch), then the pairs and so on, up to all of them together. The empty one is the state in use.
export function combos(n){
  const out=[]
  for(let mask=1;mask<1<<n;mask++){const set=[];for(let i=0;i<n;i++)if(mask&1<<i)set.push(i);out.push(set)}
  return out.sort((a,b)=>a.length-b.length)
}
