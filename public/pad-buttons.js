// Button indexes of the Gamepad API's standard mapping, named after the PlayStation pad (Xbox: A, B, X, Y in their place).
export const B={cross:0,circle:1,square:2,triangle:3,l1:4,r1:5,l2:6,r2:7,create:8,options:9,l3:10,r3:11,up:12,down:13,left:14,right:15,ps:16,touchpad:17}
const names={
  xbox:['A','B','X','Y','LB','RB','LT','RT','View','☰','LS','RS','▲','▼','◀','▶','Xbox','Touchpad'],
  ps:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','▲','▼','◀','▶','PS','Touchpad']
}
// B2140: the player's own order (pad-panel.js): moved[i] is the button of the pad that does what i does. A swap table, so
// that no action is ever lost. Everything reads the pad and names its buttons through these.
export const count=18
export const moved=Array.from({length:count},(_,i)=>i)
export const movable=i=>i>=0&&i<16&&i!==B.options // ☰ stays, so that there is always a way to the settings
// While the panel asks for a button of the pad (pad-panel.js): take(button) gets the next one pressed, and the game none.
export const catcher={take:null}
// The mark on the pad of what does the work of button i.
export const mark=(i,xbox)=>names[xbox?'xbox':'ps'][moved[i]]
export const cap=(i,xbox)=>names[xbox?'xbox':'ps'][i]
// Both makers' marks, for a list read without a pad in the hand.
export const both=i=>mark(i,true)===mark(i,false)?mark(i,true):mark(i,true)+' / '+mark(i,false)
export const swapped=(list,a,b)=>{const m=[...list];if(movable(a)&&movable(b)){[m[a],m[b]]=[m[b],m[a]]}return m}
export const plain=()=>Array.from({length:count},(_,i)=>i)
// A kept order, if it is one: every button once, those that stay in their place.
export const clean=list=>Array.isArray(list)&&list.length===count&&new Set(list).size===count&&list.every((v,i)=>Number.isInteger(v)&&v>=0&&v<count&&(v===i||movable(i)&&movable(v)))?[...list]:plain()
export const isPlain=()=>moved.every((v,i)=>v===i)
export function order(list){clean(list).forEach((v,i)=>{moved[i]=v})}
// The pad as the game reads it, into arrays made once.
export function read(g,down,value){
  for(let i=0;i<count;i++){const b=g.buttons[moved[i]];down[i]=!!b?.pressed;if(value)value[i]=b?.value||0}
}
// B2088: a press shorter than one picture. The game reads the pad once a picture; with a slow one a quick press began and ended in
// between and nothing happened. between(g) looks in the meantime, late(down,was) gives what it saw to the next picture as pressed.
const tapped=Array(count).fill(false)
export function between(g){for(let i=0;i<count;i++)if(g.buttons[moved[i]]?.pressed)tapped[i]=true}
export function late(down,was){for(let i=0;i<count;i++){if(tapped[i]&&!was[i])down[i]=true;tapped[i]=false}}
if(typeof document!=='undefined')try{order(JSON.parse(localStorage.getItem('padOrder')||'null'))}catch{}
export function keep(list){order(list);try{isPlain()?localStorage.removeItem('padOrder'):localStorage.setItem('padOrder',JSON.stringify(moved))}catch{}}
