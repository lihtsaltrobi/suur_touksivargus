// B2117: "30 päeva kohvriga": the trading challenge after the old Drug Wars. Pure rules, played by the server (one run a player and
// week, everybody the same prices) and by the tests. All goods are made up: a name, a price and a size, nothing else. A day passes with
// every ride to another market. The money in it is the challenge's own and never touches a player's purse.
export const DAYS=30
export const goods={
  udu:{name:'Uduvatt',lo:12,hi:58,size:1},
  kiir:{name:'Kiirkorras',lo:70,hi:240,size:1},
  kuu:{name:'Kuuvalgus',lo:260,hi:820,size:2},
  sinine:{name:'Sinine Esmaspäev',lo:900,hi:2600,size:1},
  peegel:{name:'Peegeltolm',lo:1200,hi:4200,size:1},
  vaikus:{name:'Valge Vaikus',lo:5000,hi:13000,size:1},
  kuld:{name:'Kuldne Müra',lo:14000,hi:29000,size:1}
}
// taste: which goods go dearer here and which cheaper. far: a town outside Tallinn, watched less on the spot but more on the way.
export const markets={
  kopli:{name:'Kopli',home:true,cheap:'udu',dear:'peegel'},
  lasna:{name:'Lasnamäe',cheap:'kiir',dear:'kuu'},
  kesk:{name:'Kesklinn',cheap:'peegel',dear:'kuld'},
  nomme:{name:'Nõmme',cheap:'kuu',dear:'sinine'},
  tartu:{name:'Tartu',far:true,cheap:'sinine',dear:'kiir'},
  narva:{name:'Narva',far:true,cheap:'kuld',dear:'udu'},
  parnu:{name:'Pärnu',far:true,cheap:'vaikus',dear:'vaikus'}
}
const G=Object.keys(goods),M=Object.keys(markets)
export const START={cash:2000,debt:5000,room:60},RATE=.05,CREDIT=15000,HARD=15 // from day HARD the lender sends a man for an old debt
// A number 0…1 that hangs only on the run's seed and what is asked.
export function roll(seed,...keys){
  let h=2166136261
  for(const c of seed+':'+keys.join(':'))h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909)
  return ((h^h>>>16)>>>0)/4294967296
}
// What happened to a good in a market on a day: 'reid' (the police took the rest: dear), 'laev' (too much came: cheap) or ''.
export function eventOf(seed,day,m,g){const r=roll(seed,'e',day,m,g);return day<2?'':r<.035?'reid':r>.965?'laev':''}
// The price, or 0: nobody deals in it here today.
export function price(seed,day,m,g){
  const q=goods[g],e=eventOf(seed,day,m,g);if(!e&&roll(seed,'on',day,m,g)<.2)return 0
  const r=(roll(seed,'p',day,m,g)+roll(seed,'q',day,m,g))/2,taste=markets[m].cheap===g&&markets[m].dear!==g?.86:markets[m].dear===g&&markets[m].cheap!==g?1.16:1
  return Math.max(1,Math.round((q.lo+(q.hi-q.lo)*r)*taste*(e==='reid'?3+2*roll(seed,'k',day,m,g):e==='laev'?.25+.15*roll(seed,'k',day,m,g):1)))
}
// The rumour heard on a day: {m, g, e, day}; a third of them is wrong, and nothing says which.
export function rumour(seed,day){
  if(day>=DAYS)return null
  const real=[];for(const d of [day+1,day+2])if(d<=DAYS)for(const m of M)for(const g of G){const e=eventOf(seed,d,m,g);if(e)real.push({m,g,e,day:d})}
  const pick=(k,n)=>Math.floor(roll(seed,k,day)*n)
  if(real.length&&roll(seed,'true',day)<.67)return real[pick('which',real.length)]
  return {m:M[pick('fm',M.length)],g:G[pick('fg',G.length)],e:roll(seed,'fe',day)<.5?'reid':'laev',day:Math.min(DAYS,day+1+pick('fd',2))}
}
export const fresh=seed=>({seed:String(seed),day:1,at:'kopli',cash:START.cash,debt:START.debt,room:START.room,hp:100,bag:{},hid:{cash:0,bag:{}},meet:null,over:false,moves:0})
export const load=s=>G.reduce((n,g)=>n+(s.bag[g]||0)*goods[g].size,0)
export const worth=s=>G.reduce((n,g)=>n+(s.bag[g]||0)*(goods[g].lo+goods[g].hi)/2,0)
export const score=s=>Math.round(s.cash+s.hid.cash-s.debt)
export const board=s=>Object.fromEntries(G.map(g=>[g,price(s.seed,s.day,s.at,g)]))
const add=(bag,g,n)=>{const v=(bag[g]||0)+n;if(v>0)bag[g]=v;else delete bag[g]}
const whole=(n,most)=>Number.isFinite(n)?Math.max(0,Math.min(Math.floor(n),Math.floor(most))):0

// Whom one meets on the way: {k: 'politsei'|'roovel'|'konkurent'|'kott'|'leid'|'vola', …}. The fuller the bag, the likelier the police.
function meeting(s){
  const r=roll(s.seed,'m',s.day,s.at),far=markets[s.at].far,hot=s.day<4?0:.03+(far?.04:0)+.16*Math.min(1,load(s)/Math.max(60,s.room))
  if(s.debt>START.debt*1.5&&s.day>HARD&&s.day%4===0)return {k:'vola',n:Math.round(s.debt*.25)}
  if(r<hot)return {k:'politsei',n:1+Math.floor(roll(s.seed,'mn',s.day,s.at)*3)}
  if(s.day>3&&r<hot+.06)return {k:'roovel'}
  if(r<hot+.12&&load(s))return {k:'konkurent'}
  if(r>.93)return {k:'kott',room:20+10*Math.floor(roll(s.seed,'mr',s.day,s.at)*3),cost:Math.max(300,Math.round(s.cash*.12/50)*50)}
  if(r>.89)return {k:'leid',g:G[Math.floor(roll(s.seed,'mg',s.day,s.at)*4)],n:4+Math.floor(roll(s.seed,'mn',s.day,s.at)*8)}
  return null
}
export const answers={politsei:['jookse','viska','maksa'],roovel:['anna','jookse','voitle'],konkurent:['osta','voitle','lahku'],kott:['osta','ei'],leid:['vota','ei'],vola:['maksa','jookse']}
export const bribe=s=>Math.round(500*s.meet.n+worth(s)*.12)
const lose=(s,share)=>{for(const g of G)if(s.bag[g])add(s.bag,g,-Math.ceil(s.bag[g]*share))}
const pass=(s,n)=>{for(let i=0;i<n&&s.day<DAYS;i++){s.day++;s.debt=Math.round(s.debt*(1+RATE))}}
function hurt(s,n){
  s.hp-=n;if(s.hp>0)return false
  s.hp=60;s.cash=Math.round(s.cash*.7);lose(s,1);pass(s,2);return true
}
function answer(s,how){
  const q=s.meet,luck=roll(s.seed,'a',s.day,s.at,how);s.meet=null
  const heavy=.25*Math.min(1,load(s)/s.room)
  if(q.k==='politsei'){
    if(how==='viska'){lose(s,1);return 'visatud'}
    if(how==='maksa'){const n=Math.round(500*q.n+worth(s)*.12);if(s.cash>=n){s.cash-=n;return 'makstud'}how='jookse'}
    if(luck<.72-heavy-.05*q.n)return 'paasesid'
    lose(s,1);s.cash=Math.round(s.cash*.75);pass(s,1);return 'vahele'
  }
  if(q.k==='roovel'){
    if(how==='anna'){s.cash=Math.round(s.cash*.75);return 'andsid'}
    if(how==='jookse'){if(luck<.6-heavy/2)return 'paasesid';s.cash=Math.round(s.cash*.6);return hurt(s,20)?'haiglas':'kukkusid'}
    if(luck<.45){s.cash+=200+Math.round(600*roll(s.seed,'loot',s.day));return 'voitsid'}
    s.cash=Math.round(s.cash*.55);return hurt(s,40)?'haiglas':'kaotasid'
  }
  if(q.k==='konkurent'){
    if(how==='osta'){const n=Math.round(worth(s)*.08);if(s.cash>=n){s.cash-=n;return 'makstud'}how='lahku'}
    if(how==='voitle'){if(luck<.5)return 'voitsid';lose(s,.4);return hurt(s,35)?'haiglas':'kaotasid'}
    s.shut=s.day;return 'suletud'
  }
  if(q.k==='kott'){if(how==='osta'&&s.cash>=q.cost){s.cash-=q.cost;s.room+=q.room;return 'kott'}return 'ei'}
  if(q.k==='leid'){if(how!=='vota')return 'ei';const n=Math.min(q.n,Math.floor((s.room-load(s))/goods[q.g].size));if(n>0)add(s.bag,q.g,n);return n>0?'leid':'tais'}
  if(how==='maksa'){const n=Math.min(s.cash,q.n);s.cash-=n;s.debt-=n;return n<q.n&&hurt(s,30)?'haiglas':'makstud'}
  if(luck<.5)return 'paasesid'
  return hurt(s,45)?'haiglas':'kolakas'
}
// One move: {go}, {buy:[good,n]}, {sell:[good,n]}, {pay}, {borrow}, {hide:{cash|g,n}} (n below 0 takes back), {answer}, {end}.
// Changes s and returns {did, …} or {error}.
export function act(s,a){
  if(s.over)return {error:'Kolmkümmend päeva on läbi'}
  if(!a||typeof a!=='object')return {error:'Mida?'}
  s.moves++
  if(s.meet){if(!answers[s.meet.k].includes(a.answer))return {error:'Enne vasta'};const k=s.meet.k;return {did:'vastus',k,how:a.answer,end:answer(s,a.answer)}}
  if(a.end===true){s.over=true;return {did:'labi'}}
  if(a.go!==undefined){
    if(!Object.hasOwn(markets,a.go)||a.go===s.at)return {error:'Sinna ei saa'}
    if(s.day>=DAYS){s.over=true;return {did:'labi'}}
    pass(s,1);s.at=a.go;s.hp=Math.min(100,s.hp+4);s.meet=meeting(s);return {did:'soit'}
  }
  if(a.buy||a.sell){
    if(s.shut===s.day)return {error:'Konkurent hoiab turgu kinni. Tule homme'}
    const [g,k]=a.buy||a.sell;if(!Object.hasOwn(goods,g))return {error:'Sellist kaupa ei ole'}
    const p=price(s.seed,s.day,s.at,g);if(!p)return {error:'Täna siin seda ei liigu'}
    const n=a.buy?whole(k,Math.min(s.cash/p,(s.room-load(s))/goods[g].size)):whole(k,s.bag[g]||0)
    if(!n)return {error:a.buy?(s.cash<p?'Raha ei jätku':'Kohver on täis'):'Sul ei ole seda'}
    s.cash+=a.buy?-n*p:n*p;add(s.bag,g,a.buy?n:-n);return {did:a.buy?'ost':'muuk',g,n,sum:n*p}
  }
  if(!markets[s.at].home)return {error:'Seda saab ainult Koplis'}
  if(a.pay!==undefined){const n=whole(a.pay,Math.min(s.cash,s.debt));if(!n)return {error:'Raha ei jätku'};s.cash-=n;s.debt-=n;return {did:'maksid',sum:n}}
  if(a.borrow!==undefined){const n=whole(a.borrow,CREDIT-s.debt);if(n<=0)return {error:'Rohkem ta ei laena'};s.cash+=n;s.debt+=n;return {did:'laenasid',sum:n}}
  if(a.hide){
    const {g,n}=a.hide;if(!Number.isFinite(n))return {error:'Mida?'}
    if(g===undefined){const k=n>0?whole(n,s.cash):-whole(-n,s.hid.cash);if(!k)return {error:'Seda raha ei ole'};s.cash-=k;s.hid.cash+=k;return {did:k>0?'peitsid':'votsid',sum:Math.abs(k)}}
    if(!Object.hasOwn(goods,g))return {error:'Mida?'}
    const k=n>0?whole(n,s.bag[g]||0):-whole(-n,Math.min(s.hid.bag[g]||0,(s.room-load(s))/goods[g].size));if(!k)return {error:'Seda ei ole või ei mahu'}
    add(s.bag,g,-k);add(s.hid.bag,g,k);return {did:k>0?'peitsid':'votsid',g,n:Math.abs(k)}
  }
  return {error:'Mida?'}
}
// The week everybody plays the same run in: Mondays, Tallinn's winter time.
export const weekOf=now=>Math.floor((now+2*36e5-4*864e5)/(7*864e5))
