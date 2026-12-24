// B1442: the till and the mirror of the shops from the map (server/shops.json.gz), in their rooms in the house
// (interiors.js) and in the separate room behind a door that has none (places.js visit). The till opens the shops'
// own counter (shops.js menu): the goods of the kind (shop-rules.js wares), the Christmas gifts in some kinds and the
// talk with the staff (staff.js). At the mirror of a clothes shop E changes the outfit, as in the boutique.
import {extras} from './places.js'
import {menu,onCounter} from './shops.js'
import {lay} from './counter-goods.js'
import {group} from './art.js'
import {wares,giftKinds} from './shop-rules.js'
import {layout,typeOf,within,sizes,wareRow} from './shop-room-rules.js'
import {rooms} from './interiors.js'
import {G,p,w,testApi,onSetup} from './game.js'

// The counter of a place: the shop object shops.js menu() and buy() take. Its id is the kind, whose wares hold the goods.
export function counterOf(place){
  // The mall's kiosk island sells the kiosk's goods (shop-room-rules.js types.keskus.wares).
  const k=typeOf(place),id=k.wares||place.shop,sold=Object.hasOwn(wares,id)?wares[id]:null
  return {id,name:place.name,kind:k.type,line:sold?.line||'Tere tulemast! Vaadake ringi.',menu:sold?.menu||[],
    gifts:giftKinds.includes(place.shop),
    // Bought only while still in this shop: in its room in the house, or in its separate room.
    // B1409: or in the shop of a shopping centre (mall.js).
    here:()=>w.game?.shop?w.game.shop(place.id):p.room==='city'?G.indoor?.place?.id===place.id&&G.indoor.where==='room':p.room==='place-'+place.id}
}
extras.push((v,place)=>{
  const k=typeOf(place)
  if(!k)return null
  const l=layout(place.shop,v.dims||sizes[0]),s=counterOf(place)
  // B1972: what is sold stands on the counter; a shop with nothing to take from it (clothes, books) keeps the list.
  const at=s.menu.length?wareRow(l):null,g=at&&group(v.root,at.x,0,at.z,at.a),goods=at&&lay(g,s.menu,at.row,s.gifts),talk=at&&group(v.root,l.staff.x,1.15,l.staff.z)
  return {tick(){
    const {x,z}=v.p
    if(within(l.till,x,z)){if(goods)onCounter(s,(k,t,f)=>v.prompt(k,t,f),goods,talk);else v.prompt('E',place.name+' · kassa',()=>menu(s));return 'kassas E'}
    if(k.dress&&within(l.mirror,x,z)){v.prompt('E','Proovi riideid',w.changeOutfit);return 'peegli ees E · proovi riideid'}
    return k.dress?'kassa ja proovikabiin taga':'kassa '+(l.till.z1>5?'ukse juures':'taga')
  }}
})
// In the room of a clothes shop in the house the outfit can be changed (hud.js), as in a separate room (places.js visit).
onSetup(()=>{w.fitting=()=>G.indoor?.where==='room'&&!!typeOf(G.indoor.place)?.dress})
testApi({shopRooms:{
  // The live shop rooms with their floor plans in world metres: the till's and mirror's middles and the staff spot.
  get list(){
    const out=[]
    for(const r of rooms()){
      if(!typeOf(r.place))continue
      const l=layout(r.place.shop,r.size||sizes[0]),at=(b)=>b&&r.f.world((b.x0+b.x1)/2,(b.z0+b.z1)/2)
      out.push({id:r.place.id,name:r.place.name,shop:r.place.shop,till:at(l.till),mirror:at(l.mirror),staff:r.f.world(l.staff.x,l.staff.z),door:{x:r.door.x,z:r.door.z,a:r.door.a},y0:r.y0})
    }
    return out
  },
  counter:id=>{const r=(rooms()).find(q=>q.place.id===id);return r?counterOf(r.place):null},
}})
