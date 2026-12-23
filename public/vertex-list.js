// B1745: the vertices of a road mesh as they are laid, in one growing Float32Array instead of eight lists of numbers:
// a tile lays some ten thousand, and the lists were a good part of the memory thrown away while a tile was built.
// sizes: how many numbers each attribute has, in the order add() takes them; at most 16 together.
export function vertexList(sizes,room=2048){
  const width=sizes.reduce((s,n)=>s+n,0)
  let a=new Float32Array(room*width),at=0
  const list={
    count:0,
    add(...v){list.put(v)},
    put(v){
      if(at+width>a.length){const b=new Float32Array(a.length*2);b.set(a);a=b}
      for(let k=0;k<width;k++)a[at+k]=v[k]
      at+=width;list.count++
    },
    // The numbers of attribute k of every vertex, one after another.
    take(k){
      const size=sizes[k],n=list.count,out=new Float32Array(n*size)
      let from=0
      for(let i=0;i<k;i++)from+=sizes[i]
      for(let i=0,p=from,q=0;i<n;i++,p+=width)for(let e=0;e<size;e++)out[q++]=a[p+e]
      return out
    },
    // B1837: the numbers are in the geometry now. Whoever keeps a function of the builder (the traffic asks the street
    // surface what is under it) would keep this copy of a whole tile too.
    drop(){a=new Float32Array(width);at=0;list.count=0}
  }
  return list
}
