// B1483: Christmas gifts for other players. A shop counter (shops.js, shops with gifts:true) sells a gift for
// a player picked from the phone contacts; the server keeps it (server/gifts.mjs) until a courier hands it over,
// at once when the receiver is in the game or at their next join. Money is taken once, when the server has
// stored the gift, and the parcel opens once, when the server has handed it out. Pure rules.
// food: a foods.js key put into the hand; money: euros for the receiver.
export const gifts={
  piparkoogid:{name:'Piparkoogikarp',price:6,food:'turg:1',line:'Karbis on piparkoogid, veel soojad.'},
  mandariinid:{name:'Mandariinikott',price:5,food:'turg:4',line:'Kott on mandariine täis. Lõhnab nagu jõulud.'},
  ymbrik:{name:'Rahaümbrik €20',price:22,money:20,line:'Ümbrikus on €20 ja kaart: „Häid pühi!“'},
  // B2421: from the shop on the ferries; not at the Christmas counters.
  postkaart:{name:'Merepostkaart',price:2,card:true,line:'Pildil on praam ja taga kiri: „Siin kõigub, aga kohv on hea. Tule ka!“'},
  glogi:{name:'Glögipudel',price:8,food:'turg:0',line:'Pudel kuuma glögi, kork veel kinni.'},
}
export const validGift=id=>typeof id==='string'&&Object.hasOwn(gifts,id)
// At most this many gifts from one sender in a real day, and this many waiting for one receiver.
export const perDay=5,waiting=20,keepDays=30
// The courier walks over from about 30 m and hands the parcel over 1.6 m away.
export const courier={from:30,reach:1.6,pace:3.2,give:25}
// A note for the receiver: who sent what.
export const note=(from,id)=>(gifts[id]?.card?'✉ ':'🎁 ')+(from||'Keegi')+(gifts[id]?.card?' saatis sulle: ':' saatis sulle kingi: ')+(gifts[id]?.name||'pakk')
