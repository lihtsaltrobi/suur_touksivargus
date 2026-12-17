// B926: build your own house in the countryside. Pure rules shared by the game and the server:
// the plots and the grove (Metsatukk) at the edge of Rapla, the building stages and what each costs,
// chopping logs into the stores ('varud', see cotton-rules.js) and the server's ownership checks.
// Rapla: the train from Balti jaam stops at Rapla station 230 m north-west, the town already has the
// Rapla eramu listing (B912) and the Madhouse club (B893), and here the map has an open, unbuilt field
// (no OSM buildings, ways or rails in 56 × 36 m) with a side road along its south edge.
export const site={x:6300,z:49281,place:'Rapla',street:'Ehitusplats, Rapla',r:34}
// Three plots along the road (12 × 12 m, the house 8 × 7 m), the grove behind them.
export const plots=[0,1,2].map(i=>({id:'rapla'+(i+1),n:i+1,x:site.x-16+i*16,z:site.z-10}))
export const plotOf=id=>plots.find(q=>q.id===id)
export const trees=Array.from({length:12},(_,i)=>({x:site.x-25+(i%6)*10+(i>5?5:0),z:site.z+7+(i>5?8:0)}))
export const house={w:8,d:7} // also the home room's size once it is finished
export const claim={price:50}
export const chop={logs:2,regrow:120000,reach:2.4} // one swing of the axe; the tree is back after 2 min
// Stage n is reached by paying stages[n-1]; stage 4 is the finished house.
export const stages=[
  {id:'vundament',name:'Vundament',logs:6,money:10},
  {id:'seinad',name:'Seinad',logs:12,money:20},
  {id:'katus',name:'Katus',logs:8,money:15},
  {id:'aknad',name:'Aknad ja uks',logs:4,money:25}
]
export const done=stages.length
export const stageName=s=>s>=done?'Valmis':s>0?stages[s-1].name:'Tühi krunt'
export const totalLogs=stages.reduce((n,s)=>n+s.logs,0)
export const key=name=>String(name||'').trim().toLowerCase()

// Trees per player: ready times, 0 = standing.
export const freshGrove=()=>Array(trees.length).fill(0)
export function reviveGrove(o){
  const g=freshGrove()
  if(Array.isArray(o))o.slice(0,trees.length).forEach((t,i)=>{if(Number.isFinite(t))g[i]=t})
  return g
}
export const standing=(g,i,now)=>i>=0&&i<trees.length&&now>=g[i]
export function treeNear(q,r=chop.reach){
  let best=-1,d=r
  trees.forEach((t,i)=>{const e=Math.hypot(q.x-t.x,q.z-t.z);if(e<d){d=e;best=i}})
  return best
}
// One swing: the tree falls, its logs go to the stores (capped like the other goods).
export function fell(g,have,i,now,most=99){
  if(!standing(g,i,now)||(have.palk||0)>=most)return 0
  const n=Math.min(chop.logs,most-(have.palk||0))
  have.palk=(have.palk||0)+n;g[i]=now+chop.regrow;return n
}
// The next stage after s, what it needs and whether the stores and the wallet cover it.
export const next=s=>Number.isInteger(s)&&s>=0&&s<done?stages[s]:null
export function afford(s,have,money){
  const n=next(s)
  if(!n)return {error:'Maja on valmis'}
  if((have.palk||0)<n.logs)return {error:'Vaja '+n.logs+' palki · sul '+(have.palk||0)}
  if(!(money>=n.money))return {error:'Vaja €'+n.money}
  return {ok:true,...n}
}
// Takes the logs once; the money is the caller's.
export function pay(s,have){
  const n=next(s)
  if(!n||(have.palk||0)<n.logs)return false
  have.palk-=n.logs;if(!have.palk)delete have.palk
  return true
}
// The saved deed per player: one plot and its stage.
export function reviveDeed(o){
  if(!o||typeof o!=='object'||!plotOf(o.plot))return null
  return {plot:o.plot,stage:Number.isInteger(o.stage)?Math.max(0,Math.min(done,o.stage)):0}
}

// Server checks on the board of plots (owner, stage). Returns an error string or null.
// The server gives p.who, the identity a plot row keeps (B1368); without it the name decides.
const owns=(p,b)=>p.who!==undefined?b.who===p.who:key(b.owner)===key(p.name)
export function canClaim(list,p,id){
  if(!key(p.name))return 'Pick a name first'
  const q=plotOf(id)
  if(!q)return 'Unknown plot'
  if(p.room!=='city'||Math.hypot(p.x-q.x,p.z-q.z)>site.r)return 'Too far'
  if(list.some(b=>owns(p,b)))return 'One plot each'
  if(list.some(b=>b.plot===id))return 'Plot taken'
  return null
}
export function canStep(list,p,id,stage){
  const b=list.find(b=>b.plot===id),q=plotOf(id)
  if(!b||!q)return 'Unknown plot'
  if(!owns(p,b))return 'Not your plot'
  if(p.room!=='city'||Math.hypot(p.x-q.x,p.z-q.z)>site.r)return 'Too far'
  if(stage!==b.stage+1||stage>done)return 'One stage at a time'
  return null
}
