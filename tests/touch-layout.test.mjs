// B1574: the phone's buttons per situation, and that nothing the old layout could press got lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,reachable,keyCode,roomKeys,moved} from '../public/touch-rules.js'
import {entries} from '../public/menu-rules.js'

const base={mode:'foot',room:'',fists:true,armed:true,weapon:'Võta relv',grenades:0,drone:false,empty:false,snack:false,passenger:false,skip:false,exit:null,prompt:null}
const ids=s=>layout({...base,...s}).main.map(b=>b.id)
const labels=s=>layout({...base,...s}).main.map(b=>b.label)

test('on foot: Löö, Jalahoop and Hüppa with fists; Tulista, Siht and Hüppa with a gun',()=>{
  assert.deepEqual(labels({}),['Löö','Hüppa'])
  assert.deepEqual(labels({fight:true}),['Löö','Jalahoop','Hüppa'],'B2272: the kick comes with a fight')
  assert.deepEqual(labels({fists:false,weapon:'Püstol'}),['Tulista','Siht','Hüppa'])
  assert.deepEqual(labels({armed:false}),['Hüppa'],'carrying a crate: only the jump')
  assert.equal(layout(base).main[0].big,true)
})
test('in a vehicle Gaas, Pidur and Käsipidur drive; a gun adds a small Tulista',()=>{
  assert.deepEqual(ids({mode:'drive'}),['gas','brake','handbrake'])
  assert.deepEqual(layout({...base,mode:'drive'}).main.map(b=>b.key),['KeyW','KeyS','Space'])
  assert.deepEqual(ids({mode:'drive',fists:false}),['gas','brake','handbrake','fire'])
  assert.deepEqual(ids({mode:'seat'}),[],'a passenger with fists has nothing to press on the right')
  assert.deepEqual(ids({mode:'seat',fists:false}),['fire'])
})
test('B2272: a wreck has nothing but the way out, and no chip',()=>{
  const l=layout({...base,mode:'drive',wreck:true,fists:false,exit:'KeyE',prompt:['E','Välju · auto on romu']})
  assert.deepEqual([l.main,l.chips,l.exit],[[],[],null]);assert.equal(l.act[0],'E')
})
test('drone, helicopter and boat',()=>{
  assert.deepEqual(layout({...base,mode:'drone'}).main.map(b=>b.hold||b.key),['fire','Space','KeyZ'])
  assert.deepEqual(layout({...base,mode:'craft'}).main.map(b=>b.key),['Space','ShiftLeft'])
  assert.deepEqual(ids({mode:'boat'}),[])
  assert.ok(layout({...base,mode:'boat'}).chips.some(c=>c.key==='Digit8'),'binoculars on the boat')
})
test('never more than three full-size buttons on the right',()=>{
  for(const mode of ['foot','drive','ski','seat','drone','craft','boat'])for(const fists of [true,false])for(const armed of [true,false])for(const room of ['','blocks']){
    const {main}=layout({...base,mode,fists,armed,room})
    assert.ok(main.filter(b=>!b.small).length<=3,mode+' '+fists+' '+armed+' '+room)
    assert.ok(main.length<=4)
  }
})
test('the yellow button only with a prompt; the exit button steps aside when the prompt already leaves',()=>{
  assert.equal(layout(base).act,null)
  assert.deepEqual(layout({...base,prompt:['E','Drive car']}).act,['E','Drive car'])
  assert.equal(layout({...base,mode:'drive',exit:'KeyE',prompt:['E','Dismount']}).exit,null)
  assert.deepEqual(layout({...base,mode:'drive',exit:'KeyE',prompt:['U','Paigalda turbo']}).exit,{key:'KeyE',label:'Välju'})
  assert.deepEqual(layout({...base,room:'blocks',exit:'KeyX'}).exit,{key:'KeyX',label:'Lahku'})
})
test('a weapon in the hand always has its button with the rounds, the lowest of three, whatever else asks',()=>{
  const lots={...base,fists:false,weapon:'Püstol',grenades:2,drone:true,empty:true,snack:true,skip:true,voice:true,song:'on',umbrella:'shut',birds:true,lorry:{retard:1}}
  for(const mode of ['foot','drive','seat','ski']){
    const {chips,more}=layout({...lots,mode}),q=chips.at(-1)
    assert.equal(chips.length,3,mode);assert.equal(q.id,'weapon',mode);assert.equal(q.count,true);assert.ok(!more.some(c=>c.id==='weapon'))
  }
  assert.ok(!layout({...lots,fists:true}).chips.some(c=>c.count),'bare hands have no rounds')
  assert.ok(!layout({...lots,mode:'drive',wreck:true}).chips.some(c=>c.id==='weapon'))
  assert.equal(layout({...base,mode:'drone'}).main[0].count,true,'the bombs of the drone')
})
test('chips show only what you have or need now',()=>{
  assert.deepEqual(layout(base).chips.map(c=>c.id),['weapon'])
  const all=layout({...base,fists:false,grenades:2,drone:true,empty:true,snack:true,skip:true}).chips.map(c=>c.id)
  assert.deepEqual(all,['skip','ammo','weapon'],'B2272: three at most')
  assert.deepEqual(layout({...base,fists:false,grenades:2,drone:true,empty:true,snack:true,skip:true}).more.map(c=>c.id),['grenade','snack','drone'],'the others are behind ⋯')
  assert.deepEqual(layout({...base,room:'blocks',fists:false}).chips.map(c=>c.key),['KeyF','KeyE'],'room keys, and no weapon chip in a room')
  assert.deepEqual(layout({...base,room:'kasiino'}).chips,[])
  assert.equal(keyCode('Shift'),'ShiftLeft','the helicopter prompt key lowers it')
})

// The B844…B1490 layout, frozen: what its visible buttons pressed (touch.js and input.js before B1574).
function before(s){
  const city=!s.room,flying=s.mode==='drone',foot=['foot','drone','craft','boat'].includes(s.mode),out=new Set()
  const extras=s.room?[...roomKeys[s.room]||[]]:flying?['Z']:s.passenger?[]:['J']
  if(city&&foot&&s.grenades&&!flying)extras.push('Q')
  if(city&&foot&&s.drone&&!flying)extras.push('6')
  if(city&&!s.passenger&&!s.fists&&!flying&&s.empty)extras.push('R')
  if(s.fists&&foot&&!flying)extras.push('Z')
  if(s.snack&&!s.passenger&&!extras.includes('F'))extras.push('F')
  for(const k of extras)out.add(keyCode(k))
  if(s.armed)out.add('fire')
  if(s.mode!=='seat')out.add('Space')
  if(s.armed&&foot)out.add('aim')
  if(foot&&city)out.add('step')
  if(city&&s.skip)out.add('KeyK')
  if(s.exit)out.add(s.exit)
  if(s.prompt)out.add(keyCode(s.prompt[0]))
  for(const k of ['KeyM','KeyC','KeyH','KeyO','KeyI','KeyV','F2'])out.add(k)
  return out
}
// What the ☰ menu reaches, and since B2436 through the phone (the courier job, oneself, the chat), the settings (sound, music, a
// fault) and the world (the clothes at a mirror).
const menu=new Set([...entries.map(e=>e.key),'KeyJ','KeyI','Enter','KeyV','KeyN','F2','KeyC'])
// Old buttons that did nothing where they showed: the craft and boat hooks eat every key but E
// (and the boat's B/8), aim and weapon switching are off on a drone, fists cannot hit from a seat
// or a vehicle, and Z (guard, a held Löö now) does nothing with a crate in hand.
function idle(s,k){
  if(s.mode==='craft')return !['Space','ShiftLeft','KeyE'].includes(k)
  if(s.mode==='boat')return !['KeyE','KeyB','Digit8'].includes(k)
  if(s.mode==='drone')return k==='aim'||k==='step'
  if((s.mode==='drive'||s.mode==='seat')&&k==='fire')return s.fists
  if(k==='aim'&&s.fists&&!s.fight)return true // B2272: nobody to kick
  if(k==='KeyZ'&&!s.armed)return true // no guard with a crate in hand
  return false
}
test('on skis: a big jump and two grabs, the stick does the rest (B1887)',()=>{
  assert.deepEqual(layout({...base,mode:'ski',fists:true}).main.map(b=>b.key),['Space','KeyQ','KeyF'])
})
test('every action the old phone layout reached is still reachable (buttons, chips, held Löö or the ☰ menu)',()=>{
  const states=[]
  for(const mode of ['foot','drive','seat','drone','craft','boat'])for(const fists of [true,false])for(const armed of [true,false])
    for(const room of mode==='foot'?['','blocks','horse','skate','home','kasiino','jaakeegel','touksiliit','arena']:[''])
      for(const extra of [{},{grenades:3,drone:true,empty:true,snack:true},{passenger:true,skip:true},{exit:'KeyX'},{exit:'KeyE',prompt:['E','Get out']},{prompt:['F','Place crate']}])
        states.push({...base,mode,fists:fists&&!room,armed,room,...extra})
  for(const s of states){
    const now=reachable(s)
    for(const k of before(s)){
      if(now.has(k)||menu.has(k)||idle(s,k))continue
      assert.fail(`${k} lost in ${JSON.stringify(s)}`)
    }
  }
})
test('the move table names every old button',()=>{
  const names=moved.map(m=>m[0]).join(' | ')
  for(const old of ['Fire','Jump','Aim','⟳','✊','Z','J','Exit','Map','Style','Help','Phone','Stats','Sound','Viga','Yellow'])assert.ok(names.includes(old),old)
})

// B1639: driving on a phone has its own scheme: the stick steers only, the buttons drive.
test('the driving stick steers from -1 to 1 past a small dead zone and ignores up and down',async()=>{
  const {steerVector}=await import('../public/touch-rules.js')
  assert.equal(steerVector(0,56),0)
  assert.equal(steerVector(5,56),0)
  assert.equal(steerVector(56,56),1)
  assert.equal(steerVector(-200,56),-1)
  assert.ok(steerVector(28,56)>.4&&steerVector(28,56)<.5)
  assert.equal(steerVector(-28,56),-steerVector(28,56))
})
test('in a vehicle the touch stick sends no gas or brake, and the buttons press the pedals progressively',async()=>{
  const {readFileSync}=await import('node:fs')
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('touch.js'),/dataset\.mode==='drive'[\s\S]{0,200}forward:0,side:steer/)
  assert.match(src('movement.js'),/press\(G\.pedal\|\|0,forward,dt,stick&&!!pad\.forward\)/)
})
