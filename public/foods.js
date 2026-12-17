// B1069: everything that can be in a hand, by key: "shop:item" of shop-rules.js, "turg:number" of the
// Christmas market, "buss:kohv" from the machine in the coaches (B1408) and "praad", the legendary dish. look is how food-art.js draws it.
import {shopOf,itemOf} from './shop-rules.js'
import {goods} from './market-rules.js'
import {dish} from './dish.js'
export const edible=i=>!!(i?.heal||i?.boost)
export function foodOf(key){
  const [a,b]=String(key).split(':')
  if(a==='praad'&&b===undefined)return {name:dish.name,heal:dish.heal,look:'plate'}
  if(a==='buss'&&b==='kohv')return {name:'Bussikohv',heal:0,boost:20,look:'cup',drink:true}
  if(a==='turg'){const good=goods[b];return good?{name:good.name,heal:good.heal,look:'market',i:+b,drink:+b===0}:null}
  const item=itemOf(shopOf(a),b)
  return edible(item)?{name:item.name,heal:item.heal||0,boost:item.boost||0,look:item.look,drink:!item.heal||['cup','soda','glass'].includes(item.look)}:null
}
