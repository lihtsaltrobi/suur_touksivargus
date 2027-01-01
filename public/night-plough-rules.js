// B2280: the snow plough's night round: the city's contractor lends a tractor, one pushes a real street clear up one side and down the
// other, and what was cleared is paid. Pure: the page (night-plough.js), the server (server/night-plough.mjs), the simulation
// (dev/night-plough-sim.mjs) and the tests use the same functions. The snow, the blade and the banks are those of the clearing firm
// (plough-ground-rules.js), the streets come from tools/night-plough-places.mjs, the cars that wait under the snow are work for the
// shovel (lumi-rules.js digs).
import {streets} from './night-plough-places.js'
import {bent,shapeOf,angleAt,world,cells,whole,blade,EDGE,C} from './plough-ground-rules.js'
import {headingOf} from './facing.js'
import {digs} from './lumi-rules.js'

// Minutes of the city's clock: work is given from `from` to `last`, at `to` it ends. The snow comes down from `snow` on, `rise` minutes a
// layer; in the morning the rest of the city's machines take it off, `thaw` minutes a layer.
export const NIGHT={from:22*60,last:3*60,to:6*60,snow:20*60,rise:16,thaw:8}
export const DEPTH=6,WIDE=1.7,LANE=1.72 // layers of a night's snow; half the blade's width, the middle of each way: metres
export const TOP=4.6,enough=.85
// far: a driver who goes that many metres from the street has left; idle: nobody at the wheel; gone: no connection, off: too far away (ms).
export const reach={see:210,hear:250,talk:3,take:14,back:20,warn:90,far:160}
// clean: how long a cleared street stays so, layer: between two layers after it.
export const times={idle:5*60e3,gone:75e3,off:8e3,clean:5*60e3,layer:25e3}
// metre: euros for a metre of street cleared on both sides; past: for each parked car on the way; done: as many times that again for a street
// that is whole with the tractor back, so that stopping half way never pays as well; the rest comes off, down to `least` of it.
export const pay={metre:.0248,past:.02,done:1.5,car:1,post:1,least:.3,most:60}

const texts={
  vasara:{who:'Teemeister Uno',ask:'Lumi tuli tööle varem kui mina. Traktor on soe, tänav mitte.',thanks:'Nii sirge vall. Peaaegu kahju, et hommikul keegi sinna pargib.'},
  kungla:{who:'Teemeister Õie',ask:'Siin on maja iga aken rõdu eest. Lükka vaikselt ja ära puuduta autosid, need on tundlikumad kui omanikud.',thanks:'Ükski aken ei läinud lahti. See on Kalamajas kiitus.'},
  videviku:{who:'Teemeister Raivo',ask:'Autosid on siin rohkem kui tänavat. Kes mahub läbi, see saab raha.',thanks:'Mahtusid läbi! Eelmine jäi kevadeni.'},
  kivimurru:{who:'Teemeister Salme',ask:'Pikk tänav, lai sahk, lühike öö. Kohvi joome siis, kui valmis.',thanks:'Käib küll. Kohv sai vahepeal otsa, raha mitte.'}
}
// Why there is no work now, by the word of the server (why below).
export const refusals={
  suvi:'Lumi on puhkusel. Tule talvel, siis on meil mõlemal tööd.',
  paev:'Sahk käib öösel. Tule kella 22 ja 3 vahel, päeval on autod ees.',
  hiline:'Enne hommikut sa enam valmis ei jõua. Tule õhtul kell 22.',
  puhas:'See tänav on juba lükatud. Küsi mõnest teisest linnaosast.',
  kinni:'Siin juba lükatakse. Kaks sahka sellele tänavale ei mahu.'
}
export const ends={
  hommik:'Kell sai kuus ja linn tahab sõita. Maksan selle eest, mis on lükatud.',
  sulas:'Lumi sulas enne, kui sina jõudsid. Lükatu eest maksan ikka.',
  kaugel:'Läksid liiga kaugele, viisin traktori ise tagasi.',
  seisis:'Traktor jäi seisma, viisin selle ise tagasi.',
  pooleli:'Pool tööd on ka töö. Maksan lükatud osa eest.'
}
export const scraped={auto:['Riivasid autot. Omanik magab veel õnnelikult.','See peegel oli enne pikem.','Auto sai uue triibu.'],post:['Puitpost andis alla.','Post seisis siin esimesena.']}

const place=q=>{
  const s=bent({kind:'tee',counts:3.5,...q,...texts[q.id],name:q.title,things:[...q.cars.map(([u,v,w,d])=>({kind:'auto',u,v,w,d})),...q.digs.map(o=>({kind:'kaeve',soft:true,u:o.u,v:o.v,w:4.4,d:1.6})),...q.posts.map(([u,v])=>({kind:'post',slim:true,u,v,w:.16,d:.16}))]})
  s.digs=digs.filter(o=>o.street===q.id);return s
}
export const routes=streets.map(place),byId=Object.fromEntries(routes.map(s=>[s.id,s])),isRoute=k=>typeof k==='string'&&Object.hasOwn(byId,k)
// Where the tractor waits, its nose up the street, and the foreman, who looks at it.
export const START=-7
export function tractorAt(s){const [x,z]=world(s,START,LANE),a=angleAt(s,0);return {x,z,a:headingOf(Math.cos(a),Math.sin(a))}}
export function bossAt(s){const [x,z]=world(s,...s.boss),t=tractorAt(s);return {x,z,a:headingOf(t.x-x,t.z-z)}}

// The way of a good driver: the middle of one's own half, nearer to the middle of the street past a car: ROOM metres are left to it, since a
// tractor at full speed strays up to half a metre from the line (dev/night-plough-check.mjs --only wheel). dir: 1 up, -1 back; gives v.
const ROOM=.65
const ways=new Map()
export function lane(s,u,dir){
  const key=s.id+dir;let l=ways.get(key)
  if(!l){
    l=Float32Array.from({length:Math.ceil(s.len)+41},(_,i)=>{let v=LANE;for(const t of s.things)if(!t.soft&&t.v*dir>0){const past=Math.abs(i-20-dir*1.2-t.u)-t.w/2;if(past<13)v=Math.min(v,Math.abs(t.v)-t.d/2-WIDE-ROOM+Math.max(0,past-3)*.18)}return v*dir})
    ways.set(key,l)
  }
  const i=Math.max(0,Math.min(l.length-1.001,u+20)),k=Math.floor(i);return l[k]+(l[k+1]-l[k])*(i-k)
}

// ---- The night. m: the city's minutes.
export const isNight=m=>m>=NIGHT.from||m<NIGHT.to
export const offers=m=>m>=NIGHT.from||m<NIGHT.last
// How many layers the sky has laid by now (and the morning not taken).
export function level(m){
  if(m>=NIGHT.snow)return Math.min(DEPTH,Math.floor((m-NIGHT.snow)/NIGHT.rise)+1)
  return m<NIGHT.to?DEPTH:Math.max(0,DEPTH-1-Math.floor((m-NIGHT.to)/NIGHT.thaw))
}
export const sides=s=>{let q=seen.get(s.id);if(!q){const kind=shapeOf(s);q=new Uint8Array(kind.length);for(let k=0;k<q.length;k++)if(kind[k]===1)q[k]=(k%s.nv-EDGE+.5)*C>s.wide/2?2:1;seen.set(s.id,q)}return q}
const seen=new Map()
// How much of a street is clear: all of it, the side to the right on the way up, the side to the right on the way back.
export function done(s,g){
  const side=sides(s),all=[0,0,0],ok=[0,0,0]
  for(let k=0;k<side.length;k++){const i=side[k];if(i){all[i]++;if(g.cells[k]<=blade.left)ok[i]++}}
  return {share:(ok[1]+ok[2])/(all[1]+all[2]),up:ok[2]/all[2],back:ok[1]/all[1]}
}
export const bare=s=>({cells:new Uint8Array(cells(s)),hit:whole(s)})
export function laid(s,n){const g=bare(s),kind=shapeOf(s);if(n>0)for(let k=0;k<kind.length;k++)if(kind[k]===1||kind[k]===3)g.cells[k]=n;return g}
// One layer more on the street, and one less of everything; true while something changed.
export function fall(s,g){const kind=shapeOf(s);let any=false;for(let k=0;k<kind.length;k++)if(kind[k]&1&&g.cells[k]<DEPTH){g.cells[k]++;any=true}return any}
export function thaw(s,g){let any=false;const c=g.cells;for(let k=0;k<c.length;k++)if(c[k]){c[k]=c[k]>DEPTH?Math.floor(c[k]*.8):c[k]-1;any=true}return any}
// The same on the page, by the word the server sends.
export const sky={fall,thaw}

// ---- The pay: for the part that was not clear before; a scraped car or post takes from it. whole: the round was driven to its end.
const gross=s=>s.len*pay.metre+s.things.filter(t=>t.kind==='auto').length*pay.past
export const fullPay=s=>Math.floor(gross(s)*(1+pay.done)+1e-9)
export function payFor(s,r,whole=false){
  const all=Math.min(pay.most,gross(s)*(whole&&r.best>=enough?(1-Math.min(1,r.start))*(1+pay.done):Math.max(0,r.best-r.start)))
  return Math.floor(Math.max(all*pay.least,all-r.cars*pay.car-r.posts*pay.post)+1e-9)
}
export const payText=()=>{const l=routes.map(fullPay);return '€'+Math.min(...l)+'–€'+Math.max(...l)}


// ---- What to do next, for the line of the task. d: done(); u: metres up the street; down: whether the blade is.
export function next(s,d,u,down){
  if(d.share>=enough||d.up>=enough&&d.back>=enough)return {k:'tagasi',text:'Vii traktor tagasi: '+s.who}
  const pct=' · puhas '+Math.floor(d.share*100)+'%'
  if(!down)return {k:'alla',text:'Lase sahk alla ja lükka: '+s.title+pct}
  if(d.up<enough-.15&&(u<s.len-12||d.up<.3))return {k:'yles',text:'Lükka lumi paremale: '+s.title+pct+(u>0&&u<s.len?' · '+Math.round(s.len-u)+' m':'')}
  return {k:'alla2',text:(d.back<.05?'Keera otsas ringi ja lükka teine pool puhtaks':'Lükka teine pool puhtaks: '+s.title)+pct}
}
