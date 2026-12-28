// B928: a caring task. Now and then a city resident in need waits on the street;
// talking reveals the need, and helping earns a warm thank-you and a little money.
// Pure rules (no Three.js) so node tests can import them. Distances in metres.
import {payFor,perkLine} from './work-rules.js'

// kind: what has to happen. cross: walk them over the road. home: walk them to
// their door. bags: pick up what they dropped and hand it back. cat: find the cat.
export const needs=[
  {kind:'cross',who:'Vanaproua Helmi',lines:['Oi, noor inimene, kas sa aitaksid mind?','Autod sõidavad nii kiiresti ja silmad pole enam need.','Kas saadaksid mind üle tee?'],
    thanks:'Aitäh, kullake! Ilma sinuta seisaksin seal veel õhtuni.',later:'Ah, eks ma ootan, kuni tee tühjaks jääb.',pay:6},
  {kind:'home',who:'Härra Arvo',lines:['Vabandust… ma vist eksisin ära.','Kõik majad on ümberringi uued ja ma ei tunne tänavat ära.','Kas sa saadaksid mind koju?'],
    thanks:'Siin see ongi, minu uks! Suur tänu, sa oled kuldaväärt.',later:'Küll ma ise kuidagi leian.',pay:10},
  {kind:'bags',who:'Ema Kertu',lines:['Appi, kott läks katki!','Õunad ja piim veeresid igale poole, ja laps ootab kodus.','Kas aitaksid need kokku korjata?'],
    thanks:'Kõik on alles! Aitäh, sa päästsid mu päeva.',later:'Pole midagi, korjan ise.',pay:5},
  {kind:'cat',who:'Proua Malle',lines:['Mu kass Miisu jooksis ära!','Ta on kuskil siinsamas, aga mind ta ei kuula.','Kas sa leiaksid ta mulle üles?'],
    thanks:'Miisu! Oh sa pätt. Aitäh, sa oled tõeline sõber.',later:'Küll ta õhtuks koju tuleb.',pay:8},
]
export const bags=['õunad','piim','leib']
export const reach=2.4,lead=8,keep=1.6,lost=120
export const needFor=n=>needs[((n%needs.length)+needs.length)%needs.length]

// A task from a need and its places: at (the resident), goal (where to walk them),
// spots (things to find). phase: ask → help → done, or off when given up.
export function begin(need,at,{goal=null,spots=[]}={}){
  return {need,phase:'ask',home:{x:at.x,z:at.z},at:{x:at.x,z:at.z},goal,items:spots.map(s=>({x:s.x,z:s.z,got:false})),carry:0}
}
export const accept=t=>t.phase==='ask'?{...t,phase:'help'}:t
export const cancel=t=>t.phase==='help'||t.phase==='ask'?{...t,phase:'off'}:t
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Walking with someone: they follow while the player is within lead metres,
// keep keep metres behind and never walk faster than speed.
export function follow(at,leader,dt,speed=1.3){
  const d=gap(at,leader)
  if(d>lead||d<=keep)return at
  const s=Math.min(speed*dt,d-keep)
  return {x:at.x+(leader.x-at.x)/d*s,z:at.z+(leader.z-at.z)/d*s}
}
export const walks=need=>need.kind==='cross'||need.kind==='home'
const walking=t=>walks(t.need)
// B1797: Härra Arvo walks home briskly (walk m/s), or rides on the player's back: the player then runs at pace of
// the usual speed, and he sits back metres behind and up metres above the player's feet.
export const piggy={walk:1.9,pace:.85,back:.3,up:.42,lean:.28}
export const canCarry=t=>t?.phase==='help'&&t.need.kind==='home'
export const shoulder=t=>canCarry(t)?{...t,carried:true}:t
// Put down beside the player (behind them), and the walk goes on from there.
export const putDown=(t,q,a=0)=>t?.carried?{...t,carried:false,at:{x:q.x+Math.sin(a)*.8,z:q.z+Math.cos(a)*.8}}:t
// One step of the task with the player at q. Returns the new task; phase 'done' when helped.
export function step(t,q,dt){
  if(t.phase!=='help')return t
  if(t.carried){const at={x:q.x,z:q.z};return {...t,at,phase:gap(at,t.goal)<reach?'done':'help'}}
  if(walking(t)){
    const at=follow(t.at,q,dt,t.need.kind==='cross'?1:piggy.walk)
    return {...t,at,phase:gap(at,t.goal)<reach?'done':'help'}
  }
  // Finding: carry what is close, then hand it over beside the resident.
  const items=t.items.map(i=>!i.got&&gap(i,q)<reach?{...i,got:true}:i)
  const carry=items.filter(i=>i.got).length
  return {...t,items,carry,phase:carry===items.length&&gap(t.at,q)<reach?'done':'help'}
}
// Too far from the resident for too long gives up on its own.
export const abandoned=(t,q)=>t.phase==='help'&&walking(t)&&gap(t.at,q)>lost
// Pay grows a little with the walk: the base plus €1 per 40 m to the goal.
export const reward=t=>payFor('care',t.need.pay+(t.goal?Math.floor(gap(t.home,t.goal)/40):0)) // B911: kit tips
const far=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
// The care line on the HUD, its own line apart from the objective.
export const status=(t,q)=>{const s=line(t,q);return s&&s+perkLine('care')} // B911: shows the kit in use
function line(t,q){
  if(!t||t.phase!=='help')return ''
  const {kind,who}=t.need
  if(kind==='cross')return 'Abi · saada '+who+' üle tee · '+far(gap(t.at,t.goal))+(gap(t.at,q)>lead?' · oota teda':'')
  if(kind==='home'&&t.carried)return 'Abi · kanna '+who+' koju · '+far(gap(t.at,t.goal))+' · E paneb maha'
  if(kind==='home')return 'Abi · saada '+who+' koju · '+far(gap(t.at,t.goal))+(gap(t.at,q)>lead?' · oota teda':'')
  const left=t.items.filter(i=>!i.got),next=left.length&&Math.min(...left.map(i=>gap(i,q)))
  if(kind==='bags')return left.length?'Abi · korja kokku '+left.length+' asja · lähim '+far(next):'Abi · vii asjad '+who+' kätte · '+far(gap(t.at,q))
  return left.length?'Abi · otsi kass Miisu üles · '+far(next):'Abi · vii Miisu '+who+' kätte · '+far(gap(t.at,q))
}

// Points on the ways near (x,z): on a verge beside each way, every 10 m along it.
export function verges(ways,x,z,near,far,minWidth=0){
  const fits=[]
  for(let n=0;n<ways.length;n++){
    const w=ways[n]
    if(!w.line||!(w.width>=minWidth))continue
    const reach=far+(w.width||4)/2+1.3
    for(let i=1;i<w.line.length;i++){
      const p=w.line[i-1],q=w.line[i],ax=p[0],az=p[1],bx=q[0],bz=q[1]
      if(Math.min(ax,bx)>x+reach||Math.max(ax,bx)<x-reach||Math.min(az,bz)>z+reach||Math.max(az,bz)<z-reach)continue // B1982
      const len=Math.hypot(bx-ax,bz-az)
      if(len<1)continue
      const nx=-(bz-az)/len,nz=(bx-ax)/len,off=(w.width||4)/2+1.2
      for(let s=3;s<len;s+=10){
        const cx=ax+(bx-ax)*s/len,cz=az+(bz-az)*s/len,px=cx+nx*off,pz=cz+nz*off,d=Math.hypot(px-x,pz-z)
        if(d>=near&&d<=far)fits.push({x:px,z:pz,cx,cz,across:{x:cx-nx*off,z:cz-nz*off}})
      }
    }
  }
  return fits
}
// B1796: the doors of homes (a stairwell, a Tallinna maja's tower, a wooden house's porch; not a lobby or a gate) from
// near to far metres off, as the spot on the step a little out from the door and the way in: [{x, z, nx, nz}].
export const walk=[40,170],doorstep=.7
const dwelling=new Set(['stair','tower','porch'])
export const homes=(doors,at,near,far)=>doors.filter(d=>dwelling.has(d.kind)).map(d=>({x:d.x+d.nx*doorstep,z:d.z+d.nz*doorstep,nx:d.nx,nz:d.nz}))
  .filter(d=>{const g=gap(d,at);return g>=near&&g<=far})
// He goes in: where he is s seconds after the thanks from at, first onto the step, then through the door; null inside.
export function enter(at,home,s,speed=1.1){
  const one=gap(at,home),d=Math.max(0,s-1.2)*speed,inside=doorstep+.7
  if(d>=one+inside)return null
  if(d<one)return {x:at.x+(home.x-at.x)*d/one,z:at.z+(home.z-at.z)*d/one}
  return {x:home.x-home.nx*(d-one),z:home.z-home.nz*(d-one)}
}
// The first fitting point from a place picked by r, so ok() runs only as often as needed.
export function choose(list,r,ok){
  const s=Math.floor(r()*list.length)
  for(let i=0;i<list.length;i++){const q=list[(s+i)%list.length];if(ok(q))return q}
  return null
}
// Where a resident in need of this kind stands and what the task needs, or null.
// ok(x,z) rejects points inside buildings or water.
// doors: the houses' front doors [{x, z, nx, nz, kind}] (story-props.js houseStories), 0.8 m off the wall.
export function place(need,ways,x,z,r=Math.random,ok=()=>true,near=12,farOut=45,doors=[]){
  const wide=need.kind==='cross'?7:0
  const at=choose(verges(ways,x,z,near,farOut,wide),r,q=>ok(q.x,q.z)&&(!wide||ok(q.across.x,q.across.z)))
  if(!at)return null
  const spot={x:at.x,z:at.z}
  if(need.kind==='cross')return {at:spot,goal:at.across}
  if(need.kind==='home'){
    // B1796: home is a dwelling's own front door, never a spot on the verge (which could be under a tree).
    const goal=choose(homes(doors,at,...walk),r,q=>ok(q.x,q.z))
    return goal&&{at:spot,goal}
  }
  if(need.kind==='bags'){
    const spots=[0,1,2].map(i=>{const a=i*2.1+r()*.8,d=4+i*2.5;return {x:at.x+Math.sin(a)*d,z:at.z+Math.cos(a)*d}}).filter(q=>ok(q.x,q.z))
    return spots.length===3?{at:spot,spots}:null
  }
  const cat=choose(verges(ways,at.x,at.z,25,60),r,q=>ok(q.x,q.z))
  return cat&&{at:spot,spots:[{x:cat.x,z:cat.z}]}
}
