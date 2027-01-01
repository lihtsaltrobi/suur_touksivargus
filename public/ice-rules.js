// B2379: ice on the sea that carries: where it lies, how thick it is, what it bears, and how it groans, cracks and breaks under somebody.
// A sheet is one field of such ice. What a road over it allows is not here (ice-road-rules.js): whoever lays ice somewhere else brings a
// shape and the causes that strain it, and has the same groans, cracks and holes (docs/ice-road.md). Pure: the server keeps the sheets
// (server/ice.mjs), every page has a copy of what it says, and sea.js and city.js ask lies() where there is ice instead of water.
import {noiseAt} from './snow-bank-rules.js'

// Annex 1 of the Estonian regulation on public ice roads (docs/ice-road.md): tonnes, cm of whole ice, cm where there are open cracks.
export const annex=[[.1,11],[.5,20],[1,22],[1.5,23],[2.5,24,27],[3,26,30],[3.5,28,32],[5,34,38],[6.5,39,42],[8.5,45,48],[10,48,52],[12,53,57],[16,61,66],[20,68,74],[25,76,83]]
// The heaviest row of the table that so many cm bear, in tonnes: what a sign says. 0: nobody goes.
export function bears(cm,cracked=false){let t=0;for(const [m,whole,open] of annex)if(cm>=(cracked?open??whole+3:whole))t=m;return t}

// Heights and metres. The top of the ice is so high over the water.
export const TOP=.22
// strain 0..1 of somebody: from groan it is heard, from crack it is seen, at 1 the ice under them gives way; open seconds later there is a hole.
export const steps={groan:.3,crack:.6,open:2.6}
export const heal=.1 // a second, when nothing strains it
export const LAST={crack:6*60e3,hole:5*60e3} // ms until the frost has closed it
export const HOLE={least:3.4,most:6.5}
export const holeOf=t=>Math.min(HOLE.most,HOLE.least+.35*Math.max(0,t-1))
// How strongly somebody of t tonnes strains the ice by what they do: half a tonne and less does nothing by how it goes.
export const burden=t=>t<.5?0:Math.min(1.6,.55+.3*t)
// More than it bears: seconds count, whatever else one does.
export const over=(t,limit)=>t>limit?Math.min(.45,.05+.25*(t/Math.max(.1,limit)-1)):0

// One step of dt seconds: rate: the sum of what strains it (a second), cap: how far that alone may go. Gives the new strain.
export function bend(strain,rate,dt,cap=1){
  if(rate<=0||strain>cap)return Math.max(rate>0?cap:0,strain-heal*dt)
  return Math.min(cap,strain+rate*dt)
}
export const stageOf=s=>s>=1?3:s>=steps.crack?2:s>=steps.groan?1:0

// ---- What a page or the server knows of the sheets. shape(x,z): whether the ice of this sheet may be there; box: round all of it.
const sheets=[]
export function lay(o){
  const s={id:o.id,shape:o.shape,box:o.box,on:false,thick:0,since:0,until:0,cracks:[],holes:[],changes:0,...o}
  const i=sheets.findIndex(q=>q.id===s.id);if(i<0)sheets.push(s);else sheets[i]=s
  return s
}
export const sheetOf=id=>sheets.find(s=>s.id===id)
export const all=sheets
export const within=(s,x,z)=>x>s.box[0]&&x<s.box[2]&&z>s.box[1]&&z<s.box[3]
export const holeAt=(s,x,z,more=0)=>{for(let i=0;i<s.holes.length;i++){const h=s.holes[i],dx=x-h.x,dz=z-h.z,r=h.r+more;if(dx*dx+dz*dz<r*r)return h}return null}
// The sheet whose ice carries at x,z now, or null: loops and no lists, for it is asked for every foot and wheel near a shore.
export function lies(x,z){
  for(let i=0;i<sheets.length;i++){const s=sheets[i];if(s.on&&x>s.box[0]&&x<s.box[2]&&z>s.box[1]&&z<s.box[3]&&!holeAt(s,x,z)&&s.shape(x,z))return s}
  return null
}

// How much snow lies on the ice: 0 where the wind has swept it bare, 1 under a drift. What one sees and what the tyres feel.
export function snowy(x,z){const k=noiseAt(x,z,46,3)*.65+noiseAt(x,z,15,8)*.35,f=Math.max(0,Math.min(1,(k-.4)/.22));return f*f*(3-2*f)}

// ---- How a crack looks: the same lines on every page, from its number. Points [x, z, half width] from its middle, in arms.
export const dice=(n,k)=>{let h=Math.imul(n|0,374761393)+Math.imul(k|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
export function crackLines(c){
  const arms=[],n=c.step>=3?7:c.step===2?5:3,long=c.step>=3?17:c.step===2?12:7
  for(let i=0;i<n;i++){
    let a=c.a+i*2*Math.PI/n+(dice(c.i,i)-.5)*.7,x=0,z=0
    const l=long*(.55+.6*dice(c.i,i+20)),arm=[[0,0,.05+.04*c.step]],m=6
    for(let k=1;k<=m;k++){a+=(dice(c.i,i*16+k+40)-.5)*.9;x-=Math.sin(a)*l/m;z-=Math.cos(a)*l/m;arm.push([x,z,(.05+.04*c.step)*(1-k/(m+.4))])}
    arms.push(arm)
    if(c.step>1){const [u,v]=arm[3],b=a+(dice(c.i,i+300)>.5?.9:-.9),e=l*.35;arms.push([[u,v,.05],[u-Math.sin(b)*e*.5,v-Math.cos(b)*e*.5,.04],[u-Math.sin(b+.3)*e,v-Math.cos(b+.3)*e,.01]])}
  }
  return arms
}
// The ragged edge of a hole: the radius towards an angle, 0.86 to 1 of its r, so that what one sees as ice carries.
export const rim=(h,k,n)=>h.r*(.9+.1*dice(h.i,k%n))
