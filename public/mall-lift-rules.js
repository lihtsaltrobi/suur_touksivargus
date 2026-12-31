// B1969: the shared lift of a shopping centre (mall-rules.js m.lift, the car lift-rules.js keeps under the centre's id):
// pure numbers and rules. u and v are metres from the shaft's middle, u towards its doors (+x of the centre), v = z.
import {lookedOn} from './lift-panel.js'

export const half=.75,high=2.25 // of the opening
export const carOf=m=>({u0:-m.lift.w/2,u1:m.lift.w/2,v0:-m.lift.d/2,v1:m.lift.d/2,h:2.85})
export const indexOf=(m,n)=>m.levels.findIndex(l=>l.n===n)
export const heights=m=>m.levels.map((_,i)=>i*m.h)
export const inCar=(m,u,v,r=0)=>Math.abs(u)<m.lift.w/2-r&&Math.abs(v)<m.lift.d/2-r
// Before the doors, near enough to call.
export const before=(m,u,v)=>u>=m.lift.w/2-.1&&u<m.lift.w/2+2.4&&Math.abs(v)<1.7
// Where the server lets one call from: a little further, for a message on its way.
export const by=(m,u,v)=>u>=m.lift.w/2-.4&&u<m.lift.w/2+4&&Math.abs(v)<3
export const step=m=>({u:m.lift.w/2+.9,v:0}) // where one is put who may not stay in the shaft
// The doors shut on somebody in the opening: into the car when they are over its sill, else out.
export const aside=(m,u,v)=>{const s=m.lift.w/2;return Math.abs(u-s)<.42&&Math.abs(v)<half+.1?s+(u<s?-.45:.45):null}
// A leaf (side -1 or 1) slides behind the pane beside the opening and folds up as wide as that: its middle and width.
export const leaf=(m,side,open)=>{const a=open*half,b=half+open*(m.lift.d/2-half);return {v:side*(a+b)/2,w:b-a-.012}}

// ---- The panel on the car's back wall, a row for each level, the highest on top; narrow, for an upright phone.
// Higher for more than five levels, so that the buttons keep apart.
export const panel=m=>{const h=1.56+.2*Math.max(0,m.levels.length-5);return {u:-m.lift.w/2+.08,v:0,y:1.45,w:.94,h,note:.08-h/2}}
const short={'Toidupood ja teenused':'Toidupood','Laikmaa käik':'Laikmaa uks','Peahall ja toidutänav':'Peahall, uksed','Mood ja vaba aeg':'Mood','Raamatud ja kohvik':'Raamatud'}
export function buttons(m){
  const n=m.levels.length,h=panel(m).h/2,gap=Math.min(.23,(2*h-.76)/Math.max(1,n-1))
  const out=[...m.levels].reverse().map((l,i)=>({id:String(l.n),to:n-1-i,text:short[l.title]||l.title,title:l.title,v:-.33,y:h-.22-i*gap}))
  return [...out,{id:'open',open:true,v:-.33,y:.28-h},{id:'bell',bell:true,v:.1,y:.28-h}]
}
export const lookedAt=(m,list,...look)=>lookedOn(panel(m),list,...look)
// Without a look at one: to the level with the most street doors; from there one up, or down when it is the last.
export function usual(m,n){
  const count=m.levels.map(l=>m.doors.filter(d=>d.level===l.n).length),main=count.indexOf(Math.max(...count))
  return n!==main?main:main+1<m.levels.length?main+1:main-1
}
export const label=b=>b.to!==undefined?b.id+'. korrus · '+b.title:b.open?'Hoia uksi lahti':'Helista kella'
// The number key of a level: its own digit, the minus sign for the one below the street, and pressed there (at: the level's id) for the next one down.
export const keyed=(list,code,at)=>{
  const n=/^(?:Digit|Numpad)(\d)$/.exec(code)?.[1]??(/^(Minus|NumpadSubtract|Slash)$/.test(code)?at==='-1'&&list.some(b=>b.id==='-2')?'-2':'-1':null)
  return n===null?null:list.find(b=>b.id===n)||null
}
export const small=['Muusika on täpselt nii pikk kui sõit.','Kõik vaatavad numbrit. Number vaatab vastu.','Keegi lõhnab nagu uus parfüüm. Tasuta näidis.','Klaasist lift. Kõht jääb korra korruse võrra maha.','Kott ütleb: „Aitab küll.“ Rahakott noogutab.']
