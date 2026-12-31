// B2084: who is where in the casino, pure: the guests' rounds, the staff's posts, the hours of the stage. Everything follows from the shared clock, so
// everybody sees the same people and nothing is sent. A guest has a few places of their own (nobody else ever sits there), stays a while at each and walks
// from one to the next; the ways are found on a grid between the solid things (routes), once, before anybody is seen.
import {L,M,sea,deep,isBelow,low,high,stairs,onDeck,machines,stools,chairs,rouletteSeats,rouletteDealer,jackSeats,jackDealer,pokerSeats,pokerDealer,put} from './plan.js'

export const PACE=1.15,MOST=36,FEW=9 // guests on a computer and on a phone
const R=Math.PI/2,deck=L.deck
// ---- The places. how: 'sit' (at a table), 'play' (at a machine), 'bar', 'rest' (an armchair), 'lean' (at the gallery's rail), 'stand'; y: how low one
// sits, up: on the gallery.
const all=(list,how,y,more={})=>list.map(q=>({x:q.x,z:q.z,a:q.a,how,y,up:!!q.up,...more}))
const tables=[...L.roulette.flatMap(t=>all(rouletteSeats(t),'sit',-.12)),...L.jack.flatMap(t=>all(jackSeats(t),'sit',-.12))]
const cards=L.poker.tables.flatMap(t=>all(pokerSeats(t),'sit',-.12)),slots=all(machines.map(m=>m.seat),'play',-.31),bar=all(stools,'bar',-.08),rest=all(chairs,'rest',-.46)
const rail=[-5.2,-3.4,.2,4.4,9.2].flatMap(z=>[-1,1].map(s=>({x:s*(L.rail+.42),z:z+s*.3,a:s*R,how:'lean',y:0,up:true})))
const stand=[[-2.6,12.4,2.6],[-1.9,11.8,-.9],[2.9,8.6,.5],[9.9,7.2,.6],[-9.6,-4.9,.4],[4.2,-7.4,-.3],[-1.4,-7.7,0],[1.6,-7.5,.1],[-4.9,20.6,-1.2],[3.4,24.2,.5]].map(([x,z,a])=>({x,z,a,how:'stand',y:0,up:false}))
export const spots={tables,cards,slots,bar,rest,rail,stand}
// The rounds: which places a guest has. Every list is dealt out from its beginning in strides, so that neighbours are different people's.
const deal=(list,step)=>list.map((_,i)=>list[i*step%list.length])
const piles={t:deal(tables,11),c:deal(cards,5),s:deal(slots,9),b:deal(bar,5),r:deal(rest,7),l:deal(rail,3),d:deal(stand,3)}
const plans=['tb','ts','tr','sb','tl','cb','st','tc','sr','td','bl','st','ct','rb','sd','tl','ts','cr'] // two or three stays, by the piles' letters
export const guests=(()=>{
  const left=Object.fromEntries(Object.entries(piles).map(([k,v])=>[k,[...v]])),take=k=>left[k].shift()||Object.values(left).sort((a,b)=>b.length-a.length)[0].shift()
  return Array.from({length:MOST},(_,i)=>{const list=[...plans[i%plans.length]].map(take);if(i%3===0)list.push(take('s'));return {i,seed:i*7+3,stays:list,stay:list.map((q,j)=>(q.how==='stand'||q.how==='lean'?35:q.how==='sit'?140:95)+(i*37+j*53)%60),legs:[],from:[],round:0,late:(i*61)%400}})
})()

// ---- Ways. A grid of cells .3 m; blocked is where a body does not fit between what is solid.
const C=.3,X0=-22.5,Z0=-26,W=Math.ceil(45/C),D=Math.ceil(54/C),BODY=.27
const cell=(x,z)=>Math.round((z-Z0)/C)*W+Math.round((x-X0)/C)
function inBox(b,x,z,r){
  if(b.line)return Math.hypot(x-(b.minX+b.maxX)/2,z-(b.minZ+b.maxZ)/2)<(b.maxX-b.minX)/2+r
  const dx=x-b.x,dz=z-b.z,c=b.c??Math.cos(b.a||0),s=b.s??Math.sin(b.a||0),u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<b.w/2+r&&Math.abs(v)<b.d/2+r
}
function gridOf(solids,open,body){const g=new Uint8Array(W*D);for(let j=0;j<D;j++)for(let i=0;i<W;i++){const x=X0+i*C,z=Z0+j*C;g[j*W+i]=!open(x,z)?1:0}
  for(const b of solids){const r=body,h=b.line?(b.maxX-b.minX)/2:Math.hypot(b.w,b.d)/2,x=b.line?(b.minX+b.maxX)/2:b.x,z=b.line?(b.minZ+b.maxZ)/2:b.z;for(let j=Math.max(0,Math.floor((z-h-r-Z0)/C));j<=Math.min(D-1,Math.ceil((z+h+r-Z0)/C));j++)for(let i=Math.max(0,Math.floor((x-h-r-X0)/C));i<=Math.min(W-1,Math.ceil((x+h+r-X0)/C));i++)if(inBox(b,X0+i*C,Z0+j*C,r))g[j*W+i]=1}
  return g}
const grids=new Map()
function pair(body){return [gridOf(low,(x,z)=>!(Math.abs(x)>stairs.x0-.1&&Math.abs(x)<stairs.x1+.2&&z<stairs.z1+.1&&z>L.back-.1),body),gridOf(high,(x,z)=>onDeck(x,z)&&!(Math.abs(x)<stairs.x1&&z>L.back-.1&&z<stairs.z1+.2),body)]}
const grid=(up,body=BODY)=>{let g=grids.get(body);if(!g)grids.set(body,g=pair(body));return g[up?1:0]}
// B2234: the VIP floor lies outside the grid: it has one of its own, with everything moved to the middle.
const deeps=new Map(),moved=b=>b.line?{...b,minX:b.minX-M.x,maxX:b.maxX-M.x,minZ:b.minZ-M.z,maxZ:b.maxZ-M.z}:{...b,x:b.x-M.x,z:b.z-M.z}
const deepGrid=(body=BODY)=>{let g=deeps.get(body);if(!g)deeps.set(body,g=gridOf(deep.map(moved),(x,z)=>Math.abs(x)<M.X&&Math.abs(z)<M.Z||Math.abs(x)<1.3&&z<0&&z>-M.Z-2.6,body));return g}
export const walkable=(x,z,up)=>isBelow(x,z)?!deepGrid()[cell(x-M.x,z-M.z)]:!grid(up)[cell(x,z)]
const clear=(g,a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.1);for(let i=1;i<n;i++){const t=i/n;if(g[cell(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)])return false}return true}
// The nearest free cell to a place (a chair stands in the way of itself).
function freed(g,q){let best=null,far=9;for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){const x=Math.round((q.x+i*C-X0)/C)*C+X0,z=Math.round((q.z+j*C-Z0)/C)*C+Z0,d=Math.hypot(x-q.x,z-q.z);if(!g[cell(x,z)]&&d<far){far=d;best={x,z}}}return best}
// The way from a to b on one floor: corners only; null when there is none. body: half as wide as who walks. A breadth-first wave with diagonals (A* gains little in so small a room).
export function way(a,b,up=false,body){
  if(!isBelow(a.x,a.z))return found(a,b,grid(up,body))
  const to=(q,s)=>({...q,x:q.x+s*M.x,z:q.z+s*M.z});return found(to(a,-1),to(b,-1),deepGrid(body))?.map(q=>to(q,1))||null
}
function found(a,b,g){
  const s=freed(g,a),e=freed(g,b);if(!s||!e)return null
  const from=new Int32Array(W*D).fill(-1),cost=new Float32Array(W*D).fill(1e9),goal=cell(e.x,e.z),start=cell(s.x,s.z);let near=0
  // Buckets by whole steps: cheap and exact enough.
  const wave=[[start]];cost[start]=0;from[start]=start
  for(let k=0;k<wave.length;k++)for(const c of wave[k]||[]){if(Math.round(cost[c]*2)<k)continue;if(c===goal){near=1;break}const i=c%W,j=c/W|0
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const n=c+dj*W+di;if(i+di<0||i+di>=W||j+dj<0||j+dj>=D||g[n]||di&&dj&&(g[c+di]||g[c+dj*W]))continue;const v=cost[c]+(di&&dj?1.414:1);if(v<cost[n]-1e-4){cost[n]=v;from[n]=c;(wave[Math.round(v*2)]??=[]).push(n)}}}
  if(!near&&from[goal]<0)return null
  const back=[];for(let c=goal;;c=from[c]){back.push({x:X0+c%W*C,z:Z0+(c/W|0)*C});if(c===from[c])break}back.reverse()
  const out=[back[0]];let i=0;while(i<back.length-1){let j=back.length-1;while(j>i+1&&!clear(g,back[i],back[j]))j--;out.push(back[j]);i=j}
  if(!g[cell(a.x,a.z)])out.shift();if(!g[cell(b.x,b.z)]&&out.length)out.pop() // free places need no step aside
  return [{x:a.x,z:a.z},...out,{x:b.x,z:b.z}]
}
// Between floors by the stairs on the nearer side; points carry how high they are.
const foot=s=>({x:s*(stairs.x0-.75),z:(stairs.z0+stairs.z1)/2}),head=s=>({x:s*(stairs.x1+.65),z:(stairs.z0+stairs.z1)/2})
export function route(a,b,body){
  const lift=(p,h)=>p&&p.map(q=>({...q,y:h}));if(a.up===b.up)return lift(way(a,b,a.up,body),a.up?deck:0)
  const up=a.up?a:b,down=a.up?b:a,s=up.x<0?-1:1,one=lift(way(down,foot(s),false,body),0),two=lift(way(head(s),up,true,body),deck);if(!one||!two)return null
  const path=[...one,{x:s*stairs.x0,z:foot(s).z,y:0},{x:s*stairs.x1,z:foot(s).z,y:deck},...two];return a.up?path.reverse():path
}
const long=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)+Math.abs((b.y||0)-(a.y||0))*.5
export const lengthOf=p=>{let s=0;for(let i=1;i<p.length;i++)s+=long(p[i-1],p[i]);return s}
// Works out the ways of the first n guests; a leg a step.
export function* routes(n=MOST){
  for(const q of guests.slice(0,n)){if(q.legs.length)continue
    const legs=[];for(let j=0;j<q.stays.length;j++){const p=route(q.stays[j],q.stays[(j+1)%q.stays.length])||[q.stays[j],q.stays[(j+1)%q.stays.length]].map(e=>({x:e.x,z:e.z,y:e.up?deck:0}));legs.push({p,l:lengthOf(p)});yield}
    let t=0;q.from=q.stays.map((_,j)=>{const at=t;t+=q.stay[j]+legs[j].l/PACE;return at});q.round=t;q.legs=legs}
}
// Where guest q is at second t; o gets x, y (of the floor), z, dx, dz, a, how ('walk' or the place's), low (how low one sits), leg.
export function whereIs(q,t,o){
  let u=((t+q.late)%q.round+q.round)%q.round,j=q.from.length-1;while(j&&u<q.from[j])j--;u-=q.from[j]
  const s=q.stays[j];if(u<q.stay[j]){o.x=s.x;o.z=s.z;o.y=s.up?deck:0;o.a=s.a;o.how=s.how;o.low=s.y;o.leg=j;return o}
  let d=(u-q.stay[j])*PACE;const {p}=q.legs[j];o.how='walk';o.low=0;o.leg=j
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=long(a,b);if(d<=l||i===p.length-1){const k=l?Math.min(1,d/l):1;o.x=a.x+(b.x-a.x)*k;o.y=a.y+(b.y-a.y)*k;o.z=a.z+(b.z-a.z)*k;o.dx=b.x-a.x;o.dz=b.z-a.z;return o}d-=l}
  return o
}

// ---- The staff: who stands where. role: the words they have, and the voice (lines.js voices): look is even for the men and odd for the women.
const man=(x,z,a,role,look,more={})=>({x,z,a,role,look,y:0,...more})
export const staff=[
  man(-2.35,25.4,-2.5,'valvur',0),man(-L.foyer.X-.95,L.foyer.desk.z+.55,-R,'garderoob',1),man(L.foyer.X+.95,L.foyer.desk.z-.93,R,'kassa',3),man(L.cash.x,L.Z+.62,0,'kassa',5,{zone:'saal'}),
  ...L.roulette.map((t,i)=>man(rouletteDealer(t).x,rouletteDealer(t).z,rouletteDealer(t).a,'rulett',3+i*4)),...L.jack.map((t,i)=>man(jackDealer(t).x,jackDealer(t).z,jackDealer(t).a,'blackjack',4+i*2)),
  ...L.poker.tables.map((t,i)=>man(pokerDealer(t).x,pokerDealer(t).z,pokerDealer(t).a,'pokker',7+i*4)),
  ...[-.75,.85].map((b,i)=>man(Math.sin(b)*2.62,Math.cos(b)*2.62,b+Math.PI,'baar',8+i*2)),
  man(L.vip.x-1.75,-L.Z+.7,Math.PI-.35,'portjee',6,{y:deck,zone:'saal',always:true}) // B2234
]
// B2234: who is on the VIP floor: its own staff, the pianist, and guests who stay where they are (guest: they leave a chair to a player, how: as spots').
const sitting=(q,how,low,look)=>({x:q.x,z:q.z,a:q.a,how,low,look,role:'',guest:true}),at=(u,v,a)=>({x:M.x-u,z:M.z-v,a:a+Math.PI})
export const seaFolk=[
  ...sea.roulette.map(rouletteDealer).map((q,i)=>man(q.x,q.z,q.a,'rulett',5+i)),...sea.jack.map(jackDealer).map((q,i)=>man(q.x,q.z,q.a,'blackjack',4+i*2)),...sea.poker.map(pokerDealer).map(q=>man(q.x,q.z,q.a,'pokker',9)),
  man(M.x-Math.sin(.8)*2.62,M.z-Math.cos(.8)*2.62,.8,'baar',10),{...man(0,0,0,'teener',3),...at(1.75,9.7,Math.PI-.5)},{...man(0,0,0,'pianist',0),...(q=>at(q.x,q.z,.5-R))(put([1.5,-M.Z+1.9,.5],-1.45,0)),y:M.stage.y,how:'piano',low:-.42},
  sitting(sea.stools[3],'bar',-.08,1),sitting(sea.stools[4],'bar',-.08,14),sitting(sea.stools[9],'bar',-.08,22),sitting(rouletteSeats(sea.roulette[0])[4],'sit',-.12,8),sitting(jackSeats(sea.jack[0])[0],'sit',-.12,30),
  sitting(sea.chairs[1],'rest',-.46,37),sitting(sea.chairs[2],'rest',-.46,9),sitting(sea.chairs[7],'rest',-.46,45),sitting(at(-3.6,-6.9,.5),'stand',0,18),sitting(at(-2.9,-6.6,-.9),'stand',0,24),sitting(at(10.1,-.9,-R),'stand',0,51)
],seaFew=11 // the first ones on a phone
// ---- The stage: city minutes at which a set begins, how long it lasts, who performs. Between the sets the piano's lid is down and the hall has its own quiet music.
export const sets=[{at:12*60,name:'Tõrulaulud'},{at:16*60,name:'Valss vanale trammile'},{at:20*60,name:'Kuldne tund'},{at:23*60,name:'Viimane tõru'}],SET=80
export function setNow(minutes){for(const s of sets){const d=((minutes-s.at)%1440+1440)%1440;if(d<SET)return {...s,since:d,left:SET-d}}return null}
export const nextSet=minutes=>sets.reduce((b,s)=>{const d=((s.at-minutes)%1440+1440)%1440;return !b||d<b.d?{...s,d}:b},null)
const wing=s=>({x:s*4.35,z:-11.75}),mic={x:-1.3,z:-11.55},bench=put([2,0-12.9,.5],-1.45,0)
export const cast=[{role:'laulja',from:wing(-1),at:{...mic,a:Math.PI},how:'sing'},{role:'pianist',from:wing(1),at:{...bench,a:.5-R},how:'piano'}]
// Where one of the stage is, given the city minutes since the set began (a city minute is 1.875 s): false when not on.
export function onStage(c,since,o){
  const sec=since*1.875,all=SET*1.875,l=Math.hypot(c.at.x-c.from.x,c.at.z-c.from.z)/1,back=all-sec,k=Math.min(1,sec/l,back/l);if(sec<0||back<0)return false
  o.x=c.from.x+(c.at.x-c.from.x)*k;o.z=c.from.z+(c.at.z-c.from.z)*k;o.y=L.stage.y;o.a=c.at.a;o.how=k<1?'walk':c.how;const s=sec<back?1:-1;o.dx=(c.at.x-c.from.x)*s;o.dz=(c.at.z-c.from.z)*s;o.low=k===1&&c.how==='piano'?-.42:0;return true
}
