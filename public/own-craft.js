// B2069: helicopters and boats of one's own in the city (craft-types.js, server/msg/autod.mjs): where one is brought, the boats
// that lie at the shore, getting into them, and their marks on the map. Bought, brought and sold in the phone's "Autod"
// (autod.js). A helicopter standing somewhere and its flight are heli.js, sailing is boats.js: both know these beside their own.
import {craftBy,isOwn,apart} from './autod-rules.js'
import {mineOf} from './own-craft-state.js'
import {landingFor,berthFor,bearing,farText,nearestOf,fromHull} from './own-place-rules.js'
import {float,isSub} from './sub-rules.js'
import {ride,surface,boats,berths,quay,landings,quayFloors,aegnaFloors,openSea} from './boat-rules.js'
import {pads} from './heli-rules.js'
import {jetties} from './ships-rules.js'
import {classAt,FOREST,SCRUB,WETLAND} from './landcover-rules.js'
import {project} from './projection.js'
import {inside,distance as toLine} from './shapes.js'
import {onYard} from './fuel-yard-rules.js'
import {anchorage,toWorld,pad as helipad,size as shipSize} from './yacht-rules.js' // B2079
import {ships} from './yacht.js'
import {inLanes} from './yacht-way.js' // B2187
import {quay as sales,saleDecks,world} from './sale-yard-rules.js' // B2345
import {boatModel,deckAt,water as sails,embark,shore} from './boats.js'
import {berthed,offBerth} from './boat-bump.js' // B2357
import {jettyFloor} from './ships.js'
import {snelli} from './streets.js'
import {ready} from './vessel-model.js'
import {sources,thing} from './street-mirror.js'
import {mapMarks} from './hud.js'
import {garage as shared} from './garage-state.js'
import {dispose} from './art.js'
import {G,onFrame,onUi,onPrompt,onSetup,ask,testApi,p,w,net,town,outside,distance,seldom,plugins} from './game.js'

// ---- The ground as own-place-rules.js asks for it.
const cell=20
// The solid things of the loaded tiles by their squares: walls, roofs over a street, canopies, trees and posts, parked cars.
function solids(){
  const map=new Map(),put=(b,x0,x1,z0,z1)=>{for(let i=Math.floor(x0/cell);i<=Math.floor(x1/cell);i++)for(let j=Math.floor(z0/cell);j<=Math.floor(z1/cell);j++){const k=i+','+j,l=map.get(k);l?l.push(b):map.set(k,[b])}}
  const add=b=>{if(b.line)put(b,b.minX,b.maxX,b.minZ,b.maxZ);else{const r=Math.hypot(b.w,b.d)/2;put(b,b.x-r,b.x+r,b.z-r,b.z+r)}}
  for(const t of town.tiles.values()){
    for(const list of [t.solids,t.lids,t.covers,t.props])for(const b of list||[])add(b)
    for(const v of t.rides||[])add({x:v.x,z:v.z,w:3,d:5,a:0,c:1,s:0,h:99})
  }
  for(const v of G.rides)add({x:v.x,z:v.z,w:3,d:5,a:0,c:1,s:0,h:99})
  return (x,z,r)=>{
    for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const b of map.get(i+','+j)||[])if(inside(b,x,z,r))return true
    return false
  }
}
// What grows at a point: a wood's trees are not all solid things.
const wild=(t,x,z)=>!!t?.cover&&[FOREST,SCRUB,WETLAND].includes(classAt(t.cover,t.x-150,t.z-150,x,z))
const doors=()=>plugins.map(g=>g.manifest?.at).filter(a=>a&&Number.isFinite(a.x+a.z))
export function ground(){
  const hit=solids(),venues=doors()
  // As a hull asks when it sails (boats.js), and no post or yacht in the way; not the park's pond (Šnelli tiik).
  const water=(x,z)=>sails(x,z)&&!(x>snelli[0]-40&&x<snelli[2]&&z>snelli[1]&&z<snelli[3])&&!hit(x,z,.3),floors=[...quayFloors(town.height),...aegnaFloors(town.height),...saleDecks(town.height)]
  const known=(x,z)=>!!town.current(x,z)?.ways||openSea(x,z)
  const clear=(x,z,r)=>{
    if(hit(x,z,r))return false
    const t=town.current(x,z)
    if(!t)return false
    for(let i=0;i<8;i++){const a=i*Math.PI/4,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r,q=town.current(u,v);if(wild(q,u,v)||onYard(q?.yards,u,v))return false}
    for(const q of new Set([t,town.current(x+r+9,z),town.current(x-r-9,z),town.current(x,z+r+9),town.current(x,z-r-9)])){
      if(!q)continue
      for(const o of q.ways||[]){const far=o.width/2+r;if(toLine(o.line,x,z,far)<far)return false}
      for(const l of [...q.rails||[],...q.trams||[]]){const line=l.line||l;if(Array.isArray(line[0])&&toLine(line,x,z,r+3)<r+3)return false}
    }
    return !venues.some(q=>Math.hypot(q.x-x,q.z-z)<r+5)
  }
  const stand=(x,z,wade=false)=>{
    const j=jettyFloor(x,z);if(j!=null)return j
    for(const f of floors)if(Math.abs(x-f.x)<f.w/2-.2&&Math.abs(z-f.z)<f.d/2-.2)return f.roofAt(x,z)
    if(!known(x,z)||town.water(x,z)||hit(x,z,.35))return null
    const y=town.height(x,z),level=town.waterAt(x,z)
    return !wade&&level!=null&&level-y>.4?null:y
  }
  const lying=[...quay.moored,...berths.map(b=>({...b.boat,type:b.type})),...shown].map(b=>({x:b.x,z:b.z,r:boats[b.type].length/2+1}))
  const busy=[...lying,...['heli','boat','yacht'].flatMap(k=>mineOf(net.state,k)).map(v=>({x:v.x,z:v.z,r:craftBy[v.type].kind==='yacht'?shipSize.length/2+6:Math.max(craftBy[v.type].size||boats[v.type].length/2+3,apart-2.2)}))] // no nearer than the server lets two of them lie (apart)
  return {known,water,ground:(x,z)=>town.height(x,z),clear,stand,deck:deckAt,busy}
}
// B2345: the boats on show at their quay lie there for good.
const shown=sales.shows.filter(q=>boats[q.type]).map(q=>({...world(sales,q),type:q.type}))
// B2079: the water as a yacht needs it: the sea, never a lake or a river; no bridge, jetty, quay or ferry's way near.
function offing(env){
  const sea=(x,z)=>env.water(x,z)&&town.waterAt(x,z)==null,piers=Object.values(jetties).flat()
  return {...env,sea,ways:(x,z,r)=>{
    for(const q of new Set([[0,0],[r,0],[-r,0],[0,r],[0,-r]].map(([u,v])=>town.current(x+u,z+v))))for(const o of q?.ways||[])if(toLine(o.line,x,z,o.width/2+r)<o.width/2+r)return true
    return piers.some(([a,b,c,d,w=2])=>toLine([[a,b],[c,d]],x,z,w/2+r)<w/2+r)||r>=30&&inLanes(x,z,r).length>0
  }}
}
// Where something of this type is brought to the player: {x,y,z,a,d,way} or null.
export function place(type,from=p,skip=''){
  const c=craftBy[type],env=ground();let q
  if(skip){const v=net.state['craft:'+skip];if(v)env.busy=env.busy.filter(b=>b.x!==v.x||b.z!==v.z)}
  // B2079: aboard a yacht a helicopter comes onto its landing pad, if nothing stands there.
  const ship=c.kind==='heli'&&from.deck&&ships.get(from.deck.id)
  if(ship){
    const full=mineOf(net.state,'heli').some(v=>v.id!==skip&&(v.on?.id===ship.id||v.owner!=null&&Math.hypot(v.x-ship.pose.x,v.z-ship.pose.z)<40)),on={id:ship.id,x:helipad.x,y:helipad.y,z:helipad.z,a:0}
    if(!full&&ship.pose)return {...toWorld(ship.pose,on),on,d:Math.hypot(from.deck.x-on.x,from.deck.z-on.z),way:'ahtris'}
  }
  if(c.kind==='heli'){
    const at=pads.filter(q=>town.current(q.x,q.z)?.built).filter(q=>{const s=net.state[q.key];return s&&Math.hypot(s.x-q.x,s.z-q.z)>12||s?.owner!=null&&net.players.some(o=>o.id===s.owner)})
    q=landingFor(from,c.size,env,{pads:at});if(q)q.y=env.ground(q.x,q.z)
  }else if(c.kind==='yacht'){q=anchorage(from,offing(env));if(q)q.y=deckAt(q.x,q.z)
  }else{q=berthFor(from,type,env);if(q)q.y=deckAt(q.x,q.z)}
  return q&&{...q,way:bearing(from,q)}
}
// Where to go when there is no place near: the harbours of the game and shores of the larger towns' waters.
const middle=l=>({x:l.reduce((n,q)=>n+q[0]+q[2],0)/2/l.length,z:l.reduce((n,q)=>n+q[1]+q[3],0)/2/l.length})
const named={vanasadam:'Vanasadama jahisadam',noblessner:'Noblessneri jahisadam',lennusadam:'Lennusadam',pirita:'Pirita jahisadam'}
export const waters=[...Object.entries(jetties).filter(([k])=>named[k]).map(([k,l])=>({name:named[k],...middle(l)})),...landings.slice(0,2).map(l=>({name:l.name,x:l.step.x,z:l.step.z})),
  ...[['Stroomi rand',24.6800,59.4420],['Harku järv',24.6240,59.4130],['Emajõgi Tartus',26.7288,58.3790],['Pärnu jõgi',24.4960,58.3873],['Haapsalu Tagalaht',23.5290,58.9560],['Viljandi järv',25.6010,58.3590],['Tamula järv Võrus',27.0010,57.8420],['Pühajärv Otepääl',26.4630,58.0480],['Narva jõgi',28.2040,59.3790],['Kuressaare laht',22.4720,58.2440],['Pärnu rand',24.4960,58.3700],['Virtsu rand',23.5110,58.5740],['Peipsi Mustvees',26.9480,58.8470]].map(([name,...at])=>{const [x,z]=project(at);return {name,x,z}})]
const seaside=/jahisadam|Lennusadam|Linnahall|Aegna|Stroomi|Tagalaht|Kuressaare|Pärnu rand|Virtsu/
// The words when there is no place, and where to go: {text, to: {name,x,z}}.
export function nowhere(type,from=p){
  if(craftBy[type].kind==='heli'){const to=nearestOf(from,pads);return {text:'Siin pole kopterile lagedat ja tasast kohta. Mine tänavalt väljaku, pargi või põllu äärde. Lähim plats: '+to.name+' · '+farText(to.d)+' '+bearing(from,to),to:{name:to.name,x:to.x,z:to.z}}}
  if(craftBy[type].kind==='yacht'){const to=nearestOf(from,waters.filter(q=>seaside.test(q.name)));return {text:'Siin pole merd, kuhu jaht mahub. Mine mere äärde, seal tuuakse see lahele ankrusse. Lähim koht: '+to.name+' · '+farText(to.d)+' '+bearing(from,to),to}}
  const to=nearestOf(from,waters)
  return {text:'Siin lähedal pole vett, kuhu paat mahub. Lähim paadikoht: '+to.name+' · '+farText(to.d)+' '+bearing(from,to),to}
}

// ---- The boats that lie at the shore.
const lying=new Map() // id → its model
function draw(){
  const list=mineOf(net.state,'boat')
  if(!list.length&&!lying.size)return seldom
  for(const [id,o] of lying){const v=list.find(v=>v.id===id);if(!v||v.type!==o.type){dispose(o.g);lying.delete(id)}}
  for(const v of list){
    const show=!w.game&&p.room==='city'&&distance(v)<420&&!(v.wear>=3)&&!sailed(v);let o=lying.get(v.id)
    if(!o){if(!show||!ready('ships'))continue;lying.set(v.id,o={g:boatModel(outside,v.type,v.color),type:v.type})}
    o.g.visible=show
    if(!show)continue
    const s=offBerth('oma:'+v.id)
    o.g.position.set(v.x+s.x,deckAt(v.x,v.z)+(boats[v.type].sub?float(v.type)-ride+surface:0)+Math.sin(G.elapsed*1.3+v.z)*.04,v.z+s.z);o.g.rotation.set(0,v.a+s.a,Math.sin(G.elapsed*.9+v.x)*.02)
  }
}
const sailed=v=>v.owner!=null&&(v.owner===net.id?G.boat?.own?.id===v.id:net.players.some(q=>q.id===v.owner))
onFrame(484,draw)
berthed.push(()=>[...mineOf(net.state,'boat').filter(v=>distance(v)<300&&!(v.wear>=3)&&!sailed(v)).map(v=>({key:'oma:'+v.id,type:v.type,x:v.x,z:v.z,a:v.a})),
  ...shown.filter(q=>distance(q)<300).map(q=>({key:'müük:'+q.x,type:q.type,x:q.x,z:q.z,a:q.a,fixed:true}))])
sources.push(()=>{for(const [id,o] of lying)if(o.g.visible){const b=boats[o.type],q=o.g.position;thing(q.x,q.y-.2,q.z,o.type==='kala'?1.5:.9,o.g.rotation.y,b.beam*.45,b.length*.45,net.state['craft:'+id]?.color||0xffffff)}})
// E beside one, from the shore or out of the water.
onPrompt(171,()=>{
  if(p.ride||p.seat||p.carry||G.heli||G.boat||w.game||p.room!=='city')return
  let best=null,least=p.swimming?2.5:3.9
  for(const v of mineOf(net.state,'boat')){
    if(v.wear>=3||Math.abs(v.x-p.x)>12||Math.abs(v.z-p.z)>12||Math.abs(p.y-v.y)>3.2||sailed(v))continue
    const d=fromHull(v,p.x,p.z);if(d<least){least=d;best=v}
  }
  return best&&ask('E',(isSub(best.type)?'Astu pardale · ':'Astu paati · ')+craftBy[best.type].make,()=>embark(best))
})
onSetup(()=>shore({stand:(...at)=>(onShore??=ground()).stand(...at)}))
// The solid things for stepping ashore, gathered again every other second while one sails near land.
let onShore=null,since=0
onFrame(227,()=>{if(!G.boat?.own&&!G.boat?.tender){onShore=null;return seldom}if(G.elapsed-since>2){since=G.elapsed;onShore=null}})

// ---- One's own on the map: where each stands, or where it is being used.
const marks=new Map()
onUi(458,()=>{
  const list=(shared.view()?.crafts||[]).filter(c=>isOwn(c.id)&&craftBy[c.type])
  for(const [id,m] of marks)if(!list.some(c=>c.id===id)||!net.state['craft:'+id]||net.state['craft:'+id].wear>=3){const i=mapMarks.indexOf(m);if(i>=0)mapMarks.splice(i,1);marks.delete(id)}
  for(const c of list){
    const v=net.state['craft:'+c.id];if(!v||v.wear>=3)continue
    let m=marks.get(c.id)
    if(!m)marks.set(c.id,m={color:0x72f6ad,icon:craftBy[c.type].kind==='heli'?'H':craftBy[c.type].kind==='yacht'?'⚓':'⛵',label:'Sinu '+craftBy[c.type].make})
    const by=v.owner!=null&&(v.owner===net.id?p:net.players.find(q=>q.id===v.owner&&(q.heli||q.boat)))
    const at=ships.get(c.id)?.pose||v.on&&ships.get(v.on.id)?.pose||by||v
    m.x=at.x;m.z=at.z
    if(!mapMarks.includes(m))mapMarks.push(m)
  }
})
testApi({own:{place,nowhere,ground,waters,lying:()=>[...lying.values()].map(o=>o.g),list:k=>mineOf(net.state,k)}})
