// B2417: Kivivise, a stone from the end of Sääretirp towards Saaremaa. A run-up, an angle and a moment: a mark goes up and down between AIM.low and AIM.high while the arm
// swings, and the second press lets go. The server (server/hiiu-throw.mjs) takes the run, the place and the heading from its own copy of the thrower and works out the
// rest here; a page only draws the same flight. Pure.
import {headingOf} from './facing.js'

// The line lies across the slope five metres from the water; every throw is measured from it, straight out to the south.
export const line={x:-111085,z:75077,half:7}
export const south=headingOf(0,1)
// Where one may hold a stone: the run-up and a few metres round it.
export const onField=(x,z)=>Math.abs(x-line.x)<16&&z>line.z-34&&z<line.z+7
export const clear=[0,9,18,26].map(d=>[line.x,line.z-d,9]) // kept free of boulders: [x, z, r]
export const board={x:line.x+8.4,z:line.z-17,a:headingOf(1,.15)}
// The stones: each in a heap of its own beside the run-up. base and run: metres a second standing still, and more for each of the run-up.
export const stones=[
  {id:'munakas',name:'Munakas',hint:'lendab kõrgelt ja kaugele',base:13.5,run:1.6,size:.17,best:42,x:line.x-9,z:line.z-21},
  {id:'lutsukivi',name:'Lutsukivi',hint:'madalalt visates hüppab vee peal',base:12,run:1.35,size:.15,best:10,flat:true,x:line.x-9,z:line.z-17.6},
  {id:'rahn',name:'Päris suur kivi',hint:'hiidudele',base:4,run:.55,size:.5,best:42,x:line.x-9.3,z:line.z-14}
]
export const stoneOf=id=>stones.find(s=>s.id===id)||null
export const reach=1.9
export const heapBy=(x,z)=>stones.find(s=>Math.hypot(s.x-x,s.z-z)<reach)||null
export const AIM={low:-10,high:80,period:2100}
export const RUN=6.6 // as fast as a run-up counts
// The angle t ms after the arm began: up and down, slowest nowhere.
export function angleAt(t){const k=((t%AIM.period)+AIM.period)%AIM.period/AIM.period;return AIM.low+(AIM.high-AIM.low)*(k<.5?k*2:2-k*2)}
const CELLS=15
export function bar(t){const d=angleAt(t),i=Math.min(CELLS-1,Math.floor((d-AIM.low)/(AIM.high-AIM.low)*CELLS));return '·'.repeat(i)+'●'+'·'.repeat(CELLS-1-i)+' '+Math.round(d)+'°'}

const g=9.81,HAND=2.2 // the hand over the sea
// The flight by itself: how far it goes from the hand and its arcs [{t, T, a, b, vy, h}]: from second t for T, from a to b metres, starting h high with vy.
// wind: how hard it blows (0 to about 2); tail: the part of it towards Saaremaa, -1 to 1.
export function flight({kind,run,deg,wind=0,tail=0}){
  // With the whole body behind it only when the arm is just right: each degree beside that costs.
  const s=stoneOf(kind),v=(s.base+s.run*Math.max(0,Math.min(RUN,run)))*(.86+.16*Math.exp(-Math.abs(deg-s.best)/7)),r=deg*Math.PI/180,vy=v*Math.sin(r),T=(vy+Math.sqrt(Math.max(0,vy*vy+2*g*HAND)))/g
  const vx=Math.max(.5,v*Math.cos(r)+(s.size>.3?0:tail*wind*1.6)),arcs=[{t:0,T,a:0,b:vx*T,vy,h:HAND}]
  let hops=0
  if(s.flat){
    const good=Math.max(0,1-Math.abs(deg-10)/15);hops=Math.floor(10*good*(.4+.6*Math.min(RUN,run)/RUN)*(1-.4*Math.min(1.2,wind)))
    let l=vx*.42;for(let i=0;i<hops;i++){const q=arcs.at(-1),D=l/(vx*.93**(i+1));arcs.push({t:q.t+q.T,T:D,a:q.b,b:q.b+l,vy:g*D/2,h:0});l*=.86}
  }
  const q=arcs.at(-1);return {far:q.b,time:q.t+q.T,hops,arcs}
}
// Where a stone is t seconds after it left the hand: metres out and metres over the sea; out is filled.
export function along(f,t,out){let q=f.arcs[0];for(const a of f.arcs)if(a.t<=t)q=a;const k=Math.min(q.T,Math.max(0,t-q.t));out.far=q.a+(q.b-q.a)*k/q.T;out.up=q.h+q.vy*k-g/2*k*k;out.done=t>=f.time;return out}

// What becomes of a throw. back: metres from the thrower to the line (below nought: over it); off: how far the heading is from south, in radians.
// {fail} with the kind of mishap, or {m: metres from the line}.
export function judge({kind,run,deg,back,off,wind,tail}){
  const f=flight({kind,run,deg,wind,tail}),o=Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))
  if(deg<0)return {fail:'varvas',f}
  if(deg>70)return {fail:'pea',f}
  if(o>1.15)return {fail:'maa',f}
  if(back<-.3)return {fail:'jalad',f}
  const m=Math.round((f.far*Math.cos(o)-Math.max(0,back))*10)/10
  return m<1?{fail:'lyhike',f}:{m,f}
}
export const mishaps={
  varvas:['Otse varbale. Saaremaa ei märganud midagi.','Kivi läks alla. Seal oli su jalg.'],
  pea:['Otse üles. Kivi tuli tagasi, talle meeldib Hiiumaal.','Väga kõrge vise. Kaugus: sinu pea.'],
  maa:['Saaremaa on teises suunas. Kivi jäi koju.','Hiiumaa sai kivi tagasi. Aitäh.'],
  jalad:['Üle joone. Jalad märjad, vise ei lähe kirja.','Joon oli seal taga. Kala ehmus.'],
  lyhike:['Kivi ei jõudnud jooneni. Joon tuli poolele teele vastu.']
}
// What is said of a good one.
export function word(m,kind){
  if(kind==='rahn')return m<9?'Mürts. Nii suurega viskasid ainult hiiud.':'Suur kivi ja '+comma(m)+' m. Kas sul hiide suguvõsas on?'
  const left=Math.max(0,Math.round((STRAIT-m)/100)/10)
  return comma(m)+' m. '+(m<20?'Kajakas vaatas ja läks edasi.':m<40?'Saaremaani jäi '+comma(left)+' km.':m<58?'Väga korralik. Saaremaani jäi ikka '+comma(left)+' km.':'Saaremaal pandi igaks juhuks kiiver pähe.')
}
export const STRAIT=17500 // metres over to Saaremaa from here
export const comma=v=>String(Math.round(v*10)/10).replace('.',',')
export const least=1,most=90
