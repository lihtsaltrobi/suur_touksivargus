// B2080: roulette with one zero, pure: the wheel, the places of the cloth a chip may lie on, what each pays, how a hand, an arrow key and a finger find
// them, the hours of a round. For the server (server/casino-roulette.mjs), the page (plugins/kasiino/rulett/) and the tests.
//
// A place is {id, kind, n: the numbers it covers, u, v: where on the drawing of the cloth (1024 × 512, sheet.js cloth)}. What comes back for a chip that
// wins is 36 / numbers covered, the chip itself included, so every place gives the house the same: 1 of 37, 2.7 %.
export const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
export const reds=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
export const colourOf=n=>n===0?'roheline':reds.has(n)?'punane':'must'
// Milliseconds: from the first chip till the bets are closed; from then till the ball lies still; how long the result stays after the bets closed.
export const BETS=20000,LANDS=9600,SHOW=16000,HURRY=6000
// The cloth's cells: the first column's left edge, the first row's upper edge, a cell; the row of dozens and the row of even chances under it.
export const cloth={x:120,y:70,w:64,h:88,zero:70,low:58,edge:74}
const {x:X,y:Y,w:W,h:H,low:D}=cloth,B=Y+3*H

const list=[],put=(id,kind,n,u,v)=>list.push({id,kind,n,u,v})
const at=(col,row)=>col*3+3-row // the number in a column (0…11) and a row (0: the upper one, 3 6 9…)
put('n0','number',[0],X-34,Y+H*1.5)
for(let c=0;c<12;c++){
  const u=X+c*W,m=u+W/2
  for(let r=0;r<3;r++){
    const n=at(c,r),v=Y+r*H
    put('n'+n,'number',[n],m,v+H/2)
    if(r<2)put('s'+(n-1)+'-'+n,'split',[n-1,n],m,v+H)
    if(c)put('s'+(n-3)+'-'+n,'split',[n-3,n],u,v+H/2);else put('s0-'+n,'split',[0,n],u,v+H/2)
    if(r<2&&c)put('c'+(n-4),'corner',[n-4,n-3,n-1,n],u,v+H)
  }
  put('r'+at(c,2),'street',[at(c,2),at(c,1),at(c,0)],m,B)
  if(c)put('l'+at(c-1,2),'line',[0,1,2,3,4,5].map(i=>at(c-1,2)+i),u,B)
}
put('t012','trio',[0,1,2],X,Y+2*H);put('t023','trio',[0,2,3],X,Y+H);put('f0','four',[0,1,2,3],X,B)
const all=Array.from({length:36},(_,i)=>i+1)
for(let r=0;r<3;r++)put('k'+(3-r),'column',all.filter(n=>n%3===(3-r)%3),X+12*W+W/2+5,Y+(r+.5)*H)
for(let i=0;i<3;i++)put('d'+(i+1),'dozen',all.slice(i*12,i*12+12),X+(i*4+2)*W,B+D/2)
;[['low',n=>n<19],['even',n=>n%2===0],['red',n=>reds.has(n)],['black',n=>!reds.has(n)],['odd',n=>n%2===1],['high',n=>n>18]].forEach(([id,f],i)=>put(id,'even',all.filter(f),X+(i*2+1)*W,B+D*1.5))
export const spots=list,spotOf=(m=>id=>m.get(id)||null)(new Map(list.map(s=>[s.id,s])))
// How many chips come back for one that wins; how many are won on top of it.
export const back=s=>36/s.n.length,odds=s=>back(s)-1
export const pays=(n,id,chips)=>{const s=spotOf(id);return s?.n.includes(n)?chips*back(s):0}

// ---- What is said.
const even={low:'Väikesed 1–18',high:'Suured 19–36',even:'Paaris',odd:'Paaritu',red:'Punane',black:'Must'}
export function nameOf(s){
  const n=s.n
  return s.kind==='even'?even[s.id]:s.kind==='dozen'?s.id[1]+'. tosin · '+n[0]+'–'+n[11]:s.kind==='column'?'Tulp · '+n.slice(0,3).join(', ')+' …':
    s.kind==='number'?(n[0]?'Number '+n[0]:'Null'):s.kind==='line'?'Kaks rida · '+n[0]+'–'+n[5]:s.kind==='street'?'Rida · '+n.join(', '):s.kind==='four'?'Esimesed neli · 0, 1, 2, 3':
    {split:'Kahe vahel',trio:'Kolmik',corner:'Nurk'}[s.kind]+' · '+n.join(', ')
}
const ones=['null','üks','kaks','kolm','neli','viis','kuus','seitse','kaheksa','üheksa','kümme']
export const inWords=n=>n<=10?ones[n]:n<20?ones[n-10]+'teist':ones[n/10|0]+'kümmend'+(n%10?' '+ones[n%10]:'')
const big=s=>s[0].toUpperCase()+s.slice(1)
export const calls=n=>big(inWords(n))+(n?', '+colourOf(n)+', '+(n%2?'paaritu':'paaris')+'.':'. Laud läheb majale, nulli panused võidavad.')

// ---- Finding a place. u,v on the drawing; far: how far beside the cloth still counts. The middle of a cell is the number, its edges what lies between.
export function spotAt(u,v,far=16){
  let best=null,near=1e9
  for(const s of list){
    const inside=s.kind==='number'&&s.n[0]?[W/2,H/2]:s.id==='n0'?[36,H*1.5]:s.kind==='column'?[W/2+5,H/2]:s.kind==='dozen'?[W*2,D/2]:s.kind==='even'?[W,D/2]:null
    let d
    if(inside){const x=Math.abs(u-s.u),y=Math.abs(v-s.v);if(x>inside[0]+far||y>inside[1]+far)continue;const over=Math.max(0,x-inside[0])+Math.max(0,y-inside[1]);d=1+over/9}
    else{ // on a line: within a quarter of the cell, along the line within a quarter from its middle
      const x=Math.abs(u-s.u)/(W*.25),y=Math.abs(v-s.v)/(s.v===B?17:H*.23);if(x>1||y>1)continue;d=Math.max(x,y)*.9
    }
    if(d<near){near=d;best=s}
  }
  return best
}
// Broad cells are met anywhere along them.
const wide={dozen:W*1.9,even:W*.9}
// The next place from s when an arrow points to du,dv (one of them 0) on the drawing: the nearest one ahead, sideways steps count for more.
export function next(s,du,dv){
  let best=null,near=1e9
  for(const q of list){
    if(q===s)continue
    const a=(q.u-s.u)*du+(q.v-s.v)*dv,b=Math.max(0,Math.abs((q.u-s.u)*dv)+Math.abs((q.v-s.v)*du)-(dv?wide[q.kind]||0:q.id==='n0'?H:0))
    if(a<3||b>a*2.6+1)continue
    const d=a+b*2.4;if(d<near){near=d;best=q}
  }
  return best||s
}
// The chips one lays.
export const values=[1,5,25,100] // the hall's chips
