// B2147: what of a home lies under its ceiling, and where the lamps hang. Pure, for the room (index.js) and the tests.
// rm: {width, depth, walls}, plan: its floor plan (plugins/maakler/rules.js) or none: one room.
const clear=.45 // from a lamp's middle to a partition
export function rooms(rm,plan=null){
  const W=rm.width/2,D=rm.depth/2,ter=plan?.zones.find(z=>z.kind==='terrass'),hut=plan?.zones.find(z=>z.kind==='saun')
  const back=ter?ter.z+ter.d/2:-D,front=D,lamps=[]
  const zones=(plan?.zones||[]).filter(z=>z.kind!=='terrass'&&z.kind!=='köögiNurk')
  const within=(x,z,q,by)=>Math.abs(x-q.x)<q.w/2+by&&Math.abs(z-q.z)<q.d/2+by
  for(const q of zones.length?zones:[{x:0,z:0,w:rm.width,d:rm.depth}]){
    // A lamp for every four metres or so; an old one-room home has its one bulb.
    const n=v=>plan?.worn?1:Math.max(1,Math.round(v/4)),nx=n(q.w),nz=n(q.d)
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=q.x+((i+.5)/nx-.5)*q.w,z=q.z+((j+.5)/nz-.5)*q.d
      if(q!==hut&&hut&&within(x,z,hut,clear)||(rm.walls||[]).some(b=>within(x,z,b,clear)))continue
      lamps.push({x,z,r:q===hut?.14:.26,wood:q===hut,kind:q.kind})
    }
  }
  return {back,front,lamps}
}
