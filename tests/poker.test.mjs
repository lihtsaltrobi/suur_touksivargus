import test from 'node:test'
import assert from 'node:assert/strict'
import {rank,pots,split,sit,start,act,leave,timeout,legal,hole,board,free,botMove,shuffle,empty,blinds,handName,draws,BB,SB,TURN} from '../public/plugins/poker/rules.js'
import {sidePots,label,num,esc,handResult,netResult} from '../public/plugins/poker/panel.js'
import {validState} from '../server/state.mjs'

const r=s=>rank(s.split(' '))
test('personal result subtracts stakes including folded hands and counts every buy-in',()=>{
  const h={order:[2,4,5],p:{2:{id:42,in:30},4:{id:12,in:20,f:true},5:{id:9,in:10}}}
  assert.equal(handResult(h,42),'')
  h.end={win:{2:50,5:10}}
  assert.equal(handResult(h,42),'Selle jao tulemus: +20 €')
  assert.equal(handResult(h,12),'Selle jao tulemus: −20 €')
  assert.equal(handResult(h,9),'Selle jao tulemus: 0 €')
  assert.equal(handResult(h,2),'')
  assert.equal(netResult(80,100),'−20 €')
  assert.equal(netResult(120,100+80),'−60 €')
})
// A deck string that deals the given hole cards in seat order, then the board, then the rest.
function rig(holes,flop){
  const fixed=[...holes.flatMap(h=>h.split(' '))]
  while(fixed.length<12)fixed.push(null)
  fixed.push(...flop.split(' '))
  const rest=shuffle(()=>0).match(/../g).filter(c=>!fixed.includes(c))
  return fixed.map(c=>c||rest.shift()).concat(rest).join('')
}
const chips=g=>Object.values(g.seats).reduce((n,s)=>n+s.s,0)+(g.h&&g.h.st<4?Object.values(g.h.p).reduce((n,p)=>n+p.in,0):0)
function table(stacks){
  let g=empty()
  stacks.forEach((s,i)=>{if(s!=null)g=sit(g,i,100+i,s,0)})
  return g
}

test('hand categories and kickers',()=>{
  assert.equal(r('Ah 2c 3d 4s 5h 9c Kd').name,'Straight')
  assert.ok(r('2h 3c 4d 5s 6h').score>r('Ah 2c 3d 4s 5h').score,'six-high beats the wheel')
  assert.ok(r('Ah 2c 3d 4s 5h').score>r('Ah Ac Kd Ks Qh').score,'wheel beats two pair')
  assert.equal(r('Ah 2h 3h 4h 5h Kc Kd').name,'Straight flush')
  assert.equal(r('Kh Kc Kd 2s 2h 9h 7h').name,'Full house')
  assert.ok(r('Kh Kc Kd 2s 2h').score>r('Ah Qh 9h 7h 3h').score,'full house beats flush')
  assert.ok(r('Ah Qh 9h 7h 3h').score>r('Kd Qd Jd Td 9c').score,'flush beats straight')
  assert.ok(r('Ah Ad 9c 7s 3h').score>r('Ah Ad 9c 6s 3h').score,'pair kicker decides')
  assert.ok(r('Kh Kd 4c 4s Ah').score>r('Kh Kd 4c 4s Qh').score,'two pair kicker decides')
  assert.ok(r('Kh Kd Kc 4s 4h').score>r('Qh Qd Qc As Ah').score,'trips rank before pair in a full house')
  assert.equal(r('Ah Kd 7c 5s 2h').name,'High card')
  assert.equal(r('Ah Ad Ac As 2h 2d 2c').name,'Four of a kind')
  assert.equal(r('Ah Kh 2c 3c 4c 5c 6c').name,'Straight flush')
  assert.equal(r('Ts Js Qs Ks As 9s 8s').score,r('Td Jd Qd Kd Ad').score,'suits do not matter')
  // Board plays: both players hold low cards under a royal-looking straight on the board.
  assert.equal(r('2c 3d Ts Jh Qd Kc Ah').score,r('4c 5d Ts Jh Qd Kc Ah').score)
})

test('side pots with several all-ins and folded money',()=>{
  // A all-in 20, B all-in 50, C and D 100 each, D folded.
  const list=pots({0:20,1:50,2:100,3:100},[0,1,2])
  assert.deepEqual(list,[{amount:80,seats:[0,1,2]},{amount:90,seats:[1,2]},{amount:100,seats:[2]}])
  // Folded money above the highest live stake joins the last pot.
  assert.deepEqual(pots({0:30,1:100},[0]),[{amount:130,seats:[0]}])
  const win=split(list,{0:9,1:5,2:1},[0,1,2])
  assert.deepEqual(win,{0:80,1:90,2:100})
})

test('split pots and odd chips go clockwise from the button',()=>{
  const win=split([{amount:25,seats:[1,3,4]}],{1:7,3:7,4:2},[3,4,1])
  assert.deepEqual(win,{3:13,1:12})
  assert.deepEqual(split([{amount:31,seats:[0,1,2]}],{0:1,1:1,2:1},[2,0,1]),{2:11,0:10,1:10})
})

test('heads-up hand: blinds, order, streets, showdown, chips conserved',()=>{
  let g=table([100,100])
  g=start(g,rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s'),1000)
  const h=g.h
  assert.equal(h.btn,0)
  assert.equal(h.p[0].bet,SB);assert.equal(h.p[1].bet,BB)
  assert.equal(h.turn,0,'button posts the small blind and acts first preflop')
  assert.deepEqual(hole(h,0),['As','Ah'])
  assert.equal(legal(g,0).toCall,5)
  assert.deepEqual(legal(g,0).sizes,[20,30,100])
  g=act(g,0,'call',0,1100)
  assert.equal(g.h.turn,1,'big blind has the option')
  assert.equal(act(g,0,'call',0,1100),null,'out of turn')
  g=act(g,1,'call',0,1200)
  assert.equal(g.h.st,1);assert.equal(g.h.b,3);assert.equal(g.h.turn,1,'big blind acts first after the flop')
  assert.deepEqual(board(g.h),['2c','7d','9h'])
  g=act(g,1,'raise',10,1300)
  assert.equal(g.h.cur,10)
  g=act(g,0,'raise',30,1400)
  assert.equal(g.h.min,20)
  g=act(g,1,'call',0,1500)
  assert.equal(g.h.st,2)
  for(const st of [2,3]){g=act(g,1,'call',0,1600);g=act(g,0,'call',0,1700)}
  assert.equal(g.h.st,4)
  assert.deepEqual(g.h.end.win,{0:80})
  assert.deepEqual(g.h.end.show,[0,1])
  assert.equal(chips(g),200)
  assert.equal(g.seats[0].s,140)
  // Next hand: the button moves.
  g=start(g,shuffle(),2000)
  assert.equal(g.h.btn,1)
})

test('three players with all-ins build side pots and conserve chips',()=>{
  let g=table([30,60,200])
  // Button 0, small blind 1, big blind 2, seat 0 acts first.
  g=start(g,rig(['As Ah','Kd Kc','Qs Qh'],'2c 7d 9h Js 3s'),0)
  assert.equal(g.h.turn,0)
  g=act(g,0,'raise',30,1)
  assert.equal(g.h.p[0].a,1)
  g=act(g,1,'raise',60,2)
  g=act(g,2,'call',0,3)
  assert.equal(g.h.st,4,'everyone but one is all-in: the board runs out')
  assert.deepEqual(g.h.end.win,{0:90,1:60})
  assert.equal(g.seats[2].s,140)
  assert.equal(chips(g),290)
})

test('split pot with a board straight',()=>{
  let g=table([100,100])
  g=start(g,rig(['2c 3d','4c 2d'],'Ts Jh Qd Kc Ah'),0)
  g=act(g,0,'call',0,1)
  while(g.h.st<4)g=act(g,g.h.turn,'call',0,2)
  assert.deepEqual(g.h.end.win,{0:10,1:10})
})

test('fold, leaving mid-hand, timeouts and seats reserved for the running hand',()=>{
  let g=table([100,100,100])
  g=start(g,shuffle(),0)
  assert.equal(g.h.turn,0)
  assert.deepEqual(free(g),[3,4,5])
  assert.equal(sit(g,1,9,100,0),null,'taken seat')
  // Seat 2 (big blind) leaves while seat 0 is on turn: its blind stays in the pot.
  g=leave(g,2,10)
  assert.equal(g.seats[2],undefined)
  assert.equal(g.h.p[2].f,1)
  assert.deepEqual(free(g),[3,4,5],'the leaver\'s seat stays reserved')
  assert.equal(timeout(g,TURN-1),null)
  g=timeout(g,TURN)
  assert.equal(g.h.p[0].f,1,'idle player facing a bet folds')
  assert.equal(g.h.st,4)
  assert.deepEqual(g.h.end.win,{1:15})
  assert.equal(g.seats[1].s,110)
  assert.equal(chips(g)+90,300,'the leaver takes the 90 behind, the blind stays in the pot')
  // The player on turn leaving advances the hand. Checking players time out to a check.
  g=table([100,100])
  g=start(g,shuffle(),0)
  g=act(g,0,'call',0,1)
  g=timeout(g,1+TURN)
  assert.equal(g.h.st,1,'big blind checked on timeout')
  g=leave(g,g.h.turn,5)
  assert.equal(g.h.st,4)
  assert.deepEqual(g.h.end.win,{0:20})
})

test('a short big blind and bots always make legal moves',()=>{
  let g=table([100,4])
  g=start(g,shuffle(),0)
  assert.equal(g.h.p[1].a,1)
  assert.equal(g.h.st,4,'nobody left to bet against: the board runs out')
  assert.equal(chips(g),104)
  let seed=7
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(let n=0;n<15;n++){
    g=table([100,100,100])
    g=start(g,shuffle(rand),0)
    let guard=0
    while(g.h.st<4&&guard++<60){
      const move=botMove(g,g.h.turn,rand)
      g=act(g,g.h.turn,...move,1)
      assert.ok(g)
    }
    assert.equal(g.h.st,4)
    assert.equal(chips(g),300)
  }
})

test('hand names, draws and blind seats for the HUD',()=>{
  const n=s=>handName(s.split(' ')),d=s=>draws(s.split(' '))
  assert.equal(n('5h 5c'),'Paar käes · viied')
  assert.equal(n('Kd As'),'Äss ja kuningas')
  assert.equal(n('Ts 9s'),'Kümme ja üheksa · sama mast')
  assert.equal(n('Ah Kd 7c 5s 2h'),'Kõrge kaart · äss')
  assert.equal(n('5h 5c Kd 9s 2h'),'Paar · viied')
  assert.equal(n('6h 6c Kd 9s 2h'),'Paar · kuued')
  assert.equal(n('Kh Kd 4c 4s Ah 2c'),'Kaks paari · kuningad ja neljad')
  assert.equal(n('7h 7c 7d 2s Ah'),'Kolmik · seitsmed')
  assert.equal(n('Ah 2c 3d 4s 5h 9c Kd'),'Rida · kõrgeim viis')
  assert.equal(n('Ah Qh 9h 7h 3h 2c'),'Mast · kõrgeim äss')
  assert.equal(n('Kh Kc Kd 2s 2h 9h 7h'),'Maja · kuningad ja kahed')
  assert.equal(n('Jh Jc Jd Js 2h'),'Nelik · poisid')
  assert.equal(n('Ts Js Qs Ks As 9s 8s'),'Kuninglik mastirida')
  assert.equal(n('9h 8h 7h 6h 5h'),'Mastirida · kõrgeim üheksa')
  assert.equal(d('Ah 9h 2h 5h Kc'),'Mastist üks kaart puudu')
  assert.equal(d('8c 9d Tc Jh 2s'),'Reast üks kaart puudu')
  assert.equal(d('Ah 2h 3c 4h 9h'),'Mastist ja reast üks kaart puudu','the wheel counts')
  assert.equal(d('8c 9d Kc 3h 2s'),'')
  assert.equal(d('Ah 9h 2h 5h Kh'),'','a made flush is no draw')
  assert.equal(d('Ah 9h 2h 5h Kc 3d 7s'),'','no draws once the river is out')
  assert.deepEqual(blinds([1,4],4),[4,1],'heads-up the button posts the small blind')
  assert.deepEqual(blinds([0,2,5],5),[0,2])
})

test('the HUD splits side pots only at all-in stakes',()=>{
  let g=table([100,100,100])
  g=start(g,shuffle(),0)
  assert.deepEqual(sidePots(g.h),[15],'uneven blinds are one pot')
  g=table([30,100,100])
  g=start(g,shuffle(),0)
  g=act(g,0,'raise',30,1)
  g=act(g,1,'raise',60,2)
  assert.deepEqual(sidePots(g.h),[70,30],'main pot up to the all-in, the rest on the side')
})

test('the server accepts every table of real play and refuses forged tables',()=>{
  const ok=g=>validState('poker',{g})
  let seed=11
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  assert.ok(validState('poker',{}),'a fresh room')
  assert.ok(ok(empty()))
  // Humans and bots through several hands with leaves and timeouts: every intermediate table stays valid.
  let g=sit(sit(sit(empty(),0,1,100,0),3,'b3',100,0),4,2,37,0),hands=0
  assert.ok(ok(g))
  for(let hand=0,t=1;hand<12;hand++,hands++){
    for(const s of Object.keys(g.seats))if(g.seats[s].s<=0)delete g.seats[s]
    const next=start(g,shuffle(rand),t)
    if(!next)break
    g=next;assert.ok(ok(g),'dealt')
    let guard=0
    while(g.h.st<4&&guard++<60){
      g=guard===3?timeout(g,g.h.at+TURN):hand===5&&guard===2?leave(g,g.h.turn,t):act(g,g.h.turn,...botMove(g,g.h.turn,rand),t)
      assert.ok(g&&ok(g),'hand '+hand+' step '+guard)
      t+=10
    }
  }
  assert.ok(ok(g)&&g.h.end&&hands>=3)
  const h=g.h,s0=String(h.order[0]),forged=f=>{const x=JSON.parse(JSON.stringify(g));f(x);return ok(x)}
  const xss='<img src=x onerror=alert(1)>'
  assert.equal(validState('poker',{g,extra:1}),false,'only g')
  assert.equal(validState('poker',{g:null}),false)
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:xss,t:0}}),false,'stack as markup')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:'5',t:0}}),false,'stack as a numeric string')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:1.5,t:0}}),false,'fractional chips')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:-5,t:0}}),false,'negative chips')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:1e12,t:0}}),false,'absurd chips')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:1,s:5,t:0,name:xss}}),false,'extra seat field')
  assert.equal(forged(x=>{x.seats[h.order[0]]={id:xss,s:5,t:0}}),false,'player id as markup')
  assert.equal(forged(x=>{x.seats[7]={id:9,s:5,t:0}}),false,'seat out of range')
  assert.equal(forged(x=>{x.n=xss}),false)
  assert.equal(forged(x=>{x.btn=9}),false)
  assert.equal(forged(x=>{x.h.n='1<b>'}),false,'hand number as markup')
  assert.equal(forged(x=>{x.h.at='0" onmouseover="alert(1)'}),false,'timer attribute injection')
  assert.equal(forged(x=>{x.h.deck='<i'+x.h.deck.slice(2)}),false,'foreign card code')
  assert.equal(forged(x=>{x.h.deck=x.h.deck.slice(0,102)+x.h.deck.slice(0,2)}),false,'duplicate card')
  assert.equal(forged(x=>{x.h.p[s0].in=xss}),false)
  assert.equal(forged(x=>{x.h.p[s0].bet=Infinity}),false)
  assert.equal(forged(x=>{x.h.p[s0].f=2}),false)
  assert.equal(forged(x=>{x.h.p[s0].label=xss}),false,'extra player field')
  assert.equal(forged(x=>{x.h.p[[0,1,2,3,4,5].find(s=>!h.order.includes(s))]=x.h.p[s0]}),false,'player not dealt in')
  assert.equal(forged(x=>{x.h.order=[...x.h.order,...x.h.order]}),false,'repeated seats')
  assert.equal(forged(x=>{x.h.st='4'}),false)
  assert.equal(forged(x=>{x.h.b=2}),false)
  assert.equal(forged(x=>{x.h.turn=9}),false)
  assert.equal(forged(x=>{x.h.end.win={[s0]:xss}}),false,'winnings as markup')
  assert.equal(forged(x=>{x.h.end.win={9:5}}),false,'winnings for a seat not in the hand')
  assert.equal(forged(x=>{x.h.end.show=[xss]}),false)
  assert.equal(forged(x=>{x.h.end.note=xss}),false)
  assert.equal(forged(x=>{x.h.extra=1}),false)
})

test('the HUD turns table values into plain numbers and known cards only',()=>{
  assert.equal(num('<b>'),0)
  assert.equal(num('12'),12)
  assert.equal(num(7.9),7)
  assert.equal(num(Infinity),0)
  assert.equal(label('Th'),'10♥')
  assert.equal(label('<i'),'?')
  assert.equal(label({}),'?')
  assert.equal(esc('<a href="x">'),'&#60;a href=&#34;x&#34;&#62;')
})
