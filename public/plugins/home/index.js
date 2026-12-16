import {T,box,cyl,orb,group,batch,dispose,tree,white,ink} from '../../art.js'
import {solid} from '../../city.js'
import {bounds,catalog,canPlace,dimensions} from './layout.js'

export const manifest={name:'Korter',at:[-5.3,7],door:true,price:75,color:0xbb7eff,peaceful:true}
const needs=[75,65,50],cost=40
let w,index,turn,room,last,preview,selection,pending,session
const items=()=>w.state.items||[]
const level=()=>w.state.level||0
const snap=x=>Math.round(x*2)/2

function rebuild(){
  if(room)dispose(room)
  room=group(w.root)
  w.solids.length=0
  const {width:W,depth:D}=dimensions(level())
  box(room,0xd7a471,0,-.1,0,W,.2,D)
  for(let i=1;i<W;i++)box(room,0xb78153,i-W/2,.005,0,.02,.01,D)
  for(const d of [-1,1]){
    for(const [x,z,width,depth,c] of [[0,d*D/2,W,.3,0xffe6bd],[d*W/2,0,.3,D,0x9bcbbe]]){
      box(room,c,x,2,z,width,4,depth)
      w.solids.push(solid(x,z,width,depth,4))
    }
    const edge=-D/2
    box(room,0x70b9e4,3*d,2,edge+.22,3,2,.1)
    box(room,white,3*d,2,edge+.3,.1,2,.1)
    box(room,white,3*d,2,edge+.3,3,.1,.1)
    box(room,white,3*d,.97,edge+.3,3.3,.14,.42)
    tree(room,d*(W/2-1),0,edge+1,.45)
  }
  box(room,0x963c41,0,.015,0,5.25,.03,4.25)
  box(room,0xde765b,0,.03,0,5,.04,4)
  for(const item of items()){
    const {x,z,type,turn=0}=item,{w:width,d,h}=catalog[type]
    const angle=turn*Math.PI/2
    furniture(group(room,x,0,z,angle),type)
    w.solids.push(solid(x,z,width,d,h,angle))
  }
  batch(room)
}
function furniture(g,type){
  if(type===3){
    box(g,0x92bdb8,0,1.65,0,2,3.3,.2)
    box(g,white,0,3.27,0,2,.1,.24)
    box(g,0x425969,0,.13,0,2,.24,.24)
  }else if(type===4){
    for(const s of [-1,1])box(g,0x874732,s*.46,.925,0,.08,1.85,.5)
    for(let i=0;i<5;i++){
      box(g,0xae6a43,0,.06+i*.43,0,1,.08,.51)
      if(i<4)for(let j=0;j<5;j++)box(g,[0xf7ba39,0x16877a,0xcd5851][(i+j)%3],-.34+j*.145,.235+i*.43,0,.12,.27,.39)
    }
  }else if(type===5){
    cyl(g,0xcd6a46,0,.19,0,.58,.38,.58)
    for(const s of [-1,0,1])orb(g,s?0x339758:0x72ba3e,s*.24,.85-Math.abs(s)*.15,0,.42,.76,.53).rotation.z=-s*.48
  }else{
    box(g,[0x5489ac,0x854529,0x117d77][type],0,.49,0,2,.27,1)
    for(const d of [-1,1])box(g,ink,d*.8,.22,0,.12,.44,.78)
    if(type===0)box(g,white,-.69,.75,0,.5,.26,.88)
    if(type===2)box(g,0x126b6f,0,.85,-.41,2,.84,.19)
    if(type===1)box(g,0xfddd78,0,.73,0,.32,.2,.32)
  }
}
function target(){
  const {x,z,a}=w.p
  return {type:index,turn,x:snap(x-Math.sin(a)*1.8),z:snap(z-Math.cos(a)*1.8)}
}
function nearest(){
  const point=target()
  return items().filter(item=>w.distance(item)<2.7).sort((a,b)=>w.distance(a,point)-w.distance(b,point))[0]
}
function free(item){
  const {w:width,d}=bounds(item)
  return canPlace(item,items().filter(o=>o!==selection),level())&&
    ![w.p,...w.others].some(p=>Math.abs(p.x-item.x)<width/2+.32&&Math.abs(p.z-item.z)<d/2+.32)
}
function commit(list,nextLevel,price){
  if(price>w.stats.money)return w.toast('Not enough money')
  const current=session
  pending=true
  w.change({items:list,level:nextLevel},()=>{
    if(current!==session)return
    pending=false;selection=null;w.stats.money-=price
  },()=>{
    if(current!==session)return
    pending=false;selection=null;w.toast('Room changed · try again')
  })
}
export function enter(world){
  w=world;index=turn=0;last=selection=null;pending=false;session=Symbol()
  w.warp(0,3);rebuild();last=w.state.items
  preview=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.32,depthWrite:false}))
  preview.userData.own=true;w.root.add(preview)
}
export function key(k){
  if(pending)return
  if(selection&&!items().includes(selection)){selection=null;return w.toast('Layout changed · select again')}
  if(k==='KeyT')turn=(turn+1)%4
  if(k==='KeyQ'){index=(index+1)%catalog.length;selection=null}
  if(k==='KeyB'){
    if(selection){selection=null;return}
    selection=nearest()
    if(!selection)return w.toast('Stand near an item')
    index=selection.type;turn=selection.turn||0
  }
  if(k==='Delete'&&selection)return commit(items().filter(o=>o!==selection),level(),0)
  if(k==='KeyU'&&!selection&&level()<3)return commit(items(),level()+1,cost)
  if(k!=='KeyF')return
  const item=target()
  if(!free(item))return w.toast('Choose an empty space')
  if(selection)return commit(items().map(o=>o===selection?item:o),level(),0)
  if(items().length>=100)return w.toast('Room full')
  commit([...items(),item],level(),catalog[index].price)
}
export function tick(dt){
  if(last!==w.state.items){
    if(selection&&!items().includes(selection))selection=null
    rebuild();last=w.state.items
  }
  const b=nearest(),aim=target(),spec=catalog[index]
  const h=index===3?spec.h:.18
  preview.scale.set(spec.w,h,spec.d)
  preview.position.set(aim.x,.065+h/2,aim.z)
  preview.rotation.y=turn*Math.PI/2
  preview.material.color.set(free(aim)?0x23ed91:0xff334a)
  if(b&&b.type<3&&!selection)w.prompt('E',['Nap','Eat','Relax'][b.type],()=>{needs[b.type]=100;w.stats.health=Math.min(100,w.stats.health+10)})
  const bars=needs.map((v,i)=>{
    needs[i]=Math.max(0,v-dt*.72)
    const n=Math.ceil(needs[i]/20)
    return ['Sleep','Food','Mood'][i]+' '+'▰'.repeat(n)+'▱'.repeat(5-n)
  })
  const {width,depth}=dimensions(level())
  const tools=selection?'F move '+spec.name+' · B cancel · Del remove':
    'Q choose · F '+spec.name+' €'+spec.price+' · B move'+(level()<3?' · U expand €'+cost:'')
  return bars.join('  ')+' · '+width*depth+' m² · '+tools+' · T rotate · X leave'
}
export function exit(){w=room=preview=last=selection=session=null}