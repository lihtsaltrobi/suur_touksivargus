// B2069: the helicopters and boats of one's own in the city's shared state ('craft:<id>', autod-rules.js), as lists that are made
// anew only when the state is another. Used by heli.js, boats.js and own-craft.js.
import {sharedList} from './shared-list.js'
import {craftBy} from './autod-rules.js'

const all=sharedList('craft:')
let of=null,by={heli:[],boat:[],yacht:[]}
export function mineOf(state,kind){
  const list=all(state)
  if(list!==of){
    const next={heli:[],boat:[],yacht:[]};of=list
    for(const v of list)next[craftBy[v.type]?.kind]?.push(v)
    // The city's state changes many times a second: the same entries keep their list.
    for(const k in next)if(next[k].length!==by[k].length||next[k].some((v,i)=>v!==by[k][i]))by={...by,[k]:next[k]}
  }
  return by[kind]
}
// The one the player with this connection flies or sails, if it is one of these.
export function pilotOf(state,id,kind){
  for(const v of mineOf(state,kind))if(v.owner===id)return v
  return null
}
