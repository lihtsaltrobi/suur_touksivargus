// B1753: the cash machine's steps, without a page: card in, PIN, menu, amount, please wait, money, card back, receipt.
// atm.js draws a state and hears the keys; the money itself moves only through the purse (bank.js), with the
// operation a state carries in `op` on its way into 'wait'. A state is never changed, every press returns a new one.
// PIN: any four digits will do and only their count is kept. No wait is longer than a second (waits) and any key skips
// the ones after the money has moved; Esc and the red key leave at once.
import {bankOf,withdrawable,withdrawFee,depositFee,moveFee,guestFee,euro} from './bank-rules.js'

export const PIN=4,LENGTH=9
// How long the steps that go on by themselves last, ms. 'wait' lasts at least this long and until the server's answer.
export const waits={card:320,pin:140,wait:500,cash:700,back:420}
export const quick=[20,50,100,200,500]
const at=(step,o)=>({step,kind:'',pin:0,text:'',op:null,result:null,due:false,bill:null,...o})
// The rows whose keys are also numbered: there a digit takes a row, in the others it is typed.
const numbered=new Set(['menu','balance','info','move','fail','slip'])
export const digitsPick=s=>numbered.has(s.step)
export const stay=s=>s.step==='pin'&&s.pin<PIN?0:waits[s.step]||0

// v, what the machine sees: {here: its bank, a: the account, cash}. Without a bank (here) it only shows the lists.
export const open=v=>at(v.here?'card':'menu')
const own=v=>!!v.here&&v.here.id===v.a.bank
// B1909: here.street, a machine out in the streets (a branch has none). There the card of another bank works too, on its own
// bank's terms and a flat fee for the machine's bank each time.
export const guest=v=>!!v.here?.street&&!!bankOf(v.a.bank)&&!own(v)
export const top=(kind,v)=>kind==='out'?withdrawable(v.a,guest(v)):v.cash
export const feeOf=(kind,v,n)=>(kind==='out'?withdrawFee:depositFee)(bankOf(v.a.bank)||v.here,n,guest(v))
export const feeLine=(kind,v)=>{const text=feeText(bankOf(v.a.bank)||v.here,kind);return guest(v)?(text==='tasuta'?'':text+' + ')+euro(guestFee)+' (teise panga automaat)':text}
const percent=n=>String(n).replace('.',',')+'%'
export function feeText(b,kind){
  const [flat,share]=kind==='out'?b.out:[0,b.fee]
  return [flat?euro(flat):'',share?percent(share):''].filter(Boolean).join(' + ')||'tasuta'
}
export {percent}

// The eight rows by the screen's side keys, 0 to 3 down the left and 4 to 7 down the right: null or
// {label, sub?, off?, go}, where go is the step it opens, an amount to ask for or 'again', 'gone', 'choose'.
export function rows(s,v){
  const r=Array(8).fill(null),back={label:'Tagasi',go:'menu'}
  if(s.step==='menu'){
    if(own(v)||guest(v)){
      const sub=guest(v)?'lisatasu '+euro(guestFee):undefined
      r[0]={label:'Sularaha välja',sub,go:'out'};r[1]={label:'Sularaha sisse',sub,go:'in'};r[2]={label:'Kontojääk',go:'balance'}
      if(guest(v))r[3]={label:'Too konto siia',sub:moveFee(v.a)?'tasu '+euro(moveFee(v.a)):'tasuta',go:'move'}
    }else if(v.here){
      if(bankOf(v.a.bank)){r[0]={label:'Too konto siia',sub:moveFee(v.a)?'tasu '+euro(moveFee(v.a)):'tasuta',go:'move'};r[2]={label:'Kontojääk',go:'balance'}}
      else r[0]={label:'Ava konto',sub:'tasuta',go:'choose'}
    }
    r[4]={label:'Pangad ja tasud',go:'info'};r[5]={label:'Rikkuse edetabel',go:'rich'} // B2227: a window of its own: atm.js
    r[7]={label:'Lõpeta',go:'gone'}
  }else if(s.step==='amount'){
    const most=top(s.kind,v),row=(n,label=euro(n),sub)=>({label,sub,off:n<=0||n>most,go:n})
    quick.forEach((n,i)=>{r[i]=row(n)})
    r[5]=row(most,s.kind==='out'?'Kõik kontolt':'Kogu sularaha',euro(most))
    r[6]={label:'Muu summa',go:'other'};r[7]=back
  }else if(s.step==='other')r[7]={label:'Tagasi',go:s.kind}
  else if(s.step==='move'){r[3]={label:'Jah, too siia',go:'choose'};r[7]=back}
  else if(s.step==='fail')r[7]={label:'Tagasi',go:s.kind==='in'||s.kind==='out'?s.kind:'menu'}
  else if(s.step==='slip'){r[3]={label:'Uus tehing',go:'menu'};r[7]={label:'Lõpeta',go:'gone'}}
  else if(s.step==='balance'||s.step==='info')r[7]=back
  return r
}
const ask=(kind,n,v)=>at('wait',{kind,op:kind==='out'?{withdraw:n}:{deposit:n},bill:{kind,n,fee:feeOf(kind,v,n)}})
function go(s,v,to){
  if(typeof to==='number')return ask(s.kind,to,v)
  if(to==='in'||to==='out')return at('amount',{kind:to})
  if(to==='other')return at('other',{kind:s.kind})
  if(to==='choose')return at('wait',{kind:'move',op:{choose:v.here.id},bill:{kind:v.a.bank?'move':'open',n:0,fee:moveFee(v.a)}})
  return at(to)
}
// key: '0' to '9', 'ok' (green), 'fix' (yellow, takes the last digit back), 'cancel' (red) or a row's number 0 to 7.
// The same state back means the key did nothing.
export function press(s,v,key){
  if(key==='cancel')return at('gone')
  if(s.step==='gone'||s.step==='wait')return s
  if(s.step==='card')return press(at('pin'),v,key) // a fast hand need not wait for the card
  if(s.step==='cash'||s.step==='back')return at('slip',{kind:s.kind,bill:s.bill})
  if(typeof key==='number'){
    const r=rows(s,v)[key]
    return r&&!r.off?go(s,v,r.go):s
  }
  if(s.step==='pin'){
    if(s.pin>=PIN)return press(at('menu'),v,key)
    if(key==='fix')return s.pin?at('pin',{pin:s.pin-1}):s
    return key==='ok'?s:at('pin',{pin:s.pin+1})
  }
  if(s.step==='amount'||s.step==='other'){
    if(key==='ok')return +s.text>0?ask(s.kind,+s.text,v):s
    if(key==='fix')return s.text.length>1?{...s,text:s.text.slice(0,-1)}:at('amount',{kind:s.kind})
    return s.text.length>=LENGTH||!s.text&&key==='0'?s:at('other',{kind:s.kind,text:s.text+key})
  }
  if(key==='ok')return s.step==='move'?press(s,v,3):s.step==='menu'?s:press(s,v,7)
  if(key==='fix')return s.step==='menu'?s:press(s,v,7)
  return +key>=1&&+key<=8?press(s,v,+key-1):s
}
// After the wait: the money comes out, or (nothing to hand over) the card comes back; a refusal says why.
const settle=s=>s.result.ok?at(s.kind==='out'?'cash':'back',{kind:s.kind,bill:{...s.bill,text:s.result.text}}):at('fail',{kind:s.kind,text:s.result.text})
// The server's word {ok, text}: shown once the shortest wait is over as well.
export function answer(s,result){
  if(s.step!=='wait')return s
  const next={...s,op:null,result}
  return s.due?settle(next):next
}
// The time of a step that goes on by itself (stay) is up.
export function tick(s){
  if(s.step==='card')return at('pin')
  if(s.step==='pin')return s.pin>=PIN?at('menu'):s
  if(s.step==='wait')return s.result?settle(s):{...s,op:null,due:true}
  if(s.step==='cash')return at('back',{kind:s.kind,bill:s.bill})
  if(s.step==='back')return at('slip',{kind:s.kind,bill:s.bill})
  return s
}
// The receipt's lines: [what, how much].
export function receipt(bill,v){
  const words={out:'Väljamakse',in:'Sissemakse',move:'Konto toodud',open:'Konto avatud'}
  const list=[[words[bill.kind],bill.n?euro(bill.n):v.here.name]]
  if(bill.fee)list.push(['Tasu',euro(bill.fee)])
  list.push(['Kontol',euro(v.a.balance)],['Sularaha',euro(v.cash)])
  return list
}
// What a pressed key on the keyboard means to the machine, or null.
export function keyOf(code){
  const d=/^(?:Digit|Numpad)(\d)$/.exec(code)
  return d?d[1]:code==='Enter'||code==='NumpadEnter'?'ok':code==='Backspace'||code==='Delete'?'fix':null
}
