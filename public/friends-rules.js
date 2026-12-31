// B1503: influential friends. A player whose party won the last weekly election (election-rules.js) and who voted or
// handed out leaflets for it that week sits in the Riigikogu; its three busiest leafleters are ministers. While the
// server says so, the phone's 🤝 Sõbrad app lists four made-up friends: a ride in their flashy car to a far town
// (the taxi's way and its K fast-forward, free), a perk or two a day, and the day's bill (eelnõu) with what each
// of them wants you to vote. Vote against a friend and he is offended for a game day. A parody of cronyism with
// made-up people, cars and plates only: no real person, politician or party. Pure rules for the server, the client
// and the tests.
import {dayMs,cityEpoch} from './clock.js'
import {local} from './election-rules.js'

// ministers: how many of the winning party's busiest leafleters are ministers. rides: free rides a game day.
// cash: the envelope (once a Tallinn day). B2248: a friend thanks for a vote only when the bill ends the way he wanted, at the end of the game
// day: bonus, or behind when his side was the smaller one as you voted. The other `house` members: so many for and against as the day begins,
// `open` not decided until its end. seats: so many of those vote as you do. was: the sums before the new terms (server/money.mjs passive).
export const rules={ministers:3,rides:8,cash:60,bonus:10,behind:15,offended:dayMs,house:101,open:15,least:37,seats:{mp:3,minister:5},was:{cash:150,bonus:50}}
export const cashOf=(now,from=0)=>now<from?rules.was.cash:rules.cash
// The house of a day from one draw, and its count: calls [{yes, seats}] are the players' votes, rand() decides the rest at the end.
export function houseOf(rand){const sure=rules.house-rules.open,yes=rules.least+Math.floor(rand()*(sure-2*rules.least+1));return {yes,no:sure-yes}}
export function countOf(h,calls=[],rand=null){
  let {yes,no}=h,open=rules.open
  for(const c of calls){const n=Math.min(open,c.seats);open-=n;if(c.yes)yes+=n;else no+=n}
  if(rand)for(;open>0;open--)if(rand()<.5)yes++;else no++
  return {yes,no,open}
}
export const passed=c=>c.yes>c.no
export const thanks=(c,yes)=>(yes?c.yes<c.no:c.no<c.yes)?rules.behind:rules.bonus
export const portfolios=['Tõukside minister','Kringli- ja kohviminister','Kajakaasjade minister']
export const officeTitle=o=>!o?'':o.kind==='minister'?portfolios[o.seat]||portfolios[0]:'Riigikogu liige'

// The game day (45 real minutes, clock.js) as a key, and when it ends.
export const gameDay=now=>Math.floor((now-cityEpoch)/dayMs)
export const dayKey=now=>'g'+gameDay(now)
export const dayEnds=now=>cityEpoch+(gameDay(now)+1)*dayMs
// A perk's cap runs per game day, the cash envelope per Tallinn calendar day.
export const capKey=(perk,now)=>perk==='cash'?'d'+local(now).day:dayKey(now)

// The friends. car: a vehicle type of motion.js, its paint and a made-up vanity plate. perk: one of perks or null.
export const friends=[
  {id:'olev',name:'Olev Kilumägi',role:'ärimees',about:'Kilukarbi AS ja Kilumäe Kinnisvara',
    car:{type:'Saloon',color:0x111216,plate:'KILU 1',label:'must limusiin'},perk:'cash',
    hello:['Sõber! Saadan kohe auto. Ise ka tulen, mul on niikuinii koosolek autos.','Minister! Ma just mõtlesin sinust. Juhuslikult. Auto tuleb.'],
    chat:['Kas sa tead, mis on kilu ja kinnisvara ühine joon? Mõlemad on karbis.','Muide, see eelnõu kilukarpide kohta… ei, ei, ma ei räägi tööst.',
      'Mu raamatupidaja ütleb, et sõprus on kõige parem investeering. Ta on muidu väga kuiv mees.','Vaata, see maja seal. Minu. See ka. Seda mitte. Veel.',
      'Kui keegi küsib, siis me arutasime jalgpalli.'],
    arrive:'Kohal! Kui keegi küsib, oli see töövisiit.',pleased:'Hea hääletus! Ma ei unusta sõpru.',
    offended:'Ma arvasin, et oleme sõbrad… Kilu enam ei saa.'},
  {id:'kevin',name:'Kevin Kõrvaklapp',role:'popstaar',about:'hitt „Armastus bussipeatuses“',
    car:{type:'Sport',color:0xff4fa3,plate:'HITT 7',label:'roosa sportauto'},perk:null,
    hello:['Jou! Ma olen kohe seal, fännid jooksevad ainult natuke järel.','Minister, beibi! Hüppa peale, ma panen uue singli mängima.'],
    chat:['See on mu uus singel. Refrään on ainult „ää-ää-ää“, aga see läheb raadiosse.','Kas sa tead, kui raske on olla kuulus? Ma ka ei tea, ma ei ole kunagi proovinud teisiti.',
      'Mu mänedžer ütleb, et poliitikaga sõbrustamine on hea pilt. Naerata, siin on fotograaf.','Järgmine album on sinust. Pealkiri: „Sõber eelarves“.',
      'Ära muretse kiiruse pärast, mu autol on autogrammiga trahvikaitse. Nali! Peaaegu.'],
    arrive:'Kohal, beibi! Fännid jäid Tallinnasse.',pleased:'Sa oled mu lemmikminister! Saad singli tasuta.',
    offended:'Ma arvasin, et oleme sõbrad… Kustutan su oma fännklubist.'},
  {id:'mati',name:'Mati Mudaklapp',role:'rallisõitja',about:'kolmekordne Kruusa-Kalevi karikas',
    car:{type:'SUV',color:0x5b6a2e,plate:'KRUUS',label:'mudane maastur'},perk:'wanted',
    hello:['Tere-tere! Sõidan otse üle põllu, nii on kiirem.','Kinnita turvavöö kaks korda. Ma tulen!'],
    chat:['Paremale kolm, vasakule kaks, hüpe… ah, see oli bussipeatus.','Asfalt on igav. Kruus on elu.',
      'Mul on Kadrioru tuttav. Ta ei tea seda veel, aga on.','Kui ma ütlen „hoia kinni“, siis on juba hilja.',
      'Kiiruspiirang on soovitus. Nii ütles mu kartingitreener, kui ma olin kaheksa.'],
    arrive:'Kohal! Mudaplekid on kingitus.',pleased:'Õige hääl! Nüüd loeme, kas teisi on ka.',
    offended:'Ma arvasin, et oleme sõbrad… Kruusa sa minult enam ei saa.'},
  {id:'helgi',name:'Helgi Mullivann',role:'spaahotelli omanik',about:'Mullivanni Spaa ja Puhkekeskus',
    car:{type:'Crossover',color:0xf3efe6,plate:'MULL 1',label:'pärlvalge maastur'},perk:'spa',
    hello:['Kullake! Mu autojuht on teel, rätik on soojendatud.','Minister! Tulen ise, juuksed on niikuinii märjad.'],
    chat:['Iga riigikogulane vajab mullivanni. Nii on kirjas põhiseaduses. Peaaegu.','Kas sa tead, et mu saunas on kolm leiliruumi ja üks nõupidamisruum? Aurune.',
      'Ma ei sekku poliitikasse. Ma lihtsalt hoian vee sooja.','Pensionärid tahavad tasuta mullivanni. Mina tahan, et neil oleks seda, mida nad tahavad. Ja kassat.',
      'See auto lõhnab eukalüpti järele. Ma pesen seda leiliga.'],
    arrive:'Kohal, kullake! Hommikumantel on pakiruumis.',pleased:'Sa oled kuldne! Hoian pöialt, et see läbi läheb.',
    offended:'Ma arvasin, et oleme sõbrad… Mullivann on sinu jaoks suletud.'}
]
export const friendOf=id=>friends.find(f=>f.id===id)
// The perks. Each runs once per its cap (capKey). cash is paid by the server; wanted and spa are the client's own
// state (wanted level and health live in the browser), so the server only keeps the daily count.
export const perks={
  cash:{label:'💌 Ümbrik',text:'natuke raha sõbralikult · kord päevas',line:'Väike ümbrik, puhtalt sõbralik. Kviitungit pole vaja.'},
  wanted:{label:'🚔 Kadrioru tuttav',text:'politsei unustab ühe tärni või kaotab ühe asja sinu toimikust · kord mängupäevas',line:'Mul on Kadrioru tuttav… Üks tärn läks kaduma.'},
  spa:{label:'🧖 Spaapakett',text:'tervis täis · kord mängupäevas',line:'Mullivann, savimask ja kurgiviilud. Oled nagu uus.'}
}

// Far places to be driven to: towns of the country map (server/country.json.gz) and the Varbola school, where
// Kaarel and Andrus play (varbola-court-rules.js). No Kuressaare: the taxi's way does not take the ferry.
export const places=[
  {id:'varbola',name:'Varbola',x:-15600,z:43850,kind:'place'},
  {id:'polva',name:'Põlva',x:138843,z:150366,kind:'town'},
  {id:'voru',name:'Võru',x:136991,z:174425,kind:'town'},
  {id:'tartu',name:'Tartu',x:117951,z:115110,kind:'town'},
  {id:'parnu',name:'Pärnu',x:-12268,z:117232,kind:'town'},
  {id:'narva',name:'Narva',x:196477,z:-339,kind:'town'},
  {id:'viljandi',name:'Viljandi',x:51256,z:118752,kind:'town'},
  {id:'haapsalu',name:'Haapsalu',x:-68063,z:55676,kind:'town'},
  {id:'otepaa',name:'Otepää',x:105657,z:151197,kind:'town'}
]
export const placeOf=id=>places.find(q=>q.id===id)

// The bills, one a game day in turn. wish: friend -> true (poolt) or false (vastu); two friends each, often at odds.
export const bills=[
  {id:'kilu',title:'Kilukarpide käibemaks nulli',wish:{olev:true,helgi:false}},
  {id:'kruus',title:'Kõik kruusateed asfaldi alla',wish:{olev:true,mati:false}},
  {id:'mull',title:'Tasuta mullivann igale pensionärile',wish:{helgi:true,olev:false}},
  {id:'laul',title:'Igas bussipeatuses mängib popmuusika',wish:{kevin:true,helgi:false}},
  {id:'kiirus',title:'Maanteel kiiruspiirang 150',wish:{mati:true,kevin:false}},
  {id:'kajakas',title:'Kajakatele hääleõigus',wish:{kevin:true,mati:false}}
]
export const billOf=now=>bills[(gameDay(now)%bills.length+bills.length)%bills.length]
// Who a vote pleases and who it offends.
export function judge(bill,yes){
  const pleased=[],offended=[]
  for(const [id,want] of Object.entries(bill.wish))(want===yes?pleased:offended).push(id)
  return {pleased,offended}
}
export const offendedNow=(until,now)=>Number.isFinite(until)&&until>now

// What a friend says while driving: a line every few seconds, in turn from a start that differs per ride.
export const chatter=(f,i)=>f.chat[(i%f.chat.length+f.chat.length)%f.chat.length]
