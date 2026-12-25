// B1996, B1997: run in the page by shove-check.mjs and topple-check.mjs: a place for a crash, and the player into a vehicle there.
// A straight level piece of street with nothing on it; or a house wall with open ground before it, a little askew.
export const find=async wall=>{
  const {G,floor,town,p}=await import('./game.js'),{inside}=await import('./city.js'),{paving}=await import('./surface.js')
  const all=G.walls.concat([...town.tiles.values()].flatMap(t=>t.props||[])).filter(b=>Math.hypot((b.x??(b.minX+b.maxX)/2)-p.x,(b.z??(b.minZ+b.maxZ)/2)-p.z)<400),free=(x,z)=>!all.some(b=>b.h>floor(x,z)+.4&&inside(b,x,z,1.9))
  if(wall){
    let best=null
    for(const b of G.walls)if(b.line&&Math.hypot(b.minX-p.x,b.minZ-p.z)<220)for(let i=1;i<b.line.length;i++){
      const [a,c]=b.line[i-1],[d,e]=b.line[i],L=Math.hypot(d-a,e-c);if(L<10||best&&L<=best.L)continue
      for(const s of [1,-1]){
        const nx=(e-c)/L*s,nz=-(d-a)/L*s,X=(a+d)/2,Z=(c+e)/2,k=.35,ux=-nx*Math.cos(k)-nz*Math.sin(k),uz=-nz*Math.cos(k)+nx*Math.sin(k)
        let ok=!!paving(X-ux*6,Z-uz*6)&&!!paving(X-ux*14,Z-uz*14);for(let u=2.6;u<34&&ok;u+=1.2)ok=free(X-ux*u,Z-uz*u)&&Math.abs(floor(X-ux*u,Z-uz*u)-floor(X-ux*3,Z-uz*3))<1.2
        if(ok)best={L,x:X-ux*31,z:Z-uz*31,ux,uz,to:24.5}
      }
    }
    return best
  }
  let best=null
  for(const t of town.tiles.values())for(const w of t.ways||[])if(w.width>=5)for(let i=1;i<w.line.length;i++){
    const [a,b]=w.line[i-1],[c,d]=w.line[i],L=Math.hypot(c-a,d-b);if(L<75||Math.hypot(a-p.x,b-p.z)>260)continue
    const ux=(c-a)/L,uz=(d-b)/L,x=a-uz*1.5,z=b+ux*1.5;let ok=true,lo=1e9,hi=-1e9
    for(let u=0;u<75&&ok;u+=1.5){const h=floor(x+ux*u,z+uz*u);lo=Math.min(lo,h);hi=Math.max(hi,h);ok=free(x+ux*u,z+uz*u)}
    if(ok&&(!best||hi-lo<best.d))best={x,z,ux,uz,d:hi-lo,to:26}
  }
  return best
}
export const sit=async([type,x,z,a,id])=>{
  const {p,floor,net,G,w}=await import('./game.js')
  window.__cut?.stop?.('check');G.keys.clear()
  if(p.ride){const key='ride:'+G.rideId;await new Promise(done=>{test.breakables.leave();const t=setInterval(()=>{if(!p.ride){clearInterval(t);done()}},30)});await new Promise(done=>net.change({[key]:null},done,done))}
  Object.assign(p,{x,z,a,y:floor(x,z)+.09,fall:0});if(!type)return net.id
  let got=false;for(let i=0;i<8&&!got;i++){got=await test.breakables.enter(type,x,z,a,id+Math.random().toString(36).slice(2,6));if(!got)await new Promise(r=>setTimeout(r,500))}
  if(!got)throw Error('did not get into '+type)
  Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:0,side:0,yaw:0,wear:0});return net.id
}
