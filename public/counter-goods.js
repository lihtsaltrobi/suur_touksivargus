// B1967: what a shop sells, standing on its counter one beside the other, to be chosen by looking at it (laid-out.js): food
// as it is in the hand (food-art.js), guns, a vest and grenades in small, everything else a paper bag or a tin.
import {group,box,cyl,orb} from './art.js'
import {looks,lies} from './food-art.js'
import {spread} from './laid-out-rules.js'

const packs=[0xe9dcc0,0x5fa8c9,0xd9a24a,0xc8544a,0x7fae6a]
function one(g,i,n){
  if(i.draw)return i.draw(g) // B2421: a shop's own things
  if(i.look&&looks[i.look]){const o=group(g,0,lies(i.look)?.05:.12,0);if(lies(i.look))o.rotation.x=Math.PI/2;looks[i.look](o,1,i.art);o.scale.setScalar(1.25);return}
  if(i.gun!==undefined){box(g,0x23252b,0,.05,0,i.gun?.34:.2,.05,.05);box(g,0x6b4a2e,i.gun?-.14:-.07,.03,.03,.1,.05,.09);return}
  if(i.armour){box(g,0x2d3a4f,0,.15,0,.26,.3,.14);box(g,0xd9f24a,0,.17,.075,.2,.04,.01);return}
  if(i.grenade){orb(g,0x3f5a3c,0,.07,0,.11,.14,.11);cyl(g,0x23252b,0,.15,0,.04,.05,.04);return}
  const c=packs[n%packs.length]
  if(n%2){cyl(g,c,0,.09,0,.13,.18,.13);cyl(g,0xf4efe4,0,.1,0,.134,.07,.134)}
  else{box(g,c,0,.11,0,.16,.22,.1);box(g,0xf4efe4,0,.12,.052,.11,.08,.004)}
}
// menu: the shop's goods. on: {y,z,from,to}. Returns {id: figure}, and .gift the present if one is wanted.
export function lay(root,menu,{y,z,from,to,most=.42},gift=false){
  const at=spread(menu.length+(gift?1:0),from,to,most),out={}
  menu.forEach((i,n)=>{const g=out[i.id]=group(root,at[n],y,z);g.name='Kaup · '+i.id;one(g,i,n)})
  if(gift){const g=out.gift=group(root,at.at(-1),y,z);box(g,0xb3262e,0,.09,0,.2,.18,.2);box(g,0xf2c14e,0,.09,0,.205,.185,.04);box(g,0xf2c14e,0,.09,0,.04,.185,.205);orb(g,0xf2c14e,0,.2,0,.09,.05,.05)}
  return out
}
