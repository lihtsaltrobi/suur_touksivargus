// B2065: the pictures of the homes for sale, taken in the game itself: the house from the street, its rooms with the furniture
// it is sold with, the neighbourhood from above. A summer day at the hour when the sun is on the front, the lamps on inside. The first picture is the cover, also small as kaas.webp for the list. Each is written as public/homes/<id>/<kind>.webp
// and dev/home-photos.json says which homes have which and what they were taken of.
//   DEBUG=1 PORT=8970 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/home-photos.mjs [--url http://127.0.0.1:8970]        the homes without pictures and those that have changed
//        --all | --only id,id      all again, or these      --inside | --outside      only the rooms, or the house and the view
//        --check                   lists what is missing or old and ends with 1, without a browser
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {listings} from '../public/plugins/maakler/rules.js'
import {shotsOf,photoKey} from '../public/portal-rules.js'
import {homes,toWorld} from '../public/luxury-rules.js'
import {roomCams,FOV} from './home-photo-rules.mjs'
import {houseCams} from './house-photo-rules.mjs'
import {launch,open} from './shots.mjs'

const argv=process.argv.slice(2),flag=n=>argv.includes('--'+n),opt=n=>{const i=argv.indexOf('--'+n);return i<0?null:argv[i+1]}
const root=join(dirname(dirname(fileURLToPath(import.meta.url))),'public/homes'),indexFile=join(dirname(fileURLToPath(import.meta.url)),'home-photos.json')
const index=existsSync(indexFile)?JSON.parse(readFileSync(indexFile,'utf8')):{}
const has=l=>index[l.id]?.key===photoKey(l)&&existsSync(join(root,l.id,'kaas.webp'))&&shotsOf(l).every(k=>index[l.id].kinds.includes(k)&&existsSync(join(root,l.id,k+'.webp')))
const only=opt('only')?.split(','),todo=listings.filter(l=>only?only.includes(l.id):flag('all')||!has(l))
if(flag('check')||!todo.length){console.log(todo.length?'Pildid puudu või vanad: '+todo.map(l=>l.id).join(', '):'KORRAS · '+listings.length+' kodu piltidega');process.exit(todo.length?1:0)}

const {browser}=await launch(),t0=Date.now()
const {page}=await open(browser,opt('url')||'http://127.0.0.1:8970',{size:[960,600],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:false},'homes')
// The page asks the same rules where to stand outside: served to it from here.
await page.route('**/photo-rules',q=>q.fulfill({contentType:'text/javascript',body:readFileSync(join(dirname(fileURLToPath(import.meta.url)),'home-photo-rules.mjs'),'utf8').replaceAll('../public/','./')}))
await page.evaluate(async FOV=>{
  const R=await import(location.origin+'/photo-rules'),{sunDisc}=await import('./clock.js')
  const g=window.g=await import('./game.js'),{inside}=await import('./shapes.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100},200)
  const r=test.renderer,cam=test.camera,old=r.render.bind(r);let v=null
  r.render=(s,c)=>{
    if(c!==cam||!v)return old(s,c)
    const people=[g.G.actors?.get('me')].filter(o=>o?.isObject3D),was=people.map(o=>o.visible);for(const o of people)o.visible=false
    cam.fov=FOV;cam.position.set(v[0],v[1],v[2]);cam.lookAt(v[3],v[4],v[5]);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    const x=old(s,c);people.forEach((o,i)=>{o.visible=was[i]})
    return x
  }
  
  window.homes={
    enter(l,layout){
      const m=test.plugins.find(q=>q.id==='maakler');v=null;homes.l=l;if(g.w.game)test.exit()
      m.pickGuest({id:l.id,host:'Uksemati',layout});test.enter(m)
    },
    // kind: a room's, or none for the house and the view.
    look(c,kind){
      v=c
    },
    // The picture, and for the cover its thumbnail for the list, 400 wide.
    async webp(png,small){
      const b=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))])),at=(w,h,q)=>{const k=document.createElement('canvas'),c=k.getContext('2d');k.width=w;k.height=h;c.imageSmoothingQuality='high';c.drawImage(b,0,0,w,h);return k.toDataURL('image/webp',q).split(',')[1]}
      return [at(b.width,b.height,.74),small&&at(400,250,.74)].filter(Boolean)
    },
    async outside(l){
      v=null;if(g.w.game)test.exit();debug.teleport(l.x,l.z);await sleep(800)
      const t=performance.now();while(performance.now()-t<60000&&!(debug.ready()&&!debug.landing&&!test.loading.active&&test.estate.door(l.id)))await sleep(150)
      await sleep(1500)
      const d=test.estate.door(l.id);if(!d)return null
      const near=[...g.town.tiles.values()].flatMap(t=>t.solids||[]).filter(s=>s.line&&Math.hypot((s.minX+s.maxX)/2-l.x,(s.minZ+s.maxZ)/2-l.z)<260)
      const house=near.find(s=>inside(s,l.x,l.z,0)),y=g.town.height(d.x,d.z),h=Math.max(4,Math.min(60,house?house.h-y:8)),size=house?Math.hypot(house.maxX-house.minX,house.maxZ-house.minZ):20
      const mx=house?(house.minX+house.maxX)/2:l.x,mz=house?(house.minZ+house.maxZ)/2:l.z
      // How much of the way from the camera to points of the house is behind other houses, and how close trees and cars stand.
      const block=(v,points)=>{let n=0;for(const [px,py,pz] of points)for(let i=1;i<16;i++){const f=i/16,x=v[0]+(px-v[0])*f,z=v[2]+(pz-v[2])*f,at=v[1]+(py-v[1])*f;if(near.some(q=>q!==house&&q.h>at&&x>q.minX&&x<q.maxX&&z>q.minZ&&z<q.maxZ&&inside(q,x,z,0))){n++;break}}return n/points.length}
      const leaves=[];g.scene.updateMatrixWorld(true)
      const {T}=await import('./art.js'),ray=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3()
      const things=[];g.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh&&!o.count||!o.geometry?.attributes?.position)return;if(!o.isInstancedMesh){o.geometry.boundingSphere||o.geometry.computeBoundingSphere();const c=o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);if(c.distanceTo(from.set(d.x,y,d.z))>o.geometry.boundingSphere.radius+90)return}things.push(o)})
      const seen=(v,points)=>{let n=0;for(const q of points){from.set(...v);to.set(...q).sub(from);const len=to.length();ray.set(from,to.normalize());ray.near=.5;ray.far=len-2.5;let hit=false;try{hit=ray.intersectObjects(things,false).some(k=>{let o=k.object;while(o){if(!o.visible)return false;o=o.parent}return true})}catch{}if(!hit)n++}return n/points.length}
      // How much of the picture is a wall, a tree or a lorry right before the lens.
      const close=v=>{
        let n=0;const yaw=Math.atan2(v[3]-v[0],v[5]-v[2]),pitch=Math.atan2(v[4]-v[1],Math.hypot(v[3]-v[0],v[5]-v[2]))
        for(const u of [-.6,-.3,0,.3,.6])for(const w of [-.2,.05,.3]){
          from.set(v[0],v[1],v[2]);to.set(Math.sin(yaw+u)*Math.cos(pitch+w),Math.sin(pitch+w),Math.cos(yaw+u)*Math.cos(pitch+w));ray.set(from,to);ray.near=.05;ray.far=5
          try{if(ray.intersectObjects(things,false).some(k=>k.object.visible))n++}catch{}
        }
        return n/15
      }
      const side=[Math.cos(d.a),-Math.sin(d.a)],out=[Math.sin(d.a),Math.cos(d.a)],face=[[0,1.5],[-4,2],[4,2],[-5,h*.6],[5,h*.6],[0,h*.75]].map(([u,v])=>[d.x+side[0]*u+out[0]*.4,y+v,d.z+side[1]*u+out[1]*.4])
      // The hour when the sun is on the front and no other house shades it.
      const hour=R.sunHour(d.a,s=>block([d.x+s.x*120,y+s.y*120,d.z+s.z*120],face))
      const {minutes}=hour,clock=document.getElementById('dbgClock');clock.value=String(minutes/60|0).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');clock.onchange({target:clock})
      // All of the house: its corners below and above, as far as they lie within 45 m of the door along a long house.
      const line=(house?.line||[]).filter(q=>Math.hypot(q[0]-d.x,q[1]-d.z)<45),marks=[...(line.length>2?line:[[d.x+side[0]*8,d.z+side[1]*8],[d.x-side[0]*8,d.z-side[1]*8]]).flatMap(([x,z])=>[[x,y+.3,z],[x,y+h+1.5,z]]),...face]
      const fit=(v,list)=>{let n=0,x0=9,x1=-9,y0=9,y1=-9;for(const q of list){const f=R.framed(v,...q);if(f.d<=0)continue;if(Math.abs(f.x)<.97&&Math.abs(f.y)<.97)n++;x0=Math.min(x0,f.x);x1=Math.max(x1,f.x);y0=Math.min(y0,f.y);y1=Math.max(y1,f.y)}const area=(Math.min(1,x1)-Math.max(-1,x0))*(Math.min(1,y1)-Math.max(-1,y0))/4;return {all:n/list.length,area:Math.max(0,area)}}
      const cx=line.length>2?marks.slice(0,line.length*2).reduce((s,q)=>s+q[0],0)/line.length/2:d.x,cz=line.length>2?marks.slice(0,line.length*2).reduce((s,q)=>s+q[2],0)/line.length/2:d.z
      const pickOne=(list,points,n)=>{list.sort((a,b)=>b.s-a.s);const few=list.slice(0,n);for(const q of few)q.s+=seen(q.v,points)*8-close(q.v)*8;return few.sort((a,b)=>b.s-a.s)[0]}
      const low=[],s=sunDisc(minutes)
      for(let i=-6;i<=6;i++)for(const dist of [9,13,18,24,31,39,48,60,75])for(const up of [2.4,6,11,18,26]){
        const a=d.a+i*.2,x=d.x+Math.sin(a)*dist,z=d.z+Math.cos(a)*dist,ground=g.town.height(x,z);if(up>dist*.62)continue
        const v=[x,Math.max(y-1,ground)+up,z,(d.x+cx)/2,y+h*.42,(d.z+cz)/2]
        if(near.some(q=>v[1]<q.h+1.5&&inside(q,x,z,1.2)))continue
        const f=fit(v,marks),toSun=(v[0]-d.x)*s.x+(v[2]-d.z)*s.z
        low.push({v,dist,up,f,s:f.all*11+Math.min(.45,f.area)*8-block(v,face)*11-up*.06-Math.max(0,up/dist-.5)*30-Math.max(0,.22-f.area)*30-(near.some(q=>inside(q,x,z,2))?8:0)+(Math.abs(i)>1?.4:0)-(Math.abs(i)>4?.6:0)+Math.max(-.5,Math.min(.5,toSun/dist))})
      }
      const best=pickOne(low,face,24),high=[],far=Math.max(32,Math.min(75,size*.7+h*.9)),top=[[mx,y+h,mz],...face]
      for(let i=0;i<12;i++){const a=d.a+i*Math.PI/6,v=[mx+Math.sin(a)*far,y+h+far*.5,mz+Math.cos(a)*far,mx,y+h*.45,mz];high.push({v,s:Math.cos(a-d.a)*1.5+(i%6?.3:0)-block(v,top)*4})}
      const over=pickOne(high,[[mx,y+h+1,mz]],5)
      return {maja:best?.v||[d.x+out[0]*20,y+12,d.z+out[1]*20,d.x,y+h*.4,d.z],
        kant:over.v,note:{hour:clock.value,on:+hour.on.toFixed(2),dist:best?.dist,up:best?.up,all:+best?.f.all.toFixed(2),area:+best?.f.area.toFixed(2),h:+h.toFixed(1),size:Math.round(size)}}
    }
  }
},FOV)
let bytes=0,bad=0
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function put(l,kind,cam,wait){
  await page.evaluate(([c,k])=>homes.look(c,k),[cam,['maja','kant'].includes(kind)?null:kind]);await sleep(wait)
  const cover=shotsOf(l)[0]===kind,files=await page.evaluate(([b,small])=>homes.webp(b,small),[(await page.screenshot()).toString('base64'),cover])
  mkdirSync(join(root,l.id),{recursive:true})
  files.forEach((b,i)=>{const f=Buffer.from(b,'base64');bytes+=f.length;writeFileSync(join(root,l.id,(i?'kaas':kind)+'.webp'),f)})
}
const {starter}=await import('../public/plugins/maakler/rules.js')
for(const l of todo){
  const t=Date.now(),all=shotsOf(l),cams=l.house?{}:Object.fromEntries(Object.entries(roomCams(l)).filter(([k])=>all.includes(k)))
  if(l.house){ // B2074: a house of its own: every picture from inside its visit, where the city is round it; ohtu by its own light
    const h=homes[l.house],views=houseCams(l.house),put1=async k=>{const v=views[k],a={...toWorld(h,v[0],v[2])},b={...toWorld(h,v[3],v[5])};await put(l,k,[a.x,h.at.y+v[1],a.z,b.x,h.at.y+v[4],b.z],700)}
    const clock=t=>page.evaluate(t=>{const c=document.getElementById('dbgClock');c.value=t;c.onchange({target:c})},t)
    await clock('13:00');await page.evaluate(l=>{const d=test.luxury.doorOfHouse(test.luxury.homes[l.house]);if(g.w.game)test.exit();debug.teleport(d.x,d.z)},l);await sleep(1500)
    await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:60000})
    await page.evaluate(([l,y])=>{homes.enter(l,y)},[l,starter(l)]);await sleep(6000)
    for(const k of all.filter(k=>k!=='ohtu'))await put1(k)
    await clock('23:00');await page.waitForFunction(()=>import('./art.js').then(m=>m.litLevel.value>.97),null,{timeout:15000}).catch(()=>{});await sleep(2500);await put1('ohtu');await clock('13:00')
    index[l.id]={key:photoKey(l),kinds:all};writeFileSync(indexFile,JSON.stringify(Object.fromEntries(listings.filter(l=>index[l.id]).map(l=>[l.id,index[l.id]])))+'\n')
    console.log(l.id,((Date.now()-t)/1000).toFixed(1)+' s');continue
  }
  const old=index[l.id]?.key===photoKey(l)?index[l.id].kinds:[],kinds=new Set(old)
  // Only the rooms: the pictures of the house are what they were (a home that has moved wants all of them).
  if(flag('inside'))for(const k of ['maja','kant'])if(existsSync(join(root,l.id,k+'.webp')))kinds.add(k)
  if(!flag('outside')){
    // The first room of a run waits for the city to be there: until then the picture is all sky.
    if(l===todo[0]){await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:60000});await sleep(1500)}
    await page.evaluate(([l,y])=>homes.enter(l,y),[l,starter(l)]);await sleep(l===todo[0]?3000:600)
    for(const [k,c] of Object.entries(cams)){await put(l,k,c,350);kinds.add(k)}
  }
  let note
  if(!flag('inside')){
    const o=await page.evaluate(l=>homes.outside(l),l);note=o?.note
    if(!o){bad++;console.log(l.id,'ust ei leitud')}else for(const k of ['maja','kant']){await put(l,k,o[k],900);kinds.add(k)}
  }
  index[l.id]={key:photoKey(l),kinds:all.filter(k=>kinds.has(k))}
  writeFileSync(indexFile,JSON.stringify(Object.fromEntries(listings.filter(l=>index[l.id]).map(l=>[l.id,index[l.id]])))+'\n')
  console.log(l.id,((Date.now()-t)/1000).toFixed(1)+' s',JSON.stringify(note||''))
}
await browser.close()
console.log((bad?'VIGA · '+bad+' ilma majata':'KORRAS')+' · '+todo.length+' kodu · '+(bytes/1e6).toFixed(1)+' MB · '+Math.round((Date.now()-t0)/1000)+' s')
process.exit(bad?1:0)
