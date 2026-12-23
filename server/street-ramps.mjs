// B1927: the street that goes on from a measured deck, or leaves it. A way rides a deck only while all of it lies on it
// (grades.js carrier()), so a side street, a slip road or the next piece of the road lay on the ground from the point it
// shares with the way on the deck: a hand lower beside a ramp at the ground, metres lower on a viaduct. It comes down as a
// deck of its own: level for as long as it is still on the deck it leaves, then on a slope until it meets the ground.
// Pure: what is known of the map comes in as functions, as in foot-ramps.mjs.
const long=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]),same=(p,q)=>Math.abs(p[0]-q[0])<.06&&Math.abs(p[1]-q[1])<.06
const STEP=2,most=220,flat=4
export const slopes=[1/16,1/12,1/8,1/6],least=.03
const street=w=>!w.bridge&&!w.passage&&w.width>=4&&w.line?.length>1

// From p at height top down every street that lies on the ground there. ways(p): the ways with a point at p; base(x,z):
// the ground and the streets on it; own(way,p): the height of a way that rides a deck at p, or null; over(x,z,h): the
// height of the wide deck there that is close to h, or null. Returns [{way, width, line:[[x,z,h],…]}] or null: at this
// slope a street would come to another deck, a bridge or its end in the air.
export async function streetDown(p,top,slope,{ways,base,own,over}){
  const out=[],used=new Set(),todo=[{p,h:top,gone:0}],edge=(a,b)=>[a,b].map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).sort().join(' ')
  while(todo.length){
    const {p:from,h:start,gone}=todo.shift()
    if(start-await base(...from)<=least)continue
    for(const w of await ways(from)){
      if(w.passage||w.width<4||await own(w,from)!=null)continue
      if(w.bridge)return null
      for(let i=0;i<w.line.length;i++)if(same(w.line[i],from))for(const line of [w.line.slice(i),w.line.slice(0,i+1).reverse()]){
        if(line.length<2||used.has(edge(line[0],line[1])))continue
        const pts=[[...from,start]]
        // Level for half its width past the deck too: two branches turn away from it there, and the deck ends square.
        let h=start,s=gone,down=false,rest=gone?0:w.width/2
        for(let k=1;k<line.length&&!down;k++){
          const [a,b]=[line[k-1],line[k]],l=long(a,b),n=Math.max(1,Math.ceil(l/STEP))
          used.add(edge(a,b))
          for(let e=1;e<=n&&!down;e++){
            const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n,mid=await base(x,z),d=await over(x,z,h)
            // Over the ground at both its edges, on a cross slope up to a hand and a half.
            let g=mid
            if(d==null&&h-mid<1)for(const o of [w.width/2,-w.width/2])g=Math.max(g,Math.min(mid+.4,await base(x-(b[1]-a[1])/l*o,z+(b[0]-a[0])/l*o)))
            s+=l/n
            if(d==null&&rest>0){rest-=l/n;h=Math.max(g,h)}
            else h=d??Math.max(g,h-slope*l/n)
            down=d==null&&h<=g+least&&'ground'
            pts.push([x,z,down?h=g:h])
          }
          if(down){
            // On along the ground a little: there it eases into the street over its whole width.
            for(let j=k,at=pts.at(-1),left=flat;j<line.length&&left>.1;j++){
              const l=long(at,line[j]),m=Math.min(l,left)
              if(m>.1){const x=at[0]+(line[j][0]-at[0])*m/l,z=at[1]+(line[j][1]-at[1])*m/l;pts.push(at=[x,z,await base(x,z)]);left-=m}
              if(m<l||(await ways(line[j])).length>1)break
            }
            break
          }
          if(s>most)return null
          const met=(await ways(b)).filter(o=>o!==w&&!o.passage&&o.width>=4)
          let on=null
          for(const o of met)on=await own(o,b)??on
          if(on!=null){if(Math.abs(on-h)>.3)return null;pts.at(-1)[2]=on;down=true} // it comes to a deck again
          else if(met.length)todo.push({p:b,h,gone:s})
          else if(k===line.length-1)return null
        }
        out.push({way:w,width:w.width,line:pts,landed:down==='ground'})
      }
    }
  }
  return out
}
export async function streetRamps(p,top,map){
  for(const slope of slopes){const found=await streetDown(p,top,slope,map);if(found)return found}
  return []
}
// The heights a street has where it leaves a deck, as a line of the tile's grades: a deck its way rides from end to end
// though it runs on (abut). It starts a hand's breadth back, so the point they share is on it.
export function streetLine({way,width,line,landed},id){
  const keep=[line[0]]
  for(let k=1;k<line.length;k++){
    const a=keep.at(-1),b=line[k],c=line[k+1]
    if(c){
      const l=long(a,b),m=long(a,c),f=m?l/m:0
      if(m<40&&Math.hypot(a[0]+(c[0]-a[0])*f-b[0],a[1]+(c[1]-a[1])*f-b[1])<.03&&Math.abs(a[2]+(c[2]-a[2])*f-b[2])<.015)continue
    }
    keep.push(b)
  }
  const [a,b]=keep,l=long(a,b)||1,total=Math.ceil(line.reduce((s,q,k)=>k?s+long(line[k-1],q):0,0))
  keep[0]=[a[0]-(b[0]-a[0])*.05/l,a[1]-(b[1]-a[1])*.05/l,a[2]]
  return {kind:'deck',default:true,ramp:true,id,name:way.name||'street',width:Math.max(5,width+1),blend:[0,landed?+Math.min(6,total*.6).toFixed(1):0],abut:[total,total],line:keep.map(([x,z,h])=>[+x.toFixed(2),+z.toFixed(2),+h.toFixed(2)])}
}
