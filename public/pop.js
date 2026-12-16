import {group,orb,box,dispose} from './art.js'

// An arcade bubble stretches, bursts into confetti and makes nearby avatars tumble.
export function pops(root){
  const active=[]
  const palette=[0xff5079,0xffdb53,0x2aebc4,0xa980ff,0x60baff]
  return {
    add({from,at,start}){
      if(active.length>=24)dispose(active.shift().g)
      const g=group(root),ball=group(g)
      g.name='Mullibazooka'
      orb(ball,palette[0],0,0,0,1.3,1.3,1.3)
      orb(ball,0xffe6e2,.22,.35,.45,.28,.22,.23)
      const bits=Array.from({length:40},(_,i)=>box(g,palette[i%5],0,0,0,.13,.36,.065))
      active.push({g,from,at,start,ball,bits})
    },
    tick(now){
      for(let j=active.length-1;j>=0;j--){
        const {g,from,at,start,ball,bits}=active[j],age=Math.max(0,now-start)
        if(age>1800){dispose(g);active.splice(j,1);continue}
        const f=Math.min(age/500,1),t=Math.max(0,(age-500)/1300)
        g.position.set(from.x+(at.x-from.x)*f,at.y+Math.sin(f*Math.PI)*1.5,from.z+(at.z-from.z)*f)
        ball.visible=f<1;ball.scale.setScalar(.2+f*1.6)
        bits.forEach((b,i)=>{
          const a=i*2.4,r=Math.sqrt(t)*(2+i%4*.7)
          b.visible=f===1
          b.position.set(Math.sin(a)*r,(3+i%7)*t-9*t*t,Math.cos(a)*r)
          b.rotation.set(i+t*8,a,t*12);b.scale.setScalar(1-t*t)
        })
      }
    }
  }
}