import {T,box,cyl,group,tree,sign,ink,white,yellow,batch,dispose} from '../../art.js'
import {rider,ride,jump,trick,tricks,turns,slope,floor,tally,land,rest,times,goal} from './run.js'
import {along,spot} from '../../venues.js'
import {aside} from '../../city.js'
import {toward,rateOf} from '../../frame-rules.js'

const aqua=0x22dbd4,coral=0xff6067
// The skatepark off Rannamäe tee by Kalaranna.
export const manifest={name:'Rulahoov',at:along(689,-503),icon:'▲',color:aqua,peaceful:true}
let w,s,round,boards,run

function park(g){
  box(g,0x8293ad,0,-.2,0,30,.4,44)
  for(const d of [-1,1]){
    const bank=group(g,0,2*slope,2*d)
    bank.rotation.x=d*Math.atan(slope)
    box(bank,0x506387,0,-.1,0,30,.2,4*Math.hypot(1,slope))
    for(let i=-12;i<=12;i+=4){
      for(const side of [-1,1])box(bank,aqua,i+side*.4,.015,0,1.12,.025,.21).rotation.y=-d*side*.68
      box(g,white,i,.01,d*13,.068,.018,16)
    }
    box(g,ink,0,1,d*22,30,2,.32)
    box(g,ink,15*d,1,0,.32,2,44)
    box(g,coral,0,2,d*22,30,.16,.4)
    box(g,aqua,15*d,2,0,.4,.16,44)
    for(let i=-5;i<=5;i++){
      const x=i*2.65
      box(g,0x364459,x,.978,d*21.825,.091,1.891,.064)
      if(Math.abs(i)<2)continue
      for(const side of [-1,1])box(g,i%2?coral:aqua,x+side*.37,.95,d*21.798,.943,.208,.044).rotation.z=d*side*.627
    }
    for(const x of [-6.1,6.1]){
      box(g,ink,x,2.917,d*22,.182,2.079,.21)
      box(g,0x414860,x,3.951,d*22,2.06,.717,.309)
      for(let j=-1;j<2;j++)box(g,0xffebad,x+j*.62,3.951,d*21.828,.544,.518,.049)
    }
    sign(g,'RULA  /  62',0,2.4,d*21.78,8,1.68,'#202838','#ffce42').rotation.y=d>0?Math.PI:0
    for(let i=-4;i<=4;i++){
      const h=7+(i*i+4*i+8)%6
      box(g,i%2?0xa2b9cb:0xd9bfa6,i*8,h/2-2,d*40,7,h,8)
      for(let j=0;j<4;j++)box(g,0x4d637d,i*8,1+j*1.35,d*35.94,5,.72,.1)
      tree(g,d*19,0,i*6,1.2)
      if(i)tree(g,i*6,0,d*26)
    }
  }
  box(g,yellow,0,4*slope,0,30,.04,.16)
  batch(g)
}

function deck(){
  const o=group(w.root),board=group(o)
  box(board,coral,0,-.03,0,.46,.072,1.1)
  box(board,ink,0,.011,0,.45,.022,1.09)
  for(const d of [-1,1]){
    box(board,d>0?aqua:yellow,0,.027,d*.57,.46,.07,.17).rotation.x=-d*.35
    for(const side of [-1,1])
      cyl(board,white,side*.18,-.099,d*.36,.12,.08,.12).rotation.z=Math.PI/2
  }
  batch(board)
  return {o,board,queue:[]}
}

const axis=new T.Vector3(1,0,0),tilt=new T.Quaternion()
const boardRate=rateOf(.45)
// B1636: another skater's board rides on them as drawn (w.drawn, sync.js), not on their newest packet, which is
// the buffer's 100-300 ms ahead; without that pose it still eases toward the packet.
function draw(q,id,dt,exact=false){
  if(!boards.has(id))boards.set(id,deck())
  const {o,board,queue}=boards.get(id)
  if(id===w.net.id||!o.userData.ready||exact)o.position.set(q.x,q.y,q.z)
  else o.position.lerp(q,toward(boardRate,dt)) // B1052: 45 % a 60 Hz frame, alike at any frame rate
  o.userData.ready=true
  o.rotation.set(0,q.a,0)
  const onBank=Math.abs(q.z)<4&&q.y<=floor(q.z)+.03
  if(onBank)o.quaternion.premultiply(tilt.setFromAxisAngle(axis,Math.sign(q.z)*Math.atan(slope)))
  board.rotation.set(0,0,0);board.position.y=0
  if(queue.length){
    const move=queue[0],t=Math.min(1,(move.age+=dt)/.32)
    for(const [axis,d] of Object.entries(turns[move.key]))board.rotation[axis]=2*Math.PI*t*d
    board.position.y=-.28*Math.sin(Math.PI*t)
    if(t===1)queue.shift()
  }
}

export function enter(world){
  w=world;boards=new Map();run=tally();round=w.state.round||0
  s=rider((w.members.indexOf(w.net.id)%5-2)*2)
  w.warp(s.x,s.z);w.p.y=s.y
  park(w.root)
}
export function receive(e,id){
  const q=boards.get(id)?.queue
  if(q&&q.length<2&&Object.hasOwn(tricks,e.move))q.push({key:e.move,age:0})
}
export function key(k){
  if(k==='Space')jump(s)
  if(trick(s.flight,k)){
    receive({move:k},w.net.id)
    w.emit({move:k})
  }
}

function award(points,current,attempt=0){
  if(!w||!w.net.online||current!==(w.state.round||0))return
  const scores=Object.fromEntries(w.members.map(id=>[id,Number(w.state.scores?.[id])||0]))
  const win=(scores[w.net.id]+=points)>=goal
  const patch=win?{scores:{},winner:w.net.id,round:current+1}:{scores}
  const me=s
  w.change(patch,null,()=>{if(me===s&&attempt<5)award(points,current,attempt+1)})
}

export function tick(dt){
  const held=k=>+w.keys.has('Key'+k)
  const p=w.p
  p.a+=(held('A')-held('D'))*dt*(s.flight ? .85 : 2.55)
  const result=ride(s,dt,p.a,held('W')-held('S'))
  Object.assign(p,{x:s.x,y:s.y,z:s.z,moving:false})
  if(result){
    const {points,again,moving}=land(run,result)
    if(points){award(points,round);w.score?.('skate',result.points)} // B966: the best trick on the shared board, without the streak
    w.toast(result.label+(points?' · +'+points+(again?' · sama trikk, vähem punkte':!moving?' · hooga saad neli korda rohkem':run.streak>1?' · jada ×'+String(times(run.streak)).replace('.',','):''):' · jada katkes'))
  }else if(rest(run,s,dt))w.toast('Seisid liiga kaua · jada katkes')
  if(round!==(w.state.round||0)){
    round=w.state.round||0
    run=tally()
    w.toast((w.state.winner===w.net.id?'Võitsid':w.name(w.state.winner)+' võitis')+' vooru · uus voor')
  }
  const members=w.members
  for(const [id,b] of boards)if(!members.includes(id)){dispose(b.o);boards.delete(id)}
  draw(p,w.net.id,dt)
  for(const q of w.others){const at=w.drawn?.(q.id);draw(at||q,q.id,dt,!!at)}
  const leaders=members.sort((a,b)=>(w.state.scores?.[b]||0)-(w.state.scores?.[a]||0))
  const top=leaders.filter(id=>id!==w.net.id).slice(0,2)
  const scores=[w.net.id,...top].map(id=>w.name(id)+' '+(w.state.scores?.[id]||0)).join('  ·  ')
  const moves=s.flight?.moves.map(k=>tricks[k]).join(' + ')
  return 'Tee trikke '+goal+' punktini · '+scores+(run.streak>1?' · jada ×'+String(times(run.streak)).replace('.',','):'')+' · '+(moves||'W hoog · Space hüpe · õhus Q, E, F ja R')+' · X lahku'
}
export function exit(){w=s=boards=run=null}

// B925: a little kicker ramp with a board on it beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  const ramp=group(g,0,.2,0);ramp.rotation.x=-.32
  box(ramp,0x506387,0,0,0,1.2,.08,1.3);box(g,aqua,0,.42,-.62,1.2,.06,.06)
  box(g,coral,0,.13,.85,.3,.05,.8)
}
