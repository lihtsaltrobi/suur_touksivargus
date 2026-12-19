// B886: insuring the businesses of a street. A player walks into a shop from the map (server/shops.json.gz, made-up
// names) and offers its owner insurance with K; the owner takes it or says no for today. Each insured shop pays a
// premium every city day into the player's purse, and a player who insures every shop of a street (at least three)
// owns that street: its premiums are half as much again. A contract runs for 16 city days and can be renewed in the
// shop; a shop has one insurer at a time. Fees from other players are not part of it: the row asks for their rules
// to be agreed first. Pure rules shared by the server, the game and the tests.
import {dayMs} from './clock.js'
export const insure={most:12,len:16,chance:.55,bonus:.5,least:3,day:dayMs}
// Euros per city day by the kind of shop (server/shops.json.gz shop field); others pay the default.
export const premiums={kiosk:3,toit:4,pagar:3,ilu:4,riided:5,raamat:3,raud:5,sisustus:5,apteek:4,alko:6}
export const premium=shop=>premiums[shop?.shop]??4
// The street of an address: what comes before the first comma, without the house number ("Mustamäe tee 45a,
// Kristiine" is Mustamäe tee). An address with no house number (only a district) is on no street.
export function streetOf(address){
  const head=String(address||'').split(',')[0].trim(),m=head.match(/^(.*\D)\s+\d[\w/-]*$/)
  return m?m[1].trim():null
}
// The city day of a moment, counted from the epoch of the city clock.
export const dayOf=now=>Math.floor(now/dayMs)
// Whether the owner says yes today: from a number the server makes of the shop, the identity and the day, so asking
// again the same day changes nothing.
export function hash(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return h}
export const agrees=(shop,who,day)=>hash(shop+'|'+who+'|'+day)%1000<insure.chance*1000
// A street is owned when one identity holds every one of its shops and it has at least insure.least.
export const owns=(held,total)=>total>=insure.least&&held>=total
// What a contract has earned and not been paid by now: whole city days since it began, up to its end.
export function due(c,now){
  const days=Math.floor((Math.min(now,c.until)-c.since)/insure.day)
  return Math.max(0,days-(c.paid||0))
}
// A day's premium of a shop for its holder: half as much again on an owned street.
export const pay=(shop,owned)=>Math.round(premium(shop)*(owned?1+insure.bonus:1))
// The texts the player sees.
export const said={yes:'Omanik on nõus · kindlustus kehtib 16 linnapäeva',no:'Omanik ei taha täna · proovi homme uuesti',
  renewed:'Leping pikendatud 16 linnapäeva peale',taken:'Seda poodi kindlustab juba keegi teine',full:'Sul on juba 12 poodi · rohkem ei jõua',
  street:'Sel poel pole tänavat · kindlusta poode, millel on aadress',far:'Mine poodi sisse',asked:'Omanik ütles täna juba ei'}
