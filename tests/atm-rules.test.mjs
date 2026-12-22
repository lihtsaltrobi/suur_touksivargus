// B1753: the cash machine's steps (public/atm-rules.js) and its shape (public/atm-art.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open,press,tick,answer,rows,stay,waits,digitsPick,keyOf,receipt,feeText,LENGTH} from '../public/atm-rules.js'
import {banks,fresh,deposit,withdraw,choose} from '../public/bank-rules.js'
import {body} from '../public/atm-art.js'
import {bakedGeometry} from '../public/art.js'

const [kalev,toomas,veski]=banks
const see=(here,bank,balance,cash)=>({here,a:{...fresh(),bank,balance},cash})
const type=(s,v,...keys)=>keys.reduce((s,k)=>press(s,v,k),s)
const menu=v=>tick(type(open(v),v,'1','2','3','4'))

test('card, any four digits, menu, a quick amount: the money, the card, the receipt',()=>{
  const v=see(kalev,'kalev',1000,50)
  let s=open(v);assert.equal(s.step,'card')
  s=tick(s);assert.equal(s.step,'pin')
  s=type(s,v,'9','0','0');assert.equal(s.pin,3);assert.equal(stay(s),0)
  s=press(s,v,'7');assert.equal(s.pin,4);assert.ok(stay(s)>0)
  s=tick(s);assert.equal(s.step,'menu')
  s=press(s,v,0);assert.equal(s.step,'amount')
  s=press(s,v,2);assert.equal(s.step,'wait');assert.deepEqual(s.op,{withdraw:100})
  s=tick(s);assert.equal(s.step,'wait','not before the server has answered');assert.equal(s.op,null,'asked once')
  s=answer(s,{ok:true,text:'Välja €100'});assert.equal(s.step,'cash')
  s=tick(s);assert.equal(s.step,'back')
  s=tick(s);assert.equal(s.step,'slip');assert.equal(stay(s),0)
  assert.deepEqual(receipt(s.bill,v).slice(0,2),[['Väljamakse','€100'],['Tasu','€5']])
  assert.equal(press(s,v,'ok').step,'gone');assert.equal(press(s,v,3).step,'menu')
})
test('an early answer waits for the shortest wait, and no wait lasts a second',()=>{
  const v=see(kalev,'kalev',1000,50)
  const s=answer(type(menu(v),v,0,0),{ok:true,text:''})
  assert.equal(s.step,'wait');assert.equal(s.op,null);assert.equal(tick(s).step,'cash')
  for(const ms of Object.values(waits))assert.ok(ms<1000)
  assert.ok(waits.wait+waits.cash+waits.back<2000)
})
test('a fast hand types over the card and skips the slots',()=>{
  const v=see(kalev,'kalev',1000,50)
  let s=press(open(v),v,'5');assert.equal(s.step,'pin');assert.equal(s.pin,1)
  s=type(s,v,'5','5','5','1');assert.equal(s.step,'amount');assert.equal(s.kind,'out')
  s=type(s,v,'3','5','0','ok');assert.deepEqual(s.op,{withdraw:350})
  s=answer(tick(s),{ok:true,text:''})
  assert.equal(press(s,v,'ok').step,'slip')
})
test('the red key leaves from every step at once',()=>{
  const v=see(kalev,'kalev',1000,50)
  const m=menu(v),w=type(m,v,0,0)
  for(const s of [open(v),tick(open(v)),m,type(m,v,0),type(m,v,0,'4'),w,answer(tick(w),{ok:true,text:''}),answer(tick(w),{ok:false,text:'x'})])
    assert.equal(press(s,v,'cancel').step,'gone',s.step)
})
test('nothing pressed during the wait asks a second time',()=>{
  const v=see(kalev,'kalev',1000,50),w=type(menu(v),v,0,0)
  for(const k of ['ok','fix','1',0,7])assert.equal(press(w,v,k),w)
})
test('other amounts: digits, taking one back, the length, no leading zero',()=>{
  const v=see(toomas,'toomas',1000,500)
  let s=type(menu(v),v,1);assert.equal(s.kind,'in')
  assert.equal(press(s,v,'0'),s);assert.equal(press(s,v,'ok'),s)
  s=type(s,v,6,'1','2','3','fix');assert.equal(s.text,'12')
  assert.deepEqual(press(s,v,'ok').op,{deposit:12})
  s=type(s,v,'fix','fix');assert.equal(s.step,'amount')
  assert.equal(type(s,v,...'12345678901').text.length,LENGTH)
})
test('amounts past the account, the cash or the bank\'s limit are off; the most is what the rules give',()=>{
  const labels=(v,k)=>rows(type(menu(v),v,k),v).slice(0,6)
  const poor=labels(see(kalev,'kalev',60,0),0)
  assert.deepEqual(poor.map(r=>r.off),[false,false,true,true,true,false]);assert.equal(poor[5].go,55)
  assert.equal(labels(see(veski,'veski',9000,0),0)[5].go,1000)
  assert.ok(labels(see(kalev,'kalev',60,0),1).every(r=>r.off))
  const v=see(kalev,'kalev',60,0),s=type(menu(v),v,0);assert.equal(press(s,v,4),s)
})
test('what the machine asks for is what the bank does',()=>{
  const v=see(veski,'veski',900,300)
  for(const [row,does] of [[0,(a,st,op)=>withdraw(a,st,op.withdraw)],[1,(a,st,op)=>deposit(a,st,op.deposit)]]){
    const s=type(menu(v),v,row,5),a={...v.a},st={money:v.cash},r=does(a,st,s.op)
    assert.ok(r.ok);assert.equal(r.fee,s.bill.fee)
  }
})
test('a new customer opens an account; one from another bank is asked before the fee is taken',()=>{
  const none=see(kalev,'',0,100);let s=press(menu(none),none,0)
  assert.deepEqual(s.op,{choose:'kalev'});assert.equal(s.bill.kind,'open')
  assert.equal(answer(tick(s),{ok:true,text:''}).step,'back')
  const other=see(kalev,'veski',1000,100);s=press(menu(other),other,'1')
  assert.equal(s.step,'move');assert.equal(s.op,null)
  assert.deepEqual(press(s,other,'ok').op,{choose:'kalev'});assert.equal(press(s,other,7).step,'menu')
  assert.equal(press(s,other,'ok').bill.fee,choose({...other.a},'kalev').fee)
  assert.ok(!rows(menu(other),other).some(r=>r?.go==='out'||r?.go==='in'))
})
test('a refusal says why and goes back to the amounts',()=>{
  const v=see(kalev,'kalev',100,50);let s=type(menu(v),v,0,'9','9','9','ok')
  s=answer(tick(s),{ok:false,text:'Kontol pole €1004'});assert.equal(s.step,'fail');assert.equal(s.text,'Kontol pole €1004')
  s=press(s,v,'ok');assert.equal(s.step,'amount');assert.equal(s.kind,'out')
})
test('without a machine there are only the lists',()=>{
  const v=see(null,'kalev',10,10),s=open(v);assert.equal(s.step,'menu')
  assert.deepEqual(rows(s,v).filter(Boolean).map(r=>r.go),['info','board','gone'])
  assert.ok(digitsPick(s));assert.equal(press(s,v,'6').step,'board')
})
test('the keyboard: digits of both rows, Enter, backspace; Esc is the dialog\'s own',()=>{
  assert.equal(keyOf('Digit7'),'7');assert.equal(keyOf('Numpad0'),'0');assert.equal(keyOf('NumpadEnter'),'ok')
  assert.equal(keyOf('Backspace'),'fix');assert.equal(keyOf('Escape'),null);assert.equal(keyOf('KeyE'),null)
  assert.equal(feeText(kalev,'out'),'€5');assert.equal(feeText(veski,'out'),'1%');assert.equal(feeText(kalev,'in'),'tasuta')
})
test('the machine stays light, stands on the ground and is no wider than a person\'s reach',()=>{
  const geo=bakedGeometry([body(0x2f6fd0)]);geo.computeBoundingBox()
  const {min,max}=geo.boundingBox
  assert.ok(geo.attributes.position.count/3<=240,'triangles');assert.ok(Math.abs(min.y)<1e-6)
  assert.ok(max.y>1.9&&max.y<2.2);assert.ok(max.x-min.x<1.3)
})
test('the bank keeps no light, canvas or per-frame closure for its machines',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.doesNotMatch(src('atm-art.js')+src('bank.js'),/PointLight|SpotLight|CanvasTexture/)
  assert.doesNotMatch(src('bank.js').match(/onFrame\(483[\s\S]*?\n\}\)/)[0],/forEach|\.map\(|new /)
})
