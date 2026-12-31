// B2337: for dev/jam-check.mjs and dev/jam-drive.mjs, in the page: window.__why(car, seconds) tells what holds a car of the traffic up, each
// neighbour asked alone as road-art.js asks them all; __round(x, z, r) the cars there that stand, and why.
export const why=page=>page.evaluate(async()=>{
  const S=await import('./spacing.js'),{hulls}=await import('./thing-rules.js'),{heavy}=await import('./trucks-rules.js')
  window.__why=(c,secs)=>{
    const all=[],t=g.net.clock()/1000;S.trafficObstacles(all,[],[g.p,...g.w.others],[...g.town.tiles.values()]);g.town.transit.block(all);for(const f of g.town.movers)all.push(...f())
    for(const tile of g.town.tiles.values())for(const y of tile.yields||[])for(const q of y.points)if(q.on)all.push(q)
    const a=c.actor.position,h=c.way.at(c.way.now(t).u),yaw=h.heading+Math.PI,van=heavy(c.type)?hulls[c.type].size[1]/2+.1:c.type==='Van',ox=a.x,oz=a.z,fx=-Math.sin(yaw),fz=-Math.cos(yaw),r1=v=>Math.round(v*10)/10
    return {secs:Math.round(secs),end:c.way.seconds-c.way.now(t).u<6.1,aside:r1(Math.hypot(a.x-h.x,a.z-h.z)),yaw:r1(yaw),v:c.speed,stuck:r1(c.stuckFor||0),mv:[c.mv?.sig,c.mv?.shift,c.mv?.kind].join('/'),held:[c.hold,c.slow,c.halt,c.follows,c.entering].map(q=>q||0).join('/'),by:all.map(q=>[q,S.clearance(a,yaw,van,[q],0,1,c.bend,c.speed)]).filter(([q,g])=>g<3).map(([q,g])=>({gap:r1(g),ahead:r1((q.x-ox)*fx+(q.z-oz)*fz),right:r1((q.z-oz)*fx-(q.x-ox)*fz),turn:q.a===undefined?null:r1(q.a-yaw),v:r1(q.v||0),flow:!!q.flow,hard:!!q.hard,half:q.half,ped:!q.ride,step:!!q.step,zebra:!!q.zebra,me:q===g.p}))}
  }
  window.__round=(x,z,r)=>[...g.town.tiles.values()].flatMap(t=>t.cars).filter(c=>c.on!==false&&c.actor.position.y>-50&&Math.hypot(c.actor.position.x-x,c.actor.position.z-z)<r).map(c=>({type:c.type,id:c.id,x:+c.actor.position.x.toFixed(1),z:+c.actor.position.z.toFixed(1),a:+c.actor.rotation.y.toFixed(2),stuck:Math.round(c.stuckFor||0),...window.__why(c,0)}))
  // Vehicles and trailers that are in one another, by their boxes on the ground, a little smaller than they are.
  const boxOf=(x,z,a,w,l)=>{const s=Math.sin(a),c=Math.cos(a);return {x,z,ux:-s,uz:-c,l:l/2-.15,w:w/2-.15}}
  const apart=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,cos=Math.abs(p.ux*q.ux+p.uz*q.uz),sin=Math.abs(p.ux*q.uz-p.uz*q.ux);for(const [a,b] of [[p,q],[q,p]]){if(Math.abs(dx*a.ux+dz*a.uz)>a.l+b.l*cos+b.w*sin||Math.abs(dx*a.uz-dz*a.ux)>a.w+b.w*cos+b.l*sin)return true}return false}
  window.__touch=(into,X,Z,r,t)=>{
    const all=[];for(const tile of g.town.tiles.values())for(const c of tile.cars){const a=c.actor.position;if(c.on===false||c.stolen||c.crash||a.y<-50||Math.hypot(a.x-X,a.z-Z)>r)continue;const [w,l]=hulls[c.type]?.size||[1.95,4.5];all.push({id:c.id,type:c.type,y:a.y,...boxOf(a.x,a.z,c.actor.rotation.y,w,l)})}
    for(const q of test.trucks.list)if(Math.hypot(q.box.x-X,q.box.z-Z)<r)all.push({id:q.id,trailer:true,type:'trailer',y:q.pieces[0].y,...boxOf(q.box.x,q.box.z,q.box.a,q.box.w,q.box.d)})
    for(let i=0;i<all.length;i++)for(let k=0;k<i;k++){const a=all[i],b=all[k];if(a.id===b.id||Math.abs(a.y-b.y)>2||apart(a,b))continue
      into.touch++;const key=a.id+a.type+b.id+b.type,o=into.touches.get(key)||{a:a.type+' '+a.id,b:b.type+' '+b.id,secs:0,x:+a.x.toFixed(1),z:+a.z.toFixed(1),at:Math.round(t-into.t0)};o.secs++;into.touches.set(key,o)}
  }
})
