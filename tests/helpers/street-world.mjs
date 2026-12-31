// B2136, B2173: a tile of streets with its real ticks (road-art.js), driven as city.js drive() does, for the tests of who walks and drives there.
import assert from 'node:assert/strict'

const root=process.env.ROOT_PUBLIC||'../../public/'
const {T}=await import(root+'art.js')
const {joinStreets}=await import(root+'tile-prep-rules.js')
const {roads}=await import(root+'road-art.js')
const {finish}=await import(root+'build-steps.js')
const {trafficObstacles}=await import(root+'spacing.js')
const {lights}=await import(root+'signals.js')
const {turns,ALL,LOOKING,REST}=await import(root+'traffic-turns.js')
const {faults}=await import(root+'tile-guard.js')
const {share}=await import(root+'game.js')
const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:9}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>{},set:(o,k,v)=>(o[k]=v,true)})
const element=()=>({style:{},hidden:false,classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},addEventListener(){},getContext:()=>pen,width:1,height:1})
globalThis.document??={createElement:element,createElementNS:element,body:element(),addEventListener(){}}
globalThis.window??={addEventListener(){}}
globalThis.innerWidth??=1280;globalThis.innerHeight??=720

export const DT=1/20,X0=900,Z0=300
// A street 7 m wide through a tile with two more across it: four corners each, and no zebra anywhere.
// at: the tile's middle (its walkers are others elsewhere); bend: metres the streets wind; hit(x, z): its walls; gaps(): the seconds to the next
// picture, dealt between the pictures as the game does; look(W, me): the player and who is out of the picture, after the moves as in the game; deal: false when
// everybody decides in every picture; from: the clock's seconds when the page opens.
export function world({mover=null,at:[X0,Z0]=[900,300],bend=0,hit=()=>false,gaps=null,look=null,deal=true,from=1000}={}){
  const line=(a,b)=>Array.from({length:31},(_,i)=>[a[0]+(b[0]-a[0])*i/30,a[1]+(b[1]-a[1])*i/30]).map(([x,z])=>[x+bend*Math.sin((z-Z0)/37),z+bend*Math.sin((x-X0)/29)]),way=(l,name,highway,noise)=>({line:l,width:7,name,surface:'asphalt',noise,highway})
  const ways=[way(line([X0-600,Z0],[X0+600,Z0]),'Proovi','secondary',72)]
  for(const x of [-80,80])ways.push(way(line([X0+x,Z0-600],[X0+x,Z0+600]),'Risti '+x,'residential',68))
  const t={x:X0,z:Z0,...joinStreets(ways,3,[],[X0,Z0]),crossings:[],blocks:[],solids:[],lids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],keep:[],
    areas:[],ponds:[],rails:[],trams:[],stops:[],decks:[],places:[],signs:[],lots:[],details:[],standing:[],addresses:[],names:[],g:new T.Group(),dynamic:new T.Group(),initial:true}
  const walls={version:1,left:9,turn:()=>true,stale:()=>true,free:()=>true,along:()=>hit,plans:{add:steps=>({done:true,way:finish(steps)??null})},raised:{of:()=>1}}
  try{finish(roads(t,()=>0,new Set(),new Map(),walls,()=>false))}catch(e){if(!/street-side/.test(e.stack))throw e}
  assert.deepEqual(faults,[]);t.yields=[];t.crossWalks=[] // the zebras a junction gets by itself: none here
  const tiles=new Map([[0,t]]),me={x:X0,y:.08,z:Z0-20,a:0,speed:0,fall:0,room:'city'},about={walkers:[],cars:[]},obstacles=[],pool=[],fails=[]
  const W={t,time:from,horns:0,obstacles},traffic=turns((_,e)=>fails.push(e)),net={now:()=>W.time*1000,epoch:0}
  share({p:me,w:{p:me,stats:{health:100},net,wanted:0,others:[]},net,town:{tiles,height:()=>0,street:()=>'Proovi',seen:()=>true}})
  let looked=false,lookedAt=0,rests=0,pace=50
  W.step=(n=1)=>{for(;n>0;n--){
    const gap=gaps?gaps():DT;W.time+=gap;if(gaps)pace=pace*.9+gap*100
    const rest=looked&&W.time-lookedAt<.055,boxes=[]
    if(rest){if(++rests>=traffic.share-1)looked=false}
    else{
      looked=!!gaps&&gap<.055;lookedAt=W.time;rests=0;obstacles.length=0
      trafficObstacles(obstacles,pool,[],tiles.values())
      mover?.(W,obstacles,boxes)
      lights(tiles,W.time,obstacles,boxes,()=>720,false)
    }
    traffic.next(pace,about,deal,W.time,rest?REST:looked?LOOKING:ALL,me.x,me.z)
    traffic.run(t,W.time,me.x,me.z,obstacles,()=>W.horns++,boxes,[me],about)
    look?.(W,me);W.each?.(me)
  }if(fails.length)throw fails[0]}
  return W
}
