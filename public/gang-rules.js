// B1494: the endless gang war of Southeast Estonia. Three made-up lads from Põlva and three from Võru meet on a
// road near you, shout about nothing (whose kama is better, who tilted the Taevaskoja rock) and go at it with
// their fists. You may walk on, back a side or try to make peace; driving past in a Kombi-Kalle (the game's
// estate, parody-names.js) starts a fresh row about the car. Pure rules for gangs.js and the tests.
import {cars} from './parody-names.js'

// Põlva and Võru counties and round them: south of about 58.25° N and east of 26.4° E (projection.js).
export const inSoutheast=(x,z)=>x>99000&&z>130000&&z<215000
export const every=90,last=45,size=3,reach=4 // seconds between clashes, how long one lasts, lads a side, E reach
export const sides={
  polva:{name:'Põlvakad',jacket:0x3f7a4a,shout:'Põlva!'},
  voru:{name:'Võrukad',jacket:0x31375a,shout:'Võro!'},
}
// What they fight about this time.
export const reasons=[
  'Kelle kama on parem?!','Kes pani Taevaskoja kivi viltu?!','Võru keeles on „kõkk“, mitte kook!',
  'Põlva piim on valgem!','Teie bussijaam on väiksem kui meie kuur!','Kes sõi ära jaanipäeva viimase šašlõki?!',
  'Suur Munamägi on meie mägi!','Teie küla koerad hauguvad valesti!',
]
export const reasonOf=seed=>reasons[Math.abs(seed|0)%reasons.length]
export const estate=cars.Estate
// A new row when you drive past in the estate.
export const carRow=['„'+estate+'? See on ju meie auto!“','„Ei ole, meie oma! Võrus sõidavad kõik '+estate+'ga!“']
export const answers=[['Aita põlvakaid','polva'],['Aita võrukaid','voru'],['Proovi neid lepitada','peace'],['Mine mööda','walk']]
// The outcome of your answer: money got, health lost, the line, who won. roll is 0..1.
export function outcome(id,roll=0){
  if(id==='walk')return {money:0,health:0,text:'Sa lähed mööda. Selja taga käib kaklus edasi ja keegi karjub „'+sides.polva.shout+'“.',winner:''}
  if(id==='peace'){
    if(roll<.5)return {money:5,health:0,text:'„No olgu siis…“ Mõlemad pooled lasevad käed alla, surume kätt ja üks pakub sulle €5 kama raha eest.',winner:'peace'}
    return {money:0,health:20,text:'„Mis sina siia trügid?!“ Mõlemad pooled on korraga sinu peale vihased.',winner:''}
  }
  const side=sides[id],other=sides[id==='polva'?'voru':'polva']
  if(!side)return {money:0,health:0,text:'',winner:''}
  return {money:15,health:10,text:side.name+' võitsid! Nad annavad tänuks €15. '+other.name+' jõudsid enne põgenemist ühe korra sulle virutada.',winner:id}
}
