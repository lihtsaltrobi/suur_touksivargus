// B1767: where the poles of the traffic lights stand. jams-rules.js stopLines() puts them on the kerbs of each arm of each
// node by that arm's width alone; a big junction is several nodes with carriageways side by side, so many of those spots
// lay on another carriageway, and two or three poles stood for one light. Here every pole goes to free ground beside the
// road its drivers come by, one for each way in; the walk heads go to the ends of the crossing that is there, and an
// arm without a crossing has none. Pure, for road-art.js and the tests.

export const CLEAR=.25,TWIN=4,APART=.8
const facing=(a,b)=>Math.cos(a-b)>.7
// The spots tried for a car light, nearest first, as [metres right of the drivers, metres back from the line]: its own
// kerb and a little past it (an island beside a slip road), the kerb on the left, then further back along the road.
function* besides(width){
  for(let k=0;k<=5;k+=.5)yield [k,0]
  for(let k=0;k<=3;k+=.5)yield [-width-1.4-k,0]
  for(let b=2;b<=12;b+=2){for(let k=0;k<=3;k+=.5)yield [k,b];for(let k=0;k<=2;k+=.5)yield [-width-1.4-k,b]}
  for(let k=5.5;k<=14;k+=.5)yield [k,0]
}
// lights: the junctions (stopLines(), and lightsOf() out on a street); covered(x, z, self, margin): the asphalt there
// (streets.js); crossings: as walkers use them (crossings-rules.js walkOf). Sets arm.off where an arm needs no pole of
// its own, moves the others, and gives each junction its walk heads. The order is by place, not by tile, so two tiles
// that both know a junction agree.
export function settle(lights,covered,crossings=[]){
  const set=[],order=[...lights].sort((a,b)=>a.x-b.x||a.z-b.z)
  const free=(x,z,over)=>!covered(x,z,{bridge:over},-CLEAR)&&!set.some(o=>Math.hypot(o.x-x,o.z-z)<APART)
  const twin=(kind,x,z,a)=>set.some(o=>o.kind===kind&&Math.hypot(o.x-x,o.z-z)<TWIN&&facing(o.a,a))
  for(const s of order)for(const arm of s.arms){
    const p=arm.pole
    if(!p||arm.off)continue
    const rx=Math.cos(p.a),rz=-Math.sin(p.a),bx=Math.sin(p.a),bz=Math.cos(p.a),width=p.width||7
    let at=null
    if(!twin('car',p.x,p.z,p.a))for(const [k,b] of besides(width)){
      const x=p.x+rx*k+bx*b,z=p.z+rz*k+bz*b
      if(free(x,z,p.over)){at={x,z};break}
    }
    if(!at||twin('car',at.x,at.z,p.a)){arm.off=true;continue}
    p.x=at.x;p.z=at.z;set.push({kind:'car',x:at.x,z:at.z,a:p.a})
  }
  for(const s of order){
    const heads=[]
    for(let i=0;i<(s.walks||[]).length;i+=2){
      const [one,two]=[s.walks[i],s.walks[i+1]]
      if(!two){heads.push(one);continue}
      // The crossing on this arm: near the pair's middle, on its side of the
      // junction and across the same road.
      const mx=(one.x+two.x)/2,mz=(one.z+two.z)/2,fx=Math.sin(one.a),fz=Math.cos(one.a);let best=null,bd=s.mid?4:14
      for(const c of crossings){
        const d=Math.hypot(c.x-mx,c.z-mz)
        if(d<bd&&Math.abs(c.dx*fz-c.dz*fx)>.8&&(s.mid||(c.x-s.x)*(mx-s.x)+(c.z-s.z)*(mz-s.z)>0)){bd=d;best=c}
      }
      if(!best&&!s.mid)continue
      for(const h of [one,two]){
        const c=best||{x:mx,z:mz,dx:fz,dz:-fx,hw:Math.hypot(one.x-mx,one.z-mz)-.9,half:1.5}
        // Out from the road at this end, beside the stripes; a head looks back across at the other kerb.
        const nx=-c.dz,nz=c.dx,sign=nx*Math.sin(h.a)+nz*Math.cos(h.a)<0?1:-1,ox=nx*sign,oz=nz*sign,a=Math.atan2(-ox,-oz)
        let at=null
        for(let k=.9;k<=3.9&&!at;k+=.5)for(const l of [c.half+.4,-c.half-.4]){
          const x=c.x+ox*(c.hw+k)+c.dx*l,z=c.z+oz*(c.hw+k)+c.dz*l
          if(free(x,z,h.over)){at={x,z};break}
        }
        if(!at||twin('walk',at.x,at.z,a))continue
        set.push({kind:'walk',...at,a});heads.push({...h,...at,a})
      }
    }
    s.walks=heads
  }
  return lights
}
