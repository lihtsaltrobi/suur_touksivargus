// B2081: blackjack, pure: the cards, what a hand counts, what one may do, when the dealer draws, what comes back, the hours of a round. For the server
// (server/casino-blackjack.mjs), the page (plugins/kasiino/blackjack/), the simulation (dev/casino-blackjack-sim.mjs) and the tests.
//
// Six decks, shuffled anew for every round: no card is remembered from one round to the next, so counting them tells nothing. The dealer draws to 17
// and stands on every 17, looks for a blackjack at once and takes no insurance. A blackjack pays 3:2, half a euro is rounded down. One may double on any two
// cards, also after a split, and split a pair of the same rank once; split aces get one card each.
//
// A round r: {hands:[{key, seat, i (0, or 1 for the second hand of a split), n (its bet), cards, end, split?, double?}], dealer:[cards]}, plain JSON.
// A card is its rank and suit, 'Ah', 'Td'. end: '' still playing, 'stand', 'bust', 'bj' (blackjack), 'stop' (the dealer has one). A bet lies on 'k0' (the hand),
// 'k1' (the second of a split), 'd0' or 'd1' (what doubled them).
export const DECKS=6,SHOE=DECKS*52,RANKS='23456789TJQKA',SUITS='shdc',HIDDEN='??'
// Milliseconds: from the first chip till the cards are dealt; for each decision; what is left when all who bet are ready and others at the table are not.
export const BETS=20000,THINK=20000,HURRY=6000
export const cards=[...RANKS].flatMap(r=>[...SUITS].map(s=>r+s))
const place=new Map(cards.map((c,i)=>[c,i])),value=Object.fromEntries([...RANKS].map(r=>[r,r==='A'?11:+r||10]))
export const validDeck=d=>Array.isArray(d)&&d.length<=SHOE&&d.every(c=>place.has(c))
export const worth=c=>value[c[0]]||0
// {n, soft: an ace counts 11}. A card that lies face down counts nothing.
export function total(list){
  let n=0,aces=0
  for(const c of list){const v=worth(c);n+=v;if(v===11)aces++}
  while(n>21&&aces){n-=10;aces--}
  return {n,soft:aces>0}
}
export const natural=list=>list.length===2&&total(list).n===21

// ---- The server's part. pick(n): a whole number below n by chance.
// One of the cards that are not on the table yet, each alike: the same as the next one of a well shuffled shoe, and nobody has to keep the shoe.
const seen=new Uint8Array(52)
function draw(r,pick){
  if(r.deck?.length)return r.deck.shift() // a test's own cards
  seen.fill(0);let left=SHOE
  for(const c of r.dealer){seen[place.get(c)]++;left--}
  for(const h of r.hands)for(const c of h.cards){seen[place.get(c)]++;left--}
  let k=pick(left),i=0;while(k>=DECKS-seen[i]){k-=DECKS-seen[i];i++}
  return cards[i]
}
// The hand whose turn it is, or undefined.
export const current=r=>r.hands.find(h=>!h.end)
// Nobody decides any more: the dealer draws, if there is a hand left to beat.
function finish(r,pick){
  if(current(r))return r
  if(r.hands.some(h=>h.end==='stand'))while(total(r.dealer).n<17)r.dealer.push(draw(r,pick))
  delete r.deck;return r
}
// bets: [{key, seat, n}]. From the dealer's left, which is the players' right: one card each, one open for the dealer, a second round, the dealer's face down.
export function deal(bets,pick,deck){
  const r={hands:[...bets].sort((a,b)=>b.seat-a.seat).map(({key,seat,n})=>({key,seat,i:0,n,cards:[],end:''})),dealer:[],...deck&&{deck:[...deck]}}
  for(let k=0;k<2;k++){for(const h of r.hands)h.cards.push(draw(r,pick));r.dealer.push(draw(r,pick))}
  const over=natural(r.dealer);for(const h of r.hands)h.end=natural(h.cards)?'bj':over?'stop':''
  return finish(r,pick)
}
export const canDouble=h=>!h.end&&h.cards.length===2
export const canSplit=h=>!h.end&&!h.split&&h.cards.length===2&&h.cards[0][0]===h.cards[1][0]
export const deeds=['hit','stand','double','split']
// What the player `key` does with the hand whose turn it is: {r, more?: the further bet}, or null when it cannot be done. r is changed.
export function act(r,key,what,pick){
  const h=current(r);if(!h||h.key!==key)return null
  let more
  const take=()=>{h.cards.push(draw(r,pick));const {n}=total(h.cards);if(n>21)h.end='bust';else if(n===21)h.end='stand'}
  if(what==='stand')h.end='stand'
  else if(what==='hit')take()
  else if(what==='double'&&canDouble(h)){take();h.end||='stand';h.double=true;more={on:'d'+h.i,n:h.n}}
  else if(what==='split'&&canSplit(h)){
    const second={key,seat:h.seat,i:1,n:h.n,cards:[h.cards.pop()],end:'',split:true},aces=second.cards[0][0]==='A'
    h.split=true;r.hands.splice(r.hands.indexOf(h)+1,0,second);more={on:'k1',n:h.n}
    for(const q of [h,second]){q.cards.push(draw(r,pick));if(aces||total(q.cards).n===21)q.end='stand'}
  }else return null
  return {r:finish(r,pick),...more&&{more}}
}
// Too late, or gone: the hand stands.
export function stand(r,key,pick){const h=current(r);if(h?.key===key)h.end='stand';return finish(r,pick)}
// 'bj', 'win', 'push' or 'lose' of a hand once the round is over.
export function result(r,h){
  if(h.end==='bust')return 'lose'
  const over=natural(r.dealer);if(h.end==='bj')return over?'push':'bj'
  if(over)return 'lose'
  const a=total(h.cards).n,b=total(r.dealer).n;return b>21||a>b?'win':a===b?'push':'lose'
}
export const backOf=(what,n)=>what==='bj'?n+Math.floor(n*1.5):what==='win'?n*2:what==='push'?n:0
export function pays(r,b){const h=r.hands.find(h=>h.key===b.key&&h.i===+b.on[1]);return h?backOf(result(r,h),b.n):0}
// What a page may see while the round is played: the dealer's second card lies face down.
export function hide({deck,...r}){return {...r,dealer:r.dealer.map((c,i)=>i?HIDDEN:c)}}

// ---- How long the cards take on the table: one after another, the dealer's own slower.
export const GAP=190,FLY=420,TURN=520,OWN=720,LOOK=5200
export const dealing=r=>new Set(r.hands.map(h=>h.key)).size*2*GAP+2*GAP+FLY
// From the last decision (or the deal, when nobody had one to make) till the result is told.
export const telling=r=>(r.hands.every(h=>h.end==='bj'||h.end==='stop')?dealing(r):GAP+FLY)+TURN+(r.dealer.length-2)*OWN+300
export const showing=r=>telling(r)+LOOK

// ---- The best known play for these rules (basic strategy), for the simulation and the house's guests. up: the dealer's open card.
const between=(n,a,b)=>n>=a&&n<=b
export function wise(h,up){
  const d=worth(up),{n,soft}=total(h.cards),two=canDouble(h)
  if(canSplit(h)){
    const v=worth(h.cards[0])
    if(v===11||v===8||(v===2||v===3||v===7)&&d<8||v===4&&between(d,5,6)||v===6&&d<7||v===9&&d<10&&d!==7)return 'split'
  }
  if(soft){
    if(two&&(n<15?between(d,5,6):n<17?between(d,4,6):n<19&&between(d,3,6)))return 'double'
    return n>18||n===18&&d<9?'stand':'hit'
  }
  if(two&&(n===11&&d<11||n===10&&d<10||n===9&&between(d,3,6)))return 'double'
  return n>16||n>12&&d<7||n===12&&between(d,4,6)?'stand':'hit'
}

// ---- What is said.
export const label=c=>c[0]==='T'?'10':c[0]
// What a hand counts, short: '17', '7/17' while an ace may still be either, 'Blackjack'.
export function sumOf(list,{end='',split=false}={}){
  const {n,soft}=total(list)
  if(end==='bj'||!split&&!end&&natural(list))return 'Blackjack'
  return n>21?'Üle · '+n:soft&&!end&&n<21?n-10+'/'+n:String(n)
}
