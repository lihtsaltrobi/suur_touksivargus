// B2119: what the five directions of the reputation (fame-rules.js) do in the world. Pure: the server uses it where it decides
// (fines, the loan, pay, smuggled goods), the page for people, prices and the police it plays. Nothing is ever closed for good:
// every number here is a little more or less of something, and the worst of them still leaves a price, a loan and a job.
const lim=(v,m)=>Math.max(-m,Math.min(m,v||0))/m // -1..1, full at m
export const HIGH=35,LOW=-35
export const high=(s,k)=>(s?.[k]||0)>=HIGH,low=(s,k)=>(s?.[k]||0)<=LOW

// ---- Law
export const WARN_EVERY=30*60e3 // a warning instead of a fine, at most so often
export const fineBy=s=>1+Math.max(0,-lim(s?.law,60))*.3 // up to 30 % dearer for one the police know well
export const bailBy=s=>1-lim(s?.law,60)*.2
export const strictBy=s=>low(s,'law')?.5:high(s,'law')?1.5:1 // how much over the limit a patrol lets pass, times
export const searchBy=s=>1-lim(s?.law,60)*.3 // how often a stop with goods is the police
// ---- People
export const shopBy=s=>1-lim(s?.folk,60)*.15
export const noticeBy=s=>1-lim(s?.folk,60)*.25 // how far off somebody sees and calls the police
// ---- The underworld
export const dealBy=s=>1+lim(s?.under,60)*.06 // what smuggled goods bring
export const robBy=s=>1-Math.max(0,lim(s?.under,60))*.6 // robbers and rivals leave a known one alone
// ---- Trade
export const loanBy=s=>1+lim(s?.trade,60)*.4
export const payBy=s=>1+Math.max(0,lim(s?.trade,60))*.08 // employers add a little; nobody is paid less than the job says
export const paid=new Set(['haul','waste','lumi','nightplough']) // the work it holds for
// ---- Fame
export const known=s=>(s?.fame||0)>=HIGH
export const seekBy=s=>1+lim(s?.fame,80)*.35 // a known face is known from further off, by whoever calls the police too
// The two lives of one who is respected in business and at home in the underworld: an arrest brings it out.
export const twoLives=s=>(s?.trade||0)>=30&&(s?.under||0)>=25

// ---- News travels: a town far off hears later. Within AT_ONCE metres everybody knows; beyond, SPEED metres a ms.
export const AT_ONCE=15000,SPEED=2000/60e3
export const arrived=(e,x,z,now,fame=0)=>{const d=Math.hypot(x-e.x,z-e.z);return d<=AT_ONCE||now-e.at>=(d-AT_ONCE)/(SPEED*(1+Math.max(0,fame)/50))}
export function local(s,news,x,z,now){
  if(!news.length||!Number.isFinite(x))return s
  let out=null
  for(const e of news)if(!arrived(e,x,z,now,s.fame)){out??={...s};for(const k in e.d)out[k]-=e.d[k]}
  if(!out)return s
  for(const k in out)out[k]=Math.max(k==='fame'?0:-100,Math.min(100,Math.round(out[k])))
  return out
}

// ---- What people say as one passes or speaks to them. The strongest direction speaks; null: an ordinary passer-by.
export const says={
  folkHigh:['Tere! Tore sind jälle näha.','Näe, meie inimene! Tere!','Ema rääkis sinust head.','Aitäh, et sa siinkandis oled!','Tere-tere! Kas supp sai söödud?'],
  folkLow:['Lähme teiselt poolt.','Ära vaata talle otsa.','Tuleb jälle see…','Hoia kotist kinni.','Ma helistan kohe kellelegi.'],
  underHigh:['Ma ei näinud midagi.','Tervita Ennu minu poolt.','Sinuga ma tüli ei nori.'],
  lawHigh:['Tere! Korralik inimene, kohe näha.','Selliseid võiks linnas rohkem olla.'],
  tradeHigh:['Kas sul tööd pakkuda ei ole?','Sinu firmast räägitakse head.','Minu tädipoeg otsib ausat tööandjat.'],
  tradeLow:['Tema käest ma ei ostaks.','Kas sa selle arve ikka ära maksid?'],
  fame:['Oota, kas sina oled SEE?','Kas ma saan pilti teha? Ainult üks!','Mu laps ei usu, et ma sind nägin.','Ma nägin sind telefonis!','Allkiri siia, palun. Mul on ainult tšekk.']
}
export function mood(s){
  if(!s)return null
  const q=[['fame',s.fame-10],['folkHigh',s.folk],['folkLow',-s.folk],['underHigh',s.under-10],['lawHigh',s.law-10],['tradeHigh',s.trade-10],['tradeLow',-s.trade-5]].filter(e=>e[1]>=HIGH-10).sort((a,b)=>b[1]-a[1])
  return q.length?q[0][0]:null
}
// The words of one passer-by (seed: theirs): about two of five say something, and not always the strongest thing.
export function remark(s,seed){
  if(seed%5>1)return null
  const k=mood(s);if(!k)return null
  const l=says[k];return l[(seed>>>4)%l.length]
}
// What is open and what is not, for the panel: [direction, words, good].
export function effects(s){
  const o=[],pct=v=>Math.round(Math.abs(v-1)*100)+' %'
  if(high(s,'law'))o.push(['law','politsei hoiatab, enne kui trahvib',1]);if(low(s,'law'))o.push(['law','trahvid on '+pct(fineBy(s))+' suuremad, politsei peatab kergemini',0])
  if(pct(shopBy(s))!=='0 %')o.push(['folk','poes on söök '+pct(shopBy(s))+(s.folk>0?' odavam':' kallim'),s.folk>0]);if(low(s,'folk'))o.push(['folk','inimesed kutsuvad politsei kaugemalt',0])
  if(pct(dealBy(s))!=='0 %')o.push(['under','salakauba eest saad '+pct(dealBy(s))+(s.under>0?' rohkem':' vähem'),s.under>0]);if(high(s,'under'))o.push(['under','röövlid hoiavad eemale',1])
  if(s.trade>=10)o.push(['trade','veo-, prügi- ja lumefirma lisavad palgale '+pct(payBy(s))+', pank laenab rohkem',1]);if(s.trade<=-10)o.push(['trade','pank laenab vähem',0])
  if(known(s))o.push(['fame','sind tuntakse tänaval ära, ka siis, kui teed pahandust',1])
  if(twoLives(s))o.push(['trade','kui sind kinni võetakse, tuleb kaksikelu välja',0])
  return o
}
