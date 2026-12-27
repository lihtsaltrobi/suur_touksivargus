// B1982: the long lists of numbers a tile's walls, roofs and wall parts are written into while it is built. As plain arrays they grew
// from nothing for every tile, each time copied into a bigger one and the old one thrown away: a tenth of what a drive threw away, and
// the browser stops the picture to clear that up. Here the numbers go into the lists of the tiles before.
import {BufferAttribute} from './vendor/three.module.min.js'

const none=new Float64Array(0),spare=[],KEEP=8*1048576 // bytes kept for the next tiles
let kept=0
export class Pile{
  constructor(){this.a=none;this.length=0}
  // One to four numbers.
  push(p,q,r,s){
    let n=this.length
    if(n+4>this.a.length)this.grow()
    const a=this.a
    a[n++]=p
    if(q!==undefined){a[n++]=q;if(r!==undefined){a[n++]=r;if(s!==undefined)a[n++]=s}}
    this.length=n
  }
  three(l){this.push(l[0],l[1],l[2])}
  // Room for more: `most` numbers at least.
  grow(most=this.length+4){
    const old=this.a
    let next=null
    if(old===none&&spare.length){next=spare.pop();kept-=next.byteLength}
    if(!next||next.length<most){const bigger=new Float64Array(Math.max(1024,most,old.length*2,next?next.length*2:0));next=bigger}
    next.set(old.length>this.length?old.subarray(0,this.length):old);this.a=next
  }
  get numbers(){return this.a.subarray(0,this.length)}
  // Empties it, its room is for the next one.
  clear(){
    if(this.a!==none&&kept+this.a.byteLength<=KEEP){spare.push(this.a);kept+=this.a.byteLength}
    this.a=none;this.length=0
  }
}
export const spareBytes=()=>kept
export const floats=(pile,size)=>new BufferAttribute(new Float32Array(pile.numbers),size)
// The corners of triangles, in the smallest numbers they fit (as three.js setIndex() does with a list).
export function indexed(pile){
  const l=pile.numbers;let most=0
  for(let i=0;i<l.length;i++)if(l[i]>most)most=l[i]
  return new BufferAttribute(most>=65535?new Uint32Array(l):new Uint16Array(l),1)
}
