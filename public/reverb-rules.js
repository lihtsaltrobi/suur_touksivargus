// B1323: the echo of the place. Pure, for reverb.js and the tests. A space is how much of the sound comes back
// (wet), how long it rings (tail, seconds), how soon the first wall answers (slap, seconds, 0 for none), how loud
// that answer is (echo) and how dull the echo is (hz). In the city it is measured from the houses round the player; a room has its own.

// Rooms (rooms.js: p.room is the plugin id, a shop is 'shop-<id>'). A room not named here is a small room.
export const spaces={
  open:{wet:0,tail:.5,slap:0,echo:0,hz:6000},
  yard:{wet:.1,tail:.8,slap:.045,echo:.2,hz:5000},
  room:{wet:.13,tail:.45,slap:0,echo:0,hz:4500},
  studio:{wet:.05,tail:.25,slap:0,echo:0,hz:4000},
  gym:{wet:.18,tail:1.1,slap:0,echo:0,hz:5000},
  hall:{wet:.28,tail:1.9,slap:.06,echo:.3,hz:4500},
  passage:{wet:.3,tail:1.2,slap:.018,echo:.35,hz:5000},
  tunnel:{wet:.4,tail:2.4,slap:.03,echo:.4,hz:4000},
  cave:{wet:.38,tail:3.2,slap:.05,echo:.3,hz:2500},
}
export const rooms={
  tunnel:'tunnel',kaevandus:'cave',varvitehas:'hall',gym:'gym',band:'studio',
  arena:'yard',blocks:'yard',ctf:'yard',horse:'yard',skate:'yard',
  'keskus-viru':'hall','keskus-ylemiste':'hall','keskus-kristiine':'hall','keskus-solaris':'hall','keskus-nautica':'hall','keskus-magistrali':'hall','keskus-rocca':'hall','keskus-t1':'hall', // B1409, B2155, B2336
  rahvamaja:'hall', // B1928
  duel:'open',jaakeegel:'open',laulupidu:'open',hiphop:'open',race:'open',tehvandi:'open',
}
export const roomSpace=id=>spaces[rooms[id]??'room']

// B1776: how much of the echo the spoken words get, next to all other sounds: a street's full tail made the talks boom.
// The first wall's answer, a copy of the word a moment later, they never get.
export const speechShare=kind=>kind==='street'?.15:kind==='passage'?.3:.5
// The answer's delay moves only for a clearly nearer or farther wall: a delay that glides bends the pitch of what is in it.
export const slapStep=(was,want)=>!was||!want||Math.abs(want-was)>Math.max(.012,was*.25)?want:was

// The city. Rays go out from the player in `rays` directions to `reach` metres; each says how far the first
// wall is and how high it stands above the player.
export const rays=16,reach=60
function cross(ax,az,dx,dz,cx,cz,ex,ez){
  // Distance along the ray (a + t·d, |d| = 1) to segment c-e, or Infinity. A wall closer than 5 cm is the one the
  // ray starts on, not one in front of it.
  const ux=ex-cx,uz=ez-cz,den=dx*uz-dz*ux
  if(Math.abs(den)<1e-9)return Infinity
  const wx=cx-ax,wz=cz-az,t=(wx*uz-wz*ux)/den,s=(wx*dz-wz*dx)/den
  return t>.05&&s>=0&&s<=1?t:Infinity
}
export function hit(houses,x,z,dx,dz,max=reach){
  let best=max,top=0
  for(const h of houses){
    if(Math.max(x,x+dx*best)<h.minX||Math.min(x,x+dx*best)>h.maxX||Math.max(z,z+dz*best)<h.minZ||Math.min(z,z+dz*best)>h.maxZ)continue
    const l=h.line
    for(let i=0;i<l.length;i++){const p=l[i],q=l[(i+1)%l.length],t=cross(x,z,dx,dz,p[0],p[1],q[0],q[1]);if(t<best){best=t;top=h.h}}
  }
  return best<max?{d:best,top}:null
}
// The echo of the street from the rays' hits (each {d, high} or null; high: the wall above the player's ears).
// A wall counts for more the nearer and higher it is; walls on both sides of the street (opposite rays) make it
// a canyon, which rings longer and answers back and forth, the louder the narrower.
export function street(hits){
  const n=hits.length
  let closed=0,both=0,near=0,count=0
  const weight=h=>h?Math.min(1,h.high/12)*Math.max(0,1-h.d/50):0
  for(let i=0;i<n;i++){
    const a=weight(hits[i]);closed+=a
    if(i<n/2)both+=Math.min(a,weight(hits[i+n/2]))
    if(a>.1){near+=hits[i].d;count++}
  }
  closed/=n;both/=n/2
  const wet=Math.min(.22,.02+closed*.16+both*.08),tail=Math.min(1.8,.4+closed*1.2+both*1),slap=count&&both>.15?Math.min(.12,2*(near/count)/343):0
  return {wet,tail,slap,echo:slap?Math.min(.35,both*.45):0,hz:5000}
}
// A covered way or a passage under a house.
export const under=(x,z,ways)=>ways.some(w=>{
  if(!w.passage||!w.line)return false
  const r=(w.width||4)/2+.5
  for(let i=1;i<w.line.length;i++){
    const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l))
    if(Math.hypot(ax+dx*t-x,az+dz*t-z)<r)return true
  }
  return false
})
// Stereo noise falling 60 dB over `seconds`, its highs dying sooner. The same seed each time: the room does not
// change its sound between visits. Each channel holds unit energy, so a convolver with normalize off gives back
// the echo about as loud as the sound and `wet` alone sets how loud it is.
// B1982: a convolver takes about 15 MB for each second of its tail, so the last part, fallen by over 42 dB (some 55 dB
// under the sound itself), is left out: it is not heard. The part that stays is the same as before.
export const heard=.7
export function impulse(ctx,seconds,hz){
  const rate=ctx.sampleRate,n=Math.max(64,Math.floor(rate*seconds)),kept=Math.max(64,Math.floor(n*heard)),buf=ctx.createBuffer(2,kept,rate)
  for(let c=0;c<2;c++){
    let seed=c?48271:16807,lp=0
    const d=buf.getChannelData(c)
    for(let i=0;i<kept;i++){
      seed=seed*16807%2147483647
      const f=i/n,k=1-Math.exp(-2*Math.PI*hz*(1-f*.75)/rate)
      lp+=(seed/1073741823.5-1-lp)*k
      d[i]=lp*Math.exp(-6.9*f)*Math.min(1,i/(rate*.004))
    }
    let e=0;for(let i=0;i<kept;i++)e+=d[i]*d[i]
    const k=1/Math.sqrt(e||1);for(let i=0;i<kept;i++)d[i]*=k
  }
  return buf
}
// From a closed vehicle the world's echo is mostly shut out.
// glass: true, or how much of the cabin mix applies (0 to 1, cabin-rules.js, B1330).
export const glassed=(s,glass)=>glass?{...s,wet:s.wet*(1-.7*Math.min(1,+glass))}:s
