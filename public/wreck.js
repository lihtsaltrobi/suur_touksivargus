import {group,orb,sign,dispose} from './art.js'

// A short, cosmetic puff for everyone nearby. Cap and retire the whole
// effect, including the caption texture, even when the player leaves town.
// A big one is a petrol pump going up: a fireball, flames that linger on the
// island and a smoke column that climbs for a few seconds.
// B1300: the wrecks that went up, {x,y,z,time}, for blaze.js to set burning; a petrol pump has its own fire.
// f: one that falls yet, which burns where it comes to lie (B2332 craft-fall.js).
export const kindled=[]
export function wrecks(root,thud,boom=thud){
  const active=[]
  function burst({x,y,z,f},player,time,big=false){
    if(![x,y,z].every(Number.isFinite)||active.length>=6)return
    const distance=Math.hypot(x-player.x,z-player.z)
    if(!big&&!f){kindled.push({x,y,z,time});if(kindled.length>8)kindled.shift()}
    if(distance>(big?260:110))return
    const g=group(root,x,y+.7,z)
    g.name=big?'fuel-blast':'wreck-burst'
    const clouds=[],count=big?30:16,fire=big?14:9
    for(let i=0;i<count;i++){
      const smoke=i>=fire,flame=big&&i<5
      const o=orb(g,smoke?(i%2?0x3b3742:big?0x5a5560:0x837c85):[0xff7028,0xffd839,0xffefb4][i%3],0,0,0,1,1,1)
      o.castShadow=false
      clouds.push({o,smoke,flame,dx:Math.sin(i*2.4),dz:Math.cos(i*2.4),rise:1+i%4})
    }
    const label=sign(g,big?'KABUUM!':'PÕMM!',0,big?7:3.8,0,big?7:3.4,big?2.2:1.15,'#af2634','#fff4ac',true)
    label.material.rotation=.18
    active.push({g,clouds,label,time,big})
    if(big)boom(distance,{x,y,z})
    else if(distance<24)thud(13-distance*.48)
  }
  function update(time){
    for(let i=active.length-1;i>=0;i--){
      const {g,clouds,label,time:start,big}=active[i],age=time-start
      if(age>=(big?5.5:1.55)){dispose(g);active.splice(i,1);continue}
      if(!big){
        label.visible=age<.94;label.position.y=3.1+age*1.6
        for(const {o,smoke,dx,dz,rise} of clouds){
          const t=Math.max(0,Math.min(1,smoke?(age-.12)/1.43:age/.76))
          const reach=(1-(1-t)**3)*(smoke?1.38:2.72)
          o.position.set(dx*reach,smoke?.7+t*rise*1.35:rise*t*(1-t)*2,dz*reach)
          o.scale.setScalar(Math.sin(Math.PI*t)*(smoke?1.9:1.55))
        }
        continue
      }
      label.visible=age<1.6;label.position.y=6+age*2
      for(const {o,smoke,flame,dx,dz,rise} of clouds){
        if(flame){
          // Flames keep licking the island, flickering, until the fire dies down.
          const t=Math.min(1,age/5)
          o.position.set(dx*.9,.4+rise*.25+Math.sin(age*9+rise)*.15,dz*.9)
          o.scale.setScalar(Math.max(0,(1-t)*(1.6+Math.sin(age*13+rise*2)*.35)))
        }else if(smoke){
          const t=Math.max(0,Math.min(1,(age-.25)/5))
          o.position.set(dx*(1+t*2),1+t*(8+rise*2.2),dz*(1+t*2))
          o.scale.setScalar(Math.min(1,t*6)*(1-t*t)*(2.4+t*3.2))
        }else{
          const t=Math.max(0,Math.min(1,age/1.5))
          const reach=(1-(1-t)**3)*5.2
          o.position.set(dx*reach,rise*t*(1-t)*5+1,dz*reach)
          o.scale.setScalar(Math.sin(Math.PI*Math.min(1,t*1.4))*4.2)
        }
      }
    }
  }
  return {burst,update}
}
