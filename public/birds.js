// B2100: the birds of birds-rules.js in the city: they walk, swim, sit and circle where the town's clock puts them, the same for
// everybody; who comes running or drives up sends them off on the wing. What they share with the beasts is in nature-watch.js.
import {dispose} from './art.js'
import * as A from './birds-art.js'
import * as B from './birds-rules.js'
import {now as calendar} from './season.js'
import {G,town,outside,testApi} from './game.js'
import {setExtras,post} from './props-rules.js'
import {watch,dry,wet,level} from './nature-watch.js'
import {voices} from './bird-voices.js'
import './nature-room.js'

const stopper=o=>{const s=A.seats[o.k.seat];if(s.r)setExtras('bird:'+o.q.id,[post(o.q.x,o.q.z,s.r,o.y+s.top)])}
function arrive(o){
  const {q,k}=o
  if(k.seat){o.seat=A.seat(outside,k.seat,calendar.season==='winter');o.seat.position.set(q.x,o.y,q.z);stopper(o)}
  for(let i=0;i<B.count(q);i++)o.list.push(A.bird(outside,q.kind))
}
function leave(o){if(o.seat){dispose(o.seat);setExtras('bird:'+o.q.id,[])}}
function settle(o){if(o.seat){o.seat.position.y=o.y;stopper(o)}}
const away=9
function place(o,t){
  const {q,k}=o,gone=o.fled?G.elapsed-o.fled:-1
  for(const m of o.list){
    const u=m.userData,s=B.where(q,u.i,t,k.mode==='swim'?wet:dry,u.mem)
    if(gone>=0&&gone<away){
      // Off, away from who came, climbing; each its own way a little.
      const c=u.from,a=u.away,run=gone*(5+gone*.6);m.position.set(c.x-Math.sin(a)*run,c.y+gone*2.2+(k.seat?0:.6),c.z-Math.cos(a)*run)
      m.rotation.set(0,a,0);u.pose('fly',t+u.i*.13,k.beat||2.6);m.visible=true
    }else if(gone>=away)m.visible=false
    else{
      m.visible=true;const top=k.seat==='bush'?2.24:k.seat==='thicket'?1.66:k.seat?A.seats[k.seat].top:0
      if(k.mode==='soar'){m.position.set(s.x,o.y+s.y,s.z);m.rotation.set(0,s.a,.18);u.pose('soar')}
      else if(s.flies){m.position.set(s.x,o.y+s.y,s.z);m.rotation.set(0,s.a,Math.sin(t*1.7+u.i)*.35);if(Math.sin(t*2.1+u.i*3)>-.2)u.pose('fly',t+u.i*.13,k.beat);else u.pose('soar')}
      else{
        m.position.set(s.x,k.seat?o.y+top:k.mode==='swim'?level(s.x,s.z):town.height(s.x,s.z),s.z)
        // Steps bob, a swimmer rocks, one that stands dips its head now and then.
        const dip=k.mode==='walk'&&!s.moves&&Math.sin(t*.9+u.i*2)>.55?-.5:0;u.dip=(u.dip||0)+(dip-(u.dip||0))*.12
        const turn=u.turn??s.a;u.turn=turn+Math.atan2(Math.sin(s.a-turn),Math.cos(s.a-turn))*.08
        m.rotation.set(u.dip+(k.mode==='swim'?Math.sin(t*1.3+u.i)*.02:0),u.turn,0);if(s.moves&&k.mode==='walk')m.position.y+=Math.abs(Math.sin(t*7+u.i))*.012;u.pose('stand')
      }
    }
  }
}
const high=kind=>(B.kinds[kind].len||.5)*.3
testApi({birds:watch({book:'bird',rules:B,loaded:A.loaded,load:A.load,voices,tip:'Siin on linde. Vaata neid kiikriga · 8',hold:'Hoia lindu pildis',mid:high,aim:()=>.15,arrive,leave,settle,place})})
