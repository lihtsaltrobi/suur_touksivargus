// B904: the places on the map a player may want to go to, by kind. A new job, game, shop or
// home gets one line here and then has its badge, its search result and its route.
import {local,barber} from './city.js'
import {spot} from './venues.js'
import {bays as turbo,label as turboLabel} from './turbo-rules.js'
import {gunShops,shelters,healthPoint} from './service-places.js'
import {statue} from './dish.js'
import {loco,front} from './loco.js'
import {column} from './victory.js'
import {open as marketOpen,square} from './market-rules.js'
import {start} from './run-rules.js'
import {shop,fridge} from './errand-rules.js'
import {desks} from './desk-rules.js'
import {salon} from './office-rules.js'
import {helipad} from './heli-rules.js'
import {hangar} from './plane-rules.js'
import {stops} from './rail.js'
import {areas} from './ski.js'
import {arms,jaam,outside} from './plugins/tunnel/rules.js'
import {memorials} from './cemetery-rules.js'
import {spots as waters} from './fish-rules.js'
import {shops} from './shop-rules.js'
import {spot as busker} from './busker-rules.js'
import {ruupor,who as maestro} from './maestro-rules.js'
import {venue as techno,who as technoName} from './techno-rules.js' // B1660
import {sights as ida,busStops} from './idavirumaa-rules.js'
import {view as seaView} from './kutse-rules.js'
import {terminals} from './coach-rules.js'
import {hospitals} from './hospital-rules.js'
import {banks} from './bank-rules.js'
import {world as anne} from './anne-beach-rules.js'
import {sights} from './sight-rules.js' // B2411

// [badge, colour, name of the kind, badge ink where it is not the default]
export const kinds={
  story:['?','#c2255c','Lugu','#ffffff'], // B2024: mission-starts.js
  job:['!','#ffcf21','Tööd'],game:['◆','#8f7bff','Mängud'],shop:['€','#3ddc97','Poed'],home:['⌂','#bb7eff','Kodud'],
  station:['R','#ff7827','Jaamad'],sight:['★','#ff9a3c','Vaated'],town:['●','#ffffff','Linnad'],hospital:['+','#ffffff','Haiglad','#d5262b'],
  health:['+','#1f8a80','Tervisepunktid','#ffffff'],place:['·','#55e1bd','Kohad'],
  atm:['€','#f2c94c','Sularaha'], // B1909
}
// plugins: the loaded games. badge:false leaves drawing to the marker the map already has.
// B1732: the list is the same until another game is loaded or the market opens or shuts; the little map asked for a new
// one (hundreds of objects) each time it was drawn.
let kept=null
export function spots(plugins,now=Date.now()){
  const market=marketOpen(now)
  if(kept?.plugins!==plugins||kept.n!==plugins.length||kept.market!==market)kept={plugins,n:plugins.length,market,list:listed(plugins,market)}
  return kept.list
}
function listed(plugins,market){
  return [
    {kind:'job',name:'Poeskäik kontorile · 3. korrus',...spot([fridge.u+1.2,fridge.v])},
    {kind:'job',name:'Programmeerimistöö · 3. korrus',...spot(desks[0])},
    {kind:'job',name:'Linnajooks · Hirvepark',x:start.x,z:start.z},
    {kind:'shop',name:'Toidupood 62',x:shop.x,z:shop.z},
    ...[...gunShops,...shelters].map(({name,x,z})=>({kind:'shop',name,x,z,always:true})),
    {kind:'shop',name:'Juuksur '+salon.name,x:barber.x,z:barber.z},
    ...turbo.map(b=>({kind:'shop',name:turboLabel(b),x:b.x,z:b.z})), // B1273
    ...shops.map(s=>({kind:'shop',name:s.name+' · '+s.kind,x:s.x,z:s.z})), // B909
    ...market?[{kind:'shop',name:'Jõuluturg',x:square.x,z:square.z,always:true}]:[],
    {kind:'sight',name:column.name,x:column.x+Math.sin(column.a)*8,z:column.z+Math.cos(column.a)*8,photo:'voit'}, // B1004
    ...sights.filter(s=>s.id!=='voit').map(s=>({kind:'sight',name:s.name,x:s.x,z:s.z,photo:s.id})), // B2411: a small camera on the map (sight-mark.js)
    {kind:'sight',name:'Lõõtsamängija · ootepaviljoni ees',x:busker.x,z:busker.z}, // B1080
    {kind:'sight',name:'Rakvere ruupor · '+maestro,x:ruupor.x,z:ruupor.z}, // B1516
    {kind:'sight',name:technoName,x:techno.x,z:techno.z}, // B1660
    {kind:'sight',name:'Legendaarne seapraad',x:statue.x,z:statue.z,always:true},
    {kind:'sight',name:loco.name,...front}, // B1451
    {kind:'game',name:'Kopteriplats',x:helipad.x,z:helipad.z,always:true},
    {kind:'game',name:'Lennuväli · oma lennuk ja kopter',x:hangar.x,z:hangar.z,always:true}, // B1395
    ...Object.values(waters).map(s=>({kind:'game',name:'Kalapüük · '+s.name,x:s.x,z:s.z})),
    ...arms.filter(a=>a!==jaam).map(a=>({kind:'sight',name:'Tunnel · '+a.name,...outside(a)})),
    ...plugins.map(({id,manifest:m})=>({kind:id==='home'?'home':'game',name:m.name+(m.city?' · '+m.city:''),...local(...m.at),badge:false})),
    ...stops.map(s=>({kind:'station',name:s.name==='Tallinn'?s.label:s.label+(s.halt?' rongipeatus':' jaam'),x:s.x,z:s.z,badge:false})),
    ...terminals.map(s=>({kind:'station',name:s.name+' · '+s.company,x:s.x,z:s.z})), // B1039, B1404
    ...memorials.map(m=>({kind:'sight',name:'Kalmistu · '+m.place,x:m.x,z:m.z})), // B882
    ...ida.map(q=>({kind:'sight',...q})),{kind:'place',name:'Tööstusbuss · '+busStops[0].name,x:busStops[0].x,z:busStops[0].z}, // B898
    {kind:'sight',name:seaView.name,x:seaView.x,z:seaView.z}, // B888
    {kind:'sight',name:'Anne kanali rand · krokodill Muki',...anne(0,5)}, // B1785
    ...banks.map(b=>({kind:'atm',name:b.name+' · '+b.where,x:b.x,z:b.z,badge:false})), // B902, B1909
    ...hospitals.map(h=>({kind:'hospital',name:h.name,x:h.x,z:h.z})), // B1079
    {kind:'health',name:healthPoint.name,x:healthPoint.x,z:healthPoint.z,always:true}, // B1070
    ...areas.map(a=>({kind:'sight',name:a.name+' suusanõlv',...a.stop,badge:false})),
  ]
}
