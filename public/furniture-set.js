// B1828: what the rooms build out of the shared pieces (furniture-model.js): counters, runs of shelves with goods, tables with
// what stands on them. A room says where and how big; the solids stay in the rooms (w.wall with null for a colour: it blocks
// and draws nothing).
import {group} from './art.js'
import {place} from './furniture-model.js'
import {pieces} from './furniture-rules.js'

// A colour f times as light.
export const tone=(c,f)=>[16,8,0].reduce((s,k)=>s|Math.min(255,Math.round((c>>k&255)*f))<<k,0)
export const wood={body:0x7a4a2b,top:0xe4ddcd,trim:0xd9a45f}
// A counter wide × deep × high round (x, z), its front, where one buys, towards +z before the turn a. n: how many panels.
// Returns its group: things put on it stand at y=high.
export function counter(g,x,z,wide,deep,high,{a=0,body=wood.body,top=wood.top,trim=wood.trim,n=Math.max(1,Math.round(wide/1.1)),till=null,ends=true}={}){
  const o=group(g,x,0,z,a),colours={plinth:tone(body,.45),body,top,trim,panel:tone(body,1.16)}
  for(let i=0;i<n;i++)place(o,'unit',{x:(i+.5)*wide/n-wide/2,scale:[wide/n,high,deep],colours})
  if(ends)for(const s of [-1,1])place(o,'unitend',{x:s*(wide/2-.012),scale:[1,high,deep],colours:{body:tone(body,.92),top}})
  if(till!==null)place(o,'till',{x:till,y:high-.004,z:-.05*deep,scale:.95})
  return o
}
// How far the goods from the first on had to move along to stand clear of a shelf's uprights; null: they would go
// through its end, so they do not stand there at all.
function past(kept,first,step,wide){
  let lo=1/0,hi=-1/0
  for(let i=first;i<kept.length;i++){
    const {name,e}=kept[i],[w,,d]=pieces[name].size,half=(Math.abs(e[0])*w+Math.abs(e[8])*d)/2
    lo=Math.min(lo,e[12]-half);hi=Math.max(hi,e[12]+half)
  }
  if(lo>hi)return 0
  const post=Math.floor((hi+.016+wide/2)/step)*step-wide/2,by=lo<post+.016?Math.max(0,post+.016-lo):0
  if(hi+by>wide/2-.012)return null
  for(let i=first;i<kept.length;i++)kept[i].e[12]+=by
  return by
}
// A shelf wide × high × deep against a wall at local z=-deep/2 and looking to +z; two: goods on both sides of one back.
// levels: the heights of its boards; goods(o, x, y, z, side) puts one thing there and says how much room it took.
export function shelves(g,x,z,wide,high,deep,{a=0,two=false,levels,frame=0x7a4a2b,back=tone(frame,1.1),board=0xe4ddcd,rail=0xfffaf0,goods,inset=()=>0,from=.12}={}){
  const o=group(g,x,0,z,a),n=Math.max(1,Math.round(wide/1.25)),step=wide/n,side=two?deep/2:deep
  for(const s of two?[1,-1]:[1]){
    const f=group(o,0,0,two?0:-deep/2,s>0?0:Math.PI)
    for(let i=0;i<n;i++){
      const u=(i+.5)*step-wide/2
      place(f,'backboard',{x:u,scale:[step,high,side/.53],colours:{back,frame,kick:tone(frame,.45)}})
      levels.forEach((y,k)=>{const d=side-.03-inset(k);place(f,'board',{x:u,y:y+.02,z:.015+d/2,scale:[step,1,d/.5],colours:{board,rail}})})
    }
    if(goods)levels.forEach((y,k)=>{
      if(y>high-.12)return
      const at=side-.03-inset(k)-.14
      const kept=f.userData.kit
      for(let u=from-wide/2;u<wide/2-.1;){
        const first=kept.length,room=goods(f,u+.04,y+.018,at,k)||.2,over=past(kept,first,step,wide)
        if(over===null){kept.length=first;break}
        u+=room+over
      }
    })
  }
  for(let i=0;i<=n;i++)place(o,'upright',{x:i*step-wide/2,scale:[1,high+.02,deep/.55],colours:{frame}})
  return o
}
// The usual things on a shelf: r() is the room's own sequence of numbers, pick() one of its colours. bottles: a wine shop's.
export const wares=(r,pick,{bottles=false}={})=>(g,x,y,z)=>{
  const k=bottles?1:r(),paper=pick(),band=pick(),a=(r()-.5)*.16
  if(k>.82&&!bottles)place(g,'carton',{x,y,z,a,colours:{paper:0xf4f7f8,band:paper}})
  else if(k>.62&&!bottles)place(g,'can',{x,y,z,scale:1.25,colours:{paper,band}})
  else if(bottles||k>.5)place(g,'bottle',{x,y,z,a:a*8,scale:bottles?1:.85,colours:{glass:paper}})
  else{const w=.8+r()*.45;place(g,'pack',{x:x+.05,y,z,a,scale:[w,.7+r()*.55,1.1],colours:{paper,band}});return w*.2+.07}
  return .15+r()*.05
}
