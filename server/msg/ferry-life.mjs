// B2421: {praam:{horn:'VK0'}}: the ferry's horn, once in a trip, by whoever stands beside the captain at sea (public/ferry-life-rules.js
// mayBlow). Everybody near hears {praam:{horn, by, name}}; who may not is told {praam:{no}}.
import {lines,ferry,tripKey} from '../../public/ferry-rules.js'
import {mayBlow} from '../../public/ferry-life-rules.js'

const far=900,blown=new Map() // ferry id → the trip whose horn is used
export const ferryLife={
  praam(m,{s,p,id,now,c,w}){
    const o=m.praam;if(!o||typeof o!=='object'||typeof o.horn!=='string')return
    if(now<(c.nextPraam||0))return
    c.nextPraam=now+700
    const at=p.sea,line=lines.findIndex(q=>o.horn.startsWith(q.id)),k=+o.horn.slice(2)
    if(line<0||!lines[line].ships[k]||p.room!=='city'||at?.id!==o.horn)return w.send(s,{praam:{no:'far'}})
    const ship=ferry(lines[line],k,now/1000)
    if(!mayBlow(ship,{u:-at.z,v:at.x,y:at.y}))return w.send(s,{praam:{no:'far'}})
    const key=tripKey(ship);if(blown.get(ship.id)===key)return w.send(s,{praam:{no:'used'}})
    blown.set(ship.id,key)
    for(const [t,q] of w.peers)if(q.room==='city'&&Math.hypot(q.x-ship.x,q.z-ship.z)<far)w.send(t,{praam:{horn:ship.id,by:id,name:p.name||''}})
  }
}
