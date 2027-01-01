// B2378: ground that is no lawn, painted into a tile's own ground map (ground-paint-rules.js) along a line, as wide as it is told: the white shingle of a spit with the sea's
// weed cast up on it, the brown needles of a trodden pine wood, a manor's gravel, bare sand. Pure, by the place alone, so two tiles agree on their seam.
// A patch: {kind, line: [[x,z]…], half: metres to each side, soft: over how many it fades}.
const rgb=hex=>[hex>>16&255,hex>>8&255,hex&255]
// base and its two other tones; grass: how much of the ground's own green comes through in soft masses.
export const kinds={
  shingle:{base:rgb(0xb7b3a7),tones:[rgb(0xa39d8f),rgb(0xc8c5bb)],grass:.55,weed:rgb(0x59402f)},
  needles:{base:rgb(0x7d6549),tones:[rgb(0x68553c),rgb(0x8c7353)],grass:.45},
  gravel:{base:rgb(0xb5aa95),tones:[rgb(0xa89d88),rgb(0xc2b8a5)],grass:0},
  sand:{base:rgb(0xd2c3a1),tones:[rgb(0xc4b48f),rgb(0xdccfb1)],grass:.3}
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const toLine=(line,x,z)=>{
  let d=Infinity;for(let i=1;i<line.length||i===1&&line.length===1;i++){const [a,b]=line[i-1],[c,e]=line[i]||line[0],l=(c-a)**2+(e-b)**2||1e-9,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/l));d=Math.min(d,Math.hypot(x-a-t*(c-a),z-b-t*(e-b)))}
  return d
}
// The patches that reach a tile whose west/north edge is x0,z0, each with its line cut to what does; null when none.
export function bareAt(list,x0,z0){
  const out=[]
  for(const p of list){
    const m=p.half+(p.soft||2)+3,hit=(a,b)=>Math.max(a[0],b[0])>x0-m&&Math.min(a[0],b[0])<x0+300+m&&Math.max(a[1],b[1])>z0-m&&Math.min(a[1],b[1])<z0+300+m
    if(p.line.length<2){if(hit(p.line[0],p.line[0]))out.push(p);continue}
    let run=null;for(let i=1;i<p.line.length;i++)if(hit(p.line[i-1],p.line[i])){if(run)run.push(p.line[i]);else out.push({...p,line:run=[p.line[i-1],p.line[i]]})}else run=null
  }
  return out.length?out:null
}
// Lays the patches over the colour c (sRGB 0..255) at x,z. noise: the ground paint's own; edge: metres to the sea's line, or null.
export function bareTint(list,x,z,c,noise,edge=null){
  for(const p of list){
    const soft=p.soft||2,d=toLine(p.line,x,z)+3.2*(noise(x/7+3.3,z/7+8.1)-.5)*Math.min(1,soft/2);if(d>p.half+soft)continue
    const q=kinds[p.kind],fine=noise(x/2.3+5,z/2.3+9),broad=noise(x/13+21,z/13+4),green=q.grass*smooth(.5,.85,noise(x/9+61,z/9+17)*.7+.3*fine)*smooth(0,p.half,d+p.half*.25)
    const w=(1-smooth(p.half-soft*.2,p.half+soft,d))*(1-green),t=q.tones[broad<.5?0:1],u=Math.abs(broad-.5)*1.3,tone=.95+.1*fine
    for(let k=0;k<3;k++)c[k]+=((q.base[k]+(t[k]-q.base[k])*u)*tone-c[k])*w
    if(q.weed&&edge!=null&&edge<9){
      // Two or three lines of it, as the last storms left them.
      const at=1.5*noise(x/8+31,z/8+2)+edge,s=Math.max(1-Math.abs(at-3.1)/.95,(1-Math.abs(at-6.4)/.8)*smooth(.35,.6,noise(x/17+9,z/17+40)));if(s>0){const m=Math.min(.85,s*1.5)*smooth(.2,.45,noise(x/5+71,z/5+13));for(let k=0;k<3;k++)c[k]+=(q.weed[k]*(.85+.3*fine)-c[k])*m}
    }
  }
  return c
}
