// B1735: a list asked again and again which of its items may lie at a point. Each square cell of `size` metres keeps,
// the first time a point of it is asked, the items whose box touches it, in the list's own order; the caller tests
// those as it did the whole list. box(item): [x0,x1,z0,z1], outside which the item can never matter. A box not
// known (NaN) lies everywhere. The items must not move; whoever holds the cells drops them together with the list.
export function cells(list,box,size=16){
  const boxes=list.map(box),kept=new Map()
  return (x,z)=>{
    const i=Math.floor(x/size),j=Math.floor(z/size),k=i*262144+j
    let near=kept.get(k)
    if(!near){
      const x0=i*size,x1=x0+size,z0=j*size,z1=z0+size
      kept.set(k,near=list.filter((_,n)=>{const b=boxes[n];return !(b[0]>x1||b[1]<x0||b[2]>z1||b[3]<z0)}))
    }
    return near
  }
}
