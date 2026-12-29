// B2089: Uksematt's page "Minu": the homes one has, whether one lives in them, lets them or sells them, and each home's own page: its rooms and
// their repairs, the rent, who would like to live there, the tenant and what they want, and the sale. Drawn into the portal (portal.js) with the
// shared parts of phone-ui.js; what the server knows comes from rent.js, the rules and prices from rent-rules.js.
import {el,button,actions,card,heading,text,note,figure,facts,bar,row,list,inline,euros,segmented,keyed,empty} from './phone-ui.js'
import {R,condWord,moodWord,rentOk,signCost,book as bookNames} from './rent-rules.js'
import {questions,events,pets,why,roomWords} from './rent-lines.js'
import {say,spell,dayOf} from './business-rules.js'
import {capOf} from './earn-rules.js'
import {byId} from './plugins/maakler/rules.js'
import {view,of,now,send,pays,busy,sofa,placeName} from './rent.js'
import {faceOf,faceHosts} from './business.js'
import {toast} from './hud.js'
import {stats} from './game.js'

const eur=n=>'€'+n.toLocaleString('et-EE'),DAY=864e5
export const roomName=k=>roomWords[k]?.[0]||'Tuba'
export const fill=(s,t)=>s.replace('{}',t.first).replace('{pet}',(pets[t.ev?.pet]||pets.kass)[0]).replace('[]',(s.includes('ise ära: []')?roomName(t.ev?.room).toLowerCase():roomWords[t.ev?.room]?.[1]||'toas'))
// How a rent looks beside a fair one.
export const rentWord=r=>r<.88?'Soodne: tahtjaid on palju ja nad on rahul':r<=1.04?'Paras: enamik on nõus':r<=1.18?'Kallis: tahtjaid on vähe':'Liiga kallis: nii palju ei maksa keegi'
export function rentPage({draw,show,on}){
  let sure='',rent={},stay=false,sum=null
  faceHosts.push({on,draw})
  const go=(t,fn,kind='go',key,ic)=>{const b=button(busy()?'Oota…':t,fn,kind,ic);b.disabled=busy();if(key)keyed(b,key);return b}
  // Pressed twice: what cannot be taken back, and what sends the player out of their home.
  const twice=(key,name,then,fn,kind='')=>go(sure===key?then:name,()=>{if(sure===key){sure='';fn()}else{sure=key;draw()}},sure===key?'bad':kind,key)
  const state=h=>view.live===h.id?'Siin elad sina':h.tenant?h.tenant.name+' · '+moodWord(h.tenant.mood):h.mode==='list'?(h.people.length?h.people.length+(h.people.length===1?' soovija':' soovijat'):'Kuulutus on üleval'):h.mode==='sale'?'Müügis · '+h.sale.offers.length+(h.sale.offers.length===1?' pakkumine':' pakkumist'):'Tühi · '+condWord(h.cond)
  const calls=h=>h.tenant?.ev?events[h.tenant.ev.id].title:h.last?h.last.first+' kolis välja':h.mode==='list'&&h.people.length?'Vali üürnik':h.sale.offers?.length?'Vaata pakkumist':''
  // ---- The list.
  function till(){
    const n=sum??=euros('Summa',''),much=()=>Math.floor(+n.input.value)||0,days=new Map()
    for(const l of view.book)if(l.day>dayOf(now()-7*DAY))days.set(l.kind,(days.get(l.kind)||0)+l.cents)
    const top=Math.floor(view.till/100)
    return card(figure('Üürikassa',say(view.till),'Siia tuleb üür, siit makstakse remont'),top>0&&inline(n.box,go('Võta välja',()=>much()?send('take',{n:much()},()=>{n.input.value=''}):toast('Kirjuta summa'),'go','take')),
      days.size&&facts(...[...days].map(([k,c])=>[(bookNames[k]||'Portaalitasu')+' · 7 päeva',(c<0?'−':'')+say(Math.abs(c))])),top>0&&note('Välja saad kuni '+eur(capOf('business').hour)+' tunnis, kõigist äridest kokku.'))
  }
  // One line of a home in "Minu".
  function line(h,open){
    const l=byId[h.id],e=keyed(row({lead:'house',title:l.title,sub:state(h)+' · '+l.street+', '+l.city,value:h.tenant?say(h.tenant.rent)+' päevas':h.mode==='list'?say(h.rent)+' päevas':'',under:calls(h),fn:open}),'mine-'+h.id);e.dataset.mine=h.id;return e
  }
  const summary=()=>[(view.till>0||view.book.length>0)&&till()]
  const limits=()=>note('Korraga saab üürile anda '+R.most+' kodu · praegu '+view.busy+'. Kodu, kus sa ise elad, ei saa üürile anda ega müüa.')
  // ---- A home's page.
  function rooms(h){
    return [heading('Toad',condWord(h.cond)),list(...h.rooms.map(r=>el('div','um-room',el('div','',el('b','',roomName(r.k)),el('small','',condWord(r.c)+(r.q===2?' · odavalt tehtud':''))),bar(r.c/100,r.c<45?'var(--bad)':r.c<65?'var(--warn)':''),
      (r.hea||r.odav)>0&&actions(r.hea>0&&go('Korralikult · '+eur(r.hea),()=>send('fix',{home:h.id,room:r.k,how:'hea',price:r.hea,...pays(r.hea)}),'','hea-'+r.k),r.odav>0&&go('Odavalt · '+eur(r.odav),()=>send('fix',{home:h.id,room:r.k,how:'odav',price:r.odav,...pays(r.odav)}),'','odav-'+r.k))))),
      note('Odav remont kulub kaks korda kiiremini ja ostja annab selle eest vähe. Kohapeal remondid ise neljandiku võrra odavamalt.')]
  }
  function rentPart(h){
    const step=Math.max(10,Math.round(h.fair.rent*.05/10)*10),v=rent[h.id]??=h.rent||h.fair.rent,part=v/h.fair.rent,to=d=>{const n=Math.max(100,Math.round((v+d*step)/10)*10);if(rentOk(n,h.fair.rent)){rent[h.id]=n;draw()}}
    return el('div','um-rent',el('div','um-step',go('−',()=>to(-1),'','rent-less'),el('b','um-price',say(v)+' päevas'),go('+',()=>to(1),'','rent-more')),text(rentWord(part)),
      facts(['Sarnase kodu üür',say(h.fair.rent)],['Seisukord',condWord(h.cond)],['Sisustus',h.fair.furn>=1.1?'väga hea':h.fair.furn>=.98?'hea':h.fair.furn>=.9?'napp':'tühjad toad'],h.talk>0&&['Naabrid','räägivad lärmist']))
  }
  const cost=h=>eur(signCost(byId[h.id]))
  function applicant(h,q){
    const left=R.asks-(Object.keys(q.said).length-1),ask=Object.keys(questions).filter(k=>!q.said[k])
    return card(el('div','ph-lineup',faceOf(q),el('div','',el('b','ph-big',q.name),el('small','',q.job))),text('„'+q.hello+'“'),
      ...Object.entries(q.said).map(([k,s])=>el('p','ph-text',el('small','',questions[k]),el('br'),'„'+s+'“')),
      ask.length>0&&(left>0||h.here?el('div','um-times',...ask.map(k=>go(questions[k],()=>send('ask',{home:h.id,n:q.n,what:k}),'','ask-'+q.n+k))):note('Telefonis ta rohkem ei räägi. Kui lähed ise sellesse koju, ootab ta seal ja räägib kõik ära.')),
      twice('let-'+q.n,'Anna võtmed','Kolib sisse · üür '+say(h.rent)+' päevas',()=>send('let',{home:h.id,n:q.n,...pays(signCost(byId[h.id]))}),'go'))
  }
  function listed(h){
    const same=(rent[h.id]??=h.rent)===h.rent,later=now()<h.set
    return [h.last&&card(el('b','ph-big',h.last.first+' kolis välja'),text((why[h.last.why]||why.aeg)+'. Elas siin '+h.last.days+' päeva.'),facts(['Seisukord enne',condWord(h.last.was)],['Seisukord nüüd',condWord(h.last.c)])),
      heading('Soovijad','uued '+spell(h.fresh-now())+' pärast'),
      ...h.people.length?[...h.people.map(q=>applicant(h,q)),note('Küsida saad telefonis '+R.asks+' asja. Portaal võtab uue üürniku eest '+cost(h)+'.')]:[empty('house','Praegu ei taha siia keegi',h.cond<R.wreck?'Kodu on liiga räämas. Remondi enne ära.':h.rent>h.fair.rent*1.1?'Üür on kallis. Langeta seda või oota uusi soovijaid.':'Kõik leidsid juba kodu. Uued tulevad varsti.')],
      heading('Üür'),card(rentPart(h),!same&&(later?note('Üüri saad muuta '+spell(h.set-now())+' pärast.'):go('Muuda üüri',()=>send('rent',{home:h.id,rent:rent[h.id]}),'go','rent-set'))),
      ...rooms(h),go('Võta kuulutus maha',()=>send('unlist',{home:h.id}),'','unlist')]
  }
  function tenant(h){
    const t=h.tenant,e=t.ev,ev=e&&events[e.id]
    return [ev&&card(el('b','ph-big',ev.title),text(fill(ev.text,t)),actions(...Object.entries(ev.ways).map(([k,name])=>go(name+(e.cost[k]?' · '+eur(e.cost[k]):''),()=>send('answer',{home:h.id,ev:e.id,way:k,...pays(e.cost[k]||0)},()=>toast(t.first+': „'+ev.done[k]+'“')),'','way-'+k))),
        ev.kohal&&go('Lähen kohale'+(e.cost.kohal?' · '+eur(e.cost.kohal):''),()=>show(byId[h.id]),'go','way-there','route'),note((ev.kohal?'Kohapeal saad selle kõige paremini korda. ':'')+'Ootab vastust veel '+spell(e.until-now())+'.')),
      card(el('div','ph-lineup',faceOf(t),el('div','',el('b','ph-big',t.name),el('small','',t.job+(t.pet?' · ja '+pets[t.pet][0]:'')))),bar(t.mood/100,t.mood<30?'var(--bad)':t.mood<50?'var(--warn)':''),
        facts(['Tuju',moodWord(t.mood)],['Üür päevas',say(t.rent)],t.owed>0&&['Võlgu',say(t.owed)],['Elab siin',spellDays(now()-t.since)],['Leping lõpeb',spellDays(t.until-now())+' pärast']),
        actions(!e&&go('Mine külla',()=>show(byId[h.id]),'','visit','route'),t.why!=='lopp'&&twice('end','Ütle leping üles','Kolib välja '+R.notice+' päeva pärast · kinnita',()=>send('end',{home:h.id})))),
      ...rooms(h)]
  }
  const spellDays=ms=>ms>2*DAY?Math.round(ms/DAY)+' päeva':ms>DAY?'1 päev':spell(Math.max(0,ms))
  function sale(h){
    const s=h.sale,left=stay&&s.furniture>0,sell=(sum,o={})=>()=>send('sell',{home:h.id,sure:true,least:sum,stay:left||undefined,...o}),sum=left?s.nowFull:s.now
    return [heading('Müük'),card(facts(s.paid>0&&['Maksid kodu eest',eur(s.paid)],s.spent>0&&['Remondile kulus',eur(s.spent)],['Kodu väärtus',eur(left?s.full:s.worth)]),
        s.furniture>0&&segmented([{id:'',text:'Mööbel lattu'},{id:'1',text:'Mööbel jääb sisse'}],stay?'1':'',v=>{stay=!!v;draw()},{label:'Mööbel'}),
        ...(s.offers||[]).map(o=>{const n=left?o.sumFull:o.sum;return el('div','um-offer',text(o.who+' pakub '+eur(n)+'.'),note('Kehtib veel '+spell(o.until-now())),twice('offer-'+o.s,'Müü · '+eur(n),'Müün '+eur(n)+' eest · kinnita',sell(n,{offer:o.s}),'go'))}),
        h.mode==='sale'?note('Järgmine huviline tuleb '+spell(s.next-now())+' pärast.'):twice('sale','Pane müüki','Pane portaali müüki · kinnita',()=>send('sale',{home:h.id,sure:true})),
        twice('sell','Müü kohe maaklerile · '+eur(sum),'Kodu läheb '+eur(sum)+' eest · kinnita',sell(sum)),
        note('Summadest on portaali '+Math.round(R.fee*100)+'% juba maha võetud. Maakler maksab kohe, aga vähem kui ostjad.'),h.mode==='sale'&&go('Võta müügist ära',()=>send('unlist',{home:h.id}),'','unlist'))]
  }
  function mine(h){
    if(view.live===h.id){
      const free=view.homes.find(q=>q.id!==h.id&&!q.mode),to=view.flat?'korter':free?free.id:sofa
      return [card(el('b','ph-big','Siin elad sina'),text('Seda kodu ei saa üürile anda ega müüa. Kui tahad, koli enne välja.'),twice('out','Koli välja','Sinu kodu on edaspidi: '+placeName(to)+' · kinnita',()=>send('live',{to}))),...rooms(h)]
    }
    return [byId[h.id].house?note('Seda kodu ei anta üürile, müüa võib.'):card(el('b','ph-big','Pane üürile'),rentPart(h),h.cond<R.wreck&&note('Nii räämas koju ei tule keegi elama. Remondi enne.'),
        view.busy>=R.most?note('Sul on juba '+R.most+' kodu üüril.'):twice('list','Pane Uksematti','Üürile hinnaga '+say(rent[h.id])+' päevas · kinnita',()=>send('list',{home:h.id,rent:rent[h.id],sure:true}),'go'),
        note('Uue üürniku eest võtab portaal '+cost(h)+'. Sinu mööbel jääb sinu omaks.')),...rooms(h),...sale(h),go('Koli ise siia sisse',()=>send('live',{to:h.id}),'','live')]
  }
  function page(id){
    const h=of(id);if(!h)return null
    const l=byId[id],body=h.tenant?tenant(h):h.mode==='list'?listed(h):h.mode==='sale'?[...sale(h),...rooms(h)]:mine(h)
    const e=el('article','um-manage',el('div','um-own',el('span','',el('b','um-title',l.title),el('small','',l.street+', '+l.city+' · '+l.m2+'\u00a0m²'),el('span','um-note','Taskus '+eur(Math.floor(stats.money))+' · kassas '+say(view.till))),keyed(button('Juhata koju',()=>show(l),'','route'),'way-'+id)),...body.filter(Boolean))
    e.dataset.manage=id;return e
  }
  const key=id=>{const h=of(id);return JSON.stringify([view?.live,view?.till,view?.busy,busy(),h?{...h,tenant:h.tenant&&{...h.tenant}}:view?.homes.map(h=>[h.id,h.mode,calls(h),state(h)]),Math.floor(now()/60e3)])}
  return {has:()=>!!view,of,line,summary,limits,page,key,calm(){const had=!!sure;sure='';return had}}
}
