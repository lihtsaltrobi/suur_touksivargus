import {group,orb,sign,dispose} from './art.js'

// A short, cosmetic puff for everyone nearby. Cap and retire the whole
// effect, including the caption texture, even when the player leaves town.
export function wrecks(root,thud){
  const active=[]
  function burst({x,y,z},player,time){
    if(![x,y,z].every(Number.isFinite)||active.length>=6)return
    const distance=Math.hypot(x-player.x,z-player.z)
    if(distance>110)return
    const g=group(root,x,y+.7,z)
    g.name='wreck-burst'
    const clouds=[]
    for(let i=0;i<16;i++){
      const smoke=i>=9
      const o=orb(g,smoke?(i%2?0x494457:0x837c85):[0xff7028,0xffd839,0xffefb4][i%3],0,0,0,1,1,1)
      o.castShadow=false
      clouds.push({o,smoke,dx:Math.sin(i*2.4),dz:Math.cos(i*2.4),rise:1+i%4})
    }
    const label=sign(g,'PÕMM!',0,3.8,0,3.4,1.15,'#af2634','#fff4ac',true)
    label.material.rotation=.18
    active.push({g,clouds,label,time})
    if(distance<24)thud(13-distance*.48)
  }
  function update(time){
    for(let i=active.length-1;i>=0;i--){
      const {g,clouds,label,time:start}=active[i],age=time-start
      if(age>=1.55){dispose(g);active.splice(i,1);continue}
      label.visible=age<.94;label.position.y=3.1+age*1.6
      for(const {o,smoke,dx,dz,rise} of clouds){
        const t=Math.max(0,Math.min(1,smoke?(age-.12)/1.43:age/.76))
        const reach=(1-(1-t)**3)*(smoke?1.38:2.72)
        o.position.set(dx*reach,smoke?.7+t*rise*1.35:rise*t*(1-t)*2,dz*reach)
        o.scale.setScalar(Math.sin(Math.PI*t)*(smoke?1.9:1.55))
      }
    }
  }
  return {burst,update}
}