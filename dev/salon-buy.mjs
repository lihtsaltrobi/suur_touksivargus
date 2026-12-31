// B2343: a car of one's own for a browser check that is about something else: cars are bought in the salon (docs/salon.md), so the player is put before
// its door, goes in, buys and stands again where they stood. The car waits before the salon until it is called.
//   const r=await boughtCar(page,'Laada',0x0072ce) → the server's answer, {bought} or {error}
export const boughtCar=(page,type,color)=>page.evaluate(async([type,color])=>{
  const {net,p,w}=await import('./game.js'),{sites}=await import('./salon-rules.js'),{goIn}=await import('./salon-street.js'),{exit}=await import('./rooms.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  if(w.game)exit()
  const was={x:p.x,y:p.y,z:p.z,a:p.a},s=sites[0];let m=null
  for(let i=0;i<4&&!m?.bought;i++){
    Object.assign(p,{x:s.x,z:s.z,y:0});await sleep(900);goIn(s);await sleep(500)
    m=await new Promise(res=>{const got=net.onAutod,t=setTimeout(()=>{net.onAutod=got;res(null)},4000);net.onAutod=m=>{clearTimeout(t);net.onAutod=got;got?.(m);res(m)};net.send({autod:{buy:{type,color}}})})
    exit();globalThis.debug?.teleport?.(was.x,was.z,was.a);await sleep(1500);Object.assign(p,was)
  }
  await sleep(1500);return m||{error:'no answer'}
},[type,color])
// B2344: the same for a helicopter, bought at its yard by the airport, B2345: and for a boat or a yacht at the quay of Lennusadam. It waits on a pad or at
// a berth there (or in none, if they are full) until it is called.
export const boughtCraft=(page,type,color)=>page.evaluate(async([type,color])=>{
  const {net,p,G}=await import('./game.js'),{sales,out}=await import('./salon-rules.js'),{craftBy}=await import('./autod-rules.js'),{kind}=craftBy[type],s=sales[kind].sites[0],sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const was={x:p.x,y:p.y,z:p.z,a:p.a,deck:p.deck},stay=(q,ms)=>new Promise(res=>{const t=setInterval(()=>{Object.assign(p,q);G.vy=0},15);setTimeout(()=>{clearInterval(t);res()},ms)});let m=null
  for(let i=0;i<4&&!m?.bought;i++){
    const at={...kind==='heli'?{x:s.x+4,z:s.z-11,y:28}:{...out(s,-6,8),y:-13.8},deck:undefined};stay(at,3200);await sleep(1200);net.update();await sleep(300)
    m=await new Promise(res=>{const got=net.onAutod,t=setTimeout(()=>{net.onAutod=got;res(null)},1600);net.onAutod=m=>{clearTimeout(t);net.onAutod=got;got?.(m);res(m)};net.send({autod:{buy:{type,color:color??craftBy[type].paints[0],price:craftBy[type].price}}})})
    await sleep(1700)
  }
  await stay(was,1500);for(let i=0;i<300&&(debug.landing||test.loading.active);i++)await sleep(100)
  await sleep(600);return m||{error:'no answer'}
},[type,color])
