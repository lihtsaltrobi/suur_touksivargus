// B1800: the job "Hobusevaras" as plain rules (tests/horse-thief-rules.test.mjs): the places in the fields south of Tallinn, how much noise one makes
// by the paddock, the neighbour's tractor, the patrol's question and what each answer leads to, the pay. horse-thief.js plays it. All people
// and the farm are made up.
export const store='hobusevaras',reason='hobuvaras'
export const pay=30,feared=20,fine=10 // for the horse; after riding away from the patrol; the fine of the wrong answer
export const client={name:'Pajuvarre Vello',x:1676,z:17849,a:2.4}
export const yard={x:1684,z:17857,a:1.2}   // where Kuldar lives afterwards
export const neighbour='Kõrre Heino',dogName='Muri',horseName='Kuldar'
// The neighbour's paddock, a herd of herds.js with its gate towards the client's.
export const paddock={id:'heino',i:7,j:59,x:2040,z:17716,r:13,kind:'hobune',n:3,fence:true,gate:8,saddles:0,shut:true}
export const stall={x:2040,z:17716,a:1.4}  // Kuldar in it
export const kennel={x:2021,z:17722,a:2},cabin={x:2062,z:17728,a:-2.2},shed={x:2066,z:17714,a:1.5} // the dog, the neighbour's cabin, his tractor
export const patrol={x:1792,z:17800.5,a:1.24},officer={x:1796,z:17794.5}

export const fresh=()=>({step:'idle',runs:0,own:false})
export const steps=['idle','go','ride']
// What was saved, clean; one who left while riding begins again at the paddock.
export function revive(o){
  const s=fresh();if(!o||typeof o!=='object')return s
  s.runs=Math.max(0,Math.min(9999,Math.floor(+o.runs)||0));s.own=o.own===true||s.runs>0;s.step=o.step==='go'||o.step==='ride'?'go':'idle';return s
}
export const newRun=()=>({noise:0,fed:false,open:false,awake:0,stopped:'',barks:0})
// The steps of the job: what happened -> the step after it. Unknown things change nothing.
const moves={idle:{take:'go'},go:{mount:'ride',quit:'idle'},ride:{caught:'go',lost:'go',quit:'idle',deliver:'idle'}}
export function next(s,what){
  const to=moves[s.step]?.[what];if(!to)return false
  s.step=to;if(what==='deliver'){s.runs++;s.own=true}
  return true
}
// ---- By the paddock: noise 0..1, at 1 the neighbour wakes. d: metres to the dog, v: how fast one goes.
export const hears=38,wake=1
export function noise(run,dt,d,v,day=false){
  const near=Math.max(0,1-d/hears),loud=v>4.5?.42:v>1?.055:0
  run.noise=loud&&near?run.noise+loud*near*(run.fed?.3:1)*(day?1.25:1)*dt:Math.max(0,run.noise-.05*dt)
  if(run.noise>=wake)run.noise=wake
  return run.noise>=wake
}
export const gateWays={slow:{time:3.5,noise:.12},fast:{time:.4,noise:.6}}
export const barkAt=[.3,.55,.8]
export const mood=n=>n<.3?'vaikne':n<.55?'Muri kuulatab':n<.8?'Muri uriseb':'Muri haugub'
// ---- The tractor: seconds after mounting till it comes, its pace, faster when far behind so that it stays in the chase, how close it catches.
export const rouse=7,catches={near:3.6,time:1.6}
export const tractorPace=d=>d>110?11:d>60?8.2:6.3
// B1983: close by it slows to turn towards the horse (turn: radians between its nose and the horse); at full pace its circle is
// wider than what it catches at, and it drove round somebody who stood still for ever.
export const turnPace=(d,turn)=>d>15?1:Math.max(.2,Math.cos(turn))
// ---- The patrol on the road between.
export const halt=14
export const passed=(x,z)=>x<1766&&Math.hypot(x-officer.x,z-officer.z)<90
export const question='„Dokumendid ja hobuse tehnoülevaatus, palun."'
export const answers=[
  {id:'hambad',say:'„Ülevaatus on hammastes, vaadake ise."',reply:'Politseinik vaatab hobusele suhu.\n„Üks hobujõud, heitgaas normis, varuratas puudub. Sõitke. Aga see tuledeta traktor teie taga jääb siia."',tractor:false},
  {id:'hobune',say:'„Mis ülevaatus? See on ju hobune."',reply:'„Just. Ja hobusel ei põle ükski tuli."\nTrahv '+fine+' eurot. Kviitungi sööb hobune ära.',fine,tractor:true},
  {id:'roolis',say:'„Roolis on hobune, mina olen kaassõitja."',reply:'Hobune puhub alkomeetrisse: 0,00.\n„Haruldane. Tema tohib sõita, teie istuge vaikselt." Siis aevastab ta protokolli märjaks ja asi on lõpetatud.',tractor:false,breath:.25}
]
export const answer=id=>answers.find(a=>a.id===id)
export const payFor=run=>run.stopped==='läbi'?feared:pay
// ---- What is said.
export const words={
  way:'„Heino koppel on üle põllu, teisel pool teed. Kuldar on see kuldne."',
  feared:'„Politsei helistas. Kümme eurot läks närvirohule."',woke:'Heino: „Kes seal on?"',mine:'„See on naabri traktor!"',halt:'Hobune! Peatuge!',
  offer:'„Naaber Heinol on koplis hobune. Kuldne, sadul seljas. Too ta öösel siia, maksan '+pay+' eurot. Ära küsi, miks."\n\nVello annab kaasa vorsti. „See on koerale. Sina oled juba söönud."',
  why:'„Ma ju ütlesin, et ära küsi."',
  day:'„Päeval? Olgu. Heino magab lõunaund, aga kergelt."',
  again:'„Mängisime eile jälle kaarte," ütleb Vello ja vaatab kingi. „Kuldar on Heino juures. Sa ju tead teed."',
  caught:'„Ahah! Hobune läheb tagasi koplisse ja sina lähed koju."\nHeino ei ole väga kuri. Ta on väga unine.',
  end:['„Kuldar, vana sõber!" Hobune paneb pea Vellole õlale.\n„Tunnete teda?"\n„Muidugi. Ta on minu hobune."','„Miks ma ta siis varastasin?"\n„Kaotasin ta Heinole kaardilauas. Heinol oli kolm ässa. Minul oli kaks ja hobune."',
    'Heino jõuab kohale, sussid jalas. „Vello! Kolmas kord sel kuul!"\n„Istu, Heino. Mängime uuesti."\n\nKuldar jääb Vello juurde. „Sina sõida temaga, millal tahad. Muidu panen ta jälle mängu."'],
  shouts:['Mu hobune!','Seis! Tal on hommikul töö!','Too sadul tagasi!','See on ainult teise käiguga!']
}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
// The player's own answers stay silent, in the last scene too.
const by=(who,voice,...texts)=>texts.map(text=>({who,voice,text})),V=(...t)=>by('Vello','m2',...t),H=(...t)=>by('Heino','m',...t),W=words
export const voiced=[...V(W.offer,W.why,W.day,W.again,W.way,W.feared,'„Kuldar, vana sõber!"','„Muidugi. Ta on minu hobune."','„Kaotasin ta Heinole kaardilauas. Heinol oli kolm ässa. Minul oli kaks ja hobune."',
    '„Istu, Heino. Mängime uuesti."','„Sina sõida temaga, millal tahad. Muidu panen ta jälle mängu."'),
  ...H(W.caught,W.woke,W.mine,'„Vello! Kolmas kord sel kuul!"',...W.shouts),...by('Patrullpolitseinik','m2',question,W.halt,...answers.map(a=>a.reply))]
