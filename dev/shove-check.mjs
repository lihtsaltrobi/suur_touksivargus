// B1996: one player drives into another's car and into a parked one, in two real pages on one server (docs/physics.md): what
// each of the two sees, and how far the two pictures differ. With --before the same on a second server first.
//   node dev/shove-check.mjs --url http://127.0.0.1:8820 [--before http://127.0.0.1:8821] [--out dir] [--film] [--only mangija]
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {launch,open} from './shots.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]===undefined||args[i+1].startsWith('--')?true:args[i+1]}
const out=String(opt('out','.debug/shove')),film=!!opt('film'),only=opt('only')
const sides=[...opt('before')?[['enne',opt('before')]]:[],['pärast',opt('url','http://127.0.0.1:8820')]]
const scenes=[
  {name:'mangija',text:'teise mängija auto'},
  {name:'pargitud',text:'pargitud auto',parked:true},
  {name:'sein',text:'pargitud auto seina ääres',parked:true,wall:true},
  {name:'vastu',text:'mõlemad sõidavad vastamisi',headon:true},
  {name:'jada',text:'kaheksa lööki järjest',again:8}
]
const spot={x:-546,z:4037}
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...a],{encoding:'utf8'});if(r.status)throw Error(r.stderr)}
// A straight level piece of street with nothing on it; or a house wall with open ground before it, a little askew.
const find=async wall=>{
  const {G,floor,town,p}=await import('./game.js'),{inside}=await import('./city.js')
  const all=G.walls.concat(G.props),free=(x,z)=>!all.some(b=>b.h>floor(x,z)+.4&&inside(b,x,z,1.9))
  if(wall){
    let best=null
    for(const b of G.walls)if(b.line&&Math.hypot(b.minX-p.x,b.minZ-p.z)<220)for(let i=1;i<b.line.length;i++){
      const [a,c]=b.line[i-1],[d,e]=b.line[i],L=Math.hypot(d-a,e-c);if(L<14||best&&L<=best.L)continue
      for(const s of [1,-1]){
        const nx=(e-c)/L*s,nz=-(d-a)/L*s,X=(a+d)/2,Z=(c+e)/2,k=.35,ux=-nx*Math.cos(k)-nz*Math.sin(k),uz=-nz*Math.cos(k)+nx*Math.sin(k)
        let ok=true;for(let u=2.6;u<34&&ok;u+=1.2)ok=free(X-ux*u,Z-uz*u)&&Math.abs(floor(X-ux*u,Z-uz*u)-floor(X-ux*3,Z-uz*3))<1.2
        if(ok)best={L,x:X-ux*31,z:Z-uz*31,ux,uz,to:24.5}
      }
    }
    return best
  }
  let best=null
  for(const t of town.tiles.values())for(const w of t.ways||[])if(w.width>=5)for(let i=1;i<w.line.length;i++){
    const [a,b]=w.line[i-1],[c,d]=w.line[i],L=Math.hypot(c-a,d-b);if(L<75)continue
    const ux=(c-a)/L,uz=(d-b)/L,x=a-uz*1.5,z=b+ux*1.5;let ok=true,lo=1e9,hi=-1e9
    for(let u=0;u<75&&ok;u+=1.5){const h=floor(x+ux*u,z+uz*u);lo=Math.min(lo,h);hi=Math.max(hi,h);ok=free(x+ux*u,z+uz*u)}
    if(ok&&(!best||hi-lo<best.d))best={x,z,ux,uz,d:hi-lo,to:26}
  }
  return best
}
const sit=async([type,x,z,a,id])=>{
  const {p,floor,net,G,w}=await import('./game.js')
  window.__cut?.stop?.('check');G.keys.clear()
  if(p.ride){const key='ride:'+G.rideId;await new Promise(done=>{test.breakables.leave();const t=setInterval(()=>{if(!p.ride){clearInterval(t);done()}},30)});await new Promise(done=>net.change({[key]:null},done,done))}
  Object.assign(p,{x,z,a,y:floor(x,z)+.09,fall:0});if(!type)return net.id
  let got=false;for(let i=0;i<8&&!got;i++){got=await test.breakables.enter(type,x,z,a,id+Math.random().toString(36).slice(2,6));if(!got)await new Promise(r=>setTimeout(r,500))}
  if(!got)throw Error('did not get into '+type)
  Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:0,side:0,yaw:0,wear:0});return net.id
}
// Every frame: this player's car, the other one as drawn here, the parked one, the hits felt.
const watch=async([other,car])=>{
  const {G,p,net,onFrame,town,camera,floor}=await import('./game.js'),{lastHit}=await import('./physics.js')
  window.__seen=[];window.__other=other;window.__car=car;if(window.__watching)return;window.__watching=true
  const at=o=>o&&{x:o.position.x,z:o.position.z,a:o.rotation.y}
  onFrame(700,()=>{if(window.__seen.length<3000)window.__seen.push({t:net.now(),me:{x:p.x,z:p.z,a:p.a,v:Math.hypot(p.speed||0,p.side||0),wear:p.wear||0},it:at(G.actors.get(window.__other)),car:at(G.parked.get(window.__car)),hits:lastHit.n,blow:lastHit.normal})})
  onFrame(205,()=>{for(const t of town.tiles.values())for(const c of [...t.cars,...t.walkers])if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<70){c.actor.position.y-=60;c.actor.visible=false}})
  onFrame(503,()=>{const v=window.__view;if(!v)return;const y=floor(v.x,v.z);camera.position.set(v.x+v.uz*v.off,y+5.5,v.z-v.ux*v.off);camera.lookAt(v.x,y+.6,v.z);camera.fov=50;camera.updateProjectionMatrix()})
}
mkdirSync(out,{recursive:true})
const {browser}=await launch({}),table={},t0=performance.now()
for(const [label,url] of sides){
  const wrap={newPage:async a=>(await browser.newContext({...a,...film&&{recordVideo:{dir:join(out,'raw'),size:a.viewport}}})).newPage()}
  const pages=[]
  for(const who of ['loojal','teisel']){pages.push(await open(wrap,url,{size:[720,480],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true},label+' '+who))}
  const [A,B]=pages.map(o=>o.page),clips=[]
  let first=true
  for(const s of [...scenes,...Array(+opt('more',0)).fill(scenes[3])]){ // --more 3: the head-on so many times more
    if(only&&!String(only).split(',').includes(s.name))continue
    if(first)for(const page of [A,B]){await page.evaluate(([x,z])=>debug.teleport(x,z),[spot.x,spot.z])}
    if(first)for(const page of [A,B]){await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000});await page.waitForFunction(async()=>{const {p,town,floor}=await import('./game.js');return !!town.current(p.x,p.z)?.grid&&Math.abs(floor(p.x,p.z))>1},null,{timeout:120000,polling:300});await page.waitForTimeout(3000)}
    first=false
    const q=await A.evaluate(find,!!s.wall);if(!q)throw Error('no place for '+s.name)
    const a=Math.atan2(-q.ux,-q.uz),at=u=>[q.x+q.ux*u,q.z+q.uz*u],[bx,bz]=at(q.to)
    const ida=await A.evaluate(sit,['Car',...at(2),a,'ram']),side=[bx+q.uz*9,bz-q.ux*9]
    const idb=await B.evaluate(sit,s.parked?['',...side,0]:['Car',bx,bz,s.headon?a+Math.PI:a,'hit'])
    await A.evaluate(async([on,x,z,a,id])=>{const {net}=await import('./game.js');await new Promise(d=>net.change({['ride:'+id]:on?{type:'Car',id,x,z,a,wear:0,color:0xc03028}:null},d,d))},[!!s.parked,bx,bz,a+(s.wall?0:.25),'shoved-'+s.name])
    await A.evaluate(watch,[idb,'shoved-'+s.name]);await B.evaluate(watch,[ida,'shoved-'+s.name])
    const view={x:q.x+q.ux*(q.to+(s.wall?1:4)),z:q.z+q.uz*(q.to+(s.wall?1:4)),ux:q.ux,uz:q.uz,off:12};for(const page of [A,B])await page.evaluate(v=>{window.__view=v},view)
    await A.waitForTimeout(2600)
    for(const page of [A,B])await page.evaluate(()=>{window.__seen.length=0})
    const from=performance.now()
    if(s.headon)await B.evaluate(async([x,z,a])=>{const {p,G,floor}=await import('./game.js');Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:9,side:0,yaw:0});G.keys.add('KeyW')},[...at(q.to+6),a+Math.PI])
    const go=()=>A.evaluate(async([x,z,a,v])=>{const {p,G,floor}=await import('./game.js');Object.assign(p,{x,z,a,y:floor(x,z)+.09,speed:v,side:0,yaw:0});G.keys.add('KeyW')},[...at(2),a,14])
    let moved=null
    if(s.again){ // the same car hit again and again: how far does it get?
      const start=await B.evaluate(async()=>{const {p}=await import('./game.js');return [p.x,p.z]})
      const steps=[]
      for(let i=0;i<s.again;i++){
        await A.evaluate(async()=>{ // from behind it, wherever it stands now, at 14 m/s
          const {p,G,floor,net}=await import('./game.js'),q=net.players.find(q=>q.id===window.__other),x=q.x+Math.sin(q.a)*11,z=q.z+Math.cos(q.a)*11
          G.keys.clear();Object.assign(p,{x,z,a:q.a,y:floor(x,z)+.09,speed:14,side:0,yaw:0})
        })
        await A.waitForTimeout(1100)
        steps.push(await B.evaluate(async([x,z])=>{const {p}=await import('./game.js');return +Math.hypot(p.x-x,p.z-z).toFixed(1)},start))
      }
      moved=steps
    }else{await go();await A.waitForTimeout(1900);await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();G.keys.add('Space')});if(s.headon)await B.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();G.keys.add('Space')});await A.waitForTimeout(2200);await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear()})}
    clips.push([s,from])
    const [sa,sb]=await Promise.all([A,B].map(page=>page.evaluate(()=>window.__seen)))
    // The shoved one as each page shows it, the biggest step in one frame beyond what its speed explains, and how far apart they end.
    const ofA=sa.map(o=>({t:o.t,...s.parked?o.car:o.it})),ofB=sb.map(o=>({t:o.t,...s.parked?o.car:o.me}))
    for(const l of [ofA,ofB])while(l.length>2&&l[0].x===undefined)l.shift()
    const trip=l=>+Math.hypot(l.at(-1).x-l[0].x,l.at(-1).z-l[0].z).toFixed(2),began=l=>{const i=l.findIndex(o=>Math.hypot(o.x-l[0].x,o.z-l[0].z)>.05);return i<0?null:l[i].t}
    const leap=l=>+Math.max(0,...l.slice(1).map((o,i)=>Math.hypot(o.x-l[i].x,o.z-l[i].z)-13*(o.t-l[i].t)/1000)).toFixed(2)
    const back=l=>{let far=0,most=0;for(const o of l){const d=(o.x-l[0].x)*q.ux+(o.z-l[0].z)*q.uz;far=Math.max(far,d);most=Math.max(most,far-d)}return +most.toFixed(2)}
    const wear=l=>+(l.at(-1).me.wear-l[0].me.wear).toFixed(2)
    const blows=l=>l.flatMap((o,i)=>i&&o.hits!==l[i-1].hits?[[+((o.t-l[0].t)/1000).toFixed(2),+o.blow.toFixed(1)]]:[])
    const row={wayA:trip(ofA),wayB:trip(ofB),apart:+Math.hypot(ofA.at(-1).x-ofB.at(-1).x,ofA.at(-1).z-ofB.at(-1).z).toFixed(2),turnA:+(ofA.at(-1).a-ofA[0].a).toFixed(2),turnB:+(ofB.at(-1).a-ofB[0].a).toFixed(2),
      leapA:leap(ofA),leapB:leap(ofB),later:began(ofA)&&began(ofB)?Math.round(began(ofB)-began(ofA)):null,backA:back(ofA),backB:back(ofB),hitsA:sa.at(-1).hits-sa[0].hits,hitsB:sb.at(-1).hits-sb[0].hits,wearA:wear(sa),wearB:wear(sb),fpsA:Math.round(sa.length/((sa.at(-1).t-sa[0].t)/1000)),fpsB:Math.round(sb.length/((sb.at(-1).t-sb[0].t)/1000)),...moved&&{moved},...s.headon&&{blowsA:blows(sa),blowsB:blows(sb)}}
    ;(table[s.name]??={})[label]=row;console.log(s.name.padEnd(9),label.padEnd(7),JSON.stringify(row))
    writeFileSync(join(out,s.name+'-'+label+'.json'),JSON.stringify({A:sa,B:sb}))
  }
  for(const o of pages)if(o.errors.length)console.log(label,'page errors',o.errors)
  console.log(label,await A.evaluate(()=>window.test.ramming?.counts),await B.evaluate(()=>window.test.ramming?.counts),((performance.now()-t0)/1000).toFixed(0)+' s')
  const videos=[A,B].map(page=>page.video()),shut=[];for(const page of [A,B]){shut.push(performance.now());await page.context().close()}
  if(film)for(const [i,who] of ['loojal','teisel'].entries()){
    const raw=join(out,'raw',label+'-'+who+'.webm');renameSync(await videos[i].path(),raw)
    // A film ends when its page is closed: from there back, so the two run in step.
    const long=+spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',raw],{encoding:'utf8'}).stdout
    for(const [s,from] of clips)if(!s.again)ff(['-ss',String(Math.max(0,long-(shut[i]-from)/1000+.4)),'-t','3.2','-i',raw,'-vf',`fps=30,drawtext=text='${label} · ${i?'teise mängija ekraan':'sõitja ekraan'} · ${s.text}':x=12:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`,'-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'-'+label+'-'+who+'.mp4')])
  }
}
await browser.close()
writeFileSync(join(out,'shove.json'),JSON.stringify(table,null,1))
if(film)for(const s of scenes)if(!s.again&&(!only||String(only).split(',').includes(s.name))){
  const list=sides.flatMap(([label])=>['loojal','teisel'].map(who=>join(out,s.name+'-'+label+'-'+who+'.mp4')))
  ff([...list.flatMap(f=>['-i',f]),'-filter_complex',list.length>2?'[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack':'hstack','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',join(out,s.name+'.mp4')])
}
