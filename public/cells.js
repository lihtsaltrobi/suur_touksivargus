// B1982: what a tile's build gathers and keeps, in a handful of typed lists. As objects and lists of their own it was thousands of small
// things for each tile, and what makes a collection of the young long is how many things outlive it.

// Numbers gathered one after another: room(k) gives the place of k more in .list, done(kind) the finished list. They are gathered in a
// long one that is used again and again.
const spare=[]
export class Pile{
  constructor(){this.list=spare.pop()||new Float64Array(8192);this.size=0}
  room(k){
    const at=this.size
    this.size+=k
    if(this.size>this.list.length){const more=new Float64Array(2*this.size);more.set(this.list);this.list=more}
    return at
  }
  push(v){const at=this.room(1);this.list[at]=v}
  done(kind=Float64Array){
    const out=new kind(this.size)
    for(let i=0;i<out.length;i++)out[i]=this.list[i]
    if(spare.length<8)spare.push(this.list)
    this.list=null;return out
  }
}
// A grid of squares with what lies in each: numbers, in the order they were put; the caller knows what a number means.
// put() all, then seal(), then first(square), of(n), next(n): for(let n=c.first(k);n>=0;n=c.next(n))use(c.of(n)).
export class Cells{
  constructor(){this.pile=new Pile();this.what=this.key=this.from=null;this.shift=0}
  put(square,i){const at=this.pile.room(2),{list}=this.pile;list[at]=square;list[at+1]=i}
  // Each square's numbers in one row, the last of them as ~number; where a row begins is found by its square. One that is put
  // twice in a row in a square stands there once.
  seal(){
    const all=this.pile.done(Int32Array);let bits=4
    while(1<<bits<all.length)bits++ // as many places as were put at least, and there are fewer squares than that
    const size=1<<bits,mask=size-1,shift=this.shift=32-bits,key=this.key=new Int32Array(size),from=this.from=new Int32Array(size).fill(-1),count=new Int32Array(size),last=new Int32Array(size)
    let n=0
    for(let i=0;i<all.length;i+=2){
      const square=all[i],v=all[i+1]
      let q=Math.imul(square,-1640531527)>>>shift
      while(count[q]&&key[q]!==square)q=q+1&mask
      if(count[q]&&last[q]===v){all[i+1]=-1;continue}
      key[q]=square;last[q]=v;count[q]++;n++;all[i]=q
    }
    const row=this.what=new Int32Array(n)
    for(let q=0,at=0;q<size;q++)if(count[q]){from[q]=at;at+=count[q];last[q]=from[q]}
    for(let i=0;i<all.length;i+=2){const v=all[i+1];if(v>=0)row[last[all[i]]++]=v}
    for(let q=0;q<size;q++)if(count[q])row[last[q]-1]=~row[last[q]-1]
    this.pile=null;return this
  }
  first(square){
    const {key,from}=this,mask=key.length-1
    let q=Math.imul(square,-1640531527)>>>this.shift
    while(from[q]>=0){if(key[q]===square)return from[q];q=q+1&mask}
    return -1
  }
  of(n){const i=this.what[n];return i<0?~i:i}
  next(n){return this.what[n]<0?-1:n+1}
}
