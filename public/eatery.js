// B1434: three positions along the counter. Reuse the same food keys,
// drawings, prices and portions as the shops and the original roast.
import {dish,serve} from './dish.js'
import {shopOf,itemOf,priceOf,effect,buy} from './shop-rules.js'

const cafe=['kribu:kilusai','kringel:rull','soorik:kakao']
const pub=['purks:friikad','raim:praetud','raim:kali']
const street=['putka:juust','purks:purks','purks:limps']
const restaurant=['raim:supp','praad','raim:praetud']
const menus=new Map([
  ['kohvik',cafe],['baar ja pubi',pub],['tänavatoit',street],['restoran',restaurant],
  ['elamustoitlustus',['puhvet:seljanka','raim:räimekas','part:jäätis']],
  ['taluturg ja väiketootja',['rita:pirukas','kringel:rosin','rita:kali']]
])
const allowed=new Set([...menus.values()].flat())
export function menuFor(place){
  if(place.kind!=='toitlustus')return null
  const type=place.type?.toLowerCase(),name=place.name?.toLowerCase()||''
  return menus.get(type)||(/kohvik|café|cafe|pagar/.test(name)?cafe:
    /pubi|baar|pub\b/.test(name)?pub:/burger|purks|kebab|kiirtoit/.test(name)?street:restaurant)
}
export const atCounter=(menu,x,z)=>menu&&Math.abs(x)<4.6&&z>-4.2&&z<-2.4?
  menu[x< -1.3?0:x>1.3?2:1]:null

export function meal(key){
  if(key==='praad')return {...dish,look:'plate'}
  if(!allowed.has(key))return null
  const [id,food]=key.split(':')
  return itemOf(shopOf(id),food)
}
export function label(key){
  const item=meal(key)
  return item.name+' · €'+(key==='praad'?dish.price:priceOf(item))+' · '+effect(item)
}
export function order(stats,key){
  if(key==='praad')return serve(stats)
  if(!allowed.has(key))return {ok:false,text:'Seda siin ei pakuta'}
  const [id,food]=key.split(':'),s=shopOf(id)
  const result=buy(stats,s,food)
  if(result.ok)result.text=label(key)+' · F '+(result.item.heal?'söö':'joo')
  return result
}
