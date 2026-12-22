// B1686: the shader programs of the states the game switches to while playing, made ahead. A material gets a new
// program when something its program depends on changes: the skylight's tier (skylight.js, the probe and the sky's map
// on the better graphics tiers) recompiled every lit material of the city at once, and the first frame that drew them
// waited for the graphics driver, 7 to 29 s on an AMD 780M (getProgramInfoLog/getUniforms in the profile).
// Each such state registers a variant: apply() puts the scene in that state and returns the undo. compileAs() has
// three.js make every material's program for it (renderer.compile walks the scene, invisible parts too) and puts the
// scene back; the driver then builds the programs in the background (KHR_parallel_shader_compile), and three.js keeps
// them by key, so the switch later finds them made. ahead() does all the variants while the loading screen is up
// (loading.js); a switch during play also waits for its programs before it happens (skylight.js).
import {renderer,scene,camera,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {pending,settled,combos,meet} from './precompile-rules.js'

const variants=[]
export const stats={variants:0,programs:0,ms:0,readyMs:0,runs:[]}
// name: for the log; apply(): sets the state and returns the undo, or null when it does not apply now. alone: compiled
// only in the state in use, not combined with the others (precompile-rules.js combos).
export const variant=(name,apply,{alone=false}={})=>{variants.push({name,apply,alone})}
// Sets each state of applies in turn (the undos run backwards), or none if one does not apply now.
function all(applies){
  const undos=[]
  for(const apply of applies){
    const undo=apply()
    if(!undo){for(const u of undos.reverse())u();return null}
    undos.push(undo)
  }
  return ()=>{for(const u of undos.reverse())u()}
}
// The programs the scene's materials have for the state apply() sets; returns ready(), true once the driver has built
// them all (or after late ms, or when a program was released meanwhile).
export function compileAs(apply,late=8000){
  if(isWebGPU(renderer))return ()=>true
  const t0=performance.now(),before=renderer.info.programs.length,programs=new Set()
  const undo=apply()
  if(!undo)return ()=>true
  try{
    for(const m of renderer.compile(scene,camera)){
      const q=renderer.properties.get(m).currentProgram
      if(q)programs.add(q)
    }
  }finally{undo()}
  stats.programs+=Math.max(0,renderer.info.programs.length-before);stats.ms+=performance.now()-t0
  const until=performance.now()+late,from=performance.now()+quiet,list=[...programs]
  return ()=>{const now=performance.now();return now>=until||now>=from&&settled(list,now,until)&&meet(list)}
}
// B1686: how long after making programs nothing asks the driver whether they are built. Each ask is a round trip to
// the browser's graphics process, which first translates the new shaders queued before it: asked at once, the frame
// waited for all of them (getProgramParameter, 0.6 s in the profile of a tier switch).
export const quiet=300
// Every variant and every combination of them (precompile-rules.js combos), once, at the loading screen. Returns
// ready(); the count and the time go to the console.
export function ahead(){
  if(isWebGPU(renderer)||!variants.length)return ()=>true
  const t0=performance.now(),before=renderer.info.programs.length
  const together=variants.filter(v=>!v.alone)
  const sets=[...combos(together.length).map(set=>set.map(i=>together[i])),...variants.filter(v=>v.alone).map(v=>[v])]
  const names=sets.map(vs=>vs.map(v=>v.name).join('+')),waits=[]
  stats.variants=sets.length
  let done=false,ms=0
  // One state per call, so no frame of the loading screen stands still for all of them at once.
  const ready=()=>{
    if(done)return true
    if(waits.length<sets.length){
      const vs=sets[waits.length],t=performance.now()
      waits.push(compileAs(()=>all(vs.map(v=>v.apply))))
      ms+=performance.now()-t
      return false
    }
    if(pending(waits))return false
    done=true;stats.readyMs=Math.round(performance.now()-t0)
    const run={variants:names,programs:renderer.info.programs.length-before,compileMs:Math.round(ms),readyMs:stats.readyMs}
    stats.runs.push(run)
    console.info(`B1686 precompiled ${run.programs} programs for ${names.length} states (${names.join(', ')}) in ${run.compileMs} ms, built after ${run.readyMs} ms`)
    return true
  }
  ready()
  // Asked a few times a second after the screen has lifted, until all are made and built, for the log.
  const poll=()=>{if(!ready())setTimeout(poll,250)}
  setTimeout(poll,250)
  return ready
}
testApi({precompile:{stats,ahead,get variants(){return variants.map(v=>v.name)}}})
