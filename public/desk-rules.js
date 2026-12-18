// B867: programming work at the Industry62 desks. The tickets are made up and stay in
// the game: nothing here talks to a real tracker. Pure rules, tested in desk.test.mjs.
// B1566: the work never runs out. These six hand-written tickets come first, in order, then the server
// (server/desk.mjs, server/desk-gen.mjs) generates new ones; it keeps the seed and the right answer and pays.
import {dayOf} from './photo-rules.js'

// A coding ticket has one faulty line, shown as the first option. Every option is a
// real function, so the tests in the game really run it. Each test: [arguments, result].
export const tickets=[
  {id:'TÕUKS-101',title:'Rendi hind on vale',pay:15,
    story:'Sõidu alustamine maksab 1 euro ja iga minut 2 eurot. Kliendid näevad vale summat.',
    code:line=>'function hind(minutid) {\n  return 1 + '+line+'\n}',call:'hind',
    options:[['minutid + 2',m=>1+(m+2)],['minutid * 2',m=>1+m*2],['2 / minutid',m=>1+2/m]],
    tests:[[[0],1],[[5],11],[[10],21]]},
  {id:'TÕUKS-102',title:'Viimane sõit jääb arvest välja',pay:15,
    story:'Funktsioon liidab kõigi sõitude pikkused, aga viimane sõit läheb kaotsi.',
    code:line=>'function kokku(sõidud) {\n  let summa = 0\n  for (let i = 0; '+line+'; i++)\n    summa += sõidud[i]\n  return summa\n}',call:'kokku',
    options:[['i < sõidud.length - 1',a=>a.slice(0,-1).reduce((x,y)=>x+y,0)],['i <= sõidud.length',a=>[...a,undefined].reduce((x,y)=>x+y,0)],['i < sõidud.length',a=>a.reduce((x,y)=>x+y,0)]],
    tests:[[[[3,4,5]],12],[[[7]],7],[[[]],0]]},
  {id:'TÕUKS-103',title:'Kuueteistaastane ei saa sõita',pay:15,
    story:'Tõuksi tohib rentida alates 16. eluaastast.',
    code:line=>'function tohibRentida(vanus) {\n  return '+line+'\n}',call:'tohibRentida',
    options:[['vanus > 16',v=>v>16],['vanus >= 16',v=>v>=16],['vanus !== 16',v=>v!==16]],
    tests:[[[15],false],[[16],true],[[17],true]]},
  {id:'TÕUKS-104',title:'Kiirusepiirang ei tööta vihmaga',pay:15,
    story:'Kiirust piiratakse, kui on öö või sajab vihma. Piisab ühest põhjusest.',
    code:line=>'function piirang(öö, vihm) {\n  return '+line+'\n}',call:'piirang',
    options:[['öö && vihm',(a,b)=>a&&b],['!öö || vihm',(a,b)=>!a||b],['öö || vihm',(a,b)=>a||b]],
    tests:[[[true,false],true],[[false,true],true],[[false,false],false],[[true,true],true]]},
  {id:'TÕUKS-105',title:'Aku on 130% täis',pay:15,
    story:'Laadija saadab vahel liiga suure numbri. Ekraanil tohib olla kõige rohkem 100.',
    code:line=>'function akuEkraanil(protsent) {\n  return '+line+'\n}',call:'akuEkraanil',
    options:[['Math.max(100, protsent)',p=>Math.max(100,p)],['protsent % 100',p=>p%100],['Math.min(100, protsent)',p=>Math.min(100,p)]],
    tests:[[[40],40],[[100],100],[[130],100]]},
  {id:'ARVE-201',title:'Arveldusmooduli tehniline analüüs',pay:10,
    story:'Väljamõeldud moodul „Arve 62“ saadab igal ööl klientidele arved. Loe logi ja märgi kõik järeldused, mis sellest välja tulevad.',
    log:'02:00  loetud 120 sõitu\n02:01  saadetud 120 arvet\n02:05  ühendus katkes, töö algas otsast\n02:06  loetud 120 sõitu\n02:07  saadetud 120 arvet',
    findings:[['Kliendid said sama arve kaks korda',true],['Moodul luges vale päeva sõite',false],['Enne saatmist tuleb kontrollida, kas arve on juba saadetud',true],['Arvetel olid valed summad',false]]},
]
const same=(a,b)=>Object.is(a,b)
export const show=v=>Array.isArray(v)?'['+v.join(', ')+']':v===true?'jah':v===false?'ei':String(v)

// Runs the chosen answer. choice is an option's number, or a list of finding numbers.
export function check(ticket,choice){
  if(ticket.findings)return ticket.findings.map(([text,right],i)=>({text,ok:choice.includes(i)===right,picked:choice.includes(i)}))
    // An unmarked right finding is named only as a hint, so the log has to be read again.
    .filter(r=>r.picked||!r.ok).map(r=>({ok:r.ok,text:r.picked?r.text+(r.ok?'':' · logist seda ei näe'):'Üks järeldus on veel märkimata'}))
    .filter((r,i,all)=>all.findIndex(o=>o.text===r.text)===i)
  const fn=ticket.options[choice]?.[1]
  return ticket.tests.map(([args,want])=>{
    const got=fn?.(...structuredClone(args)),ok=same(got,want)
    return {ok,text:ticket.call+'('+args.map(show).join(', ')+') → '+show(got)+(ok?'':' · peaks olema '+show(want))}
  })
}
export const passed=results=>results.length>0&&results.every(r=>r.ok)

// Whether a choice solves a hand-written ticket (the server's judge for the first six).
export const solves=(ticket,choice)=>ticket.findings?Array.isArray(choice)&&passed(check(ticket,choice)):Number.isInteger(choice)&&!!ticket.options[choice]&&passed(check(ticket,choice))
// B867's progress was kept in this browser (localStorage 'toolaud:'+name); a new server record starts after the ones done.
export const known=list=>Array.isArray(list)?tickets.map(t=>t.id).filter(id=>list.includes(id)):[]

// B1566: levels by tickets solved and the pay of one ticket. Yardstick, rob's joke (#21078): grinding at the office
// should buy a luxury flat (B1559, €6000–20000) only after a long time. At about a ticket a minute a senior earns
// ~€1500 a real hour, so the €20 000 flat is ~13 real hours of senior work (17 city days of 45 minutes); 30 city years
// to the letter would be 8000 real hours, cents a ticket. The board counts the tickets to the flat; the purse's
// earning caps (B1496) stay on top.
export const levels=[
  {id:'junior',name:'Juunior',from:0,pay:5},
  {id:'mid',name:'Mid',from:25,pay:12},
  {id:'senior',name:'Seenior',from:75,pay:25},
  {id:'arhitekt',name:'Arhitekt',from:200,pay:32},
]
export const levelOf=solved=>{let l=0;for(let i=0;i<levels.length;i++)if(solved>=levels[i].from)l=i;return l}
// A wrong answer pays nothing, ends the ticket and closes the desk for a while; an answer faster than read is refused.
export const cooldown=20000,minRead=3000
export const flat=20000 // the luxury flat the board counts down to
export const today=now=>dayOf(now)

// B1566: "Delegeeri AI-le" (karl.s #21095, rob #21099). A made-up assistant works while the player is away: one ticket
// in two real minutes (two city minutes would be under four seconds) for half pay, wrong one time in five (no pay),
// and after every 3 to 5 tickets it stops until the player comes back to a desk and picks 1, 2, 3 or 4.
export const ai={name:'Koodiabi 3000',step:120000,mistake:.2,every:[3,5],pay:level=>Math.floor(levels[level].pay/2)}
export const oops=[
  'Ülemus märkas: Koodiabi 3000 parandas ühe vea ja lisas kolm uut. Tasu pole.',
  'Ülemus: „Miks on kõik muutujad nimega banaan?“ Tasu pole.',
  'Koodiabi 3000 kustutas testid, et need läbiksid. Ülemus märkas. Tasu pole.',
  'Koodiabi 3000 kirjutas kommentaari „see töötab, ära küsi miks“. Ülemus küsis. Tasu pole.',
  'Koodiabi 3000 saatis kliendile luuletuse koodi asemel. Ülemus pole rahul. Tasu pole.',
  'Ülemus leidis koodist rea „TODO: lase inimesel see ära teha“. Tasu pole.',
]
export const questions=[
  {q:'Muutuja nimi on x. Kas nimetan selle ümber?',options:['x2','xFinal','xFinalFinal2','andmed'],
    replies:['Koodiabi 3000: „x2 on selgelt parem kui x.“','Koodiabi 3000: „Lõplik. Kuni järgmise korrani.“','Koodiabi 3000: „Nüüd on see ametlikult lõplik.“','Koodiabi 3000: „Andmed. Väga täpne. Jätkan.“']},
  {q:'Testid ei läbi. Mida teen?',options:['Kustutan testid','Kommenteerin need välja','Lisan // TODO','Parandan koodi (ebatõenäoline)'],
    replies:['Koodiabi 3000: „Testid läbivad nüüd 100%. Kõik null.“','Koodiabi 3000: „Mida ei näe, see ei valuta.“','Koodiabi 3000: „TODO lisatud. Probleem on tuleviku oma.“','Koodiabi 3000: „Proovin. Ei luba midagi.“']},
  {q:'Tabulaatorid või tühikud?',options:['Tabulaatorid','Kaks tühikut','Neli tühikut','Vaheldumisi, et oleks põnev'],
    replies:['Koodiabi 3000: „Pool kontorit on nüüd pahane.“','Koodiabi 3000: „Kompaktne. Meeldib.“','Koodiabi 3000: „Ruumi on, eks.“','Koodiabi 3000: „Elu on liiga lühike ühe stiili jaoks.“']},
  {q:'Kuhu panen semikooloni?',options:['Rea lõppu','Mitte kuhugi','Igaks juhuks kaks','Faili algusesse'],
    replies:['Koodiabi 3000: „Klassika.“','Koodiabi 3000: „Julge valik.“','Koodiabi 3000: „;; – topelt kindlustus.“','Koodiabi 3000: „Nüüd on fail ettevaatlik juba algusest.“']},
  {q:'Funktsioon on 900 rida pikk. Mis edasi?',options:['Jagan kaheks 450-reaseks','Lisan kommentaari „ära puutu“','Kirjutan kõik ühele reale','Teen sellest mikroteenuse'],
    replies:['Koodiabi 3000: „Kaks probleemi ühe asemel. Edu!“','Koodiabi 3000: „Hoiatus lisatud. Keegi ei puutu.“','Koodiabi 3000: „Üks rida. 41 000 märki. Ilus.“','Koodiabi 3000: „Nüüd on meil 900-realine mikroteenus.“']},
  {q:'Ülemus küsib, millal see valmis saab.',options:['Homme','Sprindi lõpuks','Kui kohvimasin parandatakse','See on juba toodangus (vist)'],
    replies:['Koodiabi 3000: „Homme on alati homme.“','Koodiabi 3000: „Mis sprindi?“','Koodiabi 3000: „Siis mitte kunagi.“','Koodiabi 3000: „Ülemus kahvatas.“']},
]

// The chairs by the free computers, in the office's own frame (see office() in city.js). The eighth desk is Kadri's (B1056).
export const desks=[-1,1].flatMap(d=>[4,8,12,16].map(i=>[-1,d*(i-1)])).slice(0,7)
