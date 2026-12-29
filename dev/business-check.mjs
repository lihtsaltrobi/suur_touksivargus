// B2086: a business played in the page: with the keyboard (bought at the hall, let out, empty, fetched one by one, mended, money out,
// closed), on a phone with fingers, with a controller alone, and with two players and a message sent twice.
//   node dev/business-check.mjs --url http://127.0.0.1:9100 [--only keys,phone,pad,two] [--shots dir]     against a DEBUG=1 server
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {hall,rates,spotOf} from '../public/business-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9100'},only:{type:'string',default:'keys,phone,pad,two'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch()
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const out=(u,v)=>[hall.x+u*Math.cos(hall.a)+v*Math.sin(hall.a),hall.z-u*Math.sin(hall.a)+v*Math.cos(hall.a)]
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open(small?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:{newPage:async a=>(await browser.newContext(a)).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init,renderer:'webgl'},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.go=async(x,z,a,ms=3500)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false,null,{timeout:60000,polling:200});await sleep(ms);await page.evaluate(a=>{g.p.a=a},a);await sleep(250)}
  page.firm=()=>page.evaluate(()=>test.firma.view);page.app=()=>page.evaluate(()=>test.firma.app());page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'})
  page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<4;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(200)}await sleep(500)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({firm:{hurry:ms}}),ms);await sleep(500)}
  page.until=async expression=>{for(let i=0;i<60;i++){if(await page.evaluate(expression))return true;await sleep(120)}return false} // asked from here: the page's policy lets no text be run in it
  page.press=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().click();await sleep(450)}
  return page
}
const parts={
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m)
    await page.rich();await page.go(...out(4,15),hall.a);await page.shot('hall-free');await page.go(...out(0,2.5),hall.a,1500)
    say('E at the hall',/hakka ärimeheks/.test(await page.prompt()),await page.prompt());await page.keyboard.press('KeyE');await sleep(700);await page.shot('buy')
    const had=await page.cash();await page.locator('#firmaApp input').first().fill('  Kiire   Kilu ');await page.press('Osta äri')
    say('bought',await page.until(`test.firma.view?.name==='Kiire Kilu'`),await page.app());say('paid once',await page.cash()===had-rates.price,[had,await page.cash()])
    await page.press('Rotermann');await page.shot('choose');await page.press('Saada')
    say('let out',await page.until(`test.firma.view?.out?.place==='rotermann'`));await page.shot('riding')
    say('what will break is not told',!('badGood'in(await page.firm()).out))
    await page.hurry(3.2*3600e3);let v=await page.firm();say('empty after some hours, rides in the till',v.out?.flat>0&&v.till>rates.cash+30*rates.ride,v);await page.evaluate(()=>test.firma.show());await sleep(500);await page.shot('fetch')
    await page.press('Juhata lähima');await page.evaluate(()=>g.phoneApp.toggle());await sleep(200);say('the way is on the map',await page.evaluate(()=>!!(g.w.trip?.points?.length||g.w.destination)))
    for(let n=0;n<rates.start;n++){
      const q=await page.evaluate(()=>test.firma.left()[0]);if(!q)break
      if(!n){await page.go(q.x+3.4,q.z+2,Math.atan2(3.4,2)+.35,4000);await page.shot('empty')}await page.go(q.x+.9,q.z+.9,0,500)
      const seen=await page.until(`/Vaheta aku/.test(document.querySelector('#prompt')?.textContent||'')`);say('E by scooter '+q.i,seen,await page.prompt())
      await page.keyboard.press('KeyE');if(!n){await sleep(1100);await page.shot('home')}
      say('fetched '+q.i,await page.until(`!test.firma.view.out||test.firma.view.out.got.includes(${q.i})`),[await page.firm(),await page.evaluate(()=>[test.firma.waiting,document.querySelector("#toast")?.textContent])]);await sleep(150)
    }
    v=await page.firm();say('all in the hall',!v.out&&v.good+v.broken+v.tape===rates.start,v)
    await page.go(...out(5,9),hall.a);await page.shot('rack')
    await page.evaluate(()=>test.firma.show('firm'));await sleep(400);await page.shot('firm');await page.press('Raamat');await page.shot('book');say('the book tells the rides',/Sõidud/.test(await page.app()));await page.press('Kassa');await page.shot('till')
    const before=await page.cash(),till=Math.floor((await page.firm()).till/100);await page.locator('#firmaApp input').fill('30');await page.press('Võta välja');await sleep(400);say('30 out',await page.cash()===before+30,[before,await page.cash(),till,await page.app()])
    await page.locator('#firmaApp input').fill('100000');await page.press('Võta välja');await sleep(300);say('not more than there is',await page.cash()===before+30)
    await page.press('Äri');await page.press('Pane äri kinni');await page.press('vajuta uuesti');say('closed',await page.until(`test.firma.view===null`));say('less than it cost',await page.cash()<had)
    return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.rich();await page.go(...out(0,2.5),hall.a)
    await page.evaluate(()=>test.firma.show());await sleep(600);await page.shot('phone-buy')
    const fits=async n=>say(n+': nothing small or over the edge',!(await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<39.5||r.left<0||r.right>innerWidth+.5).map(([t,r])=>t+' '+Math.round(r.height)))).length,await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button')].map(e=>e.innerText+' '+Math.round(e.getBoundingClientRect().height)).join('|')))
    const tap=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().tap();await sleep(500)}
    await fits('buy');await tap('Osta äri');say('bought',await page.until(`!!test.firma.view`));await page.shot('phone-now');await tap('Vanalinn');await fits('districts');await page.shot('phone-choose');await tap('Saada');say('let out',await page.until(`!!test.firma.view.out`))
    await page.shot('phone-riding');await page.hurry(3*3600e3);await fits('fetch');await page.shot('phone-fetch');await tap('Kutsu kaubik');say('the van came',await page.until(`!test.firma.view.out`))
    for(const t of ['Kassa','Raamat','Äri']){await tap(t);await fits(t);await page.shot('phone-'+t)}
    return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),h=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await page.go(...out(0,2.5),hall.a)
    await h.press('X',90,900);let t=await h.top();if(!t?.text?.includes('Tõuksirent')){await h.press('A',90,900);t=await h.top()}
    say('the button at the hall opens it',!!t?.text?.includes('Tõuksirent'),t);await page.shot('pad-buy')
    await h.to('Osta äri');await h.press('A',90,900);say('bought',await page.until(`!!test.firma.view`),await h.top())
    await h.to('Telliskivi');await h.press('A',90,500);await page.shot('pad-choose');await h.to('Saada 8');await h.press('A',90,900);say('let out',await page.until(`test.firma.view?.out?.place==='telliskivi'`),await h.top())
    await h.press('B',90,400);await h.press('B',90,400);say('B shuts it',!(await h.top()),await h.top());return page
  },
  async two(){
    const [a,b]=await Promise.all([join('Anu'),join('Bert')]),say=(w,y,m)=>ok('two',w,y,m);await a.rich();await Promise.all([a.go(...out(0,2.5),hall.a),b.go(...out(-6,5),hall.a)])
    const had=await a.cash(),twice=(page,m)=>page.evaluate(m=>{g.net.send(m);setTimeout(()=>g.net.send(m),250)},m)
    await twice(a,{firm:{op:'buy',key:'kaks-korda-1',name:'Anu Äri',colour:2,sign:'kass',price:rates.price}});await sleep(1200);say('a purchase sent twice counts once',await a.cash()===had-rates.price,[had,await a.cash()])
    await twice(a,{firm:{op:'put',key:'kaks-korda-2',n:50}});await sleep(1200);say('money put in twice counts once',await a.cash()===had-rates.price-50&&Math.abs((await a.firm()).till-rates.cash-5000)<20,await a.firm())
    await b.evaluate(()=>test.firma.load(true));await sleep(700);say('the other sees the name on the board, not the firm',await b.evaluate(()=>test.firma.view===null&&test.firma.firms.some(f=>f.name==='Anu Äri')));await b.shot('board')
    await a.evaluate(()=>test.firma.send('go',{place:'telliskivi'}));await sleep(600);await a.hurry(9*3600e3)
    const q=spotOf('telliskivi',0);await b.evaluate(()=>g.net.send({firm:{op:'pick',key:'vooras-touks',i:0}}));await sleep(500);void q;say('a stranger cannot fetch',!(await a.firm()).out||!(await a.firm()).out.got.length)
    await a.close();return b
  }
}
const t0=Date.now(),names=o.only.split(',')
// Two at a time: a page of the city is heavy.
for(let i=0;i<names.length;i+=2)await Promise.all(names.slice(i,i+2).map(async n=>{try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0])}console.log(n+' '+Math.round((Date.now()-t0)/1000)+' s')}))
for(const b of bad)console.log('  '+b.slice(0,700))
console.log(bad.length?'VIGA '+bad.length:'KORRAS');await browser.close();process.exit(bad.length?1:0)
