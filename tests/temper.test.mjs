// B1182 (M114): passers-by have tempers and short feelings that show.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tempers,temper,heedBy,stirred,line,lines,pose,last,meeting,paced,warp} from '../public/temper-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const rot=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}})
const joints=()=>({arms:[{rotation:rot()},{rotation:rot()}],forearms:[{rotation:rot()},{rotation:rot()}],body:{rotation:rot()}})

test('B1182 each walker has its own temper by id, in the shares given', () => {
  const n={};for(let i=0;i<4000;i++){const k=temper(`${i%40*300},${Math.floor(i/40)*300},${i%7}`);n[k]=(n[k]||0)+1}
  for(const [k,t] of Object.entries(tempers))assert.ok(Math.abs(n[k]/4000-t.share)<.035,k+' '+n[k])
  assert.equal(temper('a,b,1'),temper('a,b,1'))
})

test('B1182 how far a shot carries depends on the temper: the timid run from further, the bold only when close', () => {
  assert.equal(heedBy('shot',20,'calm'),'run');assert.equal(heedBy('shot',20,'timid'),'run');assert.equal(heedBy('shot',20,'bold'),'look')
  assert.equal(heedBy('shot',35,'timid'),'run');assert.equal(heedBy('shot',35,'calm'),'look');assert.equal(heedBy('shot',10,'bold'),'run')
  assert.equal(heedBy('fight',5,'timid'),'look');assert.equal(heedBy('shot',200,'timid'),null);assert.equal(heedBy('bell',1,'calm'),null)
  assert.equal(heedBy('shot',20,'nobody'),'run','an unknown temper is calm')
})

test('B1182 a startle stirs fear in the timid who run, anger in the bold and grumpy who look; calm ones feel nothing', () => {
  assert.equal(stirred('timid','run','shot'),'fear');assert.equal(stirred('bold','look','shot'),'anger');assert.equal(stirred('grumpy','look','blast'),'anger')
  assert.equal(stirred('grumpy','look','fight'),null);assert.equal(stirred('bold','look','fight'),'anger');assert.equal(stirred('calm','run','shot'),null)
  assert.equal(line('anger','bold','x',"fight"),'Lõpetage ära!');assert.ok(lines.anger.grumpy.includes(line('anger','grumpy','x','shot')))
  assert.ok(lines.joy.includes(line('joy','cheerful','y')));assert.equal(line('anger','calm','z'),null)
  assert.ok(last.fear>last.anger&&last.anger>last.joy)
})

test('B1182 feelings show: hands to the chest in fear, the left fist shaken in anger, the left hand waving in joy', () => {
  const f=joints();pose('fear',f,0)
  assert.equal(f.arms[0].rotation.x,1.05);assert.equal(f.arms[1].rotation.x,1.05);assert.equal(f.forearms[1].rotation.x,1.9);assert.equal(f.body.rotation.x,-.12)
  const a=joints();pose('anger',a,0);assert.equal(a.arms[0].rotation.x,2.4);assert.equal(a.arms[1].rotation.x,0,'the right hand keeps what it carries')
  const j=joints();pose('joy',j,0);assert.equal(j.arms[0].rotation.z,-2.55);const k=joints();pose('joy',k,.15);assert.notEqual(k.arms[0].rotation.z,-2.55)
  pose('fear',{},0)
})

test('B1182 meeting the eye, and the player standing still, as eyes.js and the moves say', () => {
  assert.equal(meeting({at:3,done:false}),true);assert.equal(meeting({at:null,done:false}),false);assert.equal(meeting({at:3,done:true}),false);assert.equal(meeting(null),false)
  assert.equal(paced(4,(warp+1)*.02,.02),0,'a teleport is no run');assert.ok(Math.abs(paced(0,1/60,1/60)-.05)<1e-9) /* B1636: a 60 Hz frame as before */;assert.equal(paced(2,1,0),2)
})

test('B1182 startle.js hears by the temper and stirs the feeling; temper.js runs after the eyes and spares the held', () => {
  const s=read('startle.js'),t=read('temper.js')
  assert.ok(s.includes('act=heedBy(kind,Math.hypot(v.x-x,v.z-z),temperOf(o))')&&s.includes('startled(o,act,kind)'))
  assert.ok(read('features.js').includes("import './temper.js' // B1182"))
  assert.ok(t.includes('onFrame(481,')&&t.includes("if(o.feel&&!o.fright?.held)pose(")&&t.includes("o.temper??=o.officer?'bold':temper(o.id)"))
})
