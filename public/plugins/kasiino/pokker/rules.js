// No-limit Texas hold'em as pure functions over plain JSON, with no DOM or Three.js, so node:test can load it.
// The server deals and runs the tables of the casino's poker room with these functions (B2070, server/casino-poker.mjs) and every
// page gets a view with the cards it may not see masked (viewOf).
export const SB=5,BB=10,BUY=100,SEATS=6,TURN=20000
// B1631: how long a bot thinks, the pause after a hand (longer after a showdown), how long a lone player waits for bots.
export const BOT=1200,LONE=4000,pause=h=>h?.end?.show.length?6000:3500
export const RANKS='23456789TJQKA',SUITS='shdc'
export const NAMES=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush']
const copy=o=>JSON.parse(JSON.stringify(o))
// x: B2234, a table with x times the blinds and the buy-in (the casino's VIP floor); left out at 1.
export const empty=(x=1)=>({seats:{},btn:-1,n:0,h:null,...x>1&&{x}})
export const unitOf=g=>g?.x||1
export const seatList=g=>Object.keys(g?.seats||{}).map(Number).sort((a,b)=>a-b)
// The first seat after from, wrapping round the table.
const after=(list,from)=>list.find(s=>s>from)??list[0]
const clockwise=(list,btn)=>[...list.filter(s=>s>btn),...list.filter(s=>s<=btn)]
export function shuffle(rand=Math.random){
  const d=[...RANKS].flatMap(r=>[...SUITS].map(s=>r+s))
  for(let i=d.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
  return d.join('')
}
// One 104-character deck string per hand: seat order[i] holds cards 2i and 2i+1, the board starts at card 12.
const at=(deck,i)=>deck.slice(i*2,i*2+2)
export function hole(h,seat){const i=h.order.indexOf(seat);return i<0?[]:[at(h.deck,i*2),at(h.deck,i*2+1)]}
export const board=h=>Array.from({length:h.b},(_,i)=>at(h.deck,12+i))
function five(cs){
  const r=cs.map(c=>RANKS.indexOf(c[0])).sort((a,b)=>b-a),flush=cs.every(c=>c[1]===cs[0][1])
  const count=new Map();for(const x of r)count.set(x,(count.get(x)||0)+1)
  const groups=[...count].sort((a,b)=>b[1]-a[1]||b[0]-a[0])
  let high=-1
  if(groups.length===5)high=r[0]-r[4]===4?r[0]:r[0]===12&&r[1]===3?3:-1
  const [a,b]=[groups[0][1],groups[1]?.[1]]
  const cat=high>=0&&flush?8:a===4?7:a===3&&b===2?6:flush?5:high>=0?4:a===3?3:a===2&&b===2?2:a===2?1:0
  const kick=high>=0?[high]:groups.map(g=>g[0])
  let score=cat
  for(let i=0;i<5;i++)score=score*13+(kick[i]??0)
  return score
}
// Best five of five to seven cards. A higher score wins, equal scores split.
export function rank(cards){
  let score=-1
  const n=cards.length,pick=(from,chosen)=>{
    if(chosen.length===5){score=Math.max(score,five(chosen));return}
    for(let i=from;i<=n-5+chosen.length;i++)pick(i+1,[...chosen,cards[i]])
  }
  pick(0,[])
  const cat=Math.floor(score/13**5)
  return {score,cat,name:NAMES[cat]}
}
// Main and side pots from what each seat paid this hand. Only seats still in (live) can win.
// Chips above the highest live stake (a folded big bet) join the last pot instead of vanishing.
export function pots(paid,live){
  const out=[],all=Object.values(paid)
  let prev=0
  for(const level of [...new Set(live.map(s=>paid[s]||0))].filter(x=>x>0).sort((a,b)=>a-b)){
    const amount=all.reduce((n,c)=>n+Math.min(c,level)-Math.min(c,prev),0)
    if(amount)out.push({amount,seats:live.filter(s=>(paid[s]||0)>=level)})
    prev=level
  }
  const rest=all.reduce((n,c)=>n+Math.max(0,c-prev),0)
  if(rest&&out.length)out.at(-1).amount+=rest
  else if(rest)out.push({amount:rest,seats:[...live]})
  return out
}
// Split each pot between its best hands. Odd chips go to the winners first clockwise from the button.
export function split(list,scores,order){
  const win={}
  for(const {amount,seats} of list){
    if(!seats.length)continue
    const top=Math.max(...seats.map(s=>scores[s]??0)),winners=order.filter(s=>seats.includes(s)&&(scores[s]??0)===top)
    const share=Math.floor(amount/winners.length)
    winners.forEach((s,i)=>{win[s]=(win[s]||0)+share+(i<amount-share*winners.length?1:0)})
  }
  return win
}
// Small and big blind seats for a hand: heads-up the button posts the small blind.
export function blinds(order,btn){const sb=order.length===2?btn:after(order,btn);return [sb,after(order,sb)]}
// Words for a player's best hand, for the HUD: "Paar · viied", "Maja · kuningad ja neljad", preflop "Äss ja kuningas · sama mast".
const WORD=['kaks','kolm','neli','viis','kuus','seitse','kaheksa','üheksa','kümme','poiss','emand','kuningas','äss']
const MANY=['kahed','kolmed','neljad','viied','kuued','seitsmed','kaheksad','üheksad','kümned','poisid','emandad','kuningad','ässad']
const many=i=>MANY[i],cap=t=>t[0].toUpperCase()+t.slice(1)
export function handName(cards){
  if(cards.length<2)return ''
  if(cards.length<5){
    const [a,b]=cards.map(c=>RANKS.indexOf(c[0])).sort((x,y)=>y-x)
    return a===b?'Paar käes · '+many(a):cap(WORD[a])+' ja '+WORD[b]+(cards[0][1]===cards[1][1]?' · sama mast':'')
  }
  const {score,cat}=rank(cards),k=[4,3].map(i=>Math.floor(score/13**i)%13)
  return ['Kõrge kaart · '+WORD[k[0]],'Paar · '+many(k[0]),'Kaks paari · '+many(k[0])+' ja '+many(k[1]),'Kolmik · '+many(k[0]),
    'Rida · kõrgeim '+WORD[k[0]],'Mast · kõrgeim '+WORD[k[0]],'Maja · '+many(k[0])+' ja '+many(k[1]),'Nelik · '+many(k[0]),
    k[0]===12?'Kuninglik mastirida':'Mastirida · kõrgeim '+WORD[k[0]]][cat]
}
// Draws still open with five or six cards known: four to a flush, or four ranks inside any five-rank straight window.
export function draws(cards){
  if(cards.length<5||cards.length>6)return ''
  const cat=rank(cards).cat,suits=[...SUITS].some(s=>cards.filter(c=>c[1]===s).length===4)
  const r=new Set(cards.map(c=>RANKS.indexOf(c[0])));if(r.has(12))r.add(-1)
  const straight=Array.from({length:10},(_,i)=>i-1).some(lo=>[0,1,2,3,4].filter(d=>r.has(lo+d)).length===4)
  const out=[cat<5&&suits&&'mastist',cat<4&&straight&&'reast'].filter(Boolean)
  return out.length?cap(out.join(' ja '))+' üks kaart puudu':''
}
// The exact shape of a table, checked by the server before it is shared and by clients before it is drawn.
// Anything else (extra keys, strings for numbers, foreign card codes) is refused, so nothing but these values reaches another screen.
export const CHIPS=1e9
const only=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k))
const int=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi
const stake=x=>int(x,0,CHIPS),flag=x=>x===0||x===1,time=x=>Number.isFinite(x)&&Math.abs(x)<1e14
const seatNo=x=>int(x,0,SEATS-1),SEAT_KEYS=['0','1','2','3','4','5']
const who=id=>int(id,1,CHIPS)||typeof id==='string'&&/^b[0-5]$/.test(id)
const seatsOf=(a,most)=>Array.isArray(a)&&a.length<=most&&a.every(seatNo)&&new Set(a).size===a.length
export const validDeck=d=>typeof d==='string'&&/^([2-9TJQKA][shdc]){52}$/.test(d)&&new Set(d.match(/../g)).size===52
// B1631: a deck as a page sees it from a server-run table: the cards it may not see are '??' (viewOf).
export const HIDDEN='??'
const validMasked=d=>typeof d==='string'&&/^([2-9TJQKA][shdc]|\?\?){52}$/.test(d)&&(c=>new Set(c).size===c.length)(d.match(/../g).filter(c=>c!==HIDDEN))
function validHand(h,masked){
  if(!only(h,['n','deck','order','btn','b','st','cur','min','turn','at','p','end'])||!int(h.n,1,CHIPS)||!(masked?validMasked(h.deck):validDeck(h.deck))||
    !seatsOf(h.order,SEATS)||h.order.length<2||!h.order.includes(h.btn)||![0,3,4,5].includes(h.b)||!int(h.st,0,4)||
    !stake(h.cur)||!stake(h.min)||!(h.turn===-1||h.order.includes(h.turn))||!time(h.at))return false
  if(!only(h.p,h.order.map(String))||Object.keys(h.p).length!==h.order.length||
    !Object.values(h.p).every(p=>only(p,['id','in','bet','f','a','ok'])&&who(p.id)&&stake(p.in)&&stake(p.bet)&&flag(p.f)&&flag(p.a)&&flag(p.ok)))return false
  const e=h.end
  return e===undefined||only(e,['t','win','show'])&&time(e.t)&&only(e.win,h.order.map(String))&&Object.values(e.win).every(stake)&&
    seatsOf(e.show,SEATS)&&e.show.every(s=>h.order.includes(s))
}
// masked: a page's view of a server-run table (some cards '??').
export function validTable(g,masked=false){
  return only(g,['seats','btn','n','h','x'])&&(g.x===undefined||int(g.x,2,100))&&only(g.seats,SEAT_KEYS)&&
    Object.values(g.seats).every(s=>only(s,['id','s','t'])&&who(s.id)&&stake(s.s)&&time(s.t))&&
    int(g.btn,-1,SEATS-1)&&int(g.n,0,CHIPS)&&(g.h==null||validHand(g.h,masked))
}
// B1631: the table as player id may see it: the board dealt so far, its own two cards and, after the hand, the cards shown
// at the showdown. Every other card of the deck is '??', so nobody can read another hand or the cards to come.
export function viewOf(g,id){
  const h=g?.h
  if(!h)return g
  const v=copy(g),seen=new Set()
  for(let i=0;i<h.b;i++)seen.add(12+i)
  h.order.forEach((s,i)=>{if(h.p[s]?.id===id&&id!=null||h.st===4&&h.end?.show.includes(s)){seen.add(2*i);seen.add(2*i+1)}})
  v.h.deck=Array.from({length:52},(_,i)=>seen.has(i)?at(h.deck,i):HIDDEN).join('')
  return v
}
// B1631: all chips on the table: the stacks behind and, while a hand runs, what each seat has put in it.
export const chipsOf=g=>Object.values(g?.seats||{}).reduce((n,s)=>n+s.s,0)+(g?.h&&g.h.st<4?Object.values(g.h.p).reduce((n,p)=>n+p.in,0):0)
export function sit(g,seat,id,chips,now){
  g=copy(g||empty())
  if(g.seats[seat]||!(seat>=0&&seat<SEATS)||g.h&&g.h.st<4&&g.h.order.includes(seat))return null
  g.seats[seat]={id,s:chips,t:now}
  return g
}
// Free seats, opposite sides first. Seats dealt into a running hand stay reserved until it ends.
export const free=g=>[0,3,1,4,2,5].filter(s=>!g?.seats?.[s]&&!(g?.h&&g.h.st<4&&g.h.order.includes(s)))
function pay(g,seat,amount){
  const p=g.h.p[seat],st=g.seats[seat],x=Math.max(0,Math.min(amount,st?.s||0))
  if(st)st.s-=x
  p.bet+=x;p.in+=x
  if(!st?.s)p.a=1
}
export function start(g,deck,now){
  g=copy(g)
  const order=seatList(g).filter(s=>g.seats[s].s>0)
  if(order.length<2)return null
  const btn=after(order,g.btn),[sb,bb]=blinds(order,btn)
  const x=unitOf(g),h=g.h={n:g.n+1,deck,order,btn,b:0,st:0,cur:0,min:BB*x,turn:-1,at:now,p:{}}
  for(const s of order)h.p[s]={id:g.seats[s].id,in:0,bet:0,f:0,a:0,ok:0}
  pay(g,sb,SB*x);pay(g,bb,BB*x)
  h.cur=Math.max(h.p[sb].bet,h.p[bb].bet)
  g.btn=btn;g.n++
  return proceed(g,bb,now)
}
// After any action: next player, next street, or the end of the hand.
function proceed(g,from,now){
  const h=g.h,live=h.order.filter(s=>!h.p[s].f)
  if(live.length<2)return finish(g,now)
  const active=live.filter(s=>!h.p[s].a),pending=active.filter(s=>!h.p[s].ok||h.p[s].bet<h.cur)
  if(pending.length&&!(active.length===1&&h.p[active[0]].bet>=h.cur)){
    h.turn=after(pending,from);h.at=now;return g
  }
  for(const s of h.order)Object.assign(h.p[s],{bet:0,ok:0})
  h.cur=0;h.min=BB*unitOf(g)
  if(active.length<2||h.st===3){h.b=5;return finish(g,now)}
  h.st++;h.b=[0,3,4,5][h.st]
  h.turn=after(active,h.btn);h.at=now
  return g
}
function finish(g,now){
  const h=g.h,live=h.order.filter(s=>!h.p[s].f),paid={},scores={},show=live.length>1
  for(const s of h.order)paid[s]=h.p[s].in
  if(show)for(const s of live)scores[s]=rank([...hole(h,s),...board(h)]).score
  const win=split(pots(paid,live),scores,clockwise(h.order,h.btn))
  for(const [s,x] of Object.entries(win))if(g.seats[s]&&g.seats[s].id===h.p[s].id)g.seats[s].s+=x
  h.st=4;h.turn=-1;h.end={t:now,win,show:show?live:[]}
  return g
}
// What the seat on turn may do: chips to call, the pot and the raise ladder (min-raise, pot, all-in as raise-to totals).
export function legal(g,seat){
  const h=g.h,p=h.p[seat],stack=g.seats[seat]?.s||0,pot=h.order.reduce((n,s)=>n+h.p[s].in,0)
  const toCall=Math.min(h.cur-p.bet,stack),max=p.bet+stack,min=Math.min(max,h.cur+h.min)
  const sizes=max>h.cur?[...new Set([min,Math.min(max,Math.max(min,h.cur+pot+h.cur-p.bet)),max])]:[]
  return {toCall,pot,sizes,stack}
}
// kind is fold, call (also check) or raise to a total bet of to. Returns the next table, or null when it is not this seat's turn.
export function act(g,seat,kind,to,now){
  if(!g?.h||g.h.st>3||g.h.turn!==seat)return null
  g=copy(g)
  const h=g.h,p=h.p[seat],max=p.bet+(g.seats[seat]?.s||0)
  if(kind==='fold')p.f=1
  else if(kind==='raise'&&max>h.cur){
    to=Math.min(max,Math.max(Math.floor(Number(to)||0),h.cur+h.min))
    pay(g,seat,to-p.bet)
    // A short all-in raise does not change the minimum raise, but everyone answers it again (simplified).
    if(to-h.cur>=h.min)h.min=to-h.cur
    h.cur=to
    for(const s of h.order)if(s!==seat)h.p[s].ok=0
  }else pay(g,seat,h.cur-p.bet)
  p.ok=1
  return proceed(g,seat,now)
}
// Between hands (B1631: moved here from index.js, the server deals with it too): busted seats stand up, bots join a lone
// player after LONE ms and leave when a second human sits. Returns the next table, or null when nothing changes.
export function deal(g,now,deck){
  const t=copy(g)
  for(const s of seatList(t))if(t.seats[s].s<=0)delete t.seats[s]
  const humans=seatList(t).filter(s=>typeof t.seats[s].id==='number'),robots=seatList(t).filter(s=>typeof t.seats[s].id==='string')
  if(humans.length!==1)for(const s of robots)delete t.seats[s]
  else if(robots.length<2&&now-t.seats[humans[0]].t>LONE){
    for(const s of free(t).slice(0,2-robots.length))t.seats[s]={id:'b'+s,s:BUY*unitOf(t),t:now}
  }
  return start(t,deck,now)||(JSON.stringify(t)===JSON.stringify(g)?null:t)
}
// A seat leaves: it folds, its chips already in the pot stay there, the seat is freed. The caller pays out the stack.
export function leave(g,seat,now){
  g=copy(g)
  const h=g.h,p=h?.p[seat]
  delete g.seats[seat]
  if(h&&h.st<4&&p&&!p.f){
    p.f=1;p.ok=1
    if(h.turn===seat)return proceed(g,seat,now)
    if(h.order.filter(s=>!h.p[s].f).length<2)return finish(g,now)
  }
  return g
}
// An idle player checks when nothing is owed, otherwise folds.
export function timeout(g,now){
  const h=g?.h
  if(!h||h.st>3||now<h.at+TURN)return null
  return act(g,h.turn,h.cur>h.p[h.turn].bet?'fold':'call',0,now)
}
// Monte Carlo share of the pot won against random hands.
export function equity(mine,known,opponents,rand=Math.random,n=150){
  const used=new Set([...mine,...known]),pool=shuffle(()=>0).match(/../g).filter(c=>!used.has(c))
  const need=5-known.length+2*opponents
  let total=0
  for(let k=0;k<n;k++){
    for(let i=0;i<need;i++){const j=i+Math.floor(rand()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]]}
    const b=[...known,...pool.slice(0,5-known.length)],me=rank([...mine,...b]).score
    let lost=false,ties=0
    for(let o=0;o<opponents&&!lost;o++){
      const x=5-known.length+2*o,s=rank([pool[x],pool[x+1],...b]).score
      if(s>me)lost=true;else if(s===me)ties++
    }
    if(!lost)total+=1/(ties+1)
  }
  return total/n
}
// A simple bot: hand strength against the field, pot odds when facing a bet, a little randomness.
export function botMove(g,seat,rand=Math.random){
  const h=g.h,L=legal(g,seat),opponents=h.order.filter(s=>s!==seat&&!h.p[s].f).length
  const eq=equity(hole(h,seat),board(h),Math.min(3,opponents),rand,120),fair=1/(opponents+1),r=rand()
  const strong=eq>fair*1.45+r*.15,odds=L.toCall/(L.pot+L.toCall||1)
  if(L.sizes.length&&(strong&&(L.toCall<L.pot||eq>fair*1.8)||!L.toCall&&r<.07))return ['raise',L.sizes[eq>fair*1.8&&r>.5?Math.min(1,L.sizes.length-1):0]]
  if(!L.toCall||eq>odds+.04-r*.08)return ['call',0]
  return ['fold',0]
}
