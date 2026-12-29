// B2076: a home in a style, played in the page: bought furnished in the portal (keyboard and mouse), one room and the whole home
// anew with the preview, the purchase and one undo, the same with fingers on a phone and with a controller alone.
//   GRAFFITI_DB=<file> node server.mjs …; node dev/styles-check.mjs --url http://127.0.0.1:8700 --db <the same file> [--only buy,own,others,phone,pad] [--shots dir]
// The file is the server's own: the players of the check get their money there.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
import {packageOf,homeStyles} from '../public/plugins/home/styles.js'
import {eur} from '../public/plugins/home/price-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},db:{type:'string'},only:{type:'string',default:'buy,own,others,phone,pad'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch(),db=new DatabaseSync(o.db);db.exec('PRAGMA busy_timeout=4000')
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const l=listings.find(q=>q.id==='kalamaja'),rm=roomOf(l)
const until=(page,fn,arg,ms=5000)=>page.waitForFunction(fn,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
const join=async(name,size=[1100,700],init)=>{
  const {page,errors}=await open(size[0]<900?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init,renderer:'webgl'},name)
  const ready=async()=>{await page.evaluate(async()=>{window.g=await import('./game.js');window.home=await import('./plugins/home/index.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)});await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:60000})}
  await ready();const had=new Set(join.had||[]),who=db.prepare('SELECT who FROM money ORDER BY made DESC,rowid DESC').all().map(r=>r.who).find(w=>!had.has(w));join.had=[...had,who]
  page.who=who;page.give=async sum=>{db.prepare('UPDATE money SET cash=?,rev=rev+1 WHERE who=?').run(sum,who);await page.evaluate(v=>{test.estate.money=v},sum)}
  page.cash=()=>db.prepare('SELECT cash FROM money WHERE who=?').get(who).cash
  page.count=()=>db.prepare('SELECT count(*) n FROM pieces WHERE who=?').get(who).n
  page.see=()=>page.evaluate(()=>{const f=home.furnishing(),d=document.querySelector('dialog[open]');return {n:f.layout.items.length,wall:f.layout.wall,floor:f.layout.floor,trial:f.trial,inside:f.inside,kinds:f.layout.items.map(q=>q.t).sort().join(),aside:f.layout.aside?.length||0,win:d?.id||'',text:d?.innerText||'',prompt:document.querySelector('#prompt')?.textContent||'',toast:document.querySelector('#toast')?.textContent||''}})
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'})
  // The home bought for its price, with the plain furniture, and gone into.
  page.own=async()=>{await page.evaluate(()=>{const m=test.plugins.find(q=>q.id==='maakler');m.pick?.(null);test.enter(m)});await sleep(1200);await page.evaluate(id=>test.estate.purchase(id),l.id);ok(name,'the home is bought',await until(page,id=>test.estate.owned().includes(id),l.id));await page.evaluate(()=>test.exit());await sleep(500);await page.evaluate(id=>test.estate.goHome(id),l.id);await until(page,()=>g.w.game?.id==='maakler');await sleep(900)}
  page.styles=async()=>{if(!(await page.see()).inside){await page.keyboard.press('KeyB');await sleep(500)}if(!(await page.see()).win){await page.keyboard.press('KeyF');await sleep(400)}await page.locator('.win-tabs button',{hasText:'Stiilid'}).click();await sleep(400)}
  page.setDefaultTimeout(6000);page.errors=errors;join.errors=errors;return page
}
const overflow=page=>page.evaluate(()=>[...document.querySelectorAll('dialog[open] button,#apt button')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.height<43.5||r.left<0||r.right>innerWidth+1}).map(e=>e.textContent))
const parts={
  async buy(){
    const page=await join('Ostja'),say=(w,y,m)=>ok('buy',w,y,m),p=packageOf(rm,'pohja',l.id),total=l.price+p.price;await page.give(total+5)
    await page.evaluate(()=>{const m=test.plugins.find(q=>q.id==='maakler');m.pick?.(null);test.enter(m)});await sleep(1200)
    await page.evaluate(id=>g.w.estateLook(id),l.id);await sleep(700)
    const button=k=>page.locator('[data-key="look-'+k+'"]')
    const names=await page.locator('.um-looks button').allInnerTexts();say('six ways to have it',names.length===6,names);await page.locator('.um-looks').scrollIntoViewIfNeeded();await page.shot('portaal-1')
    await page.locator('.um-looks button',{hasText:'Luksuslik'}).or(page.locator('.um-looks button',{hasText:homeStyles.luksus.name})).first().click();await sleep(300);await page.getByText(/^Osta · /).click();await sleep(200);say('too dear: cannot be confirmed',await page.getByText(/^Kinnita ost/).isDisabled())
    await page.locator('.um-looks button',{hasText:homeStyles.pohja.name}).click();await sleep(900)
    const pics=await page.evaluate(()=>[...document.querySelectorAll('.um-shots img')].map(i=>i.complete&&i.naturalWidth));say('its pictures',pics.length>=2&&pics.every(Boolean),pics)
    await page.locator('.um-looks').evaluate(e=>e.scrollIntoView({block:'start'}));await sleep(300);await page.shot('portaal-2')
    await page.getByText('Osta · €'+total).click();await sleep(200);await page.locator('.um-buy').scrollIntoViewIfNeeded();await page.shot('portaal-3');await page.getByText('Kinnita ost €'+total).dblclick().catch(()=>{});say('bought',await until(page,id=>test.estate.owned().includes(id),l.id));await sleep(500)
    say('the price of both, once',page.cash()===5,[page.cash(),total]);say('every piece the player’s',page.count()===Object.values(await page.evaluate(()=>1)&&countOf(p.layout)).reduce((a,b)=>a+b,0),page.count())
    await page.evaluate(()=>{document.querySelector('dialog[open]')?.close();test.exit()});await sleep(500);await page.evaluate(id=>test.estate.goHome(id),l.id);await sleep(1500);const s=await page.see()
    say('it stands as shown',s.n===p.layout.items.length&&s.wall===homeStyles.pohja.wall&&!s.aside,s);await page.shot('ostetud');return page
  },
  async own(){
    const page=await join('Omanik'),key=async(k,ms=300)=>{await page.keyboard.press(k);await sleep(ms)},say=(w,y,m)=>ok('own',w,y,m);await page.give(l.price+9000);await page.own()
    const first=await page.see(),start=page.cash();await page.styles();let s=await page.see();say('four styles with prices',Object.values(homeStyles).every(q=>s.text.includes(q.name))&&(s.text.match(/€/g)||[]).length>=5,s.text);await page.shot('stiilid-1')
    const tile=n=>page.locator('.win-tile',{hasText:n});await tile(homeStyles.klassika.name).click();await sleep(700);s=await page.see();say('shown before buying',s.trial?.style==='klassika'&&s.trial.zone===null&&s.wall===homeStyles.klassika.wall&&page.cash()===start&&page.count()===0,s.trial);say('the price stands on the screen',/Vali see · [\d\s]+€/.test(s.prompt),s.prompt);await page.shot('stiilid-2')
    // Back: nothing has happened, on the server neither.
    await key('Escape',500);s=await page.see();say('Esc leaves all as it was',!s.trial&&s.kinds===first.kinds&&s.wall===first.wall&&page.cash()===start);await page.styles();await tile(homeStyles.klassika.name).click();await sleep(600);const cost=(await page.see()).trial.cost;await key('KeyE',500);s=await page.see();say('the window says the price and what goes',s.win==='aptList'&&s.text.includes('Osta ja sisusta · '+eur(cost))&&/lähevad ära/.test(s.text),s.text);await page.shot('stiilid-3')
    await page.getByText(/^Osta ja sisusta/).dblclick().catch(()=>{});say('bought',await until(page,()=>!home.furnishing().trial&&home.furnishing().layout.items.some(q=>q.t==='quiltbed')));await sleep(900);s=await page.see();say('paid once',page.cash()===start-cost,[page.cash(),start,cost]);const n=page.count();say('all of it stands',s.wall===homeStyles.klassika.wall&&db.prepare('SELECT count(*) n FROM pieces WHERE who=? AND place IS NULL').get(page.who).n===0,s.toast);await page.shot('stiilid-4')
    // One room in another style: what is there goes to the store room.
    await page.styles();for(let i=0;i<5&&!/Mida sisustada[\s\S]{0,12}Magamistuba/.test((await page.see()).text);i++){await page.locator('.win-row',{hasText:'Mida sisustada'}).locator('button').last().click();await sleep(200)}await sleep(300);await page.shot('stiilid-5');await tile(homeStyles.luksus.name).click();await sleep(600);s=await page.see();const t=s.trial;say('one room only',t?.zone!==null&&t.stored>0&&s.wall===homeStyles.klassika.wall,t);await page.shot('stiilid-6');await key('KeyE',400);await page.shot('stiilid-7');const cash=page.cash();await page.getByText(/^Osta ja sisusta/).click();await sleep(1200)
    s=await page.see();say('the room is done, the old things in the store room',page.cash()===cash-t.cost&&page.count()===n+t.more&&db.prepare('SELECT count(*) n FROM pieces WHERE who=? AND place IS NULL').get(page.who).n===t.stored,[page.cash(),cash,t,page.count(),n]);await page.shot('stiilid-8')
    await key('KeyZ',1500);s=await page.see();say('one undo brings the room and the money back',page.cash()===cash&&page.count()===n&&s.kinds.includes('quiltbed'),[page.cash(),cash,page.count(),n,s.toast]);await key('KeyZ',1500);s=await page.see();say('and the first home',page.cash()===start&&page.count()===0&&s.kinds===first.kinds&&s.wall===first.wall,[page.cash(),start,page.count(),s.toast])
    // A purse too small.
    await page.give(20);if((await page.see()).inside)await key('KeyB',400);await page.styles();s=await page.see();say('what is missing is said',/puudu/.test(s.text),s.text);await tile(homeStyles.toostus.name).click();await sleep(500);await key('KeyE',400);await page.getByText(/^Osta ja sisusta/).click();await sleep(400);s=await page.see();say('and nothing is bought',/puudu/.test(s.text+s.toast)&&page.count()===0&&page.cash()===20&&!!s.trial,s.toast);await page.shot('stiilid-9')
    return page
  },
  // Korter 62, which players share, and the house one builds oneself.
  async others(){
    const page=await join('Naaber'),say=(w,y,m)=>ok('others',w,y,m);await page.give(20000);const start=page.cash()
    for(const where of ['korter','oma']){
      await page.evaluate(where=>{const m=test.plugins.find(q=>q.id===(where==='oma'?'maakler':'home'));if(where==='oma')m.pickHome({id:'oma',title:'Oma maja',street:'Ehitusplats',w:12,d:10,floor:1,sky:0xa8d8a0});test.enter(m)},where);await sleep(1500);await until(page,()=>g.w.pieces.known)
      await page.styles();await page.locator('.win-tile',{hasText:homeStyles.toostus.name}).click();await sleep(800);await page.shot(where+'-1');await page.keyboard.press('KeyE');await sleep(400);await page.getByText(/^Osta ja sisusta/).click();await sleep(1500);let s=await page.see();say(where+': furnished',!s.trial&&s.wall===homeStyles.toostus.wall&&page.cash()<start&&db.prepare('SELECT count(*) n FROM pieces WHERE who=? AND place IS NULL').get(page.who).n===0,[s.toast,s.n]);await page.shot(where+'-2')
      await page.evaluate(()=>test.exit());await sleep(500);await page.evaluate(where=>test.enter(test.plugins.find(q=>q.id===(where==='oma'?'maakler':'home'))),where);await sleep(1500);if(where==='korter'){await until(page,()=>home.furnishing().layout.items.length>0,null,9000);s=await page.see();say(where+': kept',s.wall===homeStyles.toostus.wall&&!s.aside,[s.n,s.aside])}
      if(where==='korter'){await page.styles();const had=page.cash();await page.locator('.win-tile',{hasText:homeStyles.pohja.name}).click();await sleep(800);await page.keyboard.press('KeyE');await sleep(400);await page.getByText(/^Osta ja sisusta/).click();await sleep(1500);await page.keyboard.press('KeyZ');await sleep(1600);s=await page.see();say(where+': undone',page.cash()===had&&s.wall===homeStyles.toostus.wall,[page.cash(),had,s.toast]);await page.evaluate(()=>test.exit());await sleep(500)}
    }
    return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.give(l.price*2+9000)
    await page.evaluate(()=>{const m=test.plugins.find(q=>q.id==='maakler');m.pick?.(null);test.enter(m)});await sleep(1200);await page.evaluate(id=>g.w.estateLook(id),l.id);await sleep(700);await page.locator('.um-looks button',{hasText:homeStyles.toostus.name}).tap();await sleep(900);await page.locator('.um-looks').evaluate(e=>e.scrollIntoView({block:'start'}));await sleep(300);await page.shot('tel-1');let small=await overflow(page);say('the portal fits',!small.length,small);await page.evaluate(()=>{document.querySelector('dialog[open]')?.close();test.exit()});await sleep(400)
    await page.own();await page.locator('#apt .open').tap();await sleep(500);if(!(await page.see()).win){await page.locator('#apt [data-do=list]').tap();await sleep(400)}await page.locator('.win-tabs button',{hasText:'Stiilid'}).tap();await sleep(500);await page.shot('tel-2');small=await overflow(page);say('large enough and on the screen',!small.length,small)
    await page.locator('.win-tile',{hasText:homeStyles.toostus.name}).tap();await sleep(800);await page.shot('tel-3');let s=await page.see();say('shown',s.trial?.style==='toostus',s.trial);small=await overflow(page);say('the buttons fit',!small.length,small);const cash=page.cash()
    await page.getByText('Vali see').filter({visible:true}).last().tap();await sleep(400);await page.shot('tel-4');await page.getByText(/^Osta ja sisusta/).tap();await sleep(1300);s=await page.see();say('bought',!s.trial&&s.wall===homeStyles.toostus.wall&&page.cash()<cash,s.toast);await page.shot('tel-5');await page.locator('#apt [data-do=undo]').tap();await sleep(1400);say('undone',page.cash()===cash&&page.count()===0,[page.cash(),cash,(await page.see()).toast]);return page
  },
  async pad(){
    const page=await join('Pult',[1100,700],plug),h=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.give(l.price+9000);await page.own();await h.press('up',90,300);await page.evaluate(()=>home.key('KeyB'));await sleep(500);say('furnishing',(await page.see()).inside);for(let i=0;i<4&&!(await page.see()).win;i++){ // the first visit to a home may hold the page for two seconds
      await h.press('RB',120,900)}say('RB opens the window',!!(await page.see()).win);await page.shot('pult-0');const cash=page.cash()
    await h.pick('Stiilid');await sleep(400);await h.pick(homeStyles.luksus.name);await sleep(700);let s=await page.see();say('shown',s.trial?.style==='luksus',s);await page.shot('pult-1');await h.press('A',90,500);s=await page.see();say('A opens the price',s.win==='aptList',s.win);await h.pick('Osta ja sisusta');await sleep(1300);s=await page.see();say('bought',!s.trial&&s.wall===homeStyles.luksus.wall&&page.cash()<cash,s.toast)
    if(!s.inside){await page.evaluate(()=>home.key('KeyB'));await sleep(400)}if((await page.see()).win)await h.press('B',90,300);await h.press('left',90,1400);say('◀ undoes',page.cash()===cash&&page.count()===0,[page.cash(),cash,(await page.see()).toast])
    if((await page.see()).inside){await h.press('RB',90,400);await h.pick('Stiilid');await sleep(300);await h.pick(homeStyles.pohja.name);await sleep(500);await h.press('B',90,400);s=await page.see();say('B leaves it',!s.trial,s)}else say('still furnishing',false);return page
  },
}
const countOf=layout=>{const c={};for(const q of layout.items)if(eurOf(q.t))c[q.t]=(c[q.t]||0)+1;return c}
const {priceOf:eurOf}=await import('../public/plugins/home/price-rules.js')
for(const k of o.only.split(',')){const t=Date.now();try{const page=await parts[k]();if(page.errors.length)ok(k,'no errors',false,page.errors);await page.close()}catch(e){bad.push(k+': '+e.stack.slice(0,500)+' '+join.errors);for(const c of browser.contexts())for(const q of c.pages()){if(o.shots)await q.screenshot({path:o.shots+'/viga-'+k+'.png'}).catch(()=>{});await q.close()}}console.log(k+' '+((Date.now()-t)/1000).toFixed(0)+' s')}
await browser.close();db.close()
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS');process.exit(bad.length?1:0)
