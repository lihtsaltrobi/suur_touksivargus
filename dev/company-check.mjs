// B2313: who talks on the pavements of the centre: node dev/company-check.mjs URL [outdir] (about a minute and a half)
// Goes the way of some five minutes' walk in steps and notes which company stands within sight: at least three sorts, one of three
// or four people, never one sort alone; as many talk at once as ever; nobody has more than one mesh for the body.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8080',out='.debug/company',time='13:00']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
let failed=0;const ok=(what,yes,more='')=>{if(!yes)failed++;console.log((yes?'✓ ':'✗ ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch()
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','-20,40','--weather','clear','--season','summer','--time',time]),size:[1280,800],hud:true,'no-freeze':true},'main')
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=20000)=>page.waitForFunction(f,a,{timeout,polling:100}).then(()=>true,()=>false)
  await until(()=>!test.loading.active,null,90000);await ev(()=>window.__cut?.stop('skip'))
  const all=new Map(),steps=[];let most=0,built=0,pieces=0,lone=[]
  // From the Industry62 office southward, some 480 m: five to six minutes on foot.
  const way=[[9,30],[-57,155],[-95,242],[-141,397],[-72,425]],at=[]
  way.slice(1).forEach(([x,z],i)=>{const [a,b]=way[i],n=Math.max(1,Math.round(Math.hypot(x-a,z-b)/45));for(let k=i?1:0;k<=n;k++)at.push([a+(x-a)*k/n,b+(z-b)*k/n])})
  for(const [x,z] of at){
    await ev(([x,z])=>debug.teleport(x,z,0),[x,z]);await wait(600);await until(()=>!test.loading.active,null,30000)
    // The company about is made one after another.
    await until(()=>{const n=test.chats.pairs.length,o=window.__n||={n:-1,t:0};if(n!==o.n){o.n=n;o.t=performance.now()}return performance.now()-o.t>1200},null,8000)
    for(let k=0;k<4;k++){
      await wait(350)
      const s=await ev(()=>({talks:test.chats.talks.filter(Boolean).length,heard:test.chats.heard?.length||0,pairs:test.chats.pairs.map(q=>({sort:q.sort,n:q.people.length,x:q.x,z:q.z,d:Math.hypot(q.x-test.w.p.x,q.z-test.w.p.z),seen:q.people.some(o=>o.seen)}))}))
      most=Math.max(most,s.heard);built=Math.max(built,s.pairs.length)
      if(k<3)continue
      const here=s.pairs.filter(q=>q.seen&&q.d<70);for(const q of here)all.set(Math.round(q.x)+','+Math.round(q.z),q)
      steps.push(here.map(q=>q.sort).join(' '));if(here.length>1&&new Set(here.map(q=>q.sort)).size<2)lone.push(steps.at(-1))
    }
  }
  const count={};for(const q of all.values())count[q.sort]=(count[q.sort]||0)+1
  console.log('steps:',steps.map(s=>'['+s+']').join(' '));console.log('company met:',JSON.stringify(count),'of',all.size)
  ok('at least three sorts of company',Object.keys(count).length>=3,Object.keys(count).join(' '))
  ok('one of them of three or four',[...all.values()].some(q=>q.n>=3))
  ok('two or more in sight are never all of one sort',!lone.length,lone)
  ok('no more talk at once than three, no more stand about than eight',most<=3&&built<=8,{most,built})
  // Children: at the first shot near by they run, nobody of them can be hit, and all walk in and out without a fault.
  if(await ev(()=>!!test.chats.force)){
    await ev(()=>test.chats.force('vanaema'));await until(()=>test.chats.pairs.some((q,i)=>q.people.every(o=>o.seen)),null,15000)
    const meshes=await ev(()=>test.chats.pairs.flatMap(q=>q.meshes));ok('one mesh a person',meshes.every(n=>n<=1),meshes)
    await ev(()=>{const q=test.chats.pairs.find(q=>q.people.every(o=>o.seen));if(q)debug.teleport(q.x+6,q.z+6)});await wait(1500)
    const ran=await ev(async()=>{const {G}=await import('./game.js');G.lastShot=G.elapsed;for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,100));if(test.chats.pairs.some(q=>q.hit))return test.chats.pairs.filter(q=>q.hit).map(q=>q.people.map(o=>o.down))}return null})
    ok('a grandmother and a child run at a shot, nobody falls',!!ran&&ran.flat().every(d=>!d),ran)
  }
  const failed_=await ev(()=>({failed:test.hooks?.failed,disabled:test.hooks?.disabled}));console.log('hooks',JSON.stringify(failed_))
  ok('no errors',!errors.length&&!failed_.failed&&!failed_.disabled,errors.slice(0,3))
}finally{await browser.close();console.log(failed?failed+' failed':'all good')}
