// B2070: the casino's money in one place (docs/casino.md, "The base"): every limit, the chips one sees, the words when a limit is reached.
// Pure, for the server (casino-chips.mjs, casino-tables.mjs), the page (plugins/kasiino) and the tests. A chip of 1 is 1 euro of the game's
// money, never more or less, and there is no fee; nothing here has anything to do with real money.
export const limits={
  // One bet in a game against the house, in chips; a place on the cloth never holds more than max from one player.
  bet:{rulett:{min:1,max:200},blackjack:{min:5,max:200},automaat:{min:1,max:50},other:{min:1,max:100}},
  // What one may lose in a day of the calendar, all games together: a share of what one has that morning, within these bounds.
  loss:{share:.5,least:200,most:1000},
  change:2000,       // the most in one exchange at the cashier
  hold:1e6,          // the most chips one player may have
  // What the cashier changes back beyond the player's own paid-in money (earn-rules.js caps): won from the house, and won from other
  // players. each: at once, hour: what comes back in an hour. The rest stays the player's chips.
  won:{each:2000,hour:2000},mates:{each:300,hour:300},
  // B2234: the VIP floor Süvameri. from: chips staked in finished rounds, all games together, before its lift opens (dev/casino-vip-sim.mjs counts the
  // evenings that takes); friends: how many a VIP may bring along, who only watch; stay: ms a friend may be there after the VIP has gone. Its tables are the
  // hall's own with other stakes: bet as above, poker: how many times the hall's blinds and buy-in. The day's loss is one and the same for both floors.
  vip:{from:25000,friends:1,stay:25000,bet:{rulett:{min:25,max:500},blackjack:{min:25,max:500},automaat:{min:5,max:100}},poker:5}
}
// place: a line of places.js; vip: it stands on the VIP floor.
export const betOf=(kind,place)=>place?.vip&&limits.vip.bet[kind]||limits.bet[kind]||limits.bet.other
// The chips a player is offered there (the machines: the steps of the bet), all within the bounds above.
const offered={rulett:[1,5,25,100],blackjack:[5,25,100],automaat:[1,2,5,10,25,50]},deep={rulett:[25,100,500],blackjack:[25,100,500],automaat:[5,10,25,50,100]}
export const chipsOf=(kind,place)=>(place?.vip?deep:offered)[kind]||[]
export const timesOf=place=>place?.vip?limits.vip.poker:1
// What each player staked in a finished round of the book (casino_rounds.data): Map player -> chips. In poker only what somebody else has met.
export function stakedIn({who,bets,players}={}){
  const out=new Map(),add=(key,n)=>{const u=who?.[key];if(u&&n>0)out.set(u,(out.get(u)||0)+n)}
  for(const b of bets||[])add(b.key,b.n)
  for(const p of players||[])add(p.key,Math.min(p.in,Math.max(0,...players.filter(q=>q!==p).map(q=>q.in))))
  return out
}
export const lossOf=wealth=>Math.max(limits.loss.least,Math.min(limits.loss.most,Math.floor((wealth||0)*limits.loss.share)))
// The chips: value, colour, the edge's stripes, the name of the colour.
export const chips=[[1000,0xf0b54a,0x55311c,'kuldne'],[500,0x6b3fa0,0xffffff,'lilla'],[100,0x1b1b22,0xffffff,'must'],[25,0x1f8a4c,0xffffff,'roheline'],[5,0xc4242c,0xffffff,'punane'],[1,0xf4ecdc,0x3a5a8a,'valge']]
  .map(([n,colour,edge,name])=>({n,colour,edge,name}))
// n as the fewest chips, largest first: [[value, how many]…]. most: no more chips than that (a picture of a pile), the smallest left out.
export function stackOf(n,most=Infinity){
  const out=[];let left=Math.max(0,Math.floor(n)||0),room=most
  for(const c of chips){const k=Math.min(room,Math.floor(left/c.n));if(k){out.push([c.n,k]);left-=k*c.n;room-=k}}
  return out
}
// The same as single chips, largest first, with the largest changed into smaller ones till there are about `least` of them: how a pile lies.
export function pileOf(n,least=6){
  const list=stackOf(n).flatMap(([v,k])=>Array(Math.min(k,40)).fill(v)),values=chips.map(c=>c.n)
  while(list.length&&list.length<least){const i=list.findIndex(v=>v>1);if(i<0)break;const v=list[i],w=values[values.indexOf(v)+1];list.splice(i,1,...Array(Math.floor(v/w)).fill(w));list.sort((a,b)=>b-a)}
  return list
}
// The amounts the cashier offers of `have`: round ones, then all of it.
export function amounts(have,most=limits.change){
  const top=Math.min(Math.max(0,Math.floor(have)||0),most),list=[10,20,50,100,200,500,1000,2000].filter(n=>n<top)
  return top?[...list,top]:[]
}
const eur=n=>Math.floor(n)+' €'
// What is said when something is refused (why: the server's word), short and kind. me: the player's account as the server sent it.
export function words(why,me){
  return {
    day:'Tänaseks on mängitud. Päevas võib kaotada kuni '+eur(me?.most??limits.loss.least)+' ja see piir on käes. Homme alustad uuelt lehelt.',
    chips:'Žetoone ei jätku. Kassa on fuajees.',short:'Raha ei jätku.',most:'Korraga vahetan kuni '+eur(limits.change)+'.',hold:'Nii palju žetoone ei mahu enam sinu kasti.',
    cap:'Rohkem võiduraha ma praegu välja anda ei saa. Ülejäänud žetoonid jäävad sulle, tule tunni pärast tagasi.',
    account:'Sul ei ole pangakontot. Võta sularahas.',seated:'Istud juba ühes lauas.',full:'Laud on täis.',seat:'See koht on võetud.',room:'Tule laua juurde.',turn:'Pole sinu kord.',
    late:'Laud ei vasta. Proovi uuesti.',shut:'Panuseid enam vastu ei võeta.',bet:'Sellist panust teha ei saa.',min:'Panus on väiksem kui lauas lubatud.',max:'Nii suurt panust see laud ei võta.',spots:'Nii paljudele kohtadele korraga panna ei saa.',
    again:'See keerutus on juba tehtud.',soon:'Rullid alles käivad.',spun:'Tänane tasuta keerutus on tehtud. Uue saad pärast südaööd.',busy:'Ratas alles keerleb.',
    vip:'Süvameri avaneb, kui oled kokku panustanud '+eur(limits.vip.from)+'. Sul on puudu '+eur(Math.max(0,limits.vip.from-(me?.staked||0)))+'.',watch:'Kaaslasena võid vaadata. Panustab ainult VIP.',
    away:'Seda mängijat ei ole praegu kasiinos.',taken:'Teda on juba keegi teine kaasa kutsunud.',host:'Tal on endal VIP-pääse.'
  }[why]||'Praegu ei saa. Proovi uuesti.'
}
