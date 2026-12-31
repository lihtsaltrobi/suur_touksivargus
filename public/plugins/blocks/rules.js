// Klotsisõda (B1941): two banks with a canal between them. Yellow blocks make a bridge in the water, a wall or a
// springboard on land, and knock down whoever stands in the way of a shoved one. Who touches the other team's flag has the
// point. These rules are shared: the page shows with them what a key would do, the server (server/blocks.mjs) decides.
export const GOAL=3,S=1.5,COLS=9,ROWS=22,WET=[7,14]
export const time={ready:2600,point:2600,over:12000,out:2300,limit:[60000,82000,104000],back:4500,kick:1100,act:180}
// slide: m/s of a shoved block; reach: m from the player to the middle of the cell they work on; touch: m to the flag.
export const slide=15,reach=2.7,touch=1.35
export const cellX=c=>(c-(COLS-1)/2)*S,cellZ=r=>(r-(ROWS-1)/2)*S
export const colOf=x=>Math.round(x/S+(COLS-1)/2),rowOf=z=>Math.round(z/S+(ROWS-1)/2)
export const EDGE={x:COLS*S/2,z:ROWS*S/2}
export const within=(c,r)=>c>=0&&c<COLS&&r>=0&&r<ROWS
// Team 0 (blue) has the bank towards +z, team 1 (red) the other one; everything of red's is blue's turned round.
export const side=team=>team?-1:1
export const home=team=>({x:0,z:side(team)*10.4,a:team?Math.PI:0})
export const flag=team=>({x:0,z:side(team)*14.9})
const first=[[1,16],[3,17],[5,16],[7,17],[2,19],[6,19]]
export const spots=[...first,...first.map(([c,r])=>[COLS-1-c,ROWS-1-r])]
export const fresh=()=>spots.map(([c,r],i)=>({i,c,r,h:0,by:0,s:null}))
// The ebb: every step dries a row on each side of the canal, so a round always ends.
export const wet=(r,dry=0)=>r>=WET[0]+dry&&r<=WET[1]-dry
// Nothing may stand round a flag.
export const kept=(c,r)=>(r<2||r>ROWS-3)&&Math.abs(c-4)<2
// h of a block: -1 in the water (its top level with the banks), 0 on the ground, 1 on another block, -2 away for now.
export const lies=b=>!b.by&&b.h>-2
export const at=(blocks,c,r,h)=>blocks.find(b=>lies(b)&&b.c===c&&b.r===r&&b.h===h)
export const bridged=(blocks,c,r)=>!!at(blocks,c,r,-1)
export const floorAt=(blocks,c,r,dry)=>within(c,r)&&(!wet(r,dry)||bridged(blocks,c,r))
export const topOf=(blocks,c,r)=>at(blocks,c,r,1)||at(blocks,c,r,0)||at(blocks,c,r,-1)||null
const ahead=(a,d)=>[-Math.sin(a)*d,-Math.cos(a)*d]
// The straight way a body looks: [dc,dr].
export function facing(a){const [x,z]=ahead(a,1);return Math.abs(x)>Math.abs(z)?[Math.sign(x),0]:[0,Math.sign(z)||-1]}
export function cellAhead(p){
  const [x,z]=ahead(p.a,1.35);let c=colOf(p.x+x),r=rowOf(p.z+z)
  if(c===colOf(p.x)&&r===rowOf(p.z)){const [dc,dr]=facing(p.a);c+=dc;r+=dr}
  return [c,r]
}
export const near=(p,c,r)=>Math.hypot(p.x-cellX(c),p.z-cellZ(r))<=reach
// The block a hand would take: the one ahead, else the nearest in front.
export function handy(blocks,p){
  const [c,r]=cellAhead(p),b=topOf(blocks,c,r)
  if(b&&!b.s)return b
  const [x,z]=ahead(p.a,1)
  let best=null,d0=2.2
  for(const q of blocks){
    if(!lies(q)||q.s||q.h===-1||topOf(blocks,q.c,q.r)!==q)continue
    const dx=cellX(q.c)-p.x,dz=cellZ(q.r)-p.z,d=Math.hypot(dx,dz)
    if(d<d0&&dx*x+dz*z>.35*d){d0=d;best=q}
  }
  return best
}
// Where a carried block would go in cell c,r: the h it gets, or null.
export function room(blocks,c,r,dry){
  if(!within(c,r)||kept(c,r))return null
  if(!floorAt(blocks,c,r,dry))return -1
  if(!at(blocks,c,r,0))return 0
  return at(blocks,c,r,1)?null:1
}
// The way of a block shoved from c,r: over land and bridges until something stands there, or into the water.
export function way(blocks,c,r,[dc,dr],dry,self=null){
  const others=blocks.filter(b=>b!==self)
  let h=0,n=0
  for(;;){
    const x=c+dc,z=r+dr
    if(!within(x,z)||kept(x,z)||at(others,x,z,0))break
    c=x;r=z;n++
    if(!floorAt(others,c,r,dry)){h=-1;break}
  }
  return {c,r,h,n}
}
// Whether somebody at x,y,z is in the water: over a wet cell without a bridge, low, and no edge within a foot's length.
export function sinks(blocks,x,y,z,dry){
  if(y>.3)return false
  for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]])if(floorAt(blocks,colOf(x+dx),rowOf(z+dz),dry)||!within(colOf(x+dx),rowOf(z+dz)))return false
  return true
}
export const touches=(team,p)=>Math.hypot(p.x-flag(1-team).x,p.z-flag(1-team).z)<touch&&p.y<2.2
// How many blocks a column still wants, and the first of the gaps as team sees it.
export function gaps(blocks,c,dry,team){
  const list=[];for(let r=WET[0]+dry;r<=WET[1]-dry;r++)if(!bridged(blocks,c,r))list.push(r)
  return team?list:list.reverse()
}
// One short line for whoever plays: what helps now. s: {phase, out, carry, handy (block or null), team, p, blocks, dry}.
export function hint(s){
  if(s.out)return s.out==='water'?'Oota, kohe oled tagasi · plärts!':s.out==='hit'?'Oota, kohe oled tagasi · klots tabas':'Oota, kohe oled tagasi'
  if(s.phase==='ready')return 'Jõua vastase lipuni üle vee'
  const {p,team,blocks,dry}=s,over=side(team)*p.z<-(WET[1]-WET[0]+1-2*dry)*S/2
  if(over)return 'Jookse lipuni!'
  const least=Math.min(...Array.from({length:COLS},(_,c)=>gaps(blocks,c,dry,team).length))
  if(s.carry)return s.wall?'F pane klots siia · E lükka':'Vii klots vee äärde · F paneb'
  if(least===0)return 'Jookse, sild on valmis!'
  if(least<=4)return 'Hüppa hooga üle, vahe on väike'
  return s.handy?'F võta klots · E lükka':'Võta kollane klots'
}
// How well the computer plays after n wins in a row: 0 for a first match, 1 the best it gets.
export const skill=n=>1-Math.pow(.85,Math.max(0,n))
