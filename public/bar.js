// B2213: the bar on the page: what the server tells about it ({baar:{…}}, server/msg/business.mjs) and its page in the app "Äri" (business.js).
// The rules are in bar-rules.js, the room in plugins/nurk, the front in the street in bar-street.js; what it shares with the café is firm-page.js.
// The page "Õhtu" is where the evening is made: its kind, who performs, what is poured, how loud, how full, who is let in, and what that would bring.
import * as rules from './bar-rules.js'
import {traits,surprises,louds,fulls,doors} from './bar-lines.js'
import {dayOf,say} from './business-rules.js'
import {comfyOf,onDuty,hourOf} from './business-staff.js'
import {fameWord,waiting as caller} from './business-parts.js'
import {signed} from './business.js'
import {firmPage} from './firm-page.js'
import {el,segmented,card,heading,text,note,facts,row,list} from './phone-ui.js'
import {toast} from './hud.js'
import {onSetup,testApi,net} from './game.js'

const {R,drinks,nights,artists,moods,moodOf,offers,feeOf,eveOf,evening,inside:insideAt,gladness,gladWord,crossWord,noiseOf,placesOf,limitOf,rentOf,priceOf,goodKeys,nightKeys,dayNumber,todo,dayProfit,lesson,isOpen,mayPlan,plays,baar}=rules
const now=()=>net.now(),day=()=>dayNumber(dayOf(now()))
let which=0 // the evening looked at: 0 today's, 1 tomorrow's
export const firm=firmPage({id:'baar',at:baar,rules,mark:'n',traits,surprises,look:{colour:5,sign:'kass'},order:620.92,
  words:{name:'Baar',of:'Baari',to:'baari',on:'baaris',last:'Baar',pays:'Siit makstakse esinejad, palk ja üür',lost:'Kõrvalruumi eest ei maksta midagi.',
    what:'Sinu nimi sildil, lett, kraanid ja lava. Sina otsustad, milline õhtu tuleb: kes esineb, mida valatakse, kui täis ja kui vali.',
    catch:'Ülemisel korrusel magatakse. Hea õhtu teeb nime, halb sööb seda. Üür on '+say(R.rent)+' päevas. Oma rahakotist baar ise midagi ei võta.'},
  said:{eve:()=>'Õhtu on paigas',tap:()=>'Kraan on vahetatud',loud:()=>'Heli: '+louds[firm.view.loud].name.toLowerCase(),full:()=>'Uksel teatakse',door:()=>'Uksel teatakse',more:()=>'Kõrvalruum on avatud'},
  news:{guest:m=>[(m.by||'Keegi')+' jõi sinu juures',drinks[m.g]?.name+' · +€'+m.price],fine:()=>['MUPO tegi trahvi','Naabrid ei saanud magada'],noact:()=>['Esineja läks koju','Kassas ei olnud raha']},
  // The owner's words from the stage reach everybody in the room (plugins/nurk/life.js).
  got:m=>{if(m.did==='intro')toast(m.right?'Saal plaksutab':'Saal vaatab üksteisele otsa: täna on ju midagi muud')},
  blur:b=>({in:Math.round(b.in),cross:Math.round(b.cross*10),mood:Math.round(b.mood*10),tonight:Math.round(b.tonight.came)}),
  tabs:[['now','Täna'],['night','Õhtu'],['people','Inimesed'],['till','Raha'],['place','Koht']],draw:{now:today,night,people,till:b=>firm.money(b),place}})
export const {live,load,send,show,changed,inside,here}=firm
const go=(...q)=>firm.go(...q)

const fitWord=q=>q>=.8?'sobib väga':q>=.55?'sobib':q>=.35?'nii ja naa':'ei sobi'
const named=e=>nights[e.night].name+(e.act?' · '+artists[e.act].name:'')
// What an evening would bring if it went as it is set now, with nothing going wrong.
export function outlook(b,n,eve=eveOf(b,n)){
  const q={...b,eve:{...b.eve,[n]:eve}},come=evening(q,n),most=limitOf(q),in_=insideAt(q,n,20)
  return {come,full:in_>=most*.97,mood:gladness(q,eve,{d:in_/placesOf(q)}),fee:eve.act?feeOf(eve.act):0}
}
const forecast=o=>'umbes '+o.come+' külalist · tuju '+gladWord(o.mood)
function today(b){
  const t=todo(b,now()),out=[],n=day(),q=b.tonight,on=plays(b,now()),h=hourOf(now())
  if(caller(b,now()))out.push(firm.visitor(b))
  const open=isOpen(b,now()),head=firm.head(b,t,(open?'lahti':'kinni')+' · '+fameWord(b.fame)+' maine');out.push(head)
  if(t.k==='debt'||t.k==='rest')return out
  if(t.k==='plan')head.append(go('Vali õhtu',()=>{which=0;firm.to('night')}))
  if(t.k==='loud')head.append(go('Keera vaiksemaks',()=>firm.send('loud',{to:b.loud-1})))
  if(q.came)out.push(heading('Täna õhtul'),card(facts(['Külalisi sees',Math.round(b.in)+' / '+limitOf(b)],['Käis kokku',Math.round(q.came)],Math.round(q.turned)>0&&['Jäi ukse taha',Math.round(q.turned)],Math.round(q.lost)>0&&['Jäi valamata',Math.round(q.lost)+' jooki'],['Laval',on?artists[on].name:'plaadimuusika'],h>=R.hush&&['Naabrid',crossWord(b,now())],
    ['Tulemus',signed(dayProfit((b.book||[]).filter(l=>l.day===dayOf(now()))))])))
  if(open&&h<R.hush&&b.opened!==b.day)out.push(note('Mine lavale ja ava õhtu ise. Õiged sõnad teevad tuju paremaks.'))
  if(b.was)out.push(heading('Mida eelmine õhtu õpetas'),card(text(lesson(b.was))))
  const e=eveOf(b,n+1),set=!!b.eve[n+1];out.push(heading('Homme'),card(text(moods[moodOf(n+1)].name+'. '+(set?named(e)+'.':'Õhtu on veel valimata.')),go(set?'Vaata õhtut':'Vali õhtu',()=>{which=1;firm.to('night')},'')))
  return out
}
// The evening: a card a question, and at the top what the answers together would bring.
function night(b){
  const n=day()+which,may=mayPlan(b,n,now()),e=eveOf(b,n),town=moods[moodOf(n)],o=outlook(b,n),tired=b.tired[e.night]>=1,book=(night,act)=>firm.send('eve',{n,night,act})
  const out=[segmented([{id:0,text:'Täna'},{id:1,text:'Homme'}],which,i=>{which=i;firm.to('night')},{label:'Milline õhtu'}),
    card(el('b','ph-big',town.name),text(town.text),facts(['Tuleks',forecast(o)],o.full&&['Saal','täis, osa jääb ukse taha'],o.fee>0&&['Esineja tasu',say(o.fee)])),
    heading('Mis õhtu tuleb?')]
  if(!may)out.push(card(el('b','ph-big',named(e)),text('Õhtu juba käib. Joogid, heli ja ukse saad ikka muuta.')))
  else{
    out.push(card(segmented(nightKeys.map(k=>({id:k,text:nights[k].short})),e.night,k=>{if(k!==e.night||!b.eve[n])book(k,e.act)},{label:'Mis õhtu tuleb?'}),text(nights[e.night].line),tired&&note('Sama õhtu oli alles. Kui seda liiga tihti teha, tuleb vähem rahvast.')),heading('Kes esineb?'),
      list(...offers(n).map(k=>{const a=artists[k],r=row({title:a.name,sub:a.what+' · '+fitWord(a.fit[e.night])+(a.loud>2?' · väga vali':''),value:say(feeOf(k)),under:e.act===k?'tuleb':'',cls:e.act===k?'on':'',fn:()=>book(e.night,e.act===k?'':k)});r.setAttribute('aria-pressed',e.act===k);r.dataset.key='esineja-'+k;return r}),
        (()=>{const r=row({title:'Ainult plaadid',sub:'Plaat mängib tasuta, aga keegi ei tule plaadi pärast',value:'€0',under:!e.act&&b.eve[n]?'valitud':'',cls:!e.act?'on':'',fn:()=>book(e.night,'')});r.setAttribute('aria-pressed',!e.act);r.dataset.key='esineja-plaat';return r})()),
      note('Esineja saab raha kassast kell '+R.show[0]+', kui ta lavale astub.'))
  }
  out.push(heading('Mida valatakse?'),list(...b.taps.map((g,i)=>swap(b,i,g))),
    heading('Heli'),card(segmented(louds.map((l,i)=>({id:i,text:l.name})),b.loud,i=>{if(i!==b.loud)firm.send('loud',{to:i})},{label:'Heli'}),text(louds[b.loud].line+'.'),noiseOf(b,e.act,o.full?1:.7)>R.quiet&&note('Kell '+R.hush+' lähevad naabrid magama. Nii valjult nad seda ei tee.')),
    heading('Kui täis?'),card(segmented(Object.entries(fulls).map(([id,q])=>({id,text:q.name})),b.full,k=>{if(k!==b.full)firm.send('full',{to:k})},{label:'Kui täis?'}),text(fulls[b.full].line+': kuni '+limitOf(b)+' inimest.')),
    heading('Uks'),card(segmented(Object.entries(doors).map(([id,q])=>({id,text:q.name})),b.door,k=>{if(k!==b.door)firm.send('door',{to:k})},{label:'Uks'}),text(doors[b.door].line)),
    note('Joogid, heli ja uks jäävad nii, kuni sa neid muudad.'))
  return out
}
// The next drink that is not poured yet, instead of the one on this tap.
function swap(b,i,g){
  let k=goodKeys.indexOf(g);do k=(k+1)%goodKeys.length;while(b.taps.includes(goodKeys[k]))
  const e=row({title:drinks[g].name,sub:drinks[g].line,value:say(priceOf(b,g)),under:'vaheta',fn:()=>firm.send('tap',{i,g:goodKeys[k]})});e.dataset.key='kraan-'+i;e.setAttribute('aria-label',drinks[g].name+', vaheta: '+drinks[goodKeys[k]].name);return e
}
function people(b){
  const d=dayOf(now())
  return firm.people(b,{does:q=>!onDuty(b,q,now(),d)?'kodus':isOpen(b,now())?b.door==='viis'&&b.people.filter(o=>onDuty(b,o,now(),d)).at(-1)===q&&b.people.filter(o=>onDuty(b,o,now(),d)).length>1?'uksel':'leti taga':'valmistab ette',done:q=>{const n=q.day===d?q.count:0;return ['Kandikuid täna',n+(n>comfyOf(b)?' · väsinud':' / '+comfyOf(b))]},
    hint:'Kiida neid baaris: hea sõna ei maksa midagi. Üks jõuab vaikse õhtu, kaks täis saali, kolm ka kõrvalruumid.',room:'Leti taga on ruumi '+R.people+' inimesele.'})
}
function place(b){
  const more=b.more<R.more.most
  return [heading('Kõrvalruum'),card(text(more?'Rohkem kohti ja rohkem rahvast, aga ka suurem üür. Kellegi peab seal ka jooke viima.':'Mõlemad kõrvalruumid on avatud.'),more&&go('Ava '+(b.more?'teine ':'')+'kõrvalruum · '+say(R.more.price),()=>firm.send('more'),''),more&&note('Üür on siis '+say(R.more.rent)+' päevas suurem.')),
    ...firm.kits(b),
    facts(['Üür päevas',say(rentOf(b))],['Lahti','kell '+R.open+'–'+R.shut],['Kohti',placesOf(b)],['Maine',fameWord(b.fame)+(b.fame>=60?' · käib rohkem rahvast':b.fame<40?' · käib vähem rahvast':'')]),...firm.sign(b)]
}
onSetup(()=>{net.onBaar=firm.receive})
testApi({baar:{get view(){return firm.view},get front(){return firm.front},get shops(){return firm.shops},get of(){return firm.of},live,send,show,load,get waiting(){return firm.waiting},inside,evening:i=>{which=i;firm.to('night')}}})
