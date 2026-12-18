// B1410: front-end developers walk about the places where IT people work in the game: the Industry62 office and
// three tech campuses of Tallinn. The centres come from the game's own address search (server /address): Toompuiestee
// 35; Sepapaja 6 in Ülemiste City; Mäealuse 3 at Tehnopol; Telliskivi 60a in the Telliskivi creative city. r: how far
// out (m) a street's walkers can be one. Pure, for road-art.js, person-art.js and the tests.
export const hubs=[
  {name:'Industry62',x:13,z:10,r:180},
  {name:'Ülemiste City',x:3990,z:1930,r:320},
  {name:'Tehnopol',x:-4465,z:4744,r:250},
  {name:'Telliskivi loomelinnak',x:-423,z:-57,r:200},
]
export const hubAt=(x,z)=>hubs.find(h=>Math.hypot(x-h.x,z-h.z)<h.r)||null
// About every other walker there, by seed, the same on every client; nobody anywhere else.
export const isDev=(seed,x,z)=>!!hubAt(x,z)&&((seed*7)>>2)%2===0
// Cat ears on a headband (outer colour, then the pink inside) and knee socks (sock, then the two stripes at the top).
export const ears=[0x241d2c,0xf4f0f6,0xff8fc4,0xe2802f],earInside=0xffb3d1
// The hair colours (appearance.js dyes) each ear colour would vanish into: black on black or brown, white on silver
// or blond, pink on pink, ginger on copper, chestnut or caramel.
const lost=[[0,1],[4,6],[7],[2,3,5]]
export const socks=[[0xff5fa8,0xffffff],[0x46d4e6,0x8a55e1],[0xb48cff,0x241d2c],[0xffd23f,0xff5fa8],[0x63e38c,0x2f6fd8],[0xffffff,0xff5fa8]]
// A walker's look as a developer: a hoodie or a tee, shorts or a skirt so the socks show, trainers, no hat over the ears,
// and hair that leaves the top of the head free. The rest (face, skin, colours, bag) stays the walker's own.
export function dev(look,seed){
  const fit=[...look.fit]
  fit[0]=[0,1,1,0][(seed>>1)%4];fit[2]=seed%3?2:3;fit[3]=[2,3,5,1][(seed>>2)%4];fit[4]=0
  let ear=(seed>>1)%ears.length
  while(lost[ear].includes(look.hairColor))ear=(ear+1)%ears.length
  return {...look,hair:[0,1,2,4][seed%4],gear:[0,2,4][seed%3],fit,ears:ear,socks:(seed>>3)%socks.length}
}
