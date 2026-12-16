import {box,group,dispose,tree,white,ink} from '../../art.js'
export const manifest={name:'Korter',at:[10.5,14],color:0xbb7eff,peaceful:true}
let w,index,items,last
const needs=[75,65,50],names=['Bed','Table','Sofa'],cost=[25,15,20]
export function enter(world){
  w=world;index=0;last='';w.warp(0,3)
  box(w.root,0xd7a471,0,-.1,0,14,.2,12)
  for(let i=-6;i<7;i++)box(w.root,0xb78153,i,.005,0,.02,.01,12)
  for(const d of [-1,1]){
    w.wall(0,d*6,14,.3,4,0xffe6bd);w.wall(d*7,0,.3,12,4,0x9bcbbe)
    box(w.root,0x70b9e4,3*d,2,-5.78,3,2,.1)
    box(w.root,white,3*d,2,-5.7,.1,2,.1)
    tree(w.root,d*6,0,-5,.45)
  }
  box(w.root,0xde765b,0,.03,0,5,.06,4)
}
function furniture(g,{x,z,type}){
  const o=group(g,x,0,z)
  box(o,[0x5489ac,0x854529,0x117d77][type],0,.49,0,2,.27,1)
  for(const d of [-1,1])box(o,ink,d*.8,.22,0,.12,.44,.78)
  if(type===0)box(o,white,-.69,.75,0,.5,.26,.88)
  if(type===2)box(o,0x126b6f,0,.85,-.46,2,.84,.21)
  if(type===1)box(o,0xfddd78,0,.73,0,.32,.2,.32)
}
export function key(k){
  if(k==='KeyQ')index=(index+1)%3
  if(k!=='KeyF')return
  const x=Math.round(w.p.x-Math.sin(w.p.a)*1.7),z=Math.round(w.p.z-Math.cos(w.p.a)*1.7)
  const list=w.state.items||[],type=index
  if(Math.abs(x)>5||Math.abs(z)>5||list.some(b=>Math.abs(x-b.x)<2&&b.z===z))return w.toast('Pick an empty space')
  if(w.stats.money<cost[type])return w.toast('Earn more in Depot 62')
  w.change({items:[...list,{x,z,type}]},()=>{w.stats.money-=cost[type]})
}
export function tick(dt){
  const list=w.state.items||[]
  if(last!==JSON.stringify(list)){
    if(items)dispose(items)
    items=group(w.root);last=JSON.stringify(list);list.forEach(b=>furniture(items,b))
  }
  const b=list.filter(o=>w.distance(o)<2.4).sort((a,b)=>w.distance(a)-w.distance(b))[0]
  if(b)w.prompt('E',['Nap','Eat','Relax'][b.type],()=>{needs[b.type]=100;w.stats.health=Math.min(100,w.stats.health+10)})
  const bars=needs.map((v,i)=>{
    needs[i]=Math.max(0,v-dt*.72)
    const n=Math.ceil(needs[i]/20)
    return ['Sleep','Food','Mood'][i]+' '+'▰'.repeat(n)+'▱'.repeat(5-n)
  })
  return bars.join('  ')+' · Q choose · F place '+names[index]+' €'+cost[index]+' · X leave'
}
export function exit(){w=items=null}