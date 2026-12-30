// B1916: the welcome screen without a form (public/join-booth-rules.js, public/join-booth.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classic,visitor,clean,parts,partAt,cycle,spread,framing,eye,fov,tallAt,massAt,nearest,randomLook,licence,reach,padName,padKeys,blank,TRIES} from '../public/join-booth-rules.js'
import {groups} from '../public/join-tabs-rules.js'
import {appearance,statures,masses,wear,cuts,dyes,tops,bottoms,shoes,shades,shapes} from '../public/appearance.js'
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

test('B1916: a kept name means a returning player, anything else a new one; ?test keeps the form for the tools',()=>{
  for(const n of ['Rob',' Rob ','õ'])assert.equal(visitor(n),'back',n)
  for(const n of ['','   ',null,undefined])assert.equal(visitor(n),'new')
  assert.equal(clean('  Mari   Maasikas on pikk nimi '),'Mari Maasikas on')
  assert.ok(classic('?test'));assert.ok(classic('?test&at=1,2,0'));assert.ok(!classic(''));assert.ok(!classic('?at=1,2,0'));assert.ok(!classic('?testing=1'))
})
test('B1916: every choice of the old form can be reached in the booth, and nothing it does not have',()=>{
  const old=new Set(groups.flatMap(g=>g.fields))
  assert.deepEqual([...reach()].sort(),[...old].sort())
  for(const q of parts){assert.ok(q.name&&q.icon&&q.rows.length,q.id);assert.ok(Math.abs(q.side)===1)}
  assert.ok(Math.max(...[-1,1].map(d=>parts.filter(q=>q.side===d).length))<=6,'the round buttons of one side fit a phone on its side')
})
test('B1916: a click changes the part that is under it',()=>{
  for(const [x,y,id] of [[0,2.05,'gear'],[.05,1.87,'hair'],[0,1.7,'skin'],[-.23,1.65,'hair'],[0,1.53,'jewel'],[.1,1.2,'top'],[-.35,1.3,'top'],[.4,.8,'bag'],[-.4,.7,'bag'],[.12,.5,'bottom'],[-.12,.05,'shoes']])assert.equal(partAt(x,y),id,x+','+y)
  for(const [x,y] of [[.8,1],[0,2.4],[.5,1.7],[0,-.2]])assert.equal(partAt(x,y),null,x+','+y)
})
test('B1916: the parts step round the ends; the set of clothes skips "own choice"',()=>{
  assert.equal(cycle(0,8,-1),7);assert.equal(cycle(7,8,1),0);assert.equal(cycle(2,8,1),3)
  assert.equal(cycle(0,9,1,1),1);assert.equal(cycle(0,9,-1,1),8);assert.equal(cycle(8,9,1,1),1);assert.equal(cycle(1,9,-1,1),8)
  assert.equal(cycle(0,1,1,1),0)
})
test('B1916: the round buttons stand apart and stay on the screen',()=>{
  const ys=spread([20,24,30,200,205],46,22,300)
  for(let i=1;i<ys.length;i++)assert.ok(ys[i]-ys[i-1]>=46)
  assert.ok(ys[0]>=22&&ys.at(-1)<=300)
  const low=spread([280,290,299],46,22,300);assert.deepEqual(low,[208,254,300])
})
test('B1916: the camera puts the feet on the bottom of the box and its top at the height asked for',()=>{
  for(const [box,W,H] of [[{left:500,top:10,width:700,height:720},1280,800],[{left:0,top:50,width:390,height:460},390,844],[{left:320,top:10,width:520,height:320},844,390]]){
    const v=framing(box,W,H,2.4),s=H/(2*Math.tan(fov*Math.PI/360)*v.d)
    const at=y=>H/2-(y-eye)*s-v.oy // where a height in the figure's plane is drawn
    assert.ok(Math.abs(at(0)-(box.top+box.height))<1e-6&&Math.abs(at(2.4)-box.top)<1e-6)
    assert.ok(Math.abs(W/2-v.ox-(box.left+box.width/2))<1e-9)
  }
})
test('B1916: the two knobs land on the lists of heights and weights',()=>{
  assert.equal(statures[tallAt(1.812)],180);assert.equal(tallAt(.3),0);assert.equal(tallAt(3),statures.length-1)
  assert.equal(massAt(-1),0);assert.equal(massAt(2),masses.length-1);assert.equal(nearest([1,5,9],6),1)
})
test('B1916: a look by chance is always a valid one, and covers every field',()=>{
  const size={model:2,character:4,skin:4,hair:cuts.length,hairColor:dyes.length,gear:wear.gear.length,bag:wear.bag.length,jewel:wear.jewel.length,top:tops.length,topColor:shades.length,bottom:bottoms.length,bottomColor:shades.length,shoes:shoes.length,shoeColor:shades.length,tall:statures.length,mass:masses.length,shape:shapes.length}
  assert.deepEqual(Object.keys(size).sort(),[...reach()].filter(n=>n!=='preset').sort())
  let seed=7;const rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<500;i++){
    const l=randomLook(rand)
    for(const k in size)assert.ok(Number.isInteger(l[k])&&l[k]>=0&&l[k]<size[k],k+' '+l[k])
    assert.notEqual(l.bottomColor,l.topColor)
    const kept=appearance({...l,fit:[l.top,l.topColor,l.bottom,l.bottomColor,l.shoes,l.shoeColor]},l.character)
    assert.equal(kept.hair,l.hair);assert.equal(kept.fit[0],l.top)
  }
  for(const v of [0,.999999])for(const k in size)assert.ok(randomLook(()=>v)[k]<size[k],k)
})
test('B1916: the licence is made up: a number of its own for a name, no arms or flag on it',()=>{
  assert.match(licence('Rob'),/^TV-\d{4}$/);assert.equal(licence(' rob '),licence('Rob'));assert.notEqual(licence('Rob'),licence('Karl'))
  assert.ok(!/vapp|isikukood|ID-kaart|Eesti Vabariik/i.test(src('public/join-booth.js')))
})
test('B1916: what the browser keeps is stored in one place, for the booth as for the form; the tools still open ?test',()=>{
  const join=src('public/join.js'),booth=src('public/join-booth.js')
  for(const k of ['name','look'])assert.equal(join.split(`localStorage.setItem('${k}'`).length,2,k)
  assert.ok(join.includes('keepLook(p.profile)'));assert.ok(!booth.includes('localStorage'))
  assert.ok(join.includes("if(kind==='form')joinTabs(form)")&&join.includes("if(kind!=='form')booth=openBooth("))
  for(const f of ['dev/shots.mjs','dev/cli.mjs','dev/facing.mjs','dev/stalls.mjs','dev/textures.mjs','dev/zfight.mjs','dev/door-work.mjs','dev/frame-cpu.mjs','tests/check.mjs','tests/benchmark.mjs','tools/perf.mjs']){
    const s=src(f);assert.ok(/\/\?test/.test(s),f+' opens the page with ?test')
  }
})
test('B1916: the salon changes all of the body, so the game offers what the welcome screen does',()=>{
  const hud=src('public/hud.js'),salon=hud.slice(hud.indexOf('barber(pay)'),hud.indexOf('preview(renderer)'))
  for(const k of ['hair','model','skin','tall','mass','shape'])assert.ok(salon.includes(`<select name="${k}">`),k)
})
test('B1982: a game controller can go through the welcome screen, and a player without a keyboard gets a name',()=>{
  for(const r of [0,.5,.99999]){const n=padName(()=>r);assert.match(n,/^Tõuksija \d{4}$/);assert.equal(clean(n),n,'fits the field')}
  const join=src('public/join.js');assert.match(join,/pad\.frame\(now\)/);assert.match(join,/pad\.close\(\)/)
  assert.match(src('public/style.css'),/body\.padmenu :is\(dialog\[open\],#join\) :focus/)
  // Every scene says what the buttons do, in the pad's own marks, and names buttons that are there.
  const booth=src('public/join-booth.js')
  for(const xbox of [true,false])for(const where of ['booth','size','card','places','back']){
    const {keys,on}=padKeys(where,xbox,true);assert.ok(keys.length>1,where)
    for(const [k,t] of keys)assert.ok(k&&t,where)
    assert.ok(!/[✕○□△]/.test(JSON.stringify([keys,on]))===xbox,where+xbox)
  }
  assert.ok(padKeys('booth',true,true).keys.some(k=>k[0]==='LB RB'));assert.ok(!padKeys('booth',true,false).keys.some(k=>k[0]==='LB RB'),'no colours, no colour buttons')
  assert.match(booth,/pair\.append\(dice,quick\)/);assert.match(booth,/desk\.append\(card,submit,under\)/)
})
test('B2311: a licence photo of one colour is no photo, and the frame is drawn before it is copied',()=>{
  const of=(r,g,b,a=255)=>Uint8ClampedArray.from({length:256},(_,i)=>[r,g,b,a][i%4])
  assert.ok(blank(of(0,0,0)));assert.ok(blank(of(0,0,0,0)));assert.ok(blank(of(40,80,90)))
  const face=of(40,80,90);face[130]=200;assert.ok(!blank(face))
  assert.ok(TRIES>1)
  const s=src('public/join-booth.js'),send=s.indexOf('renderer.oneSubmit?.send()'),copy=s.indexOf('drawImage(c,')
  assert.ok(send>0&&send<copy,'under WebGPU the canvas is empty until the frame is sent')
})
