// B2232: the car workshop on the page: what the server tells about it ({remont:{…}}, server/msg/business.mjs) and its page in the app "Äri"
// (business.js). The rules are in repair-rules.js, the room in plugins/velg, the yard in repair-street.js; what it shares with the café is firm-page.js.
// "Täna" has a card a car: who brought it, what they said, and what is to be decided about it now. "Osad" is the shelf.
import * as rules from './repair-rules.js'
import {traits,surprises,customers,faults,varv,sounds,tempers,shades,levels,dues,parts} from './repair-lines.js'
import {dayOf,say} from './business-rules.js'
import {comfyOf,onDuty} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {signed} from './business.js'
import {firmPage} from './firm-page.js'
import {supply} from './goods.js' // B2255
import {el,segmented,card,heading,text,note,facts,row,list,actions} from './phone-ui.js'
import {toast} from './hud.js'
import {onSetup,testApi,net,p,G} from './game.js'

const {R,modelOf,priceOf,agrees,agreeWord,partDue,aheadCost,shelfOf,onShelf,freeBay,baysOf,rentOf,free,stepWord,hoursTo,todo,isOpen,lesson,dayProfit,faultKeys,remont,MINE}=rules
const now=()=>net.now(),pick={} // pick: car -> what the owner is about to offer
export const nameOf=k=>k==='varv'?varv.name:faults[k].name
export const carName=c=>modelOf[c.t]?.name||'Auto'
export const firm=firmPage({id:'remont',at:remont,rules,mark:'v',traits,surprises,look:{colour:3,sign:'kruvi'},order:620.94,
  words:{name:'Töökoda',of:'Töökoja',to:'töökotta',on:'töökojas',last:'Töökoda',pays:'Siit makstakse osad, palk ja üür',lost:'Autod ja osad jäävad maha.',
    what:'Kolm tõstukit vanas masinatehases. Klient toob auto ja räägib, mis häält see teeb. Sina kuulad, vaatad, ütled vea ja hinna. Parandad ise või jätad töötajatele.',
    catch:'Kui viga on vale või osa kehv, tuleb klient tagasi ja teist korda ta ei maksa. Üür on '+say(R.rent)+' päevas. Oma rahakotist töökoda ise midagi ei võta.'},
  said:{lift:()=>'Auto on tõstukil',away:m=>m.right?'Uurija Tuvi tänab. Klient läks väga kiiresti ära':'Klient sõitis minema',think:()=>'Viga on kirjas. Nüüd ütle hind',check:()=>'',begin:()=>'',drop:()=>'',hear:()=>'',
    offer:m=>m.no?m.no==='läks mujale'?'Klient läks mujale':'Klient ei ole nõus. Paku teisiti':'Klient on nõus',redo:()=>'Teeme uuesti',refund:()=>'Raha on tagasi antud',hand:m=>m.right?'Auto on valmis':'Pool tööd on tehtud. Jätka',again:()=>'Uus katse',
    keys:m=>m.got?'Klient maksis '+say(m.got):'Võtmed on antud',over:()=>'Keegi jääb õhtul kauemaks',stock:()=>'Osad on tellitud',rule:()=>'Töötajad teavad',more:()=>'Neljas tõstuk on sinu'},
  news:{come:()=>['Uus klient on väravas','Vaata, mis hääl autol on'],claim:()=>['Üks auto tuli tagasi','Sama hääl nagu enne'],guest:m=>[(m.by||'Keegi')+' lasi oma auto korda teha','+€'+m.price]},
  got(m){if(m.did==='fix'){p.wear=0;p.tyres=0;delete p.crush;delete p.glass;delete p.lamps;G.promptAt=0;toast('Auto on jälle terve · −€'+m.price)}},
  blur:b=>({cars:b.cars.map(c=>({...c,left:0})),seen:0,town:0}),
  tabs:[['now','Täna'],['parts','Osad'],['people','Inimesed'],['till','Raha'],['place','Koht']],draw:{now:today,parts:shelf,people,till:b=>firm.money(b),place}})
export const {live,load,send,show,changed,inside,here}=firm
const go=(...q)=>firm.go(...q),key=(e,k)=>{e.dataset.key=k;return e}

// ---- One car: who, what they said, and what is asked now.
export const tellerOf=c=>c.claim?customers[c.who].name+' tuli tagasi':customers[c.who].name
function carCard(b,c){
  const q=customers[c.who],box=card(el('b','ph-big',tellerOf(c)),el('small','',carName(c)+(c.sound?' · '+sounds[c.sound]:'')),text('„'+q.line+'“')),done=(...k)=>{box.append(...k.filter(Boolean));return key(box,'auto-'+c.i)}
  if(c.shady)box.append(note(shades[c.shady].text))
  if(c.step==='gate')return done(!c.shady&&note(tempers[q.temper].hint),note('Ootab veel '+hoursTo(c.until,now())+'.'),actions(go(freeBay(b)<0?'Tõstukid on kinni':'Võta tõstukile',()=>firm.send('lift',{car:c.i})),c.claim?go('Raha tagasi · '+say(c.pay),()=>firm.send('refund',{car:c.i}),''):go('Ei võta',()=>firm.send('away',{car:c.i}),'')),
    c.shady&&go('Ei võta ja teatan politseile',()=>firm.send('away',{car:c.i,how:'politsei'}),''))
  if(c.step==='bay'&&c.by>0)return done(note('Töötaja uurib, mis viga on.'))
  if(c.step==='bay'&&!c.guess)return done(note(inside()?'Mine auto juurde: kuula, vaata ja ütle, mis viga on.':'Mine töökotta ja uuri ise. Kui sa ei jõua, teeb seda töötaja.'),go('Ei võta',()=>firm.send('away',{car:c.i}),''))
  if(c.step==='bay')return done(...free(c)?again(b,c):offer(b,c))
  if(c.step==='done')return done(note('Klient tuleb varsti ise järele. Kohapeal saad enne kuulata, kas hääl on kadunud.'),go('Anna võtmed',()=>firm.send('keys',{car:c.i})))
  return done(facts(['Viga',nameOf(c.guess)],['Seis',stepWord(b,c,now())],!c.claim&&['Hind',say(c.pay)]),b.people.length>0&&(c.over?note('Töötaja jääb õhtul kauemaks.'):go('Las keegi jääb õhtuks · '+say(R.over),()=>firm.send('over',{car:c.i}),'')))
}
const costWord=(b,c,k)=>k==='uus'&&b.shelf[c.guess]?'riiulis olemas':say(partDue(b,c.guess,k))
function offer(b,c){
  const o=pick[c.i]??={level:b.level,part:b.shelf[c.guess]?'uus':b.parts,due:'homme'},pay=priceOf(b,c,c.guess,o.level,o.part,o.due),set=k=>v=>{o[k]=v;firm.to('now')},seg=(k,l,name)=>segmented(Object.entries(l).map(([id,q])=>({id,text:q.name})),o[k],set(k),{label:name}),paint=c.guess==='varv'
  return [text(nameOf(c.guess)+'.'),...paint?[]:[heading('Hind'),seg('level',levels,'Hind'),note(levels[o.level].line+'.'),heading('Osa',costWord(b,c,o.part)),seg('part',parts,'Osa'),note(parts[o.part].line),heading('Valmis'),seg('due',dues,'Valmis'),note(dues[o.due].line+(/[.]$/.test(dues[o.due].line)?'':'.'))],
    facts(['Klient maksab',say(pay)],['On nõus',agreeWord(agrees(b,c,o.level,o.part,o.due))]),actions(go('Paku · '+say(pay),()=>firm.send('offer',{car:c.i,...o,price:pay})),go('Ei võta',()=>firm.send('away',{car:c.i}),''))]
}
const again=(b,c)=>[text(nameOf(c.guess)+'. Selle eest klient enam ei maksa.'),actions(...['uus','vana'].map((k,i)=>go(parts[k].name+' · '+costWord(b,c,k),()=>firm.send('redo',{car:c.i,part:k}),i?'':'go')))]

// ---- The pages.
function today(b){
  const t=todo(b,now()),out=[];if(caller(b,now()))out.push(firm.visitor(b))
  out.push(firm.head(b,t,(isOpen(b,now())?'lahti':'töötajaid ei ole')+' · '+fameWord(b.fame)+' maine'));if(t.k==='debt'||t.k==='rest')return out
  const order={done:0,bay:1,gate:2,work:3,part:4},cars=[...b.cars].sort((x,y)=>order[x.step]-order[y.step]||y.claim-x.claim||x.at-y.at)
  if(cars.length)out.push(heading('Autod','tõstukeid vaba '+(baysOf(b)-b.cars.filter(c=>c.bay>=0).length)+' / '+baysOf(b)),...cars.map(c=>carCard(b,c)))
  for(const k in pick)if(!b.cars.some(c=>c.i===+k))delete pick[k]
  const d=b.tally;if(d.done||d.came)out.push(heading('Täna'),card(facts(['Tuli',d.came],['Valmis sai',d.done],d.back>0&&['Tuli tagasi',d.back],['Tulemus',signed(dayProfit((b.book||[]).filter(l=>l.day===dayOf(now()))))])))
  if(b.was)out.push(heading('Eilne päev'),card(text(lesson(b.was))))
  return out
}
function shelf(b){
  const full=onShelf(b)>=shelfOf(b)
  return [heading('Riiul',onShelf(b)+' / '+shelfOf(b)),note('Ette tellitud osa on odavam ja klient ei pea seda ootama. Kohale jõuab see '+R.ships/36e5+' tunniga.'),
    list(...faultKeys.map(k=>{const has=b.shelf[k]||0,way=b.coming.filter(q=>q[0]===k).reduce((s,q)=>s+q[1],0);return key(row({title:faults[k].part,sub:faults[k].name+(has?' · riiulis '+has:'')+(way?' · teel '+way:''),value:say(aheadCost(b,k)),under:full?'':'telli',cls:has?'on':'',fn:full?undefined:()=>firm.send('stock',{k,n:1})}),'osa-'+k)})),full&&note('Riiul on täis.'),...supply('remont',{osa:'Kasutatud osa paned siis oma laost ja maksad vähem.'})]
}
function people(b){
  const d=dayOf(now()),rule=(k,l,name)=>segmented(l.map(([id,text])=>({id,text})),b[k],v=>{if(v!==b[k])firm.send('rule',{k,to:v})},{label:name}),names=l=>Object.entries(l).map(([k,q])=>[k,q.name])
  return [heading('Kui sind ei ole'),card(text('Töötajad võtavad autosid ise vastu ja pakuvad:'),rule('level',names(levels),'Hind'),rule('parts',names(parts),'Osa'),rule('who',[['ausad','Ainult ausad'],['koik','Ka kahtlased']],'Keda võtta'),note(b.who==='koik'?'Kahtlane klient maksab rohkem. Vahel tuleb tema järel uurija.':'Kahtlased kliendid jäävad värava taha ootama sinu sõna.')),
    ...firm.people(b,{does:q=>{const c=b.cars.find(c=>c.by===q.n);return !onDuty(b,q,now(),d)&&!c?'kodus':c?(c.step==='bay'?'uurib: ':'parandab: ')+carName(c):'ootab tööd'},done:q=>{const n=q.day===d?q.count:0;return ['Autosid täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
      hint:'Kiida neid töökojas: hea sõna ei maksa midagi.',room:'Töökojas on ruumi '+R.people+' inimesele.'})]
}
function place(b){
  return [heading('Neljas tõstuk'),card(text(b.more?'Neljas tõstuk töötab.':'Nurgas seisab katki tõstuk. Kui see korda teha, mahub üks auto rohkem. Siis on ka üür suurem.'),!b.more&&go('Tee korda · '+say(R.more.price),()=>firm.send('more'),''),!b.more&&note('Üür on siis '+say(R.more.rent)+' päevas suurem.')),...firm.kits(b),
    facts(['Üür päevas',say(rentOf(b))],['Töötajad','kell '+R.from+'–'+R.to],['Kliendid','kell '+R.open+'–'+R.shut],['Maine',fameWord(b.fame)]),note('Kes tuleb, sõltub ka sellest, mida linn sinust räägib. Tubli inimese juurde tuleb rohkem rahvast, allilma sõbra juurde rohkem kahtlasi.'),...firm.sign(b)]
}
onSetup(()=>{net.onRemont=firm.receive})
testApi({remont:{get view(){return firm.view},get front(){return firm.front},get shops(){return firm.shops},get of(){return firm.of},live,send,show,load,get waiting(){return firm.waiting},inside,MINE}})
