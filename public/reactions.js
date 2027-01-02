import {dispose} from './art.js'
import {sayOver} from './chats-bubble.js'

const nice=['Uus soeng? Väga äge!','Su juuksur väärib medalit!','Nii hea värv! Kes tegi?']
const tease=['Kas juuksuril läks vool ära?','Vähemalt kasvab välja!','Kas sa küsisid üllatust?']

// Each walker has a taste of their own. Never score a player’s body or skin.
export function opinion(profile,walker){
  const style=[profile.hair,profile.hairColor,profile.makeup,profile.accessory,profile.gear].map(n=>Number(n)||0)
  const mix=style.reduce((n,value)=>n*7+value,0)
  let taste=0
  for(const c of String(walker))taste=(taste*31+c.charCodeAt(0))%997
  return (mix+taste)%4===0?tease[taste%3]:nice[taste%3]
}

export function salonReactions(){
  let until=0,next=0,bubble,hide=0
  const seen=new Set()
  function clear(){if(bubble)dispose(bubble);bubble=null}
  return {
    changed(now){
      clear();seen.clear();until=now+120;next=now
    },
    tick(now,w,town){
      if(bubble&&(now>=hide||w.game||!bubble.parent?.visible))clear()
      if(w.game||w.p.ride||now<next||now>=until||seen.size>=3)return
      for(const t of town.tiles.values())for(const {actor,id} of t.walkers){
        if(!actor.visible||seen.has(id)||Math.hypot(actor.position.x-w.p.x,actor.position.y-w.p.y,actor.position.z-w.p.z)>8)continue
        const msg=opinion(w.p.profile,id)
        bubble=sayOver(actor,msg,0,2.52,0)
        bubble.name='Salong';seen.add(id);next=now+8;hide=now+3.6
        return
      }
    }
  }
}