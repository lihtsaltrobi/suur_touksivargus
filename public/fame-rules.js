// B2118: reputation in five directions instead of one scale. Pure, for the server (server/fame.mjs), the page and tests.
//   law    how the police and officials see one      folk   how ordinary people do
//   under  gangs, dealers, the mafia                 trade  employers, customers, the bank
//   fame   how well known one is, for good or bad (never under 0)
// Every kind of deed is one row of `acts`: what it does to the directions once it has become a habit, how fast it becomes one
// (step: the first time brings that share of it, each next time the same share of what is left) and in how many days half of
// it is forgotten (half). So the same deed again brings less each time, one kind of deed alone never fills a direction, and
// what one does no more fades. A new kind of deed: one row here; tests/fame.test.mjs fails for a reason of pay (server/
// economy.mjs), a crime (chase.js) or a deed (stats-rules.js) that has neither a row nor a word in `none`.
export const sides=[['law','Seadus','politsei ja ametnikud'],['folk','Rahvas','tavalised inimesed'],['under','Allilm','jõugud ja diilerid'],
  ['trade','Äri','tööandjad, kliendid ja pank'],['fame','Kuulsus','kõik, heas ja halvas']]
export const keys=sides.map(s=>s[0])
export const most=45,soft=70 // the most one kind of deed may weigh; how the sum of all bends towards 100
const DAY=864e5
//                 law folk under trade fame  step half  words
const row=(law,folk,under,trade,fame,step,half,why)=>({to:{law,folk,under,trade,fame},step,half,why})
const honest=(why,o={})=>row(o.law??4,o.folk??8,0,o.trade??26,o.fame??0,o.step??.06,o.half??21,why)
const help=(why,o={})=>row(o.law??6,o.folk??28,o.under??0,o.trade??3,o.fame??2,o.step??.08,o.half??21,why)
const show=(why,o={})=>row(0,o.folk??10,0,o.trade??0,o.fame??26,o.step??.1,o.half??10,why)
export const acts={
  // Work for somebody
  parcel:honest('viisid pakke kohale'),taxi:honest('sõidutasid inimesi taksoga',{folk:14}),work:honest('pesid aknaid ja jagasid voldikuid'),errand:honest('käisid kontorile poes'),
  desk:honest('tegid kontoritööd',{folk:2,trade:30}),codriver:honest('sõitsid Kaardi-Helduriga',{fame:6}),kaup:honest('müüsid linnale kaupa',{trade:16}),fishing:honest('müüsid kala',{trade:16}),farm:honest('pidasid talu',{folk:12,trade:28}),
  haul:honest('vedasid koormaid rekkaga',{trade:32}),waste:honest('vedasid prügi',{folk:18}),sorting:honest('sorteerisid jäätmeid',{folk:14,trade:12}),lumi:honest('lükkasid lund',{folk:20,trade:18}),nightplough:honest('lükkasid öösel tänavaid puhtaks',{folk:22,trade:20}),
  zoo:honest('hoolitsesid loomaaia loomade eest',{folk:20,trade:16}),vabaohu:honest('aitasid vabaõhumuuseumis',{folk:18,trade:14}),island:honest('tegid saartel tööd',{folk:20,trade:16}),
  vargamae:honest('tegid Vargamäel tööd',{folk:16,trade:14}),cider:honest('tegid siidrit',{trade:18}),kapajev:honest('parandasid mootoreid',{under:4}),varvitehas:honest('töötasid värvitehases'),
  vosu:honest('tegid Võsul tööd',{folk:16,trade:14}),varbola:honest('aitasid Varbolas',{folk:14,trade:10}),hobuvaras:honest('ajasid hobusevarga asja',{folk:12,trade:4}),kutse:honest('aitasid metsalaagris',{folk:20,trade:8}),
  jasper:honest('tegid Jasperi tellimusi'),gang:row(6,18,-10,0,6,.1,21,'panid tänavajõugule vastu'),nature:show('pildistasid loodust',{folk:14,fame:12,step:.05,half:21}),
  majakad:show('käisid Hiiumaa kolme majaka otsas',{folk:12,fame:12,step:.2,half:40}), // B2417
  plates:show('kogusid numbrimärke',{folk:8,fame:14,step:.05,half:21}),
  // Help
  chores:help('aitasid külas talutöid teha',{trade:8}),care:help('aitasid naabreid',{folk:34}),favour:help('tegid möödujatele teeneid',{folk:32}),hitch:help('võtsid hääletajaid peale',{folk:26}),
  kevadtuli:help('aitasid kevadtuld teha',{fame:6}),canvass:row(0,8,0,4,10,.08,14,'aitasid valimiskampaanias'),event:help('aitasid tänaval juhtunu juures'),finns:help('aitasid Soome turiste',{folk:16,trade:6}),
  project:row(4,20,0,22,8,.12,40,'ehitasid ühisprojekti'),taara:row(0,16,18,0,2,.2,21,'andsid Pudeli-Ennule taarat'),careful:row(16,12,0,2,0,.1,14,'parkisid tõuksi viisakalt'),
  thief:row(30,16,-12,8,4,.15,28,'püüdsid poevarga kinni'),mob:row(26,18,-30,4,8,.12,28,'ohjeldasid jõuku'),seaboss:row(26,22,-24,0,16,.2,28,'ajasid merepiraadi minema'),
  sniper:row(6,8,0,0,14,.1,14,'lasid õhupalle alla'),insurance:row(0,4,0,24,0,.08,28,'kindlustasid poode'),
  // Business
  business:row(6,8,0,38,6,.05,40,'pidasid oma firmat'),dividend:row(0,0,0,18,2,.05,28,'investeerisid'),bourse:row(0,0,0,18,0,.05,28,'teenisid võlakirjadega'),deal:honest('aitasid panga kaudu väikesi firmasid',{folk:12,trade:28,step:.1,half:28}),laksuamet:honest('käisid võlglaste juures laksu viimas',{law:12,folk:2,trade:18}),'risk-won':row(0,0,4,14,4,.06,14,'võitsid riskihoiusega'),
  // The car workshop (repair-rules.js deeds): a car that was mended, one that came back, one that nobody else would touch, one the police heard of
  repair:honest('parandasid autosid oma töökojas',{folk:14,trade:22,step:.04}),repairback:row(0,-12,0,-16,0,.06,14,'parandasid autot valesti'),
  repairshady:row(-18,-4,28,-2,2,.1,14,'parandasid kahtlasi autosid'),repairtold:row(20,4,-20,2,0,.15,21,'andsid kahtlasest autost teada'),
  // Known for it
  race:show('võistlesid autodega',{fame:34}),glider:show('lendasid võistlustel'),horse:show('ratsutasid võistlustel'),turniir:show('võitsid turniiri',{fame:36,step:.25,half:21}),diamond:show('leidsid teemandi',{step:.3}),
  tunnel:show('käisid tunneli läbi',{fame:14}),ctf:show('võitsid lipumängu'),arena:show('võitlesid areenil',{folk:4}),duel:show('võitsid kahevõitlusi',{folk:0}),rap:show('võitsid räpilahingu',{fame:36,step:.2}),
  standup:show('tegid püstijalakomöödiat',{fame:34}),singalong:show('laulsid koos teistega',{folk:22,fame:20}),laulupidu:show('laulsid laulupeol',{folk:30,fame:26,step:.25,half:30}),lembitu:show('täitsid Lembitu ülesande'),
  tale:show('elasid läbi pika loo',{folk:16,fame:24,step:.12,half:40}),mission:show('käisid läbi põhiloo missiooni',{folk:18,fame:30,step:.1,half:60}),jaakeegel:show('mängisid jääkeeglit',{fame:14}),friends:help('käisid sõpradega väljas',{folk:16}),
  clip:show('sinu klipp meeldis teistele',{fame:38,step:.05,half:14}),kaarsild:row(-6,6,0,0,30,1,60,'käisid üle Kaarsilla kaare'),poker:row(0,0,10,2,12,.05,14,'võitsid pokkeris'),
  'casino-won':row(-2,-4,14,0,14,.04,14,'võitsid kasiinos'),daam:row(0,14,0,2,8,.1,14,'aitasid daami'),
  // The dark side
  crewjob:row(-20,-14,38,-4,10,.12,28,'tegid jõuga tööd'),crewday:row(-10,-14,30,0,6,.05,21,'pidasid linnaosi jõugu käes'),smuggle:row(-14,-4,34,2,2,.12,21,'vedasid Tamsalu kaupa'),
  salakaup:row(-14,-6,36,4,2,.08,21,'müüsid salakaupa'),burglary:row(-26,-22,26,-6,4,.12,28,'murdsid korteritesse'),rob:row(-24,-26,24,-4,8,.12,28,'röövisid mängijaid'),
  kilekott:row(-4,-10,12,0,2,.3,21,'jätsid leitud raha endale'),
  // Crimes somebody saw or reported (chase.js)
  shooting:row(-28,-24,8,-6,12,.06,14,'tulistasid linnas'),pedestrian:row(-22,-40,0,-6,8,.12,21,'sõitsid inimestele otsa'),theft:row(-34,-18,20,-8,2,.1,21,'varastasid autosid'),
  explosion:row(-36,-32,14,-10,20,.12,28,'lõhkasid linnas'),arson:row(-36,-34,8,-10,14,.2,40,'süütasid põlema'),assault:row(-16,-28,8,-4,4,.06,14,'kallasid inimestele kallale'),
  shoplifting:row(-24,-12,12,-18,0,.1,21,'varastasid poest'),smuggling:row(-28,-4,16,-4,4,.2,21,'jäid salakaubaga vahele'),robbery:row(-36,-34,24,-10,14,.2,40,'röövisid'),
  speeding:row(-20,-8,2,0,2,.06,10,'kihutasid'),cropTheft:row(-12,-26,6,-6,0,.12,21,'varastasid naabri peenralt'),crash:row(-8,-12,0,-4,2,.04,10,'tegid avariisid'),vandalism:row(-18,-22,4,-4,2,.06,14,'lõhkusid asju'),
  redLight:row(-14,-6,0,0,0,.06,10,'sõitsid punasega'),resist:row(-30,-4,18,-4,10,.15,21,'hakkasid politseile vastu'),ram:row(-36,-10,18,-4,14,.15,28,'rammisid politseid'),hijack:row(-40,-36,20,-14,34,.4,60,'viisid lennuki ära'),
  // What follows
  arrest:row(-18,-6,10,-10,6,.12,28,'istusid kinni'),surrender:row(14,6,-8,0,0,.12,21,'andsid end politseile üles'),fine:row(-8,-2,0,-2,0,.08,14,'said trahvi'),'gift-send':row(0,22,0,2,2,.08,21,'tegid kingitusi'),
  'business-buy':row(2,4,0,16,4,.3,60,'ostsid firma'),
  paljastus:row(-6,-24,-10,-42,34,.5,28,'sinu kaksikelu tuli välja'), // B2119: arrested as one respected in business and at home in the underworld
  // The one number from before B2118, once: half of it is forgotten in three months.
  hero:row(26,40,0,8,8,0,90,'vana hea maine'),villain:row(-30,-40,16,-8,10,0,90,'vana halb maine')
}
// Pay, crimes and deeds that say nothing of a person, each with its reason.
export const none={benefit:'help from the state',exam:'a prize for a school exam',pickup:'things found lying about',police:'what an officer drops: the blow counts',santa:'a present',gift:'a present',blocks:'a game among friends',
  start:'the first money',carried:'money from before',interest:'the bank pays it to anybody',game:'an untagged change',server:'an untagged change','car-sell':'a sale of one\'s own thing','home-sale':'the same','furniture-sell':'the same',
  'crew-sell':'the same','business-close':'the same',test:'tests',explorer:'finding places',unseen:'the ledger\'s own',unsorted:'the ledger\'s own','casino-wheel':'the wheel of the day',
  npc:'the crime counts',officer:'the crime counts',floored:'the crime counts',down:'done to one',wreck:'the crime counts',fare:'its pay counts',job:'its pay counts',good:'its pay counts'}
// What a page may say by itself: nothing that pays, and only so often (ms). Everything else the server sees with its own eyes.
export const said={careful:120e3,crash:20e3,kaarsild:600e3}

export const fresh=()=>({}) // {act: [level 0..1, when]}
const act=k=>Object.hasOwn(acts,k)?acts[k]:null
export const level=(book,k,now)=>{const e=book[k];return e?e[0]*.5**(Math.max(0,now-e[1])/DAY/acts[k].half):0}
// One deed: the book with it. n: how big it is (1 a usual one, at most 3).
export function done(book,k,now,n=1){
  const a=act(k);if(!a||!(a.step>0))return book
  const was=level(book,k,now),step=1-(1-a.step)**Math.max(.2,Math.min(3,n))
  return {...book,[k]:[Math.round((was+(1-was)*step)*1e4)/1e4,now]}
}
// The five numbers, whole, -100..100 (fame 0..100).
export function scores(book,now){
  const sum=Object.fromEntries(keys.map(k=>[k,0]))
  for(const k in book){if(!act(k))continue;const l=level(book,k,now);for(const s of keys)sum[s]+=l*acts[k].to[s]}
  for(const s of keys)sum[s]=Math.round(100*Math.sign(sum[s])*(1-Math.exp(-Math.abs(sum[s])/soft)))||0
  sum.fame=Math.max(0,sum.fame);return sum
}
// What makes a direction what it is: [act, share] with the biggest first.
export const reasonsOf=(book,side,now,n=3)=>Object.keys(book).filter(act).map(k=>[k,Math.round(level(book,k,now)*acts[k].to[side]*10)/10]).filter(q=>Math.abs(q[1])>=.5).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,n)
// The old single score (-100..100) as a memory in the new book.
export const old=(score,now)=>!Number.isFinite(score)||Math.abs(score)<1?{}:{[score>0?'hero':'villain']:[Math.min(1,Math.abs(score)/100),now]}
// Forgets what weighs nothing any more; keeps the stored book small.
export const tidy=(book,now)=>Object.fromEntries(Object.entries(book).filter(([k])=>act(k)&&level(book,k,now)>.004))
