// B2411: goes to every known place (public/sight-rules.js), stands where it is seen best, looks at it and says whether it is in the picture and whether
// something hides it, by the game's own rule; saves a picture of each, to be looked at. Ends with 1 when one cannot be taken. Needs a DEBUG=1 server.
//   node dev/sights-check.mjs --url http://127.0.0.1:8689 [--only kopu,viru] [--county Hiiumaa] [--shots .debug/sights] [--time 13:00] [--season summer] [--weather clear] [--renderer own] [--snap]
// --snap: the phone's camera takes it too, and the server must have counted it (on a fresh database).
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {sights} from '../public/sight-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8689'},only:{type:'string'},county:{type:'string'},shots:{type:'string'},time:{type:'string',default:'13:00'},season:{type:'string',default:'summer'},weather:{type:'string',default:'clear'},renderer:{type:'string'},snap:{type:'boolean'}}})
const only=o.only?.split(','),list=sights.filter(s=>(!only||only.includes(s.id))&&(!o.county||s.county===o.county));if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch();let bad=0,page=null,n=0
async function fresh(){
  await page?.close()
  page=(await open(browser,o.url,{size:[960,540],season:o.season,time:o.time,weather:o.weather,renderer:o.renderer,'no-freeze':true,hud:true},'sights')).page
  await page.evaluate(async()=>{
    window.g=await import('./game.js');window.R=await import('./sight-rules.js');window.S=await import('./shapes.js');window.sleep=ms=>new Promise(r=>setTimeout(r,ms))
    window.settle=async()=>{for(let i=0;i<320;i++){await sleep(250);try{if(window.__cut?.active())window.__cut.stop()}catch{};if(debug.ready()&&!debug.landing&&!test.loading?.active)return true}return false}
  })
}
for(const s of list){
  if(n++%30===0)await fresh() // a page that has been everywhere is heavy
  const r=await page.evaluate(async id=>{
    const s=R.sightOf(id),{p,G,town,floor}=g,size=R.sizeOf(s),far=R.farOf(s)
    debug.teleport(s.x+s.r+14,s.z+6);if(!await settle())return {error:'ei laadinud'}
    const y=()=>floor(s.x,s.z)||0,mid=()=>y()+(s.h+(s.low||0))/2
    // Round it, at three distances: on dry open ground, and nothing in the way.
    const spots=[]
    for(const f of [1,1.5,.75,.5,.3])for(let k=0;k<20;k++){
      const d=Math.min(far*.9,Math.max(s.r*(f<.6?1.1:1.5)+6,size*2*f)),a=k*Math.PI/10+.15,x=s.x+Math.sin(a)*d,z=s.z+Math.cos(a)*d
      if(town.water(x,z)||S.anyAt(G.walls,x,z,1.5))continue
      const h=floor(x,z)+2.2,dx=s.x-x,dy=mid()-h,dz=s.z-z,l=Math.hypot(dx,dy,dz),no=R.missed(s,{x,y:h,z,fx:dx/l,fy:dy/l,fz:dz/l,fov:59,aspect:16/9},y(),G.walls,(u,v)=>town.height(u,v))
      spots.push({x,z,no})
    }
    const good=spots.filter(q=>!q.no),free=good.length+'/'+spots.length
    let best=null
    for(const q of (good.length?good:spots).slice(0,4)){
      debug.teleport(q.x,q.z);await settle()
      for(let i=0;i<14;i++){const c=test.sights.eye(),dx=s.x-p.x,dz=s.z-p.z;p.a=Math.atan2(-dx,-dz);const want=Math.atan2(mid()-c.y,Math.hypot(s.x-c.x,s.z-c.z)),is=Math.asin(c.fy);G.pitch-=(want-is)*.8;await sleep(90)}
      await sleep(600)
      const no=test.sights.judged().find(([k])=>k===id)?.[1];best={no:no===undefined?'pole lähedal':no,d:Math.round(Math.hypot(s.x-p.x,s.z-p.z)),far,free}
      if(!best.no)break
    }
    return best||{error:'kohta ei leidnud',free}
  },s.id).catch(e=>({error:e.message.split('\n')[0]}))
  if(o.shots)await page.screenshot({path:o.shots+'/'+s.id+'.jpg',type:'jpeg',quality:82})
  let counted=''
  if(o.snap&&!r.no&&!r.error)counted=await page.evaluate(async id=>{
    const {phoneApp}=g;if(!phoneApp.open)phoneApp.toggle();phoneApp.use('camera');await sleep(900);document.getElementById('shutter').click()
    for(let i=0;i<50&&!test.sights.state().has.has(id);i++)await sleep(150);const note=document.getElementById('snapNote').textContent;phoneApp.close();return test.sights.state().has.has(id)?'':'server ei lugenud: '+note
  },s.id)
  const wrong=r.error||r.no||counted;if(wrong)bad++
  console.log((wrong?'VIGA ':'ok   ')+s.id.padEnd(14)+'pildis '+(r.no==='out'||r.no==='small'||r.no==='far'||r.error?'ei':'jah')+' · varjus '+(r.no==='hidden'?'jah':'ei')+' · '+(wrong||r.d+' m, kuni '+r.far+' m, vabu kohti '+r.free))
}
await browser.close();console.log(bad?bad+' kohta vajab parandamist':'KORRAS · '+list.length+' kohta');process.exit(bad?1:0)
