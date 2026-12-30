// B2322: what of a row of small grey pictures flickers (dev/flicker.mjs). Pure.
export const RULES={cell:10,least:30,step:22,back:9,most:3}
// frames: [{n: greys, w × h}]. Answers the places [{at: the first picture that is otherwise, long: for how many, x, y (of the whole picture's cells' middle), size, by}]:
// squares of `cell` pixels where at least `least` pixels moved by `step` or more and after at most `most` pictures were within `back` of what they had been.
// A thing that goes by takes longer, or leaves something else behind.
export function find(frames,w,h,{cell,least,step,back,most}=RULES){
  const out=[],across=Math.floor(w/cell),down=Math.floor(h/cell),free=new Int32Array(across*down).fill(-1)
  for(let i=1;i<frames.length-1;i++){
    const was=frames[i-1].n,now=frames[i].n,cells=[]
    for(let cy=0;cy<down;cy++)for(let cx=0;cx<across;cx++){
      const c=cy*across+cx;if(free[c]>=i)continue
      const at=[];let by=0
      for(let y=cy*cell;y<(cy+1)*cell;y++)for(let x=cx*cell;x<(cx+1)*cell;x++){const k=y*w+x,d=Math.abs(now[k]-was[k]);if(d>=step){at.push(k);by+=d}}
      if(at.length<least)continue
      for(let long=1;long<=most&&i+long<frames.length;long++){
        const then=frames[i+long].n;let same=0;for(const k of at)if(Math.abs(then[k]-was[k])<=back)same++
        if(same>=at.length*.85){cells.push({cx,cy,long,size:at.length,by:by/at.length});free[c]=i+long;break}
      }
    }
    // Cells side by side are one place.
    while(cells.length){
      const group=[cells.pop()];for(let k=0;k<group.length;k++)for(let j=cells.length;j--;)if(Math.abs(cells[j].cx-group[k].cx)<2&&Math.abs(cells[j].cy-group[k].cy)<2)group.push(...cells.splice(j,1))
      const n=group.length,size=group.reduce((s,g)=>s+g.size,0)
      out.push({at:i,long:Math.max(...group.map(g=>g.long)),x:Math.round(group.reduce((s,g)=>s+g.cx+.5,0)/n*cell),y:Math.round(group.reduce((s,g)=>s+g.cy+.5,0)/n*cell),size,by:Math.round(group.reduce((s,g)=>s+g.by,0)/n)})
    }
  }
  return out
}
