// B1921: the traffic near a player as its page runs it (public/shared-cars.js), passed on to those who ride along or are
// near by. The server keeps nothing of it, writes no room state and moves nobody: a page that gets it moves only its own
// copy of a car of the street along that car's own route (public/shared-cars-rules.js clean() checks every number and
// makes the message anew). A passenger leads no cars, and too many messages are dropped.
import {clean,hears,allow} from '../../public/shared-cars-rules.js'
import {seatOf} from '../../public/seats.js'

export const cars={
  cars(m,{s,p,now,c,w}){
    if(p.room!=='city'||seatOf(p)||!allow(c.cars??={},now))return
    const told=clean(m.cars,p.x,p.z,now)
    if(told)w.some([...w.peers].filter(([o,q])=>o!==s&&hears(p,q)).map(([o])=>o),{cars:{by:p.id,...told}})
  }
}
