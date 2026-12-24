// B1941: the computer's player of Klotsisõda. It has a body and two keys like everybody (server/blocks.mjs lift and shove),
// fetches blocks, builds a bridge, jumps the last gap, defends its own bank, and makes mistakes: thinks a while, takes the
// wrong lane, jumps short. skill 0…1 (public/plugins/blocks/rules.js) sets how fast and how sure it is.
import * as R from '../public/plugins/blocks/rules.js'
import {headingOf} from '../public/facing.js'

const mix=(a,b,k)=>a+(b-a)*k
export const nature=k=>({
  speed:mix(2.4,6.6,k),        // m/s on foot
  think:mix(1.9,.18,k),     // s of thought before every new thing
  wrong:mix(.3,.02,k),       // takes the lane beside the right one
  leap:k<.15?1:k<.45?2:3,    // the widest gap it jumps, cells
  short:mix(.35,.06,k),      // jumps short
  own:k<.25,                 // a beginner goes only over the bridges it has built on itself
  guard:mix(.12,.95,k),      // sees somebody coming and does something about it
  aim:mix(.15,.9,k)          // shoves a block at somebody rather than carry on
})
const key=(c,r)=>r*R.COLS+c,sides=[[0,-1],[0,1],[1,0],[-1,0]]

export function brain(m,{id,team,skill=0,rnd=Math.random}){
  const n=nature(skill),body={x:0,y:0,z:0,a:0},sgn=R.side(team)
  let path=[],then=null,wait=0,jump=null,lane=null,stuck=0,last=''
  const built=new Set()
  const me=()=>m.people.get(id),here=()=>[R.colOf(body.x),R.rowOf(body.z)]
  const open=(c,r)=>R.floorAt(m.blocks,c,r,m.dry)&&!R.at(m.blocks,c,r,0)
  const turn=(c,r)=>{body.a=headingOf(R.cellX(c)-body.x,R.cellZ(r)-body.z)}
  // Every cell its feet can get to, and the way back from each.
  function reach(){
    const [c0,r0]=here(),from=new Map([[key(c0,r0),null]]),list=[[c0,r0]]
    for(let i=0;i<list.length;i++){
      const [c,r]=list[i]
      for(const [dc,dr] of sides){const x=c+dc,z=r+dr;if(!from.has(key(x,z))&&open(x,z)){from.set(key(x,z),[c,r]);list.push([x,z])}}
    }
    return {from,list,way(c,r){const out=[];for(let q=[c,r];q;q=from.get(key(...q)))out.unshift(q);return out.slice(1)}}
  }
  const go=(way,fn,why)=>{path=way;then=fn;last=why}
  const pause=(k=1)=>{wait=n.think*k*(.6+.8*rnd())}
  function home(){Object.assign(body,{...R.home(team),y:0});body.x=(rnd()-.5)*3;path=[];then=jump=lane=null;built.clear();wait=.4+n.think*rnd()}
  // Nearest cell of a list on foot.
  const nearest=(map,ok)=>map.list.find(([c,r])=>ok(c,r))
  function use(c,r,k,now){turn(c,r);return k==='E'?m.shove(id,now):m.lift(id,now)}

  function decide(now){
    const map=reach(),q=me(),goal=[4,R.rowOf(R.flag(1-team).z)],mine=q.carry!=null?m.blocks[q.carry]:null
    // The way is open: run.
    const end=map.list.find(([c,r])=>c===goal[0]&&r===goal[1]),over=sgn*body.z<0
    const ways=n.own&&!over?[...built]:[...Array(R.COLS).keys()]
    if(end&&(over||ways.some(c=>!R.gaps(m.blocks,c,m.dry,team).length)||m.dry===3))return go(map.way(...end),null,'run')
    // Somebody is coming over: push their bridge away, or a block at them.
    const foe=[...m.people.values()].find(o=>o.team!==team&&!o.out&&o.body&&sgn*o.body.z<sgn*R.cellZ(team?R.WET[1]-m.dry:R.WET[0]+m.dry)*1+(R.WET[1]-R.WET[0]+2)*R.S&&R.wet(R.rowOf(o.body.z),m.dry))
    const shore=team?R.WET[0]+m.dry-1:R.WET[1]-m.dry+1,step=-sgn
    if(foe&&rnd()<n.guard){
      const c=R.colOf(foe.body.x)
      if(mine&&map.from.has(key(c,shore))&&rnd()<n.aim)return go(map.way(c,shore),now=>use(c,shore+step,'E',now),'aim')
      if(!mine&&map.from.has(key(c,shore))&&R.bridged(m.blocks,c,shore+step))return go(map.way(c,shore),now=>use(c,shore+step,'E',now),'push')
      const b=!mine&&m.blocks.find(b=>R.lies(b)&&b.h===0&&!b.s&&b.c===c&&sgn*R.cellZ(b.r)>0&&map.from.has(key(c,b.r-step)))
      if(b&&rnd()<n.aim)return go(map.way(c,b.r-step),now=>use(c,b.r,'E',now),'aim')
    }
    // A gap it dares to jump: from the end of a bridge or the shore to the next floor.
    let best=null
    for(const [c,r] of map.list){
      if(sgn*R.cellZ(r)<sgn*R.cellZ(shore)-20||R.floorAt(m.blocks,c,r+step,m.dry)||!ways.includes(c)&&!m.dry)continue
      let k=0;while(R.within(c,r+step*(k+1))&&!R.floorAt(m.blocks,c,r+step*(k+1),m.dry))k++
      const to=r+step*(k+1)
      if(!R.within(c,to)||!open(c,to))continue
      if(!best||k<best.k)best={c,r,to,k}
    }
    if(best&&best.k<=n.leap)return go(map.way(best.c,best.r),()=>{
      jump={t:0,x0:body.x,z0:body.z,x1:R.cellX(best.c),z1:rnd()<n.short?R.cellZ(best.to-step)+step*.1:R.cellZ(best.to)-step*.4};turn(best.c,best.to);return 'jump'},'jump')
    if(mine){
      // The bridge goes on where it is longest.
      if(lane===null||rnd()<.1){
        const at=c=>map.list.filter(q=>q[0]===c&&!R.floorAt(m.blocks,c,q[1]+step,m.dry)).sort((a,b)=>sgn*(a[1]-b[1]))[0]
        const ends=Array.from({length:R.COLS},(_,c)=>[c,at(c)]).filter(([,q])=>q)
        ends.sort((a,b)=>sgn*(a[1][1]-b[1][1])||Math.abs(R.cellX(a[0])-body.x)-Math.abs(R.cellX(b[0])-body.x))
        lane=ends[0]?ends[0][0]:null
        if(lane!==null&&rnd()<n.wrong){const c=lane+(rnd()<.5?1:-1);if(ends.some(q=>q[0]===c))lane=c}
      }
      const spot=lane===null?null:map.list.filter(q=>q[0]===lane&&R.within(lane,q[1]+step)&&!R.floorAt(m.blocks,lane,q[1]+step,m.dry)).sort((a,b)=>sgn*(a[1]-b[1]))[0]
      if(spot)return go(map.way(...spot),now=>{const did=use(spot[0],spot[1]+step,'F',now);if(did==='bridge')built.add(spot[0]);return did},'build')
      lane=null
      // Shut in: down with it wherever there is room.
      for(const [dc,dr] of sides){const [c,r]=here(),h=R.room(m.blocks,c+dc,r+dr,m.dry);if(h!==null&&use(c+dc,r+dr,'F',now))return}
      return
    }
    lane=null
    // The nearest block it can lay a hand on, rather one on its own bank; a bridge nobody needs last.
    for(const ok of [b=>b.h>=0&&sgn*R.cellZ(b.r)>0,b=>b.h>=0,b=>b.h===-1]){
      let pick=null
      for(const [i,[c,r]] of map.list.entries())for(const [dc,dr] of sides){
        const b=R.topOf(m.blocks,c+dc,r+dr)
        if(b&&!b.s&&ok(b)&&(b.h>=0||b.c!==c||b.r!==r)&&!pick)pick={c,r,b,i}
      }
      if(pick)return go(map.way(pick.c,pick.r),now=>use(pick.b.c,pick.b.r,'F',now),'fetch')
    }
  }
  return {
    body,home,get moving(){return path.length>0||!!jump},get doing(){return last},level:0,
    // One step; returns what its hands did (as lift and shove do), or ''.
    think(now,dt){
      const q=me()
      if(!q||q.out||m.phase!=='play'){path=[];then=jump=null;if(q&&!q.out)body.y=0;if(m.phase==='ready')wait=Math.max(wait,n.think*.7);return ''}
      if(jump){
        const far=Math.hypot(jump.x1-jump.x0,jump.z1-jump.z0),long=Math.max(.45,far/8)
        jump.t+=dt;const f=Math.min(1,jump.t/long)
        body.x=jump.x0+(jump.x1-jump.x0)*f;body.z=jump.z0+(jump.z1-jump.z0)*f;body.y=Math.max(0,4*1.3*f*(1-f))+(f<1?.31:0)
        if(f>=1){jump=null;body.y=0;stuck=0}
        return ''
      }
      if(wait>0){wait-=dt;return ''}
      let left=n.speed*dt
      while(path.length&&left>0){
        const [c,r]=path[0],x=R.cellX(c),z=R.cellZ(r),d=Math.hypot(x-body.x,z-body.z)
        // The way has changed: a block in it, or the bridge gone.
        if(!open(c,r)&&d>.75){path=[];then=null;pause(.6);return ''}
        if(d<=left){body.x=x;body.z=z;left-=d;path.shift()}
        else{body.a=headingOf(x-body.x,z-body.z);body.x+=(x-body.x)*left/d;body.z+=(z-body.z)*left/d;left=0}
      }
      if(path.length)return ''
      if(then){const fn=then;then=null;const did=fn(now);if(did==='jump')return '';pause(did?1:.4);stuck=did?0:stuck+1;return did||''}
      decide(now)
      if(!path.length&&!then){stuck++;wait=.3}
      // Nothing helps for long: knock a way out.
      if(stuck>8){stuck=0;const [c,r]=here();for(const [dc,dr] of sides)if(use(c+dc,r+dr,rnd()<.5?'E':'F',now))break}
      return ''
    }
  }
}
