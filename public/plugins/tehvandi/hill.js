import {group,box,cyl,orb,spire,batch,sign,white,ink} from '../../art.js'
import {ramp,hill} from './rules.js'
const blue=0x0469b0,ice=0xd6e8f4,red=0xe94935
export function entrance(t,x,z){
  const g=group(t.g,x,t.height(x,z),z)
  for(const s of [-1,1]){
    box(g,ink,s*2.9,2,0,.24,4,.24)
    box(g,blue,s*2.9,1,0,.55,2,.56)
    cyl(g,red,s*3.8,2,0,.1,4,.1)
    box(g,red,s*3.8+.5,3.55,0,1,.65,.06)
  }
  box(g,blue,0,3.9,0,6.1,1,.25)
  batch(g)
  for(const s of [-1,1])sign(g,'TEHVANDI    K90',0,3.9,s*.14,5.7,.85,'#0469b0','#ffffff').rotation.y=s<0?Math.PI:0
  t.keep.push([x,z,5])
}
export function build(root){
  const g=group(root)
  const strip=(fn,s,len,x,h,w,d,c)=>{
    const y=fn(s),v=fn(s+len)-y,a=Math.atan2(v,len)
    box(g,c,x,y+v/2+h*Math.cos(a),-s-len/2+h*Math.sin(a),w,d,Math.hypot(len,v)+.03).rotation.x=a
  }
  box(g,ice,0,-1.15,-47,330,2,420)
  for(let i=0;i<32;i++){
    const s=i*6-12
    strip(hill,s,6,0,-.17,82,.4,i%2?0xf0f6fa:0xe6f2fa)
    for(const d of [-1,1]){
      strip(hill,s,6,d*10,.41,.38,1,i%3?blue:ink)
      strip(hill,s,6,d*10,1,.5,.21,white)
      if(i%2===0){
        const y=hill(s)
        cyl(g,ink,d*12,y+2,-s,.12,4,.12)
        box(g,i%4?red:blue,d*12,y+3,-s,1.12,2.4,.08)
      }
    }
  }
  for(let s=20;s<=110;s+=5){
    const c=s===80?red:s%10?0xaac6d5:blue
    strip(hill,s,.26,0,.12,19.5,.05,c)
    if(s%10===0)for(const d of [-1,1])
      sign(root,s===80?'K 90':Math.round(Math.hypot(s,62-hill(s)))+' m',8.4*d,hill(s)+1.55,-s,2.5,1.06,s===80?'#b32316':'#154067','#fff')
  }
  for(let s=-64;s<0;s+=2){
    strip(ramp,s,2,0,-.39,7,.86,0xf5fbff)
    for(const d of [-1,1]){
      strip(ramp,s,2,d*3.4,.36,.25,.88,s>=-6?red:blue)
      for(const dx of [-.16,.16])strip(ramp,s,2,d*1.35+dx,.065,.088,.035,0x71b3d2)
      if(s%8===0){
        const y=ramp(s)
        box(g,ink,d*2.74,y/2-3,-s,.55,y+5,.55)
        box(g,blue,0,y-1.6,-s,6.4,1.4,.65)
      }
    }
  }
  strip(ramp,-3.6,3,0,.1,6.6,.04,0x10c78a)
  box(g,ink,0,ramp(-62)+.15,65,8,2,4)
  box(g,red,0,61.4,0,7.1,1,.08)
  // Trees stand beyond the safety fences, on the same longitudinal profile.
  for(let i=0;i<220;i++){
    const s=175*Math.sin(i*37.54)**2-6,d=i%2?1:-1
    const x=d*(15+24*Math.sin(i*7.9)**2),y=hill(s),k=.75+.55*Math.cos(i*13.4)**2
    cyl(g,0x704433,x,y+1,-s,.46,4,.46)
    for(let n=0;n<3;n++){
      const w=(6-n*1.36)*k
      spire(g,n?0x195645:0x113e36,x,y+(4+n*2.3)*k,-s,w,5*k,w)
      spire(g,ice,x,y+(4.65+n*2.3)*k,-s,w*.84,4.2*k,w*.84)
    }
  }
  for(let i=0;i<28;i++){
    const a=2*Math.PI*i/28
    orb(g,i%3?0x85a4ba:0xa7c5d3,108*Math.cos(a),0,161*Math.sin(a)-60,103,87+35*Math.sin(5*a),100)
  }
  for(const d of [-1,1]){
    box(g,blue,11*d,4,-144,1,8,1)
    for(let i=0;i<3;i++)box(g,[blue,ink,white][i],d*11+1.6,7.6-i*.6,-144,3.2,.6,.1)
  }
  batch(g)
}
