// B2081: blackjack played in the page, about a minute, with a server of its own (in memory; the cards of some rounds are laid out by its test door). Two players
// at one table: one with the mouse, the keys and a controller, one with a finger on a phone (844 × 390 and 390 × 844). Bets, hit, stand, double, split,
// a blackjack, somebody who leaves in the middle of a hand. What the socket brings is listened to: the dealer's hidden card is in none of it too early.
//   node dev/casino-blackjack-check.mjs [--port 8581] [--shots dir] [--renderer webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'

const {values:o}=parseArgs({options:{port:{type:'string',default:'8581'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port,sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],t0=Date.now()
if(o.shots)mkdirSync(o.shots,{recursive:true})
const T=(yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
const proc=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:'ignore',env:{...process.env,DEBUG:'1',OFFLINE:'1',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
for(let i=0;i<300;i++){if(await fetch(url).then(r=>r.ok,()=>false))break;await sleep(100)}
const {browser}=await launch({webgpu:o.renderer==='webgpu'})
async function join(name,size){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer},name)
  page.errors=errors;page.who=name;page.setDefaultTimeout(8000);page.heard=[]
  await page.evaluate(async()=>{window.g=await import('./game.js');window.tl=await import('./plugins/kasiino/till.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200);test.enter(test.plugins.find(q=>q.id==='kasiino'))})
  await until(page,()=>g.w.game?.id==='kasiino'&&test.casino?.done&&test.casino.till.known,null,60000)
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.put=(x,z,a)=>page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.p.y=.09},[x,z,a])
  // Behind the chair of seat 2, a step aside: the whole table.
  page.look=()=>page.evaluate(()=>{const s=test.casino.places.find(q=>q.id==='blackjack-1').seats[2];g.w.warp(s.x+Math.sin(s.a)*1.1,s.z+Math.cos(s.a)*1.1,s.a);g.p.y=.09})
  page.table=()=>page.evaluate(()=>{const t=test.casino.till.tables.get('blackjack-1');return {g:t?.g,mine:t?.mine,chips:test.casino.till.n}})
  // The server has to hear of the jump to the table first, else it says that one is not there.
  page.sit=async(seat,press)=>{await page.evaluate(i=>{const s=test.casino.places.find(q=>q.id==='blackjack-1').seats[i];g.w.warp(s.x+Math.sin(s.a)*.8,s.z+Math.cos(s.a)*.8,s.a);g.p.y=.09},seat);await until(page,()=>/Istu · Blackjack/.test(document.querySelector('#prompt')?.textContent||''));await sleep(500);await press();return await until(page,()=>!!test.blackjack.seat?.box&&!!document.querySelector('#rl.bj'))}
  page.phase=(st,ms=26000)=>until(page,st=>test.casino.till.tables.get('blackjack-1')?.g.st===st,st,ms)
  page.can=(what,ms=9000)=>until(page,w=>{const b=document.querySelector('#rl [data-do='+w+']');return b&&!b.disabled},what,ms)
  page.bet=()=>page.evaluate(()=>{const t=test.casino.till.tables.get('blackjack-1');return t.g.bets.filter(b=>b.seat===t.mine).reduce((n,b)=>n+b.n,0)})
  page.said=()=>page.evaluate(()=>[document.querySelector('#rl .say span')?.textContent,...[...document.querySelectorAll('#rl .word:not([hidden])')].map(d=>d.textContent)])
  return page
}
const deck=(page,s)=>page.evaluate(d=>g.net.send({casino:{test:{at:'blackjack-1',deck:d}}}),s.split(' '))
// Buttons a finger hits, nothing over the panel, the words on the screen.
async function fits(page,where){
  const small=await page.evaluate(()=>[...document.querySelectorAll('#rl button')].map(b=>[b.innerText,b.getBoundingClientRect(),b.scrollWidth>b.clientWidth+1]).filter(([,r,o])=>o||r.height<44||r.width<44||r.left<0||r.right>innerWidth||r.bottom>innerHeight).map(([t,r])=>[t,r.width,r.height]));T(!small.length,'big buttons on the screen, '+where,small)
  const over=await page.evaluate(()=>{const seen=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible',box=e=>e.getBoundingClientRect(),mine=[...document.querySelectorAll('#rl :is(.say,.dock)')].map(box);return [...document.querySelectorAll('#menuButton,#chatButton,#pad button,#pad .stick,.logo,.session,.stats,#mapButton,#cash,#chips')].filter(seen).filter(e=>{const a=box(e);return mine.some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)}).map(e=>e.id||e.className)});T(!over.length,'nothing lies on the panel, '+where,over)
  const out=await page.evaluate(()=>{const top=document.querySelector('#rl .say').getBoundingClientRect(),dock=document.querySelector('#rl .dock').getBoundingClientRect(),l=[...document.querySelectorAll('#rl .word:not([hidden])')].map(d=>[d.textContent,d.className,d.getBoundingClientRect()]),own=l.filter(([,c])=>/own/.test(c)),hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;return [...own.filter(([,,r])=>r.left<0||r.right>innerWidth||hit(r,top)||hit(r,dock)).map(q=>q[0]+' is hidden'),...own.flatMap(a=>l.filter(b=>b!==a&&hit(a[2],b[2])).map(b=>a[0]+' × '+b[0]))]});T(!out.length,'the own sums are free, '+where,out)
}
try{
  const a=await join('Hiir',[1280,720]);await a.look();await until(a,()=>test.blackjack.felts.get('blackjack-1')?.state?.st==='play'&&test.blackjack.stage.cards.count>4,null,70000);await sleep(3500);await a.shot('01-laud-vaba')
  const f=await join('Telefon',[844,390]),all=[a,f],q=hand(a);T(all.every(x=>x),'both in the casino')
  T(await a.evaluate(async()=>(await import('./renderer.js')).choice.use)===o.renderer,'drawn by '+o.renderer)
  for(const [i,x] of all.entries()){await x.put(7.1,18.47+i*.3-.3,-Math.PI/2);await sleep(400);const r=await x.evaluate(()=>tl.request({buy:200}));T(r.ok,x.who+' has chips',r)}
  // Everything the server says of the table to the page is kept, as it came.
  for(const x of all)await x.evaluate(()=>{window.heard=[];const h=g.net.onCasino;g.net.onCasino=m=>{heard.push(JSON.stringify(m));h(m)}})
  const early=async(x,card)=>{const l=await x.evaluate(()=>window.heard);return l.filter(m=>/"st":"play"/.test(m)&&!/"dealer":\["..","\?\?"\]/.test(m)).concat(l.filter(m=>/"st":"play"/.test(m)&&m.includes(card)))}
  T(await a.sit(2,()=>a.keyboard.press('KeyE')),'sat down with E');T(await f.sit(3,()=>f.locator('#pad .act').first().tap()),'sat down with a finger');await sleep(900);await a.shot('02-panused');await f.shot('03-telefon-panused');await fits(a,'1280 × 720');await fits(f,'844 × 390')
  // Round 1: the phone doubles, the mouse splits its pair; the dealer's hidden card is the queen of spades, of which there is no other.
  const [x,y]=await a.evaluate(()=>test.blackjack.xy());await a.mouse.click(x,y);T(await until(a,()=>test.blackjack.seat.laid.length===1),'a click in the ring lays 25');await a.locator('#rl [data-do=chip0]').click();await until(a,()=>test.blackjack.seat.laid.length===2);T(await a.bet()===30,'a chip button lays its chip',await a.bet())
  await a.keyboard.press('KeyQ');await until(a,()=>test.blackjack.seat.laid.length===1);await sleep(300);T(await a.bet()===25,'Q takes the last one back',await a.bet())
  await f.locator('#rl [data-do=chip1]').tap();await until(f,()=>test.blackjack.seat.laid.length===1);T(await f.bet()===25,'a finger lays 25',await f.bet())
  await deck(a,'6h 8h 6d 5c 8c Qs 9d 3s Tc Td 4h 5h');await a.keyboard.press('KeyF');await f.locator('#rl [data-do=main]').tap();T(await a.phase('play'),'the cards are dealt');T(await f.can('double'),'the phone may double');await f.shot('04-telefon-minu-kord');await fits(f,'844 × 390, own turn');await a.shot('05-teine-motleb')
  T((await a.said())[0].startsWith('Mõtleb Shots'),'the other one is seen thinking',await a.said());await f.locator('#rl [data-do=double]').tap();T(await a.can('split'),'my turn, a pair');await a.shot('06-paar');await a.keyboard.press('KeyQ');T(await until(a,()=>test.blackjack.seat.t.g.r.hands.filter(h=>h.split).length===2),'Q splits');await a.can('double');await sleep(500);await a.shot('07-jagatud');await fits(a,'1280 × 720, split');await fits(f,'844 × 390, others')
  T((await a.evaluate(()=>test.casino.till.n))===150,'25 more for the second hand',await a.table());await a.keyboard.press('KeyT');await sleep(200);T(await until(a,()=>test.blackjack.seat.t.g.r.hands.find(h=>h.split&&h.double)),'T doubles the first of them')
  T((await a.evaluate(()=>heard.filter(m=>/"st":"play"/.test(m)).length))>2,'the socket was listened to')
  for(const x of all)T(!(await early(x,'Qs')).length,x.who+': no message has the hidden card while the hands are played',(await early(x,'Qs')).slice(0,1))
  await a.can('stand');await a.keyboard.press('KeyF');T(await a.phase('show'),'the dealer plays');await sleep(500);const veil=await a.evaluate(()=>[document.querySelector('#rl .say').textContent,document.querySelector('#rl .spot span').textContent]);T(/avab/.test(veil[0]),'the result is not told before the cards lie',veil)
  await until(a,()=>test.blackjack.felts.get('blackjack-1').told(g.net.now()));await sleep(1500);await a.shot('08-tulemus');await f.shot('09-telefon-tulemus');console.log('      '+(await a.said()).join(' | '));const g1=(await a.table());T(g1.g.r.dealer[1]==='Qs','and now everybody sees it',g1.g.r)
  // Round 2: with the controller; a blackjack for the phone, upright.
  await f.setViewportSize({width:390,height:844});await a.phase('open');await sleep(900);await a.evaluate(plug);await a.evaluate(()=>dispatchEvent(new Event('gamepadconnected')));await sleep(400);await q.press('A',60,200);T(await until(a,()=>test.blackjack.seat.laid.length===1),'A lays a chip');await q.press('RB',60,200);await f.locator('#rl [data-do=main]').tap();await until(f,()=>test.blackjack.seat.laid.length===1);T(await f.bet()===25,'the last bet again');await f.shot('10-telefon-pysti-panus')
  await deck(a,'Ah 5h 9d Kh 4c 8s 2c Ks 3h');await q.press('Y',60,100);await f.locator('#rl [data-do=main]').tap();await a.phase('play');T(await a.can('hit'),'the controller\'s turn');await a.shot('11-pult');await f.shot('12-telefon-pysti-blackjack');await fits(f,'390 × 844')
  const had=()=>a.evaluate(()=>test.blackjack.seat.t.g.r.hands.find(h=>h.seat===2).cards.length);await q.press('A',60,100);T(await until(a,()=>test.blackjack.seat.t.g.r.hands.find(h=>h.seat===2).cards.length===3),'A takes a card',await had());await a.can('hit');await sleep(400);await q.press('Y',60,100);T(await a.phase('show'),'Y stands');await until(f,()=>test.blackjack.felts.get('blackjack-1').told(g.net.now()));await sleep(1200);await f.shot('13-telefon-pysti-tulemus');T(/Blackjack! Võitsid 37 €/.test((await f.said())[0]),'a blackjack pays 3:2, half a euro down',await f.said())
  // Round 3: the mouse leaves in the middle of a hand: it stands, and what it wins still comes.
  await a.phase('open');await sleep(700);await a.keyboard.press('Digit3');await until(a,()=>test.blackjack.seat.laid.length===1);const before=(await a.table()).chips;await deck(a,'Th 6d 9s Td 8h');await a.keyboard.press('KeyF');await a.phase('play',12000);await a.can('hit');await a.keyboard.press('KeyX');T(await until(a,()=>!test.blackjack.seat&&!document.querySelector('#rl')),'X stands up');T(await until(a,n=>test.casino.till.n===n,before+200),'the hand stood and won all the same',[before,(await a.table()).chips]);await sleep(500);await a.shot('14-lahkus')
  T(all.every(x=>!x.errors.length),'no error in the pages',all.map(x=>x.errors.slice(0,3)))
}catch(e){T(false,'ran to the end',e.message.slice(0,400))}
finally{await browser.close();proc.kill()}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0)
