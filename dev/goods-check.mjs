// B2255: the market of goods played in the page: `two`: Anu with a computer's keyboard offers fish and leaves the game, Peeter with a finger on a phone
// buys it for his café, Anu comes back, finds the money and is told; then each leaves a wish. `pad`: a sale and a wish with a controller alone.
// A minute or two.
//   node dev/goods-check.mjs --url http://127.0.0.1:8673 [--only two,pad] [--shots dir]
// The server: DEBUG=1 MONEY_EARN_BURST=60000 and a database of its own; an empty one each time; the check gives goods by the test server's {kaup:{give}}.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {cafe} from '../public/cafe-rules.js'
import {middle} from '../public/kapajev-rules.js'
import * as M from '../public/market-goods-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8673'},only:{type:'string',default:'two,pad'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],good=[],{browser}=await launch(),run=Date.now().toString(36).slice(-4)
const ok=(part,what,yes,more='')=>{(yes?good:bad).push(part+': '+what);console.log((yes?'  jah ':'  EI  ')+part+': '+what+(yes?'':' '+JSON.stringify(more).slice(0,700)))}
// A player with a storage of their own, so that they can come back as the same one.
async function join(name,size,{init,context}={}){
  const small=size[0]<900;let ctx=context
  const {page,errors}=await open({newPage:async a=>(ctx||=await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer:'webgl',init},name+run)
  page.setDefaultTimeout(15000);page.errors=errors;page.ctx=ctx
  await page.evaluate(async()=>{window.g=await import('./game.js');window.__g=g;window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(expression,ms=10000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(120)}return false}
  page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async n=>{for(let i=0;i<16&&!await page.evaluate(n=>g.stats.money>n,n);i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(150)}return page.until(`g.stats.money>${n}`)}
  page.idle=()=>page.until(`!test.goods.waiting`);page.key=k=>page.locator(`#firmaApp [data-key="${k}"]`).first()
  page.give=async(g,n)=>{await page.evaluate(([k,n])=>g.net.send({kaup:{give:[k,n]}}),[g,n]);await page.until(`test.goods.view?.goods.${g}.have>=${n}`)}
  // A finger or the mouse on what has this key; inside: the choice of a row of choices.
  page.touch=async(k,inside)=>{const b=inside?page.key(k).locator('button',{hasText:inside}).first():page.key(k);await b.scrollIntoViewIfNeeded();await(small?b.tap():b.click());await sleep(200);await page.idle();await sleep(250)}
  // The keyboard alone: Tab until it has the focus, Enter.
  page.tab=async(k,inside='')=>{for(let i=0;i<120;i++){if(await page.evaluate(([k,t])=>{const a=document.activeElement,h=a?.closest?.('[data-key]');return h?.dataset.key===k&&a.innerText.includes(t)},[k,inside])){await page.keyboard.press('Enter');await sleep(200);await page.idle();await sleep(300);return true}await page.keyboard.press('Tab');await sleep(25)}return false}
  page.lobby=async()=>{await page.evaluate(()=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('firma')});await sleep(700)}
  page.go=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(900)}
  return page
}
// Nothing sticks out of the phone, and what is pressed is large enough for a finger.
const fits=async(page,part,n)=>{const l=await page.evaluate(()=>{const r=document.querySelector('#firmaApp').getBoundingClientRect();return [...document.querySelectorAll('#firmaApp button,#firmaApp .ph-card')].filter(e=>e.getClientRects().length).map(e=>[e.innerText.slice(0,40),e.getBoundingClientRect(),e]).filter(([,q,e])=>q.left<r.left-1||q.right>r.right+1||e.tagName==='BUTTON'&&(q.height<30||q.width<30)||e.scrollWidth>e.clientWidth+2).map(([t,q])=>t+' '+Math.round(q.left-r.left)+'..'+Math.round(q.right-r.right)+' h'+Math.round(q.height))});ok(part,'fits: '+n,!l.length,l)}
const parts={
  async two(){
    const say=(w,y,m)=>ok('two',w,y,m),c=M.middle('kala');let a=await join('Anu',[1280,720]);await a.go(cafe.x,cafe.z,cafe.a);await a.give('kala',30)
    await a.lobby();say('a line in the app Äri',/Kaubaturg/.test(await a.app()),await a.app());await a.shot('1-ari-nimekiri')
    for(let i=0;i<60&&!await a.evaluate(()=>document.activeElement?.tagName==='BUTTON'&&/Kaubaturg/.test(document.activeElement.innerText));i++){await a.keyboard.press('Tab');await sleep(25)}
    await a.keyboard.press('Enter');await sleep(500);say('the keyboard opens the market',/ports|portsu/.test(await a.app()),await a.app());await a.shot('2-turg-arvuti')
    say('the amount',await a.tab('kogus','25'));say('the price',await a.tab('hind','keskmine'));const text=await a.app();await a.key('paku').scrollIntoViewIfNeeded();await a.shot('3-pakkumine-arvuti')
    say('the sum stands before the press',text.includes('saad '+M.say(25*c-M.fee(25*c))),text);say('offered with the keyboard',await a.tab('paku')&&await a.until(`test.goods.view.orders[0]?.qty===25&&test.goods.view.goods.kala.have===5`),await a.evaluate(()=>test.goods.view.orders))
    const had=await a.cash(),state=a.ctx;await a.shot('4-uleval');await a.goto('about:blank');await sleep(600)
    // Peeter: the café's own window.
    const b=await join('Peeter',[390,844]);say('rich',await b.rich(8000));await b.go(cafe.x,cafe.z,cafe.a);await b.evaluate(()=>test.cafe.show());await sleep(700);await b.locator('#firmaApp input').first().fill('Proovi kohvik');await b.locator('#firmaApp button',{hasText:'Osta kohvik'}).first().tap()
    say('a café',await b.until(`!!test.cafe.view`),await b.app());await b.evaluate(()=>test.cafe.send('put',{n:300}));await sleep(500);await b.evaluate(()=>test.cafe.show('goods'));await sleep(700)
    let app=await b.app();if(!/Oma kaup/i.test(app)){const s=b.locator('#firmaApp .ph-seg button',{hasText:'Lett'}).first();await s.tap();await sleep(600);app=await b.app()}
    say('where it is cheaper now',/Praegu odavaim/.test(app)&&app.includes('mängijalt '+M.say(c)),app);await b.key('varu-kala').scrollIntoViewIfNeeded();await b.shot('5-kohvik-telefon');await fits(b,'two','the café\'s goods')
    const till=await b.evaluate(()=>test.cafe.view.till);await b.touch('varu-kala');say('bought with a finger, from the till',await b.until(`test.goods.view.at.cafe.stock.kala===20`),await b.evaluate(()=>test.goods.view.at));say('the till paid what the button said',await b.evaluate(()=>test.goods.view.at.cafe.till)===till-20*c,till)
    await b.touch('turg-kala');await sleep(300);await fits(b,'two','the market on a phone');await b.shot('6-turg-telefon');await b.touch('kogus','10');await b.key('soovi').scrollIntoViewIfNeeded();await b.shot('7-soov-telefon');await b.touch('soovi')
    say('the rest of the offer meets the wish at once',await b.until(`test.goods.view.at.cafe.stock.kala===25&&test.goods.view.orders[0]?.qty===5`),await b.evaluate(()=>test.goods.view))
    await b.touch('kaubad','Minu');await fits(b,'two','one\'s own');await b.shot('8-minu-telefon')
    // Anu comes back.
    a=await join('Anu',[1280,720],{context:state});const net=20*c-M.fee(20*c)+5*c-M.fee(5*c);say('the money is there',await a.until(`Math.floor(g.stats.money)>=${had}+${Math.floor(net/100)-1}`),[had,await a.cash()])
    say('and she is told',await a.until(`test.goods.view?.notes.filter(q=>q.did==='muudud').length===2`),await a.evaluate(()=>test.goods.view));await a.shot('9-anu-tagasi');await a.evaluate(()=>test.goods.show('minu'));await sleep(700);await a.shot('10-anu-uudised');say('the news are in words',/Müüdud: 20 portsu kala/.test(await a.app()),await a.app())
    await a.evaluate(()=>test.goods.show('osa'));await sleep(400);say('a wish with the keyboard',await a.tab('kogus','5')&&await a.tab('hind','odav')&&await a.tab('soovi')&&await a.until(`test.goods.view.orders.some(o=>o.g==='osa'&&o.side==='buy'&&o.qty===5)`),await a.evaluate(()=>test.goods.view.orders))
    await a.shot('11-soov-arvuti');await b.evaluate(()=>test.goods.show('kala'));await sleep(300);await b.touch('hoia','Jäta endale');say('the switch',await b.until(`test.goods.kept.includes('kala')`));await b.shot('12-hoia-telefon')
    // A part from Kapajev kept: by the page's own way from his box; when the store is full it is paid.
    await b.go(middle.x+3,middle.z,0);await b.evaluate(()=>test.goods.send('keep',{g:'osa',on:true}));await b.until(`test.goods.kept.includes('osa')`);await b.evaluate(()=>test.goods.keepPart(16));say('a part of €16 kept is 5 units',await b.until(`!test.goods.parts.length&&test.goods.view.goods.osa.have===5`),await b.evaluate(()=>test.goods.view.goods.osa))
    await b.give('osa',295);const rich=await b.cash();await b.evaluate(()=>test.goods.keepPart(16));say('a full store: it is paid as ever',await b.until(`!test.goods.parts.length&&Math.floor(g.stats.money)===${rich+16}`),[rich,await b.cash()])
    for(const p of [a,b]){ok('two','no error in the page',!p.errors.length,p.errors.slice(0,3));await p.close()}
  },
  async pad(){
    const page=await join('Pult',[1080,640],{init:plug}),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.go(cafe.x,cafe.z,cafe.a);await page.give('osa',12);await page.lobby()
    await q.pick('Kaubaturg');await sleep(500);say('the app opens the market',/Kui palju/i.test(await page.app()),await page.app());await q.pick('^Autoosad');await q.pick('^10$');await q.pick('^€3,83');await q.to('Pane 10 müüki');await page.shot('pult-1-pakkumine');await q.press('A',90,900)
    say('a sale',await page.until(`test.goods.view.orders[0]?.side==='sell'&&test.goods.view.orders[0].qty===10`),await q.top());await q.pick('^Köögivili');await sleep(200);await q.pick('^5$');await q.to('Soovi 5');await page.shot('pult-2-soov');await q.press('A',90,900)
    say('a wish',await page.until(`test.goods.view.orders.some(o=>o.side==='buy'&&o.g==='aed'&&o.qty===5)`),await q.top());await q.pick('^Minu');await page.shot('pult-3-minu');for(let i=0;i<4&&await q.top();i++)await q.press('B',90,400);say('B shuts it',!(await q.top()),await q.top())
    ok('pad','no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()
  }
}
const t0=Date.now()
for(const n of o.only.split(','))try{await parts[n]()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/goods-check[^\n]*/g)||[]).slice(0,2).join())}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' · '+good.length+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
