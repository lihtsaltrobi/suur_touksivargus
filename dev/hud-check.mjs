// B2272: the game screen in every situation of docs/ui/hud.md on every device: at most four things, each through screen.js,
// what the player needs and what was given a place really to be seen, none over another, over a button or over the edge, letters that can be read, buttons a thumb can hit (public/screen-count.js).
//   node dev/hud-check.mjs [url]              all of it, about eight minutes, against a DEBUG server (default :8090)
//     --scenes jalgsi,romu --devices 390x844  some of it
//     --shots folder                          pictures too, scene-device.png
//     --renderer webgpu
//     --add                                   puts two things on the screen that did not ask, and must then fail
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {plug} from './pad-hand.mjs'
import {scenes,devices} from './hud-scenes.mjs'
import {fault,lines} from '../public/goal-rules.js'
import {forTouch,bare} from '../public/hud-rules.js'

const argv=process.argv.slice(2),opt=n=>{const i=argv.indexOf('--'+n);return i<0?null:argv[i+1]},some=(list,n)=>{const only=opt(n)?.split(',');return only?list.filter(x=>only.includes(x.id)):list}
const url=argv.find(a=>/^https?:/.test(a))||'http://127.0.0.1:8090',shots=opt('shots'),add=argv.includes('--add'),renderer=opt('renderer')||'webgl'
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),what=some(scenes,'scenes'),where=some(devices,'devices')
if(shots)mkdirSync(shots,{recursive:true})
const {browser}=await launch(renderer==='webgpu'?{webgpu:true}:{})
let bad=0,seen=0
const say=(d,s,r)=>{seen++;if(r.faults.length)bad++;console.log((r.faults.length?'VIGA   ':'KORRAS ')+s.padEnd(9)+d.padEnd(16)+r.n+'  '+r.names.join(' ')+(r.buttons.length?'  ['+r.buttons.join(', ')+']':''));for(const f of r.faults)console.log('         '+f)}
try{
  for(const kind of ['touch','desk','pad']){
    const mine=where.filter(d=>kind===(d.touch?'touch':d.pad?'pad':'desk'));if(!mine.length)continue
    const wrap={newPage:async a=>(await browser.newContext(kind==='touch'?{...a,hasTouch:true,isMobile:true,deviceScaleFactor:2}:a)).newPage()}
    const {page,errors}=await open(wrap,url,{size:mine[0].size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer,init:kind==='pad'?plug:undefined},'hud '+kind)
    const run=src=>page.evaluate(src=>(0,eval)('('+src+')')(),src)
    await page.evaluate(async()=>{
      Object.assign(window,{later:ms=>new Promise(r=>setTimeout(r,ms)),g:await import('./game.js'),hudm:await import('./hud.js'),look:(await import('./screen-count.js')).look})
      const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('hud-check')},200);g.p.name='Mari'
    })
    await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:120000,polling:300});await sleep(5000)
    if(kind==='pad')await page.evaluate(async()=>{__pad.axes[2]=.5;await new Promise(r=>setTimeout(r,200));__pad.axes[2]=0})
    const home=await page.evaluate(()=>[g.p.x,g.p.z,g.p.a])
    for(const s of what){
      try{
        await page.evaluate(([x,z,a])=>{if(g.w.game)test.exit();document.querySelector('dialog[open]')?.close();Object.assign(g.p,{ride:'',wear:0,speed:0});g.w.warp(x,z,a);g.w.wanted=0;g.w.fists=true;g.G.aimHeld=false;Object.assign(g.stats,{health:100,armour:0,money:171,ammo:45})},home);await sleep(1500)
        await run(s.set)
        if(add)await page.evaluate(()=>{for(const [t,l] of [['Uus asi',40],['Veel üks',46]]){const e=document.createElement('div');e.textContent=t;e.className='added';e.style.cssText='position:fixed;left:30%;top:'+l+'%';document.body.append(e);if(l>40){e.dataset.hud='notice';e.setAttribute('data-in','')}}})
        await sleep(500)
        // What stands under the loading screen is not looked at: it has to lift first.
        const lift=()=>page.waitForFunction(()=>!test.loading.active,null,{timeout:40000,polling:200})
        await lift()
        for(const d of mine){
          await page.setViewportSize({width:d.size[0],height:d.size[1]});await sleep(700);await lift()
          for(let i=0;i<2;i++){if(s.keep)await run(s.keep);await sleep(400)}
          const see=()=>page.evaluate(o=>({...look(o),on:test.screen.on}),d.tv?{edge:.05,least:24}:{}),lost=r=>[...new Set([...s.must||[],...!d.touch&&s.desk||[],...r.on])].filter(n=>!r.names.includes(n)).concat(d.touch&&s.button&&!r.buttons.some(b=>b.replace(/\s+/g,'')===s.button.replace(/\s+/g,''))?'nupp '+s.button:[])
          let r=await see()
          // What the player needs here, and what screen.js believes to be there. A message may stand before it for a few seconds.
          for(let i=0;i<8&&!r.faults.length&&lost(r).length;i++){await sleep(1000);if(s.keep)await run(s.keep);r=await see()}
          for(const n of lost(r))r.faults.push('puudub, aga peab olema: '+n)
          // B2290: the line of the task says what to do, in words that fit.
          const t=await page.evaluate(()=>({id:g.G.goalId,text:document.getElementById('goal').hidden?'':g.G.objective})),f=t.text&&fault(bare(forTouch(t.text)),!!lines[t.id]?.dial);if(f)r.faults.push('ülesande rida ('+t.id+'): '+f)
          say(d.id,s.id,r)
          if(shots)await page.screenshot({path:join(shots,s.id+'-'+d.id+'.png'),scale:'css'})
        }
      }catch(e){bad++;console.log('VIGA   '+s.id+' '+kind+': '+e.message.split('\n')[0])}
      if(s.end)await run(s.end).catch(e=>console.log('         '+e.message.split('\n')[0]))
      if(add)await page.evaluate(()=>{for(const e of document.querySelectorAll('.added'))e.remove()})
      await sleep(400)
    }
    if(errors.length){bad++;console.log('VIGA   lehe vead: '+errors.slice(0,5).join(' | '))}
    await page.context().close()
  }
}finally{await browser.close()}
console.log((bad?'VIGA':'KORRAS')+': '+seen+' vaadet, '+bad+' veaga')
process.exitCode=bad?1:0
