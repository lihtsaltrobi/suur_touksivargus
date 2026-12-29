// B1982: a grid of squares with what lies in each, in a handful of typed lists. As a Map of lists it was thousands of small things for
// each tile, and what makes a collection of the young long is how many things outlive it. In a square stand the numbers of what lies
// there, in the order they were put; the caller knows what a number means.
// put() all, then seal(), then first(square), of(n), next(n): for(let n=c.first(k);n>=0;n=c.next(n))use(c.of(n)).
export class Cells{
  constructor(){this.last=new Map();this.what=[];this.after=[];this.key=null}
  // One that is already the square's last is not put again.
  put(square,i){
    const {last,what,after}=this,at=what.length,l=last.get(square)
    if(l===undefined)after.push(at)
    else if(what[l]===i)return
    else{after.push(after[l]);after[l]=at} // the last knows the first
    what.push(i);last.set(square,at)
  }
  // Each square's numbers in one row, the last of them as ~number; where a row begins is found by its square.
  seal(){
    const {last,what,after}=this;let bits=1
    while(1<<bits<last.size*2)bits++
    const size=1<<bits,row=new Int32Array(what.length),key=new Int32Array(size),from=new Int32Array(size).fill(-1);let n=0
    this.shift=32-bits
    for(const [square,l] of last){
      let q=Math.imul(square,-1640531527)>>>this.shift
      while(from[q]>=0)q=q+1&size-1
      key[q]=square;from[q]=n
      let i=l;do{i=after[i];row[n++]=what[i]}while(i!==l)
      row[n-1]=~row[n-1]
    }
    this.what=row;this.key=key;this.from=from;this.last=this.after=null
    return this
  }
  first(square){
    const {key,from}=this
    let q=Math.imul(square,-1640531527)>>>this.shift
    while(from[q]>=0){if(key[q]===square)return from[q];q=q+1&key.length-1}
    return -1
  }
  of(n){const i=this.what[n];return i<0?~i:i}
  next(n){return this.what[n]<0?-1:n+1}
}
