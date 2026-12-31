// B2317: the bank's deals. One finances a small firm: goes there, agrees the terms with the owner, solves one hitch and hears how it
// went. Pure: the server (server/deals.mjs) keeps each deal, draws and pays by these rules; the page (deals.js) shows the same sums.
//
// A deal goes: take (from the phone's Pank) → terms (at the owner; the money leaves the account) → the steps of the hitch → end (at the
// owner again). In the hitch two things can be done well. Each lowers the chance that the deal ends badly, and the page says the
// chance all the time. The luck is drawn when the money goes in and kept by the server, so nothing done later draws again.
//
// The pay goes by the time (minutes, worked out by dev/tale-times.mjs; tests/deals.test.mjs holds them together), as in tale-rules.js.
import {isCar} from './crew-move-rules.js'

export const R={least:200,caps:[200,500,1000,2000,5000],more:[1,1.2,1.4,1.6,1.8],minute:5,days:3,fee:.05,leastFee:10,reach:3.6,carReach:18,slack:2.5,step:5}
export const DAY=864e5
// win, lose: parts of the firm's sum; bad: the chance in a hundred of a bad end with 0, 1 and 2 things done well.
export const terms={
  careful:{name:'Ettevaatlik',line:'väike osa kasumist, väike risk',win:.9,lose:.4,bad:[40,22,8]},
  bold:{name:'Julge',line:'suur osa kasumist, suur risk',win:1.8,lose:1.6,bad:[55,34,15]}
}
// ---- The people: where they stand, which way they look, how they are dressed, whose voice (tools/voice-lines.mjs).
const at=(x,z,a)=>({x,z,a})
export const people={
  rein:{name:'Rein',with:'Reinuga',by:'Reini',...at(-566,-23,.6),voice:'m2',look:2,kit:{model:0,hair:1,hairColor:6,skin:0,gear:6,fit:[4,8,1,10,2,10],bag:3},stand:'bench'},
  onne:{name:'Õnne',...at(-2404,1800,2.4),voice:'w2',look:3,kit:{model:1,hair:2,hairColor:6,skin:0,gear:1,fit:[7,6,1,5,4,10],bag:3},stand:'junk'},
  maie:{name:'Maie',with:'Maiega',by:'Maie',...at(236,-313,2.6),voice:'w',look:1,kit:{model:1,hair:1,hairColor:4,skin:0,gear:6,fit:[6,8,1,10,2,10],bag:3},stand:'crates'},
  helju:{name:'Helju',...at(60,-470,2.2),voice:'w2',look:0,kit:{model:1,hair:2,hairColor:6,skin:0,gear:0,fit:[3,2,1,3,1,2],bag:3}},
  priit:{name:'Priit',...at(181,-486,-1.6),voice:'m',look:1,kit:{model:0,hair:0,hairColor:2,skin:0,gear:1,fit:[5,3,1,3,1,2],bag:3}},
  tiiu:{name:'Tiiu',...at(-50.7,-406.6,.6),voice:'w',look:3,kit:{model:1,hair:1,hairColor:1,skin:0,gear:0,fit:[2,6,1,5,4,10],bag:3}},
  kaur:{name:'Kaur',...at(-144.4,-302.4,.4),voice:'m2',look:2,kit:{model:0,hair:1,hairColor:0,skin:1,gear:0,fit:[1,4,1,2,2,3],bag:1}},
  lembit:{name:'Lembit',with:'Lembitiga',by:'Lembiti',...at(-318,-104,2.4),voice:'m',look:0,kit:{model:0,hair:0,hairColor:6,skin:0,gear:0,fit:[5,3,1,3,1,2],bag:3},stand:'cart'},
  elle:{name:'Elle',...at(-304,-90,2.2),voice:'w',look:1,kit:{model:1,hair:2,hairColor:3,skin:0,gear:6,fit:[6,2,1,5,4,10],bag:3}},
  valdek:{name:'Valdek',...at(146,-589,-.6),voice:'m2',look:3,kit:{model:0,hair:0,hairColor:5,skin:0,gear:1,fit:[4,6,1,5,2,10],bag:3},stand:'boxes'}
}
// ---- The firms. needs: what the money is for, another one each day.
export const firms={
  tookoda:{name:'Töökoda Vänt ja Võti',owner:'rein',place:'Telliskivi taga',minutes:16.8,least:100,
    line:'Vaja on varuosa teisest linna otsast. Selle peab ära tooma autoga.',risk:'Vale või kallis osa jätab tellimuse tegemata.',
    needs:['Vana treipink vajab uut rihmaratast.','Tõstuk vajab uut rihmaratast.','Suur puurmasin vajab uut rihmaratast.']},
  talupood:{name:'Talupood Kapsauss',owner:'maie',place:'Vana-Kalamaja tänav',minutes:9.6,least:35,
    line:'Kaup on koos, aga ostja kadus ära. Otsi Kalamajast uus.',risk:'Vale ostja jätab kauba kätte või arve maksmata.',
    needs:['Suur partii ootab ostjat.','Kelder on kaupa täis ja uus saak tuleb peale.','Kaup on pakitud, ainult ostjat ei ole.']},
  kohvik:{name:'Kohvik Viies Tass',owner:'lembit',place:'Telliskivi hoov',minutes:14.5,least:100,
    line:'Hulgilao arve ei klapi. Leia viga ja räägi laoga.',risk:'Kui viga jääb leidmata, läheb kasum arve alla.',
    needs:['Kohvik ostab uue kohvimasina.','Kohvik tahab hoovi viis lauda.','Kohvik ostab pagarile uue ahju.']}
}
export const ids=Object.keys(firms)
export const firmOf=id=>typeof id==='string'&&Object.hasOwn(firms,id)?firms[id]:null
export const termsOf=id=>typeof id==='string'&&Object.hasOwn(terms,id)?terms[id]:null
const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=now=>format.format(now)
// A row of numbers from a seed.
export function dice(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
// The day's offers, the same for everybody.
export const offers=day=>ids.map(id=>({id,need:firms[id].needs[hash(day+id)%firms[id].needs.length]}))
// ---- The sums: what a good end brings and a bad one takes, with a capital. More capital raises both slowly, and no more after the last step.
const five=n=>Math.round(n/R.step)*R.step
export function sums(id,how,cap){
  const f=firmOf(id),t=termsOf(how),i=R.caps.indexOf(cap);if(!f||!t||i<0)return null
  const s=f.minutes*R.minute*R.more[i]
  return {win:five(s*t.win),lose:Math.min(cap,five(s*t.lose))}
}
export const badOf=s=>terms[s.how].bad[s.well]
export const feeOf=cap=>Math.max(R.leastFee,Math.ceil(cap*R.fee))
export const euro=n=>'€'+n.toLocaleString('et-EE')
// ---- The hitches. make(d): what is to be found out, from the deal's own numbers; never sent to the page before it is needed.
const pick=(d,l)=>l[Math.floor(d()*l.length)]
const mix=(d,l)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(d()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// The workshop: three wheels, one of them right; and how the seller likes to be talked to.
export const moods={
  rush:{line:'„Kiiresti, kiiresti! Mul on pood lahti, supp tulel ja koer värava taga."',right:'cash'},
  alone:{line:'„Oh, inimene! Viimati käis siin postiljon. Ka tema eksis ära."',right:'chat'},
  proud:{line:'„Ettevaatust, see ei ole vanaraud. See on kogu. Mina ise korjasin."',right:'praise'}}
export const ways={cash:'Maksan kohe ja viin kohe minema',chat:'Küsin, kuidas tal päriselt läheb',praise:'Kiidan tema kogu'}
const deals={cash:'„Kohe raha ja kohe minek? Sinusuguseid peaks olema rohkem."',chat:'„Sa päriselt küsisid. Võta ratas odavamalt ja tule jälle külla."',praise:'„Lõpuks keegi, kes saab aru! Sulle teen hea hinna."'}
// The farm shop: the goods, what is true of them, who needs what, and how each pays.
export const goods={
  kurgid:{name:'80 purki hapukurke',facts:n=>[n+' nädalat tammevaadis',n+' nädalat savipotis',n+' nädalat plekkämbris'],
    needs:{helju:'„Majarahvas tuleb laupäeval kokku. Kartulisalatis on praegu ainult kartul."',priit:'„Mu burger on kurb. Midagi peaks hamba all krõmpsuma."',tiiu:'„Koor tahab pärast proovi midagi soolast. Muidu nad laulavad uuesti."',kaur:'„Matkale läheb kolmkümmend last. Soolast on vaja, ja purgis, et ei muljuks."'}},
  mesi:{name:'60 purki mett',facts:n=>[n+' taru pärnade all',n+' taru kanarbikus',n+' taru rapsipõllu ääres'],
    needs:{helju:'„Pool maja köhib. Teed on küll, aga tee on mõru."',priit:'„Pannkoogid on valmis, aga nad on kuivad nagu minu naljad."',tiiu:'„Sopranitel on hääl ära. Kurk vajab midagi pehmet ja magusat."',kaur:'„Hommikupuder jääb lastel järele. Suhkrut vanemad ei luba."'}},
  sibul:{name:'200 kilo sibulat',facts:n=>[n+' päeva päikese käes kuivatatud',n+' päeva pööningul kuivatatud',n+' päeva ahju peal kuivatatud'],
    needs:{helju:'„Keedan supi tervele majale. Praegu maitseb see nagu soe vesi."',priit:'„Praen terve päeva, aga lõhna ei ole. Ilma lõhnata ei tule keegi."',tiiu:'„Koor peab laulupeol nutma. Ise nad ei oska."',kaur:'„Lõkkel tuleb guljašš. Kõik on olemas, ainult põhi on puudu."'}},
  jahu:{name:'150 kilo rukkijahu',facts:n=>[n+' korda kiviveskis jahvatatud',n+' korda vesiveskis jahvatatud',n+' korda tuuleveskis jahvatatud'],
    needs:{helju:'„Majas on ahi, juuretis ja kolm vanaema. Ainult üks asi on otsas."',priit:'„Tahan ise leiba teha. Poeleib murdub enne kui klient."',tiiu:'„Koor läheb külla ja viib leivapätsi. Praegu on meil ainult pärm."',kaur:'„Lapsed tahavad pulga otsas leiba küpsetada. Pulgad on olemas."'}}}
export const pays={
  helju:['„Raha on mul kohe kaasas, müntides."','„Raha korjame siis, kui kõik jälle räägivad omavahel."'],
  priit:['„Maksan kätte, kui kaup on siin."','„Maksan kunagi. Kunagi on kindel aeg."'],
  tiiu:['„Koori kassa on täis, laevapiletid jäid ostmata."','„Raha tuleb siis, kui meid telesse kutsutakse."'],
  kaur:['„Arve palun kohe, mulle meeldib arveid maksta."','„Kirjuta võlgu. Minu nimega on see tavaline."']}
export const buyers=['helju','priit','tiiu','kaur']
// The café: five lines of a bill, one of them wrong, and what the baker has counted.
export const wares=[['Kohviuba','kotti',[14,16,18]],['Piim','kasti',[9,11,12]],['Jahu','kotti',[8,13,15]],['Munad','resti',[6,7,9]],['Või','kasti',[17,19,21]],['Suhkur','kotti',[11,12,14]],['Tassid','kasti',[15,18,22]]]
function make(id,seed){
  const d=dice(seed)
  if(id==='tookoda'){
    const old=pick(d,[12,14,16,18]),more=pick(d,[3,4,5,6]),teeth=old+more,hole=pick(d,[20,25,30])
    return {old,more,teeth,hole,mood:pick(d,Object.keys(moods)),parts:mix(d,[{teeth,hole,ok:1},pick(d,[{teeth:teeth+1,hole},{teeth,hole:hole+5}]),{teeth,hole,cracked:1}])}
  }
  if(id==='talupood'){
    const good=pick(d,Object.keys(goods)),n=pick(d,[3,4,5,6,7,8]),who=mix(d,buyers),rest=mix(d,Object.keys(goods).filter(g=>g!==good))
    const wants={[who[0]]:[good,1],[who[1]]:[good,0],[who[2]]:[rest[0],1],[who[3]]:[rest[1],d()<.5?1:0]}
    return {good,n,wants,fact:Math.floor(d()*3),facts:mix(d,[0,1,2])}
  }
  const lines=mix(d,wares).slice(0,5).map(([name,unit,prices])=>{const n=3+Math.floor(d()*7),price=pick(d,prices);return {name,unit,n,price,came:n,sum:n*price}}),bad=Math.floor(d()*5),l=lines[bad]
  if(d()<.5)l.sum+=pick(d,[10,20,30]);else{const more=1+Math.floor(d()*3);l.came=l.n;l.n+=more;l.sum=l.n*l.price}
  const over=l.sum-l.came*l.price
  return {lines,bad,over,asks:mix(d,[over,over+l.price,over+10,Math.abs(over-l.price)||over+5]).filter((v,i,a)=>a.indexOf(v)===i)}
}
const wheel=h=>'auk '+h.hole+' mm. Vanal rattal oli '+h.old+' hammast, uuel peab olema '+h.more+' rohkem. Kõik hambad terved.'
export const hitch=s=>make(s.firm,s.seed)
// ---- A deal: {id, n (goes up with every change), firm, day, need, step, how, cap, seed, luck, well, miss, at, until}.
export const begin=(id,firm,day)=>({id,n:1,firm,day,need:offers(day).find(o=>o.id===firm).need,step:'terms',how:'',cap:0,seed:0,luck:0,well:0,miss:0,at:0,until:0,picked:''})
const first={tookoda:'part',talupood:'seek',kohvik:'count'}
export function agree(s,how,cap,seed,luck,now){Object.assign(s,{how,cap,seed:seed>>>0,luck,at:now,until:now+R.days*DAY,step:first[s.firm]});s.n++}
// Whom one can go to in a step. Who comes by car: `car`.
export function whom(s){
  const o=firms[s.firm].owner
  return {terms:[o],end:[o],part:['onne'],haggle:['onne'],load:['onne'],bring:['rein'],seek:buyers,why:[s.picked],count:['elle'],claim:['valdek']}[s.step]||[]
}
export const byCar=s=>s.step==='load'||s.step==='bring'
export const fits=ride=>isCar(ride)
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Whether the player q is there: on foot, or in a car where that is asked. slack: the server's copy lags a little.
export const there=(s,who,q,slack=0)=>{const o=people[who];return !!o&&whom(s).includes(who)&&q.room==='city'&&!q.dead&&(byCar(s)?fits(q.ride)&&gap(o,q)<R.carReach+slack:!q.ride&&!q.seat&&gap(o,q)<R.reach+slack)}
const line=l=>l.name+' · '+l.n+' × €'+l.price+' = €'+l.sum
// What somebody says now and what one can answer: {text, answers: [[key, words]]}. Quotes „…“ are said aloud, the rest is told.
export function talk(s,who){
  const h=s.seed?hitch(s):null
  if(!whom(s).includes(who))return null
  if(s.step==='part')return {text:moods[h.mood].line+'\n\nLaual on kolm rihmaratast. Rein ütles: '+wheel(h),
    answers:h.parts.map((o,i)=>['p'+i,o.teeth+' hammast, auk '+o.hole+' mm'+(o.cracked?', üks hammas liigub':'')])}
  if(s.step==='haggle')return {text:'„Selle eest tahan täishinda. Või räägi mind pehmeks."\n\n'+({rush:'Õnne vaatab kella.',alone:'Õnne tõmbab sulle tooli.',proud:'Õnne pühib ratta varrukaga puhtaks.'})[h.mood],answers:Object.entries(ways)}
  if(s.step==='seek'){const [good]=h.wants[who],paysWell=h.wants[who][1];return {text:goods[good].needs[who]+' '+pays[who][paysWell?0:1],answers:[['sell','Pakun: '+goods[h.good].name],['','Küsin enne teistelt']]}}
  if(s.step==='why'){const f=goods[h.good].facts(h.n);return {text:people[who].name+' tahab teada, kuidas see kaup tehtud on. Maie rääkis sulle.',answers:h.facts.map(i=>['f'+i,f[i]])}}
  if(s.step==='count')return {text:(s.miss?'„Ei, see rida on õige. Vaata veel."':'„Mina loen kaste, mitte raha. Kastid on mul loetud."')+'\n\nElle luges: '+h.lines.map(l=>l.name.toLowerCase()+' '+l.came+' '+l.unit).join(', ')+'.\nMilline arve rida on vale?',answers:h.lines.map((l,i)=>['l'+i,line(l)])}
  if(s.step==='claim'){const l=h.lines[h.bad];return {text:'„Meie arved on alati õiged. Kui palju siis valesti on?"\n\n'+line(l)+'\nKohale tuli '+l.came+' '+l.unit+'.',answers:h.asks.map((n,i)=>['a'+i,'Tagasi tuleb €'+n])}}
  if(s.step==='end')return {text:ending[s.firm].back,answers:[['done','Vaatame, kuidas läks']]}
  return null
}
// The owner's words before the terms, and after them: what one has to know.
export const ending={
  tookoda:{hello:'„Kui miski siin töötab, siis on see kahtlane. Rihmaratas on igatahes läbi."',back:'„Näita ratast. Ma ei looda midagi, siis ei saa pettuda."',good:'„Käib ringi! Ma ei usu seda ise ka."',bad:'„Käis kolm tiiru ja jäi seisma. Nagu mina hommikuti."'},
  talupood:{hello:'„Ostja lubas tulla eile. Ja üleeile. Mees on kadunud, kaup on alles."',back:'„No räägi! Kapsad kuulavad ka."',good:'„Kõik läks! Riiul on nii tühi, et ma ehmusin."',bad:'„Pool tuli tagasi. Kaup on viisakas, aga ostja ei olnud."'},
  kohvik:{hello:'„Kohv on mul hea. Arvutamisega on nii, et kohv on mul hea."',back:'„Kas numbrid klapivad? Ütle aeglaselt, ma istun."',good:'„Plussis! Ma vaatasin kolm korda, pluss jäi plussiks."',bad:'„Arve sai korda, aga kasum jäi arve alla. Kohv on ikka hea."'}}
export const small={
  tookoda:'„Raha? Seda ma tean ainult kuulu järgi. Küsi pangast."',talupood:'„Kõik on värske, ainult mina olen väsinud. Raha asjus küsi pangast."',kohvik:'„Võta kohvi. Rahajutt käib panga kaudu, sest mina loen valesti."'}
// What to remember on the way, shown in the phone.
export function remember(s){
  if(!s.seed)return ''
  const h=hitch(s)
  return s.firm==='tookoda'?'Rihmaratas: '+wheel(h):s.firm==='talupood'?'Kaup: '+goods[h.good].name+', '+goods[h.good].facts(h.n)[h.fact]+'.':'Võrdle arvet sellega, mida pagar Elle luges.'
}
// One answer. {say, good?} with what is said back, or null when that cannot be answered now. Raises n.
export function answer(s,who,a){
  if(!whom(s).includes(who)||!s.seed)return null
  const h=hitch(s),to=(step,say,good)=>{s.step=step;if(good)s.well++;s.miss=0;s.n++;return {say,good:!!good}}
  const no=/^[a-z]\d$/.test(a)?+a[1]:-1
  if(s.step==='part'){const o=h.parts[no];return a[0]!=='p'||!o?null:to('haggle',o.ok?'Ratas on just selline, nagu Rein tahtis.':'Ratas on peaaegu selline, nagu Rein tahtis.',o.ok)}
  if(s.step==='haggle')return Object.hasOwn(ways,a)?a===moods[h.mood].right?to('load',deals[a],true):to('load','„Ilus jutt. Hind jääb samaks."',false):null
  if(s.step==='load')return a==='car'?to('bring','Ratas on autos.'):null
  if(s.step==='bring')return a==='car'?to('end','Ratas on töökojas.'):null
  if(s.step==='seek'){
    if(a!=='sell')return null
    const [good,well]=h.wants[who]
    if(good!==h.good){s.miss=1;s.n++;return {say:'Tore pakkumine, aga '+people[who].name+' vajab hoopis muud.',good:false}}
    const clean=!s.miss;s.picked=who;return to('why','Just seda '+people[who].name+' otsiski.',clean&&well)
  }
  if(s.step==='why')return a[0]!=='f'||!(no>=0&&no<3)?null:no===h.fact?to('end','Selge jutt. Kaup läheb teele.',true):to('end',people[s.picked].name+' vaatab silti ja ohkab. Seal on teine jutt.',false)
  if(s.step==='count'){
    if(a[0]!=='l'||!h.lines[no])return null
    if(no===h.bad)return to('claim','„Näe, siin ta ongi! Mine räägi Valdekiga laos."',!s.miss)
    if(s.miss)return to('claim','„See on hoopis '+h.lines[h.bad].name.toLowerCase()+'. Mine räägi Valdekiga laos."',false)
    s.miss=1;s.n++;return {say:'„Ei, see rida on õige. Vaata veel."',good:false}
  }
  if(s.step==='claim')return a[0]!=='a'||h.asks[no]===undefined?null:h.asks[no]===h.over?to('end','„Hm. Õige jah. Arvuti viga. Arvuti on mul küll paberist."',true):to('end','„See summa ei klapi. Annan poole ja oleme sõbrad."',false)
  return null
}
// The end: whether it went well.
export const wentWell=s=>s.luck*100>=badOf(s)
// The line on the screen: short enough for a phone's.
export function goal(s){
  const o=people[firms[s.firm].owner]
  return {terms:'Räägi '+o.with+' ja lepi tingimused kokku',part:'Vali Õnne juures Reinu tööriistale õige ratas',haggle:'Kauple Õnnega ratta hinna üle',load:'Too auto Õnne juurde, ratas on raske',bring:'Vii ratas Reinule töökotta',seek:'Leia Maie kaubale ostja, küsi poodidest',why:'Räägi ostjale, miks kaup on hea',
    count:'Võrdle arvet Ellega, kes kaste loeb',claim:'Räägi Valdekiga valest arvest',end:'Mine tagasi '+o.by+' juurde ja lõpeta tehing'}[s.step]
}
export const deciding={tookoda:3,talupood:6,kohvik:5} // how many times one reads and thinks on the way, half a minute each (dev/tale-times.mjs)
// B2308: who says what in which voice.
const by=(who,...l)=>l.flatMap(t=>t.match(/„[^"“”]+["“”]/g)||[]).map(text=>({who:people[who].name,voice:people[who].voice,text}))
export const voiced=[...ids.flatMap(id=>by(firms[id].owner,...Object.values(ending[id]),small[id])),
  ...by('onne',...Object.values(moods).map(m=>m.line),...Object.values(deals),'„Selle eest tahan täishinda. Või räägi mind pehmeks."','„Ilus jutt. Hind jääb samaks."','„Ratas kaalub nagu kaks põrsast. Too auto siia."'),
  ...buyers.flatMap(b=>by(b,...Object.values(goods).map(g=>g.needs[b]),...pays[b])),
  ...by('elle','„Ei, see rida on õige. Vaata veel."','„Mina loen kaste, mitte raha. Kastid on mul loetud."','„Näe, siin ta ongi! Mine räägi Valdekiga laos."'),
  ...by('valdek','„Meie arved on alati õiged. Kui palju siis valesti on?"','„Hm. Õige jah. Arvuti viga. Arvuti on mul küll paberist."','„See summa ei klapi. Annan poole ja oleme sõbrad."')]
