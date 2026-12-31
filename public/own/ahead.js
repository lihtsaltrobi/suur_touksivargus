// B1982: the things of a new tile are made ready on the card before the tile is shown. All that three.js does for a thing's first
// drawing (its corners taken over, its numbers, pictures and bind groups, its program) came in the first picture that had it: 14 to 40 ms
// on an Xbox, whenever a tile was swapped in. Here each goes through that drawing at the end of an earlier picture and of the sun's maps,
// nearest first, with everything but the command to the card (own/frame.js draws), and only for as long as the picture's time for first
// drawings lasts (gpu-patient.js FIRST). The tile is swapped in when its things are through (unseen.js warming).

export const PATIENCE=3000,HURRY=600 // ms the tile waits for them at the most; and where the player has no ground yet
const FORGOTTEN=1500 // ms without a question from the builder after which a tile's things are let go: it was given up
const AGAIN=4 // pictures until a thing whose program is being made is looked at again
const MAPS=.5 // of the picture's time, what the maps before it may take: the picture's own new things come first

const own=o=>o.onBeforeRender.place!==true&&o.hasOwnProperty('onBeforeRender')||o.hasOwnProperty('onAfterRender') // a hook that may do anything
// What of a tile (root: a holder that is not shown yet) is drawn by itself as it is. far(o): out of reach for now.
export function things(root,far=()=>false){
  const list=[]
  const walk=o=>{
    if(o!==root&&!o.visible)return
    if((o.isMesh||o.isLine)&&!o.isSkinnedMesh&&!o.isBatchedMesh&&o.material&&!Array.isArray(o.material)&&o.material.visible!==false&&o.geometry?.attributes.position&&!(o.isInstancedMesh&&!o.count)&&!own(o)&&!far(o))list.push(o)
    for(const c of o.children)walk(c)
  }
  walk(root);return list
}
// The order three.js draws a thing in: that of the nearest group above it, then its own.
export function orderOf(o){for(let a=o.parent;a;a=a.parent)if(a.isGroup)return a.renderOrder*1e3+o.renderOrder;return o.renderOrder}

// firsts: gpu-patient.js: {left(share): ms of this picture's time that are left, quietly(f): draws without a command; whether its program is there}.
// draw(o): one thing in the picture or the map that is being drawn. now(): ms.
export function ahead(firsts,{now=()=>performance.now()}={}){
  // loose: what was not ready when its square came where nothing had stood: it may come some pictures later than the rest (own/frame.js draw).
  const jobs=[],loose=new WeakSet(),stats={things:0,comers:0,ready:0,late:0,ms:0,left:0,failed:0}
  // Returns ready(): asked by the builder until it is true. alive(): the tile is still under way, and not shown yet. list: things, or
  // {object, material, geometry} of what will be drawn so in a moment (soon: before any tile, and not in the maps).
  // apart: nothing stands there yet, so nobody sees if some of it comes later.
  function add(list,wait=PATIENCE,alive=()=>true,soon=false,apart=false){
    const at=now(),job={list,todo:list.slice(),held:[],maps:new Map(),until:at+wait,asked:at,alive}
    if(soon){job.soon=true;jobs.unshift(job)}else jobs.push(job)
    stats.things+=list.length
    return ()=>{
      const t=job.asked=now()
      let done=!job.todo.length&&!job.held.length
      if(done)for(const m of job.maps.values())if(m.next<list.length&&t-m.seen<200)done=false
      if(!done&&t<job.until)return false
      const i=jobs.indexOf(job)
      if(i>=0){jobs.splice(i,1);if(done)stats.ready++;else{stats.late++;stats.left+=job.todo.length+job.held.length;if(apart){for(const o of job.todo)loose.add(o);for(const h of job.held)loose.add(h.o)}}}
      return true
    }
  }
  function each(share,f){
    if(!jobs.length||firsts.left(share)<=0)return
    const t=now()
    for(let i=0;i<jobs.length;i++){
      const job=jobs[i]
      if(t-job.asked>FORGOTTEN||!job.alive()){jobs.splice(i--,1);continue}
      f(job);if(firsts.left(share)<=0)break
    }
    stats.ms+=now()-t
  }
  let round=0
  // What moves and is about to come near (unseen.js comers): {o, into: 1 the picture, 4 the picture with the paint of its fade (material)},
  // and in shades what is to cast. One of them a picture, and only in one that had nothing new of its own: a car came into the near map,
  // or took over from its far shape, with all its parts at once.
  // again: it has other paint or another shape than when three.js met it.
  const comers=[],shades=[],calm=()=>firsts.news===0&&firsts.made===0&&firsts.left(1)>0&&!jobs.length
  function comer(list,draw){
    while(list.length&&calm()){
      const c=list.shift();if(!c.again&&firsts.knows(c.o,c.into))continue
      if(goes(c,draw))stats.comers++;else if((c.tries=(c.tries??0)+1)<4)list.push(c) // (its program is being made)
    }
  }
  // False from draw(): it is no longer in the city, so there is nothing to wait for.
  // One that three.js cannot draw is left to the picture that will want it: here it must not stop this one.
  const goes=(o,draw)=>{
    let gone=false
    try{return firsts.quietly(()=>{gone=draw(o)===false})||gone}catch(e){if(!stats.failed++)console.warn('B1982 a thing made ready beforehand:',e);return true}
  }
  // At the end of the city's picture. One whose program is still being made is looked at again; one whose corners go in parts, in the next.
  const again=()=>firsts.parted?1:AGAIN
  function picture(draw){
    comer(comers,draw);round++
    each(1,job=>{
      const {todo,held}=job
      for(let i=0;i<held.length&&firsts.left(1)>0;i++){
        const h=held[i];if(h.at>round)continue
        if(goes(h.o,draw))held.splice(i--,1);else h.at=round+again()
      }
      while(todo.length&&firsts.left(1)>0){
        const o=todo.shift()
        if(!goes(o,draw))held.push({o,at:round+again()})
      }
    })
  }
  // At the end of one map of the sun. takes(o): whether it would be drawn there now.
  function map(which,takes,draw){
    each(MAPS,job=>{
      if(job.soon)return
      let m=job.maps.get(which);if(!m)job.maps.set(which,m={next:0,seen:0})
      m.seen=now()
      while(m.next<job.list.length&&firsts.left(MAPS)>0){const o=job.list[m.next++];if(takes(o))goes(o,draw)}
    })
  }
  return {things,HURRY,loose,add,picture,map,stats,comers,shades,shade:draw=>comer(shades,draw),get busy(){return jobs.length>0}}
}
