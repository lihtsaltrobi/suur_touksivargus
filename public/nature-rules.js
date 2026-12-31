// B2100: the books of what one has seen (birds, the beasts of B2103, the fish of B2105; another book is another entry here): who sells the book, what a hint
// costs, which prizes there are on the way. Pure: the server (server/nature.mjs) judges by it, the page (nature.js) shows it.
import {project} from './projection.js'
import * as birds from './birds-rules.js'
import * as beasts from './beasts-rules.js'
import * as fish from './fish-book-rules.js'
import * as wreck from './wreck-rules.js'
import {hangarWorld,hangar} from './landmark-models-rules.js'

// The door of the seaplane hangar's glass front at Lennusadam (landmark-mesh-rules.js): the museum's (B2105).
const [hx,hz]=hangarWorld(-3.25,hangar.L/2)
const spot=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
export const books={
  bird:{
    title:'Linnuraamat',of:'lindu',one:'lind',rules:birds,pictures:'birds',price:15,hint:6,room:'linnuselts',lead:'Juhata seltsi juurde',
    seller:{name:'Linnusilma Selts',town:'Tartu, Veski tänav 4',...spot(26.710093,58.381207)},
    found:'Selle jaoks on olemas Linnuraamat. Seda müüb Linnusilma Selts Tartus.',
    // [how many kinds, euros]: a share of all, so that the steps keep their places when kinds are added.
    steps:n=>[[Math.ceil(n*.3),25],[Math.ceil(n*.6),60],[n,250]],
    prize:'Kuldne binokkel'
  },
  // Sold in the street: without a room, its desk is where the seller stands. B2104 may move the kiosk into the zoo: seller and at below.
  beast:{
    title:'Loomaraamat',of:'looma',one:'loom',rules:beasts,pictures:'beasts',price:15,hint:6,lead:'Juhata putka juurde',
    seller:{name:'Käpajälje Putka',town:'Tallinna loomaaed, peavärava juures',x:-4218.5,z:1469},
    found:'Selle jaoks on olemas Loomaraamat. Seda müüb Käpajälje Putka Tallinnas loomaaia väravas.',
    steps:n=>[[Math.ceil(n*.3),25],[Math.ceil(n*.6),60],[n,250]],
    prize:'Kuldne käpajälg'
  },
  // B2105. words: where the book of fish says it otherwise (nature-book.js, server/nature.mjs); quiet: the card of the catch tells of a new kind.
  fish:{
    title:'Kalaraamat',of:'kala',one:'kala',rules:fish,pictures:'fish',price:15,hint:6,room:'meremuuseum',lead:'Juhata muuseumi juurde',quiet:true,
    seller:{name:'Meremuheum',town:'Tallinn, Vesilennuki tänav 6',x:hx,z:hz},
    found:'Selle jaoks on olemas Kalaraamat. Seda müüb Meremuheum Tallinnas Lennusadamas.',kept:'Püütu on juba kirjas.',
    steps:n=>[[Math.ceil(n*.3),25],[Math.ceil(n*.6),60],[n,250]],
    prize:'Kuldne õngekonks',
    words:{seen:'Püütud',all:'Kõik püütud!',un:'veel püüdmata',alt:'püüdmata',no:'Püütu läheb siiski kirja.',moves:'Võtab',look:'püüda'}
  },
  // B2212: what a submarine's crew has lifted from the wrecks in the bay (server/msg/wrecks.mjs).
  wreck:{
    title:'Vrakiraamat',of:'vrakki',one:'vrakk',rules:wreck,pictures:'wrecks',price:15,hint:6,room:'meremuuseum',lead:'Juhata muuseumi juurde',quiet:true,
    seller:{name:'Meremuheum',town:'Tallinn, Vesilennuki tänav 6',x:hx,z:hz},
    found:'Selle jaoks on olemas Vrakiraamat. Seda müüb Arvo Periskoop Meremuheumis Lennusadamas.',kept:'Leid on juba kirjas.',
    steps:n=>[[2,25],[4,60],[n,250]],
    prize:'Kuldne tuukrikiiver',
    words:{seen:'Leitud',all:'Kõik leitud!',un:'veel leidmata',alt:'leidmata',no:'Leitu läheb siiski kirja.',moves:'Otsida saab',look:'otsida'}
  }
}
// How a book puts it, unless it has words of its own.
const plain={seen:'Nähtud',all:'Kõik nähtud!',un:'veel nägemata',alt:'nägemata',no:'Nähtu läheb siiski kirja.',moves:'Liigub',look:'vaadata'}
export const words=k=>({...plain,...books[k].words})
export const isBook=k=>typeof k==='string'&&Object.hasOwn(books,k)
export const total=k=>books[k].rules.names.length
export const steps=k=>books[k].steps(total(k))
// The next step for one who has seen n kinds: [kinds, euros] or null.
export const nextStep=(k,n)=>steps(k).find(([m])=>m>n)||null
// Which kinds a hint can still be sold for: not seen and not told. The ones that are about at this season come first.
export function hintable(k,seen,told,now){
  const r=books[k].rules,left=r.names.filter(n=>!seen[n]&&!told.includes(n)),here=left.filter(n=>r.kinds[n].seasons.includes(now.season))
  return here.length?here:left
}
// Whether p {room, x, z} stands at the desk of who sells it: in the seller's room, or in the street within reach of the kiosk.
export const atDesk=(k,p)=>{const b=books[k];return b.room?p.room===b.room:p.room==='city'&&Math.hypot(p.x-b.seller.x,p.z-b.seller.z)<6}
export const cap=s=>s[0].toUpperCase()+s.slice(1)
export const hintText=(k,n)=>{const q=books[k].rules.kinds[n];return cap(q.name)+': '+q.where+'. Aeg: '+q.when+'.'}
