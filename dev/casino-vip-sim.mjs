// B2234: how many evenings it takes to be let onto the casino's VIP floor (casino-rules.js limits.vip.from), played with the casino's own rules and
// its limit on a day's loss. Prints for each kind of player the evenings (the middle one of `runs`, and the slowest and fastest tenth), what an evening
// stakes, and what it has cost by then.   node dev/casino-vip-sim.mjs [runs]
import {limits,lossOf} from '../public/casino-rules.js'
import {pays} from '../public/roulette-rules.js'
import {resultOf,REEL,deal,timesOf,deciding,choose,usual} from '../public/slots-rules.js'

const runs=+process.argv[2]||300,pick=n=>Math.floor(Math.random()*n)
const spin=bet=>{const n=pick(37);return pays(n,'red',bet)}
const slot=bet=>{let r=deal(pick(4),1,pick);while(deciding(r))r={...r,bonus:choose(r.theme,r.bonus,usual(r.theme,r.bonus),pick)};return bet*timesOf(r)}
const jack=bet=>{const q=Math.random();return q<.045?bet*2.5:q<.429?bet*2:q<.51?bet:0} // a careful player's share of wins, ties and blackjacks: the house keeps about a half percent to one
// minutes an evening, rounds an hour, the bet as a share of what one may lose that day, within the table's limits.
const kinds=[['Vaikne ruletimängija',45,55,.03,spin,'rulett'],['Tavaline ruletimängija',75,60,.05,spin,'rulett'],['Tavaline blackjackimängija',75,70,.06,jack,'blackjack'],['Automaadimängija',45,420,.01,slot,'automaat'],['Suur mängija',90,65,.15,spin,'rulett']]
if(!pays(1,'red',10)&&!pays(2,'red',10))throw Error('the name of a bet has changed')
console.log('Lävi '+limits.vip.from+' €\n')
for(const wealth of [400,2000,20000])for(const [name,minutes,pace,share,play,kind] of kinds){
  const all=[],cost=[],turn=[],{min,max}=limits.bet[kind]
  for(let i=0;i<runs;i++){
    let have=wealth,staked=0,days=0
    while(staked<limits.vip.from&&days<400){
      const most=lossOf(have),bet=Math.max(min,Math.min(max,Math.round(most*share)));let lost=0;days++
      for(let n=0;n<minutes/60*pace&&have>=bet&&lost+bet<=most;n++){staked+=bet;const back=Math.floor(play(bet));lost+=bet-back;have+=back-bet}
      have=Math.max(have,250)+150 // what an evening of the game's other work brings in, and nobody stays without
    }
    all.push(days);turn.push(staked/days);cost.push(wealth+150*days-have)
  }
  const at=(l,q)=>[...l].sort((a,b)=>a-b)[Math.floor(q*(l.length-1))]
  console.log(('vara '+wealth).padEnd(12)+name.padEnd(28)+String(at(all,.5)).padStart(4)+' õhtut ('+at(all,.1)+'–'+at(all,.9)+') · õhtus '+Math.round(at(turn,.5))+' € panuseid · selleks ajaks kaotanud '+Math.round(at(cost,.5))+' €')
}
