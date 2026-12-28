// B2127: a new tile waits for the models of its cars (sport-model.js) before the first of its parts that has any (city.js), so that
// none is seen to turn into another. Apart from car-models.js, for the tests that build a tile without the game.
import {kindsBy} from './car-mix-rules.js'
import {need,bring,isSome} from './sport-model.js'

const HOLD=8000 // ms it waits; then the hand-built ones stand in
const of=t=>t.carKinds??=[...kindsBy(t.x,t.z,200,80)].filter(isSome)
export const askFor=t=>{for(const type of of(t))need(type,true)}
// ready() once they are all in.
export function carsFor(t){
  const until=performance.now()+HOLD
  return ()=>{
    let all=true
    for(const type of of(t))if(!need(type,true))all=false
    if(!all)bring(3)
    return all||performance.now()>until
  }
}
