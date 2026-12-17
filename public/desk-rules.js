// B867: programming work at the Industry62 desks. The tickets are made up and stay in
// the game: nothing here talks to a real tracker. Pure rules, tested in desk.test.mjs.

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

// Pays once for each ticket. done: ids of finished tickets.
export function submit(ticket,choice,done,stats){
  if(done.includes(ticket.id)||!passed(check(ticket,choice)))return 0
  done.push(ticket.id);stats.money+=ticket.pay;return ticket.pay
}
export const known=list=>Array.isArray(list)?tickets.map(t=>t.id).filter(id=>list.includes(id)):[]

// The chairs by the free computers, in the office's own frame (see office() in city.js). The eighth desk is Kadri's (B1056).
export const desks=[-1,1].flatMap(d=>[4,8,12,16].map(i=>[-1,d*(i-1)])).slice(0,7)
