// B2090: big shared projects of the app "Äri": a tower house and a small harbour. Anybody puts money in, everybody owns exactly the part they
// put in, votes weigh as much as the money, the server rolls what goes wrong, the city is built step by step and at the end all of it is sold
// and the plot is free again. Pure rules for the page, the server (server/project.mjs) and the tests. One engine; a project is one entry of `kinds`.
//
// EVERY NUMBER IS IN `R` AND `kinds`. Money inside the rules is in cents, shares of the whole sum in hundredths of a per cent (100 = 1 %).
import {H,DAY} from './business-rates.js'
import {dayOf} from './firm-rules.js'
import {hourOf} from './business-staff.js'

export {H,DAY,dayOf}
export const R={
  raise:48*H,        // so long the money is collected at most
  part:.25,          // the players' least part of the whole; the city's fund puts in the rest. With less everybody gets all of it back
  full:6*H,          // once all the money is there: time for the vote before the work begins
  visit:.7,most:2,   // a look round the site takes the risk of the stage down to this much of it; once a day for all together, so often a stage
  open:19,rest:2*H,  // the opening is at this hour in Tallinn, at least so long after the work is done
  ribbon:30*60e3,    // so long the ribbon waits for an owner to cut it
  first:1000,        // what a cut ribbon adds to the first day's income
  down:12*H,         // the house is taken apart and driven away
  show:80,           // seconds of the opening that everybody sees
  reach:9,           // metres from the gate or the door where something can be done
  keep:14*DAY        // so long the last project of a kind can be read about
}
// A stage's choice: cost and loss in hundredths of a per cent of the whole sum; risk: how likely the trouble is; gain: more income a day, had only
// when the trouble stays away. The first one is the safe one, and holds when nobody votes. look: how the city shows it.
const q=(name,line,cost,risk,loss,trouble,gain=0,look='')=>({name,line,cost,risk,loss,trouble,gain,look})
// The rent and the sale are alike everywhere. odds: a weak, a usual and a good demand; pay: the rent, to the usual one.
const rent=[
  {name:'Tavaline üür',line:'Üürnikke leiab kergesti.',odds:[.2,.55,.25],pay:1},
  {name:'Kallis üür',line:'Kui huvi on väike, seisab pool maja tühjana.',odds:[.42,.36,.22],pay:1.18}
]
export const demand=[{k:'weak',name:'Huvi on väike',times:.45},{k:'usual',name:'Huvi on tavaline',times:1},{k:'good',name:'Huvi on suur',times:1.4}]
export const kinds={
  tower:{id:'tower',name:'Tornmaja',first:'Tuule torn',icon:'city',where:'Ahtri tänav, sadama lähedal',goal:36000,least:300,colour:0xffca28,
    line:'Moodulitest torn tühjale krundile mere ääres. Linn annab krundi ainult ajaks, lõpus viib ostja maja mujale.',
    build:7000,income:1050,days:4,sale:[{name:'Müü linna fondile',line:'Hind on ette teada.',odds:[1],price:[4700]},{name:'Müü oksjonil',line:'Pool-pooleks: kas hea hind või halb.',odds:[.5,.5],price:[3950,5650]}],
    at:{x:1421,z:-273,a:0},gate:{u:6,v:25.5},door:{u:0,v:10.5},ground:22,
    stages:[
      {id:'permit',name:'Luba',time:24*H,ask:'Millise maja luba küsime?',options:[
        q('Tavaline torn','12 korrust. Naabrid on sellega harjunud.',0,.1,200,'Naabrid vaidlustasid loa'),
        q('Kõrgem torn','14 korrust, rohkem üürnikke.',200,.32,200,'Kõrgemat torni ei lubatud',1400,'tall')]},
      {id:'pit',name:'Vundament',time:24*H,ask:'Kui sügavale ehitame?',options:[
        q('Vaiad kaljuni','Kallim, aga vesi jääb välja.',250,.06,300,'Vesi tungis süvendisse'),
        q('Madal vundament','Odav, aga meri on lähedal.',0,.32,800,'Vesi tungis süvendisse')]},
      {id:'frame',name:'Karkass ja korrused',time:36*H,ask:'Kuidas kraana töötab?',options:[
        q('Tuulega kraana seisab','Rahulik töö.',0,.12,250,'Torm murdis karkassi'),
        q('Töö käib iga ilmaga','Korrused saavad paremad, sest betoon kuivab rahus.',0,.3,550,'Torm murdis karkassi',650)]},
      {id:'facade',name:'Fassaad',time:24*H,ask:'Milline fassaad?',options:[
        q('Krohv ja puit','Lihtne ja vastupidav.',0,.08,250,'Fassaad laseb vett läbi'),
        q('Klaas maast katuseni','Ilus, aga klaasid võivad praguneda.',300,.22,450,'Klaasid pragunesid',1300,'glass')]}
    ]},
  harbour:{id:'harbour',name:'Väikesadam',first:'Kajaka sadam',icon:'boat',where:'Russalka rand, Pirita tee',goal:18000,least:200,colour:0x44d7ff,
    line:'Kai, paadikohad ja sadamamaja tühjale rannale. Luba on üheks suveks, lõpus veetakse kõik minema.',
    build:7000,income:1380,days:3,sale:[{name:'Müü linna fondile',line:'Hind on ette teada.',odds:[1],price:[4850]},{name:'Müü oksjonil',line:'Pool-pooleks: kas hea hind või halb.',odds:[.5,.5],price:[4100,5850]}],
    at:{x:3290,z:-729,a:-2.6493},gate:{u:4,v:-25},door:{u:-7,v:-19},ground:18,
    stages:[
      {id:'permit',name:'Luba',time:24*H,ask:'Kas uurime enne mere põhja?',options:[
        q('Uuring enne luba','Kallim, aga keegi ei vaidle.',200,.05,300,'Merekaitsjad peatasid töö'),
        q('Ilma uuringuta','Odav, aga merekaitsjad võivad töö peatada.',0,.27,750,'Merekaitsjad peatasid töö')]},
      {id:'pit',name:'Süvendus',time:24*H,ask:'Kui sügav sadam tuleb?',options:[
        q('Paatidele','Madal sadam, vähe tööd.',0,.12,350,'Põhjast tuli välja vana vrakk'),
        q('Purjekatele','Sügavam sadam, kallimad kohad.',300,.24,450,'Põhjast tuli välja vana vrakk',1300,'deep')]},
      {id:'frame',name:'Kaid',time:24*H,ask:'Millise kai ehitame?',options:[
        q('Raske kai ankrutega','Peab tormile vastu.',200,.06,350,'Torm lõhkus kai'),
        q('Kerge kai','Odav, aga avamere laine on tugev.',0,.26,750,'Torm lõhkus kai')]},
      {id:'facade',name:'Sadamamaja',time:24*H,ask:'Mis sadamamajja tuleb?',options:[
        q('Kontor ja kuur','Puidust maja, valmis kiiresti.',0,.07,250,'Katus laseb vett läbi'),
        q('Kohvik ja saun','Rahvas käib ka siis, kui paate ei ole.',350,.2,400,'Saun jäi ülevaatusel kinni',1500,'cafe')]}
    ]}
}
export const ids=Object.keys(kinds)
export const euro=c=>Math.round(c/100)
const share=(k,n)=>Math.round(k.goal*n/100) // hundredths of a per cent of the goal, in cents

// ---- The plan of a project: phases one after another. raise, the four stages, wait (for the opening), earn, down, and '' when it is over.
export const stageAt=(k,s)=>k.stages.findIndex(q=>q.id===s.phase)
// What is voted on now: the choice of the stage that comes next. {key, ask, options}
export function voteOf(k,s){
  const i=stageAt(k,s)
  if(s.phase==='raise')return {key:k.stages[0].id,ask:k.stages[0].ask,options:k.stages[0].options}
  if(i>=0&&i<k.stages.length-1){const n=k.stages[i+1];return {key:n.id,ask:n.ask,options:n.options}}
  if(i===k.stages.length-1)return {key:'rent',ask:'Millise üüri küsime?',options:rent}
  if(s.phase==='earn')return {key:'sale',ask:'Kuidas müüme?',options:k.sale}
  return null
}
// Votes weigh as much as the money (parts: {who: euros}); as many on both sides, or none: the safer one.
export function countOf(options,votes,parts){
  const n=options.map(()=>0);for(const [who,i] of Object.entries(votes||{}))if(n[i]!==undefined)n[i]+=parts[who]||0
  return n
}
export const winner=n=>n.reduce((best,v,i)=>v>n[best]?i:best,0)
export const riskOf=(o,visits=0)=>o.risk*R.visit**Math.min(visits,R.most)
// Which day of the earning days a time is, as whole days since the opening.
export function openingAfter(t){
  let h=Math.ceil((t+R.rest)/H)*H
  for(let i=0;i<48&&hourOf(h)!==R.open;i++)h+=H
  return h
}

// ---- A project's state. Everything that a page may know is in it; whose votes they are is told by the server only as sums.
export const start=(id,name,now)=>({kind:id,name,phase:'raise',at:now,until:now+R.raise,votes:{},picks:{},log:[],spent:0,gain:0,looks:[],visits:0,visitDay:'',visitor:'',opened:0,ribbon:'',rate:null,day:0,income:0,sold:0,players:0})
// What came to be paid out: cents and why. The three kinds of payment: what the work left over, a day's income, the sale.
export function reserveOf(k,s){return share(k,10000-k.build)-s.spent}
export const dayPay=(k,s,first)=>Math.round(share(k,k.income)*(10000+s.gain+(first&&s.ribbon?R.first:0))/10000*rent[s.picks.rent||0].pay*demand[s.rate].times)

// Goes on to `now`. raised: euros the players have put in; parts: their euros, for the votes; luck(): 0…1 of the server; pay(cents, why, at) splits a
// payment; back(at): the least was not reached. Each step happens at its own time, however late somebody looks.
export function settle(s,now,{raised,parts,luck,pay,back}){
  const k=kinds[s.kind]
  for(let guard=0;s.phase&&now>=s.until&&guard<40;guard++){
    const t=s.until,i=stageAt(k,s),pick=key=>{const v=voteOf(k,s),n=countOf(v.options,s.votes,parts);s.votes={};return s.picks[key]=winner(n)}
    if(s.phase==='raise'){
      if(raised<k.goal*R.part){s.phase='';s.ended='back';back(t);break}
      s.players=raised;enter(k,s,0,t,pick(k.stages[0].id))
    }else if(i>=0){
      const o=k.stages[i].options[s.picks[s.phase]],bad=luck()<riskOf(o,s.visits)
      if(bad)s.spent+=share(k,o.loss);else{s.gain+=o.gain;if(o.look)s.looks.push(o.look)}
      s.log.push({id:s.phase,pick:s.picks[s.phase],bad:bad?1:0,cost:share(k,o.cost)+(bad?share(k,o.loss):0),visits:s.visits})
      if(i<k.stages.length-1)enter(k,s,i+1,t,pick(k.stages[i+1].id))
      else{pick('rent');s.phase='wait';s.at=t;s.openAt=openingAfter(t);s.until=s.openAt+R.ribbon}
    }else if(s.phase==='wait')open(s,t,luck,pay)
    else if(s.phase==='earn'){
      const c=dayPay(k,s,s.day===0);s.day++;s.income+=c;pay(c,'income',t)
      if(s.day<k.days)s.until=t+DAY
      else{
        const o=k.sale[pick('sale')],r=luck();let j=0,sum=o.odds[0];while(r>=sum&&j<o.odds.length-1)sum+=o.odds[++j]
        s.sold=share(k,o.price[j]);s.soldAs=j;pay(s.sold,'sale',t);s.phase='down';s.at=t;s.until=t+R.down
      }
    }else{s.phase='';s.ended='sold'}
  }
  return s
}
function enter(k,s,i,t,pick){
  const g=k.stages[i];s.phase=g.id;s.at=t;s.until=t+g.time;s.visits=0;s.spent+=share(k,g.options[pick].cost)
}
// The doors open: by themselves, or when an owner cuts the ribbon (by: their name).
export function open(s,t,luck,pay,by=''){
  const k=kinds[s.kind],o=rent[s.picks.rent||0],r=luck();let j=0,sum=o.odds[0];while(r>=sum&&j<2)sum+=o.odds[++j]
  s.rate=j;s.ribbon=by;s.opened=t;s.phase='earn';s.at=t;s.day=0;s.until=t+DAY;s.reserve=reserveOf(k,s);pay(s.reserve,'reserve',t)
}

// ---- Shares. weights: whole euros, together `whole`; what each has had so far (got) evens out the odd cents, so nobody is more than a cent off.
export function split(cents,rows,whole,before){
  const out=rows.map(r=>Math.floor(cents*r.put/whole)),left=cents-out.reduce((a,b)=>a+b,0)
  const due=rows.map((r,i)=>({i,d:(cents+before)*r.put/whole-r.got-out[i]})).sort((a,b)=>b.d-a.d||a.i-b.i)
  for(let n=0;n<left;n++)out[due[n].i]++
  return out
}

// ---- What can come of it, worked out and not guessed: every way it can go with the choices `picks` (0 or 1 each), visits taken or not.
// {mean, worst, best: hundredths of a per cent of what was put in, lose: how likely it is to get less back than was put in}
export function outcomes(id,picks={},visits=0){
  const k=kinds[id];let ways=[{p:1,spent:0,gain:0}]
  for(const g of k.stages){
    const o=g.options[picks[g.id]||0],r=riskOf(o,visits)
    ways=ways.flatMap(w=>[{p:w.p*(1-r),spent:w.spent+o.cost,gain:w.gain+o.gain},{p:w.p*r,spent:w.spent+o.cost+o.loss,gain:w.gain}])
  }
  const l=rent[picks.rent||0],m=k.sale[picks.sale||0]
  return ways.flatMap(w=>l.odds.flatMap((a,i)=>m.odds.map((b,j)=>({p:w.p*a*b,back:10000-k.build-w.spent+k.days*k.income*(1+w.gain/10000)*l.pay*demand[i].times+m.price[j]}))))
}
const sums=l=>({mean:l.reduce((n,w)=>n+w.p*w.back,0),worst:Math.min(...l.map(w=>w.back)),best:Math.max(...l.map(w=>w.back)),lose:l.reduce((n,w)=>n+(w.back<10000?w.p:0),0)})
const known=new Map(),once=(key,f)=>{if(!known.has(key))known.set(key,f());return known.get(key)}
export const allPicks=id=>{let l=[{}];for(const g of [...kinds[id].stages.map(g=>g.id),'rent','sale'])l=l.flatMap(p=>[{...p,[g]:0},{...p,[g]:1}]);return l}
export const oddsOf=(id,picks={},visits=0)=>once(id+JSON.stringify(picks)+visits,()=>sums(outcomes(id,picks,visits)))
// What is written before anybody puts money in: the safe choices, the boldest ones, and the worst of all that can happen.
export const facts=id=>once('facts'+id,()=>{const all=allPicks(id).map(p=>oddsOf(id,p));return {safe:oddsOf(id),bold:oddsOf(id,allPicks(id).at(-1)),worst:Math.min(...all.map(o=>o.worst)),best:Math.max(...all.map(o=>o.best))}})
// How long it all takes, in days, from the first euro to the free plot; at most, as the money may come sooner and the opening waits for the evening.
export const lastsOf=k=>Math.round((R.raise+k.stages.reduce((n,g)=>n+g.time,0)+DAY*k.days+R.down)/DAY+.6)

// ---- The place. u runs along the front, v out of it (to the street at the tower, to the sea at the harbour).
export const at=(k,u,v)=>{const {x,z,a}=k.at;return {x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)}}
export const local=(k,x,z)=>{const c=Math.cos(k.at.a),s=Math.sin(k.at.a),dx=x-k.at.x,dz=z-k.at.z;return {u:dx*c-dz*s,v:dx*s+dz*c}}
export const spotOf=(k,phase)=>phase==='wait'||phase==='earn'?at(k,k.door.u,k.door.v):at(k,k.gate.u,k.gate.v)
export const nearSpot=(k,phase,p,more=0)=>!!p&&p.room==='city'&&Math.hypot(p.x-spotOf(k,phase).x,p.z-spotOf(k,phase).z)<=R.reach+more
// How far the work has come, 0…1 of its stage: the same for everybody.
export const partOf=(s,now)=>Math.max(0,Math.min(1,(now-s.at)/Math.max(1,s.until-s.at)))
export const rents=rent
// What stands on the plot now, in whole steps, for the pictures and the walls: the same for everybody, and new only when a step is.
// up: storeys (the harbour: pieces of the pier or the house) that stand, walls: those with walls, skin: those that are finished.
export function stepOf(k,s,now){
  if(!s?.phase)return null
  const t=partOf(s,now),tower=k.id==='tower',units=tower?s.looks.includes('tall')?14:12:8,on=f=>Math.max(0,Math.min(units,Math.floor(f*units))),done={up:units,walls:units,skin:units}
  const q={at:s.phase,units,up:0,walls:0,skin:0,fine:s.picks.facade===1,deep:!tower&&s.picks.pit===1,name:s.name}
  if(s.phase==='pit')q.up=Math.floor(t*6)
  if(s.phase==='frame'){q.up=Math.max(1,on(t*1.25));q.walls=on((t-.3)/.7)}
  if(s.phase==='facade')Object.assign(q,done,{skin:on(t)})
  if(s.phase==='wait'||s.phase==='earn')Object.assign(q,done)
  if(s.phase==='down')q.up=Math.max(1,units-on(t))
  return q
}
