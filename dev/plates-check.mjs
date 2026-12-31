// B2223: the game of number plates played with a made-up controller alone, from the phone's app to the photo, and another page beside it:
// both must read the same numbers. node dev/plates-check.mjs URL [renderer] [folder for pictures]
import {launch,open} from './shots.mjs'
import {hand,plug} from './pad-hand.mjs'
import {mkdirSync} from 'node:fs'
import {hunters} from '../public/plate-hunt-rules.js'
const [url='http://127.0.0.1:8604/',renderer='own',out='.debug/plates']=process.argv.slice(2);mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:renderer!=='webgl'}),bad=[],h=hunters[0],set={size:[960,540],time:'13:00',renderer,hud:true,'no-freeze':true}
const ok=(what,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+what+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(what)}
const until=async(p,f,a,ms=90000)=>{const t=Date.now();while(Date.now()-t<ms){const r=await p.evaluate(f,a);if(r)return r;await p.waitForTimeout(300)}return null}
const calm=p=>until(p,()=>debug.ready()&&!debug.landing)
const enter=async(name,init)=>{const {page,errors}=await open(browser,url,{...set,...init&&{init}},name);await page.evaluate(()=>{setInterval(()=>window.__cut?.stop('shots'),200)});return {page,errors}}
try{
  const a=await enter('Pult',plug),p=a.page,g=hand(p)
  await p.evaluate(h=>debug.teleport(h.x+1.6,h.z+1.6,.8),h);await until(p,()=>test.plateHunt.man());await calm(p);await p.waitForTimeout(1200)
  ok('the hint offers a talk',/Numbri-Neeme/.test(await until(p,async()=>(await import('/game.js')).G.action?.label,0,15000)||''))
  await g.press('X');await p.waitForTimeout(1300);await p.screenshot({path:out+'/pult-jutt.jpg',type:'jpeg',quality:85})
  for(let i=0;i<3&&!(await p.evaluate(()=>test.plateHunt.state().tip));i++){await g.answer('Kas oled näinud|Hakkan ka koguma');await p.waitForTimeout(1200);if(!i){await p.evaluate(()=>test.plateHunt.wish(9));await p.waitForTimeout(900)}}
  const s=await p.evaluate(()=>test.plateHunt.state());ok('playing, with a tip, by the controller alone',s.on&&s.tip,s.tip)
  if(s.tip){
    await p.evaluate(t=>debug.teleport(t.x,t.z,0),s.tip)
    const y=await until(p,t=>{const y=test.plateHunt.state().yards.find(y=>y.bay&&!y.bay.off&&y.x===t.x&&y.z===t.z);return y||null},s.tip);ok('the car stands in its yard',!!y)
    if(y){
      const at=[y.bay.x+Math.sin(y.bay.a)*5.4,y.bay.z+Math.cos(y.bay.a)*5.4,y.bay.a];await p.evaluate(q=>debug.teleport(...q),at);await calm(p);await p.waitForTimeout(1500)
      const b=await enter('Teine'),r=b.page;await r.evaluate(q=>debug.teleport(...q),[at[0]+1,at[1]+1,at[2]]);await calm(r);await r.waitForTimeout(2500)
      // First where more cars stand, then back behind the one looked for.
      const row=[-1200,-486,.4];for(const q of [p,r])await q.evaluate(v=>debug.teleport(...v),row);await calm(p);await calm(r);await p.waitForTimeout(4000)
      const read=q=>q.evaluate(()=>Object.fromEntries(test.plates.list().map(v=>[v.id,v.text]))),one=await read(p),two=await read(r),both=Object.keys(one).filter(k=>two[k]),yard=y.bay.id
      ok('two players read the same numbers',both.length>0&&both.filter(k=>k!==yard).every(k=>one[k]===two[k]),both.map(k=>one[k]+'='+two[k]))
      await p.evaluate(q=>debug.teleport(...q),at);await calm(p);await p.waitForTimeout(2500)
      ok('no errors on the second page',!b.errors.length,b.errors.slice(0,3));await r.close()
      // The talk is left with B; the phone comes with a short press of View.
      for(let i=0;i<3&&await p.evaluate(()=>test.question.open);i++)await g.press('B',120,500)
      let top;for(let i=0;i<3&&top?.id!=='phone';i++){await g.press('View',160,1200);top=await g.top()}
      if(top?.id!=='phone')console.log(await p.evaluate(async()=>{const {G,w}=await import('/game.js');return {q:test.question.open,ready:debug.ready(),landing:debug.landing,goal:G.objective,game:!!w.game}}))
      if(top?.id!=='phone')ok('the phone opens',false,top?.id)
      await g.pick('Kaamera');await p.waitForTimeout(700);await p.screenshot({path:out+'/pult-kaamera.jpg',type:'jpeg',quality:85})
      await g.pick('Tee pilt|Pildista|shutter');await p.waitForTimeout(2200);const n=await p.evaluate(()=>test.plateHunt.state().book)
      ok('the photo counts',n.tallinn===10,n);await p.screenshot({path:out+'/pult-pilt.jpg',type:'jpeg',quality:85})
    }
  }
  ok('no errors',!a.errors.length,a.errors.slice(0,3))
}catch(e){ok('ran to the end',false,e.message.slice(0,300))}
console.log(bad.length?'VIGA: '+bad.join('; '):'KORRAS');await browser.close();process.exit(bad.length?1:0)
