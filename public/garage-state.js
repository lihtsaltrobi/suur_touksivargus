// B2073: what the garage room (plugins/garaaz) needs of the phone's "Autod" (autod.js), without importing it: a plugin is
// loaded in node too (tests/plugin-loader.test.mjs), and autod.js needs the page. autod.js fills these in.
// B2343: places: the garages a new car may go to; buy: what the salon and the yards buy with; shops: kind → {bought, refused}, who is told (B2344).
export const garage={view:()=>null,ask:()=>{},drive:()=>{},visit:()=>{},places:()=>[],buy:()=>{},shops:{}}
// B2144: the garages this player is invited to ({tag,name,until}: until is this page's clock), and the one looked at now
// ({tag,name,bays,cars} from the server; null is one's own).
export const friends={invites:[],visiting:null,tag:null} // tag: the garage this page is in (p.garage of the others there)
export const invitesNow=(now=Date.now())=>friends.invites.filter(i=>i.until>now)
// B2074: the cars in the garage of a luxury home: one's own from the view, a host's as the server says them (homelock.js).
export const guests={cars:null}
export const carsIn=(id,guest)=>guest?guests.cars||[]:(garage.view()?.cars||[]).filter(c=>c.place===id&&!c.out)
