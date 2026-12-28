// B1982: the open ends of a search over the streets, the cheapest first: cost and key each in a list of their own, not a list
// for each pair, of which one search over a town makes ten thousand. Of two that cost the same it gives the one that the plain
// heap of pairs gave. pop() answers the key; its cost stands in cost until the next.
export function heap(){
  const costs=[],keys=[],last=new Float64Array(1)
  return {
    get size(){return costs.length},
    get cost(){return last[0]},
    push(c,k){
      let i=costs.length;costs.push(c);keys.push(k)
      while(i){
        const up=(i-1)>>1
        if(costs[up]<=c)break
        costs[i]=costs[up];keys[i]=keys[up];i=up
      }
      costs[i]=c;keys[i]=k
    },
    pop(){
      const top=keys[0];last[0]=costs[0]
      const c=costs.pop(),k=keys.pop(),n=costs.length
      if(n){
        let i=0
        for(;;){
          const l=2*i+1,r=l+1
          let m=i,low=c
          if(l<n&&costs[l]<low){m=l;low=costs[l]}
          if(r<n&&costs[r]<low)m=r
          if(m===i)break
          costs[i]=costs[m];keys[i]=keys[m];i=m
        }
        costs[i]=c;keys[i]=k
      }
      return top
    }
  }
}
