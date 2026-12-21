// B1668: the plough's snow bank (sahavall) along a street's kerb in winter, as a low heap of real geometry. Pure, for
// streets.js and the tests.
// rob, of the B1652 painted band at the kerb: "No ei. Vaata mingeid lumise tänava pilte netist." In the photos of
// Tallinn's and Helsinki's winter streets the snow the plough pushes off the carriageway lies between the road and the
// pavement as an irregular ridge with a rounded top, some 40..100 cm high and 50..120 cm wide, cut where people cross
// (zebras, side streets, driveways, bus stops) and piled a little higher beside each cut. So a bank is a row of
// cross sections every BANK.step metres along the kerb, each a five point profile (the road's foot, its steep
// road-facing shoulder, the crest, the gentler shoulder towards the walkers and the pavement's foot), its size jittered
// by a hash of its place in the world (the same for every player, and across the pieces of a street) and over a few
// metres by smooth noise; shrunk to nothing over BANK.end metres at each cut. The sections' vertices are shared, so
// the heap is lit smooth, and it is laid into the tile's surface mesh (no draw call of its own).
// Visual only: walkers and cars do not collide with it (the kerb's lift and the roads stay as they were).

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}

// step: metres between sections; height, width: the crest's height and the heap's width over the kerb's face (metres,
// least and most); road: how far its foot reaches onto the carriageway past the kerb's face; end: metres over which it
// shrinks to nothing at a cut; pile: how much higher it is just beside a cut (the walkers' shovels, the plough's turn),
// at pileAt metres from the cut; room: metres of pavement kept free for walkers (a narrow pavement gets a narrower
// bank); least: a pavement under this (metres) gets no bank; clear: metres kept free round a crossing's stripes, round
// another way's line (past its half width), round a bus or tram stop.
export const BANK={step:1.3,height:[.3,.72],width:[.8,1.3],road:.24,end:1.3,pile:.32,pileAt:1.9,room:1.1,least:1.4,
  clear:{zebra:1.1,way:1.4,stop:9}}

// A hash in [0,1) of a point of the world, to a quarter metre, so neighbouring pieces of a street agree.
export function hashAt(x,z,seed=0){
  let h=Math.imul(Math.round(x*4)|0,374761393)^Math.imul(Math.round(z*4)|0,668265263)^Math.imul(seed+1,1274126177)
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16
  return (h>>>0)/4294967296
}
const cell=(i,j,seed)=>{let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(seed+7,1274126177);h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;return (h>>>0)/4294967296}
// Smooth value noise of the world in [0,1), cells `size` metres across.
export function noiseAt(x,z,size,seed=0){
  const u=x/size,v=z/size,i=Math.floor(u),j=Math.floor(v),fx=u-i,fz=v-j,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz)
  const a=cell(i,j,seed),b=cell(i+1,j,seed),c=cell(i,j+1,seed),d=cell(i+1,j+1,seed)
  return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz
}

// The sections of a bank along a kerb from metres a to b: at(s) the world [x,z] of the kerb's face at s, cut(s) true
// where the bank must leave a gap, room the pavement's width (metres from the kerb's face). Each section: s, its height
// h (0 at a cut), its width w past the kerb's face, how far r its foot reaches onto the road, and lean, the crest's place
// as a share of w (the road side steeper).
export function bankSections(a,b,at,cut,room=3){
  if(!(b>a)||!(room>=BANK.least))return []
  const n=Math.max(1,Math.ceil((b-a)/BANK.step)),out=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n;out.push({s,cut:!!cut(s)})}
  // Metres to the nearest cut on either side, the run's ends counting as none (a street goes on into the next piece).
  let last=-Infinity
  for(const q of out){if(q.cut)last=q.s;q.d=q.s-last}
  last=Infinity
  for(let i=out.length-1;i>=0;i--){const q=out[i];if(q.cut)last=q.s;q.d=Math.min(q.d,last-q.s)}
  const wMax=Math.min(BANK.width[1],Math.max(.45,room-BANK.room))
  for(const q of out){
    const [x,z]=at(q.s),big=noiseAt(x,z,8,1)*.45+noiseAt(x,z,3,2)*.55,j=hashAt(x,z,3)
    const size=clamp(.1+.9*big+.45*(j-.5))
    const grow=q.d<Infinity?1+BANK.pile*Math.exp(-(((q.d-BANK.pileAt)/1.2)**2)):1
    const taper=q.cut?0:q.d<Infinity?smooth(.15,BANK.end,q.d):1
    q.h=(BANK.height[0]+(BANK.height[1]-BANK.height[0])*size)*grow*taper*(1+.45*(hashAt(x,z,11)-.5))
    q.w=Math.min(wMax,BANK.width[0]+(BANK.width[1]-BANK.width[0])*clamp(size+.25*(hashAt(x,z,4)-.5)))*(.55+.45*taper)
    q.r=BANK.road*(.6+.4*hashAt(x,z,5))*taper
    q.lean=.3+.2*hashAt(x,z,6)
    // Lumps: each section's shoulders and crest a little higher or lower, in or out, so the ridge is no tube.
    q.jag=[7,8,9,10].map(k=>hashAt(x,z,k)-.5)
    delete q.cut
  }
  return out
}

// A section's profile across the kerb: [offset past the kerb's face (negative on the road), height over the surface,
// share across (0 the road's foot .. 1 the pavement's foot), share of the crest's height].
export function profile({h,w,r,lean,jag=[0,0,0,0]}){
  const c=Math.min(.45,lean*(1+.5*jag[0]))*w,k1=.62+.45*jag[1],k3=.6+.45*jag[2],top=h*(1+.3*jag[3])
  return [[-r,-.03,0,0],[c*.35-r*.25,Math.min(top*.92,h*k1),.3,k1],[c,top,.5,1],[c+(w-c)*(.5+.2*jag[1]),Math.min(top*.92,h*k3),.72,k3],[w,-.03,1,0]]
}

// The bank's triangles: per section its profile's points (s, offset, height, across, crest share), and the faces as
// index triples into them, between neighbouring sections that hold any snow. Counter-clockwise seen from above when
// the offset grows to the left of the run (the caller flips them for the other side).
export function bankMesh(sections){
  const points=[],faces=[],first=new Map()
  // Only the sections a face uses, each once.
  const base=i=>{
    if(!first.has(i)){first.set(i,points.length);for(const [o,y,c,k] of profile(sections[i]))points.push([sections[i].s,o,y,c,k])}
    return first.get(i)
  }
  for(let i=1;i<sections.length;i++){
    if(Math.max(sections[i-1].h,sections[i].h)<.02)continue
    const a=base(i-1),b=base(i)
    for(let k=0;k<4;k++)faces.push([a+k,b+k,b+k+1],[a+k,b+k+1,a+k+1])
  }
  return {points,faces}
}
