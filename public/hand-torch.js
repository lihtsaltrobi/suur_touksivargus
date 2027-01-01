// B2394: torches in the hands of those who go about in the dark: the torch itself, its light on the ground, in the mist and on what stands before it (the light
// kit, lamps.js). const t=handTorches(); each frame t.carry(body,me) for everybody who has one, then t.done(); t.clear() at the end.
import {group,cyl} from './art.js'
import {torches} from './light-kit.js'
export function handTorches(){
  const all=new Map();let turn=0
  const drop=(o,q)=>{torches.delete(q.light);q.g.removeFromParent();all.delete(o)}
  return {
    carry(o,me=false,level=1){
      const j=(o.body||o).userData.joints;let q=all.get(o)
      if(!q){
        const g=group(j?j.forearms[1]:o,j?0:.34,j?-.3:1.05,j?-.06:-.45);g.rotation.x=j?-1.5:0
        cyl(g,0x20242a,0,0,0,.055,.055,.055);const body=cyl(g,0x20242a,0,0,0,.055,.24,.055);body.rotation.x=Math.PI/2;const head=cyl(g,0xfff4d0,0,0,-.13,.09,.05,.09);head.rotation.x=Math.PI/2
        q={g,light:{o,at:[.3,1.12,-.55],me,level}};all.set(o,q);torches.add(q.light)
      }
      if(j){j.arms[1].rotation.set(.35,0,.06);j.forearms[1].rotation.set(1.2,0,0)} // held before them, whatever the legs do
      q.turn=turn
    },
    done(){for(const [o,q] of all)if(q.turn!==turn||!o.parent)drop(o,q);turn++},
    clear(){for(const [o,q] of all)drop(o,q)}
  }
}
