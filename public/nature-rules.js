// B2100: the books of what one has seen (birds, and the fish of B2105; animals can be added as another book here): who sells the book, what a hint
// costs, which prizes there are on the way. Pure: the server (server/nature.mjs) judges by it, the page (nature.js) shows it.
import {project} from './projection.js'
import * as birds from './birds-rules.js'
import * as fish from './fish-book-rules.js'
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
  // B2105. words: where the book of fish says it otherwise (nature-book.js, server/nature.mjs); quiet: the card of the catch tells of a new kind.
  fish:{
    title:'Kalaraamat',of:'kala',one:'kala',rules:fish,pictures:'fish',price:15,hint:6,room:'meremuuseum',lead:'Juhata muuseumi juurde',quiet:true,
    seller:{name:'Meremuheum',town:'Tallinn, Vesilennuki tänav 6',x:hx,z:hz},
    found:'Selle jaoks on olemas Kalaraamat. Seda müüb Meremuheum Tallinnas Lennusadamas.',kept:'Püütu on juba kirjas.',
    steps:n=>[[Math.ceil(n*.3),25],[Math.ceil(n*.6),60],[n,250]],
    prize:'Kuldne õngekonks',
    words:{seen:'Püütud',all:'Kõik püütud!',un:'veel püüdmata',alt:'püüdmata',no:'Püütu läheb siiski kirja.',moves:'Võtab',look:'püüda'}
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
export const cap=s=>s[0].toUpperCase()+s.slice(1)
export const hintText=(k,n)=>{const q=books[k].rules.kinds[n];return cap(q.name)+': '+q.where+'. Aeg: '+q.when+'.'}
