// B2100: the books of what one has seen (birds now; animals and fish can be added as another book here): who sells the book, what a hint
// costs, which prizes there are on the way. Pure: the server (server/nature.mjs) judges by it, the page (nature.js) shows it.
import {project} from './projection.js'
import * as birds from './birds-rules.js'

const spot=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
export const books={
  bird:{
    title:'Linnuraamat',of:'lindu',one:'lind',rules:birds,price:15,hint:6,room:'linnuselts',
    seller:{name:'Linnusilma Selts',town:'Tartu, Veski tänav 4',...spot(26.710093,58.381207)},
    found:'Selle jaoks on olemas Linnuraamat. Seda müüb Linnusilma Selts Tartus.',
    // [how many kinds, euros]: a share of all, so that the steps keep their places when kinds are added.
    steps:n=>[[Math.ceil(n*.3),25],[Math.ceil(n*.6),60],[n,250]],
    prize:'Kuldne binokkel'
  }
}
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
