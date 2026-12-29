// B1069: everything that can be in a hand, by key: "shop:item" of shop-rules.js, "turg:number" of the
// Christmas market, "kuller:n" delivered by a courier (B1615), "buss:kohv" from the machine in the coaches (B1408), "kohvik:thing" from a player's café (B2088), "nurk:drink" from a player's bar (B2213) and "praad", the legendary dish. look is how food-art.js draws it.
import {shopOf,itemOf} from './shop-rules.js'
import {goods} from './market-rules.js'
import {dish} from './dish.js'
import {bottles,boost as beerBoost} from './piro-rules.js'
import {dishOf} from './delivery-rules.js'
import {goods as cafe} from './cafe-lines.js'
import {drinks as bar} from './bar-lines.js'
import {drinks as casino} from './plugins/kasiino/lines.js'
import {roasts} from './kevadtuli-rules.js'
export const edible=i=>!!(i?.heal||i?.boost)
const b2=b=>/^\d+$/.test(b??'')?+b:-1
export function foodOf(key){
  const [a,b]=String(key).split(':')
  if(a==='praad'&&b===undefined)return {name:dish.name,heal:dish.heal,look:'plate'}
  if(a==='buss'&&b==='kohv')return {name:'Bussikohv',heal:0,boost:20,look:'cup',drink:true}
  // B883: a sausage roasted on a stick at the spring bonfire.
  if(a==='vorst'){const v=Object.hasOwn(roasts,b??'')?roasts[b]:null;return v?{name:v.name,heal:v.heal,look:'vorst',i:Object.keys(roasts).indexOf(b)}:null}
  // B1580: a bottle bummed off a student on Pirogovi plats, by its made-up label.
  // B1615: a dish a courier brought (delivery-rules.js).
  if(a==='kuller'){const d=dishOf(key);return d?{name:d.name,heal:d.heal||0,boost:d.boost||0,look:d.look,drink:!d.heal||['cup','soda','glass'].includes(d.look)}:null}
  if(a==='piro'){const n=b2(b),o=bottles[n];return o?{name:o.name,heal:0,boost:beerBoost,look:'beer',i:n,drink:true}:null}
  if(a==='kohvik'){const d=Object.hasOwn(cafe,b??'')?cafe[b]:null;return d?{name:d.name,heal:d.heal,boost:d.boost,look:d.look,drink:!!d.drink}:null} // B2088: from a player's café
  if(a==='nurk'){const d=Object.hasOwn(bar,b??'')?bar[b]:null;return d?{name:d.name,heal:d.heal,boost:d.boost,look:d.look,drink:true}:null} // B2213: from a player's bar
  if(a==='kasiino'){const d=casino.find(q=>q.id===b);return d?{name:d.name,heal:d.heal||0,boost:d.boost||0,look:d.look,drink:true}:null} // B2084: from the casino's round bar
  if(a==='turg'){const good=goods[b];return good?{name:good.name,heal:good.heal,look:'market',i:+b,drink:+b===0}:null}
  const item=itemOf(shopOf(a),b)
  return edible(item)?{name:item.name,heal:item.heal||0,boost:item.boost||0,look:item.look,drink:!item.heal||['cup','soda','glass'].includes(item.look)}:null
}
