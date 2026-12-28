// B2014: the vehicles a mission needs (a step's `cars` in its file), stood in the city for everybody like any other. They are
// there while a step names them and are taken away when nobody drives them and nobody is near. One that sank, burst or was
// left far off stands at its place again when the step begins anew, so a mission never waits for a van that is gone.
import {cpOf} from '../public/mission-rules.js'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const C={near:45,far:90}
export function missionCars(){
  const ours=new Map() // key in the city's state -> {run, step, try}
  // values: the city's room state; def: missionOf(run.id); on: every player. Out: the new values, or null when nothing changed.
  return {
    ours,
    sync(values,runs,players,missionOf){
      let out=null;const want=new Map(),driven=v=>!!v?.owner&&players.some(p=>p.id===v.owner)
      const set=(key,v)=>{out??={...values};if(v)out[key]=v;else delete out[key]}
      for(const run of runs){
        if(run.result)continue
        const def=missionOf(run.id),s=def?.steps[run.i]
        for(const c of s?.cars||[])want.set('ride:m'+run.run.slice(0,8)+c.id,{c,run,cp:cpOf(def,run.i)})
      }
      for(const [key,{c,run,cp}] of want){
        const v=values[key],was=ours.get(key),anew=was&&was.try!==run.try
        ours.set(key,{run:run.run,try:run.try})
        if(v&&!driven(v)&&anew&&(v.sank||v.wear>=2||gap(v,cp)>C.far)||!v&&(!was||anew)||v?.sank&&!driven(v))
          set(key,{id:key.slice(5),type:c.type,x:c.x,z:c.z,a:c.a,color:c.color??0xe8e8e8})
      }
      for(const key of ours.keys())if(!want.has(key)){
        const v=(out||values)[key]
        if(!v){ours.delete(key);continue}
        if(driven(v)||players.some(p=>p.room==='city'&&gap(p,v)<C.near))continue
        set(key,null);ours.delete(key)
      }
      return out
    }
  }
}
