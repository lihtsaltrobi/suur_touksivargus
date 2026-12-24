// B1919: buses, trolleybuses and coaches near the player knock down the signs, posts and bins they drive over. They keep
// the shared timetable (B979), so a thing gives way to them, never they to it; nobody is wanted for it (things.js fell).
import {onFrame,p,w,town} from './game.js'
import {fell} from './things.js'
import {under,breaks} from './transit-knock-rules.js'

const TILE=300,NEAR=150
onFrame(223,()=>{
  if(w.game||p.room!=='city'||!town.transit?.live)return
  for(const v of town.transit.live){
    if(v.k.rail||!(v.speed>1)||Math.abs(v.x-p.x)+Math.abs(v.z-p.z)>NEAR)continue
    for(let i=0;i<v.k.sections&&i<v.boxes.length;i++){
      const b=v.boxes[i]
      const t=town.tiles.get(Math.round(b.x/TILE)+','+Math.round(b.z/TILE))
      if(!t?.things)continue
      for(const q of t.things){
        if(q.was||!q.solids.length||Math.abs(q.x-b.x)>b.hl+1||Math.abs(q.z-b.z)>b.hl+1)continue
        if(under(b,q.x,q.z)&&breaks(q.kind,v.speed))fell(q,b.a,v.speed,false,true)
      }
    }
  }
})
