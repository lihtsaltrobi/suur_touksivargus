// B1521: the shoplifter at a small corner shop in Pelgulinn. A made-up cartoon rapper, MC Mähe (a baby face
// with a pacifier on his gold chain, an oversized hoodie and a cap turned back), keeps stealing from the shop
// at Ristiku 54 / Kolde pst 4/6 (OSM node 1696813604 "Kolde pood", shop=convenience, building way 200659211,
// © OpenStreetMap contributors, ODbL 1.0, 2026-12-18). Catch him (E when close, or beat him with fists), walk him
// to a police station and hand him over: the server pays the reward once, and after 10–15 minutes the next one
// is at the shop. Pure rules for thief.js, server/thief.mjs and the tests.
import {headingOf} from './facing.js'
import {project} from './projection.js'

export const thief={name:'MC Mähe',title:'poevaras'}
// The shop's one-storey house; its south wall is shared with the flats at Ristiku 52 and its north one with the
// next block, so the front (outline[2]→outline[3]) is the west wall, on the living street through the block.
export const outline=[[59.4416024,24.7143632],[59.4416767,24.7142861],[59.4416355,24.7141293],[59.4415606,24.7142035]].map(([lat,lon])=>project([lon,lat]))
export const shop={id:'kolde',real:'Kolde pood',address:'Ristiku 54 / Kolde pst 4/6, Pelgulinn',lat:59.44159,lon:24.7142943}
;[shop.x,shop.z]=project([shop.lon,shop.lat])
const [ax,az]=outline[2],[bx,bz]=outline[3],wl=Math.hypot(bx-ax,bz-az)
// Along the front wall (u) and out of it towards the street (n).
export const along={x:(bx-ax)/wl,z:(bz-az)/wl}
export const out={x:-along.z,z:along.x}
export const door={x:(ax+bx)/2,z:(az+bz)/2,a:Math.atan2(out.x,out.z)}
// A point just inside that wall, for shop-art.js (frontageFor puts the front on the nearest wall).
export const inner={x:door.x-out.x,z:door.z-out.z}
// Where he hangs about: on the pavement 2.4 m out from the door; the server measures reach from here.
export const spot={x:door.x+out.x*2.4,z:door.z+out.z*2.4}
// He paces a few steps along the front and ducks back to the door now and then (t in seconds, shared clock).
export function pace(t){
  const k=(t%16+16)%16,u=k<4?0:k<8?(k-4)/4*2.2:k<12?2.2:(16-k)/4*2.2,w=k<4?.6:1-.1*Math.sin(k)
  const x=door.x+out.x*(1+1.4*w)+along.x*(u-1.1),z=door.z+out.z*(1+1.4*w)+along.z*(u-1.1)
  // a turns a figure the way people face (local -z): along the front while walking, otherwise to the street.
  return {x,z,walking:k>=4&&k<8||k>=12,a:k>=4&&k<8?headingOf(along.x,along.z):k>=12?headingOf(-along.x,-along.z):headingOf(out.x,out.z)}
}

// The rules. Distances in metres, times in milliseconds.
export const reach={grab:2.6,server:12,station:25,prompt:18}
export const reward=150 // within the purse's earning cap (server/money.mjs)
export const blows=3 // fist blows that make him give up
export const grabOdds=.6 // a grab that fails lets him wriggle free for a moment
export const slip=2500
export const escapeAfter=10*60000 // caught but never handed over: he gets away and is back at the shop
export const respawn=roll=>Math.round(10*60000+Math.min(1,Math.max(0,+roll||0))*5*60000) // 10–15 min
export const grab=roll=>roll<grabOdds
// stations: [x,z,name] rows (server) or {x,z,name}; the nearest within r of x,z, or null.
export function stationNear(stations,x,z,r=reach.station){
  let best=null,d0=Infinity
  for(const s of stations||[]){
    const sx=Array.isArray(s)?s[0]:s.x,sz=Array.isArray(s)?s[1]:s.z,d=Math.hypot(sx-x,sz-z)
    if(d<d0){d0=d;best={x:sx,z:sz,name:Array.isArray(s)?s[2]:s.name,d}}
  }
  return best&&best.d<=r?best:null
}
export const nearShop=(x,z,r=reach.server)=>Math.hypot(x-spot.x,z-spot.z)<=r

// B1521: his track, played from the boombox at the shop door when the owner's file is in place (README).
export const tune={url:'audio/b1521-poevaras.mp3',far:40,peak:.28}
// Loudness by distance: full at the door, quiet by 20 m, silent from 40 m.
export const tuneLevel=m=>!(m>=0)||m>=tune.far?0:tune.peak*(1-m/tune.far)**1.6

// Lines.
export const lines={
  stealing:['Yo, see on minu biit ja minu krõpsupakk!','Lutt suhu ja kassast mööda, beibi!','Mähe on kuiv, taskud on täis.'],
  slip:'MC Mähe rabeleb lahti! „Mitte täna, onu!“ · proovi uuesti või löö rusikaga',
  caught:'MC Mähe on kinni! „Okei, okei, lutt on maas…“ Vii ta politseijaoskonda.',
  done:'Politsei tänab: MC Mähe viidi jaoskonda.',
  escaped:'MC Mähe libises käest ja on jälle poe juures.',
}
