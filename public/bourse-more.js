// B2038: the Börs's fund, bonds, new firm, meeting and board on the phone (bourse.js lends its own parts: b). What a thing is, its risk and its
// fee stand on its page and again in the sheet, before the button that pays. The numbers: invest-more-rules.js.
import {rates,fundId,fundName,choices,askCost,most,fundFor,interest,bondPay,bondLeft,voteLeast} from './invest-more-rules.js'
import {trade,exact} from './invest-rules.js'
import {firmOf,percent,sectors} from './firms.js'
import {euro} from './bank-rules.js'
import {button,label,actions,segmented,card,heading,figure,facts,note,chip,row,list,avatar,empty,field,limit,total,sheet,keyed,el} from './phone-ui.js'

const f=rates.fund,part=(v,d=2)=>String(+(v*100).toFixed(d)).replace('.',',')+'%'
export const newKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(9)),v=>v.toString(16).padStart(2,'0')).join('') // of one sheet: the same press counts once
export const assetName=id=>id===fundId?'Turufond':id.startsWith('BOND-')?'Võlakiri '+firmOf(id.slice(5)).name.replace(/ AS$/,''):firmOf(id).name.replace(/ AS$/,'')
export const titles={fund:'Turufond',bonds:'Võlakirjad',ipo:'Uus firma',vote:'Koosolek',board:'Edetabel'}
export const profits=m=>({fund:m.fund.got-m.fund.spent+m.fund.qty*m.fund.cents,bonds:m.bonds.profit*100}) // cents
const kindOf=b=>rates.bond.kinds[b.kind]
const risk=b=>'Umbes 1 kord '+b.odds+'-st firma ei maksa. Siis saad tagasi ainult '+part(b.back)+' ja intressi ei tule.'
const fundRisk='Hind võib ka langeda, halval ajal kümnendiku või rohkem.'
const askRisk='Esimene hind börsil võib olla kuni '+part(rates.ipo.first)+' soodsam või kallim kui siin. Kumba pidi, ei tea ette keegi.'

export function more(b){
  const {count,brief,badge,curve,change,tint,dayText,clock,signed,share,ends,go,start,act,whole}=b,m=()=>b.view()?.more
  const quote=()=>{const v=m().fund,up=change(v.day);return el('span','ph-quote',curve(v.day,'ph-spark '+tint(up),28),el('span','',el('b','',exact(v.cents)),el('small','ph-'+tint(up),percent(up))))}
  const canVote=()=>m().meeting&&m().meeting.qty>=voteLeast(m().meeting.firm)
  // The rows on the first view: what there is besides single firms, and the board further down.
  const rows=()=>!m()?[]:[list(...[
    m().ipo&&keyed(row({lead:badge(firmOf(m().ipo.firm)),title:'Uus firma: '+brief(firmOf(m().ipo.firm)),sub:m().ipo.mine?'Sinu soov on kirjas: '+count(m().ipo.mine.qty):'Soovi saad anda kuni '+clock(m().ipo.close),value:exact(m().ipo.cents),fn:()=>go('ipo')}),'ipo'),
    canVote()&&keyed(row({lead:'friends',title:'Koosolek: '+brief(firmOf(m().meeting.firm)),sub:m().meeting.choice?'Sinu hääl: '+choices[m().meeting.choice].toLowerCase():'Sinu hääl on andmata',value:'',fn:()=>go('vote')}),'vote'),
    keyed(row({lead:'bourse',title:'Turufond',sub:m().fund.qty?count(m().fund.qty)+' osakut · '+euro(Math.round(m().fund.qty*m().fund.cents/100)):'Kõik firmad ühe ostuga',value:quote(),fn:()=>go('fund')}),'fund'),
    keyed(row({lead:'bankapp',title:'Võlakirjad',sub:'Laenad firmale, saad intressi',value:m().bonds.held?euro(m().bonds.held*rates.bond.unit):'',under:m().bonds.held?'laenatud':null,fn:()=>go('bonds')}),'bonds')].filter(Boolean))]
  const boardRow=()=>m()&&keyed(row({lead:'scores',title:'Investorite edetabel',sub:m().board.on?m().board.place+'. koht '+m().board.of+'-st':'Kes teenib protsentides kõige rohkem',value:m().board.on?percent(m().board.part):'',fn:()=>go('board')}),'board')

  function fund(){
    const v=m().fund,t=b.told(fundId),p=t?[...t.graph[b.range()].slice(0,-1),v.cents]:v.day,up=change(p),value=v.qty*v.cents,open=value-v.cost
    const sell=keyed(button('Müü',()=>start({kind:'fund',side:'sell',amount:Math.min(10,v.qty),key:newKey()},'sell')),'sell');sell.disabled=!v.qty
    return [card(row({lead:'bourse',title:fundName,sub:'Ühe ostuga tükk kõigist börsi firmadest'}),figure('Osaku hind',exact(v.cents),null,chip(percent(up),tint(up))),curve(p,'ph-line',56),ends(p),b.ranges(),
        actions(keyed(button('Osta',()=>start({kind:'fund',side:'buy',amount:10,key:newKey()},'buy'),'go'),'buy'),sell)),
      card(heading('Enne ostu'),note('Kui üks firma kukub, hoiavad teised hinda. Sellepärast kõigub fond vähem kui üks aktsia. '+fundRisk),
        facts(['Ostu- ja müügitasu','0,5%, vähemalt €1'],['Haldustasu',part(f.fee)+' päevas'],['Firmade dividendid','+'+part(f.yield)+' päevas']),note('Haldustasu ja dividendid on juba osaku hinna sees. Müüa saad igal ajal.')),
      card(figure('Sinu osakud',euro(Math.round(value/100)),null,v.qty>0&&chip(signed(open)+' · '+share(open,v.cost),tint(open))),v.qty>0&&facts(['Keskmine ostuhind',exact(Math.round(v.cost/v.qty))]),limit('Osakuid inimese kohta',v.qty,f.most))]
  }
  function fundSheet(s){
    const v=()=>m().fund,buying=s.side==='buy';if(!buying&&!v().qty)return null
    const out=el('div','app-part'),a=b.amountField(s,'Mitu osakut'),max=()=>buying?fundFor(v().cents,b.money(),f.most-v().qty):v().qty;let price=0
    const pay=keyed(button('',()=>{act({fund:{side:s.side,n:whole(s.amount),cents:price,from:b.from(),key:s.key}});b.shut()},'go'),'main')
    const st=b.steps(a.set,['+1',a.add(1)],['+10',a.add(10)],['+100',a.add(100)],['',max])
    b.live(()=>{
      price=v().cents;const n=whole(s.amount),t=trade(price,n),stop=!n?'Mitu osakut?':buying?v().qty+n>f.most?'Kuni '+count(f.most)+' osakut inimese kohta.':b.short(t.cost):n>v().qty?'Sul on '+count(v().qty)+' osakut.':''
      out.replaceChildren(...[buying&&limit('Osakuid inimese kohta',v().qty,f.most,{plus:n}),facts([count(n)+' × '+exact(price),exact(t.value)],['Tasu (0,5%, vähemalt €1)',exact(t.fee)]),
        total(buying?b.from()==='bank'?'Läheb pangakontolt':'Läheb sularahast':'Tuleb '+b.goes(),euro(buying?t.cost:t.gain)),note(stop||(buying?fundRisk+' Haldustasu on '+part(f.fee)+' päevas.':'Raha liigub täiseurodes.'),stop?'bad':'')].filter(Boolean))
      label(st.lastChild,'Kuni '+count(max()));label(pay,(buying?'Osta ':'Müü ')+count(n)+' · '+euro(buying?t.cost:t.gain));pay.disabled=!!stop
    })
    return sheet((buying?'Osta':'Müü')+' · Turufond',b.shut,field('Mitu osakut',a.box),st,...buying?b.payer():b.receiver(),out,pay)
  }

  function bonds(){
    const v=m().bonds
    return [card(note('Võlakirjaga laenad firmale raha. Kokkulepitud päeval maksab firma selle intressiga tagasi. Mida suurem intress, seda suurem oht, et firma ei maksa.'),
        facts(['Üks võlakiri',euro(rates.bond.unit)],['Tasu','ei ole'],['Enne tähtaega tagasi','ei saa']),limit('Võlakirju inimese kohta',v.held,rates.bond.most)),
      ...v.sale.map(s=>card(row({lead:badge(firmOf(s.firm)),title:kindOf(s).name+' · '+brief(firmOf(s.firm)),sub:'Raha tagasi '+clock(s.due),value:'+'+part(s.rate),under:'intress'}),
        note(risk(s)),keyed(button('Laena',()=>start({kind:'bond',n:s.n,amount:5,key:newKey()},'b'+s.n),'go'),'b'+s.n))),
      v.mine.length&&heading('Sinu laenud',euro(v.held*rates.bond.unit)),v.mine.length&&list(...v.mine.map(s=>row({lead:badge(firmOf(s.firm)),title:brief(firmOf(s.firm))+' · '+euro(s.qty*rates.bond.unit),sub:clock(s.due),value:euro(bondPay(s,s.qty)),under:'tuleb tagasi'}))),
      v.waits>0&&card(note('Intressi '+euro(v.waits)+' ootab: selle tunni teenimise piir on täis. Raha tuleb ise.')),
      v.profit!==0&&card(facts(['Lõppenud võlakirjade kasum',signed(v.profit*100)]))]
  }
  function bondSheet(s){
    const x=m().bonds.sale.find(x=>x.n===s.n);if(!x)return null
    const out=el('div','app-part'),a=b.amountField(s,'Mitu võlakirja'),max=()=>Math.max(0,Math.min(rates.bond.most-m().bonds.held,Math.floor(b.money()/rates.bond.unit)))
    const pay=keyed(button('',()=>{act({bond:{n:s.n,qty:whole(s.amount),from:b.from(),key:s.key}});b.shut()},'go'),'main'),st=b.steps(a.set,['+1',a.add(1)],['+5',a.add(5)],['+10',a.add(10)],['',max])
    b.live(()=>{
      const n=whole(s.amount),cost=n*rates.bond.unit,held=m().bonds.held,stop=!n?'Mitu võlakirja?':held+n>rates.bond.most?'Kuni '+rates.bond.most+' võlakirja inimese kohta.':b.short(cost)
      out.replaceChildren(...[limit('Võlakirju inimese kohta',held,rates.bond.most,{plus:n}),facts(['Raha tagasi',dayText(x.due)],['Kui firma maksab',euro(bondPay(x,n))+' (intress '+euro(interest(x,n))+')'],['Kui firma ei maksa',euro(bondLeft(x,n))],['Tasu','ei ole']),
        total(b.from()==='bank'?'Läheb pangakontolt':'Läheb sularahast',euro(cost)),note(stop||risk(x)+' Enne tähtaega raha tagasi ei saa.',stop?'bad':'')])
      label(st.lastChild,'Kuni '+count(max()));label(pay,'Laena '+euro(cost));pay.disabled=!!stop
    })
    return sheet('Laena · '+brief(firmOf(x.firm)),b.shut,field('Mitu võlakirja, üks on '+euro(rates.bond.unit),a.box),st,...b.payer(),out,pay)
  }

  function ipo(){
    const o=m().ipo;if(!o)return [empty('bourse','Praegu uut firmat ei tule','Kui tuleb, on see siin ja lehes.')]
    const x=firmOf(o.firm)
    return [card(row({lead:badge(x),title:x.name,sub:x.motto,value:chip(x.id)}),figure('Aktsia hind',exact(o.cents)),note(x.about),facts(['Valdkond',sectors[x.sector]],['Aktsiaid müügis',count(o.supply)],['Soove võetakse kuni',dayText(o.close)]),
        o.mine&&facts(['Sinu soov',count(o.mine.qty)+' aktsiat'],['Raha kõrval',euro(o.mine.held)]),
        actions(...[keyed(button(o.mine?'Muuda soovi':'Soovi aktsiaid',()=>start({kind:'ask',firm:o.firm,amount:o.mine?.qty||10,key:newKey()},'ask'),'go'),'ask'),
          o.mine&&keyed(button('Võta tagasi',()=>act({ask:{firm:o.firm,n:0,from:o.mine.place,key:newKey()}}),'bad'),'unask')].filter(Boolean))),
      card(heading('Kuidas see käib'),note('Ütled, mitu aktsiat tahad, ja raha pannakse kõrvale. Kui soovijaid on rohkem kui aktsiaid, saavad kõik sama osa oma soovist ja ülejäänud raha tuleb tagasi. Siis läheb firma börsile ja aktsiaid saab osta ja müüa nagu teisi.'),
        facts(['Tasu',part(rates.ipo.fee)+' saadud aktsiatelt, vähemalt €1']),note('Risk: '+askRisk))]
  }
  function askSheet(s){
    const o=m().ipo;if(!o||o.firm!==s.firm)return null
    const x=firmOf(o.firm),purse=()=>b.money()+(o.mine?.place===b.from()?o.mine.held:0),out=el('div','app-part'),a=b.amountField(s,'Mitu aktsiat'),max=()=>most(n=>askCost(o.cents,n).cost,purse(),x.ask)
    const pay=keyed(button('',()=>{act({ask:{firm:o.firm,n:whole(s.amount),from:b.from(),key:s.key}});b.shut()},'go'),'main'),st=b.steps(a.set,['+1',a.add(1)],['+10',a.add(10)],['+100',a.add(100)],['',max])
    b.live(()=>{
      const n=whole(s.amount),t=askCost(o.cents,n),stop=!n?'Mitu aktsiat?':n>x.ask?'Kuni '+count(x.ask)+' aktsiat inimese kohta.':t.cost>purse()?b.short(t.cost)||'Raha ei jätku.':''
      out.replaceChildren(limit('Soov inimese kohta',n,x.ask),facts([count(n)+' × '+exact(o.cents),exact(t.value)],['Tasu ('+part(rates.ipo.fee)+', vähemalt €1)',exact(t.fee)]),
        total(b.from()==='bank'?'Pannakse kõrvale kontolt':'Pannakse kõrvale sularahast',euro(t.cost)),note(stop||'Kui saad vähem aktsiaid, tuleb ülejäänud raha tagasi. '+askRisk,stop?'bad':''))
      label(st.lastChild,'Kuni '+count(max()));label(pay,(o.mine?'Muuda: ':'Soovi ')+count(n)+' · '+euro(t.cost));pay.disabled=!!stop
    })
    return sheet((o.mine?'Muuda soovi · ':'Soovi · ')+brief(x),b.shut,field('Mitu aktsiat soovid',a.box),st,...b.payer(),out,pay)
  }

  function vote(){
    const v=m().meeting,l=m().last,was=l&&card(heading('Viimane koosolek'),facts(['Firma',brief(firmOf(l.firm))],['Võitis',choices[l.result].toLowerCase()+' · '+l.part+'%'],['Aktsia hind',percent(l.move)]))
    if(!v)return [empty('friends','Praegu koosolekut ei ole','Firmad kutsuvad omanikke kokku mõne päeva tagant.'),was]
    const x=firmOf(v.firm),least=voteLeast(v.firm),can=v.qty>=least,pick=(id,text)=>card(heading(choices[id],v.choice===id?'sinu hääl':''),note(text),can&&keyed(button(v.choice===id?'Valitud':'Vali '+choices[id].toLowerCase(),()=>act({vote:{n:v.n,choice:id}}),v.choice===id?'':'go'),'v'+id))
    return [card(row({lead:badge(x),title:x.name,sub:'Hääletus kuni '+clock(v.close)}),note('Omanikud otsustavad, mida firma rahaga teeb. Mida rohkem aktsiaid, seda rohkem hääli.'),
        facts(['Sinu hääli',can?count(v.qty):'0'],['Hääletada saab alates',count(least)+' aktsiast']),can&&note('Loevad aktsiad, mis on sul ka hääletuse lõpus.')),
      pick('dividend','Iga aktsia saab kohe umbes '+part(rates.meeting.dividend)+' hinnast rahana. Aktsia hind langeb sama palju.'),pick('grow','Firma ehitab juurde. Aktsia hind tõuseb või langeb, umbes '+part(rates.meeting.grow)+'. Kumba pidi, ei tea ette keegi.'),was]
  }
  function board(){
    const v=m().board
    return [card(note('Siin on näha ainult nimi ja kasum protsentides, summasid ei näe keegi. Arvestus algab liitumisest ja iga kahe nädala järel nullist.'),
        v.on&&figure('Sinu tulemus',percent(v.part),v.place+'. koht '+v.of+'-st'),
        keyed(button(v.on?'Lahku edetabelist':'Liitu edetabeliga',()=>act({board:!v.on}),v.on?'bad':'go'),'join')),
      v.top.length?list(...v.top.map((r,n)=>row({lead:avatar(r.name),title:(n+1)+'. '+r.name+(r.me?' (sina)':''),value:el('b','ph-'+tint(r.part),percent(r.part))}))):card(note('Keegi pole veel liitunud.')),
      card(note('Protsent on kasum jagatud kõige suurema summaga, mis sul korraga börsil oli, vähemalt '+euro(rates.board.least/100)+'. Loevad aktsiad, fond ja võlakirjad, mündid ei loe. Tabel uueneb iga kümne minuti järel.'))]
  }
  return {rows,boardRow,pages:{fund,bonds,ipo,vote,board},sheets:{fund:fundSheet,bond:bondSheet,ask:askSheet},
    // On the firm's own page, and in the portfolio.
    firmCard:id=>m()?.meeting?.firm===id&&card(heading('Koosolek'),note('Omanikud valivad: dividend kohe või raha laienemiseks. Hääletus kuni '+dayText(m().meeting.close)+'.'),keyed(button('Vaata',()=>go('vote')),'vote')),
    portfolio(){
      const v=m();if(!v)return []
      const u=v.fund,open=u.qty*u.cents-u.cost
      return u.qty||v.bonds.held||v.ipo?.mine?[heading('Muu'),list(...[u.qty>0&&keyed(row({lead:'bourse',title:'Turufond',sub:count(u.qty)+' osakut',value:euro(Math.round(u.qty*u.cents/100)),under:el('span','ph-'+tint(open),signed(open)+' · '+share(open,u.cost)),fn:()=>go('fund')}),'fund'),
        v.bonds.held>0&&keyed(row({lead:'bankapp',title:'Võlakirjad',sub:'Järgmine tagasi '+clock(v.bonds.mine[0].due),value:euro(v.bonds.held*rates.bond.unit),under:'laenatud',fn:()=>go('bonds')}),'bonds'),
        v.ipo?.mine&&keyed(row({lead:badge(firmOf(v.ipo.firm)),title:'Soov: '+brief(firmOf(v.ipo.firm)),sub:count(v.ipo.mine.qty)+' aktsiat',value:euro(v.ipo.mine.held),under:'kõrval',fn:()=>go('ipo')}),'ipo')].filter(Boolean))]:[]
    }}
}
