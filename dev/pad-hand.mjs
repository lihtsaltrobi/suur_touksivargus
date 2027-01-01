// B2140: a made-up Xbox controller for a page of Playwright, and a hand that uses it: no key and no mouse at all.
// hand(page) gives {press, hold, stick, triggers, look, to (the focus to a choice, by the D-pad), pick, wheel, …}.
export const B={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,View:8,Menu:9,LS:10,RS:11,up:12,down:13,left:14,right:15}
// Runs in the page before the game does.
export const plug=()=>{
  globalThis.__pad={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],timestamp:0,buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))}
  navigator.getGamepads=()=>[globalThis.__pad,null,null,null]
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export function hand(page){
  const set=(i,v)=>page.evaluate(([i,v])=>{const b=__pad.buttons[i];b.pressed=b.touched=v>0;b.value=v},[i,v])
  const n=b=>typeof b==='number'?b:B[b]
  const h={
    set:(b,v)=>set(n(b),v),
    // at least three pictures each way: on a busy computer 90 ms may pass between two of them, and the game never sees the button
    async press(b,ms=90,after=150){const seen=()=>page.evaluate(async()=>{for(let k=0;k<3;k++)await new Promise(requestAnimationFrame)});await set(n(b),1);await sleep(ms);await seen();await set(n(b),0);await seen();await sleep(after)},
    async axes(list){await page.evaluate(l=>{for(const [i,v] of l.entries())if(v!=null)__pad.axes[i]=v},list)},
    async stick(x,y,ms){await h.axes([x,y]);if(ms){await sleep(ms);await h.axes([0,0])}},
    async look(x,y,ms){await h.axes([null,null,x,y]);if(ms){await sleep(ms);await h.axes([null,null,0,0])}},
    async rest(){await h.axes([0,0,0,0]);for(let i=0;i<17;i++)await set(i,0)},
    // What is on top now: its name, its choices, which one has the focus.
    top:()=>page.evaluate(()=>{
      const all=[...document.querySelectorAll('dialog[open]')],d=all.filter(e=>e.matches(':modal')).at(-1)||all.at(-1)||document.querySelector('#robe,#retro')||null
      if(!d||!d.getClientRects().length)return null
      const seen=e=>!e.disabled&&e.getClientRects().length&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'
      const list=[...d.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(seen)
      const name=e=>((e.getAttribute('aria-label')||'')+' '+(e.innerText||e.value||e.placeholder||'')+' '+(e.labels?.[0]?.innerText||'')+' '+(e.closest('.win-row')?.querySelector('.win-name')?.innerText||'')).replace(/\s+/g,' ').trim()
      return {id:d.id,app:d.id==='phone'?window.test?.w&&window.__g?.phoneApp?.app:null,choices:list.map(name),on:list.indexOf(document.activeElement),text:d.innerText.slice(0,4000)}
    }),
    // The focus goes to the choice whose name has this in it: by the D-pad alone, towards where it lies.
    async to(what,most=110){
      let last='',turns=0;const been=new Map()
      for(let k=0;k<most;k++){
        const w=await page.evaluate(src=>{
          const re=new RegExp(src,'i'),all=[...document.querySelectorAll('dialog[open]')],d=all.filter(e=>e.matches(':modal')).at(-1)||all.at(-1)||document.querySelector('#robe,#retro')
          if(!d)return {none:true}
          const seen=e=>!e.disabled&&e.getClientRects().length&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'
          const name=e=>((e.getAttribute('aria-label')||'')+' '+(e.innerText||e.value||e.placeholder||'')+' '+(e.labels?.[0]?.innerText||'')+' '+(e.closest('.win-row')?.querySelector('.win-name')?.innerText||'')).replace(/\s+/g,' ').trim()
          const t=[...d.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(seen).find(e=>re.test(name(e)))
          if(!t)return {none:true}
          const a=document.activeElement;if(a===t)return {at:true}
          if(!d.contains(a)||a===d)return {dx:0,dy:1}
          const p=t.getBoundingClientRect(),q=a.getBoundingClientRect()
          return {dx:p.right<=q.left+4?-1:p.left>=q.right-4?1:0,dy:p.bottom<=q.top+4?-1:p.top>=q.bottom-4?1:0,key:Math.round(q.x)+','+Math.round(q.y)}
        },what instanceof RegExp?what.source:what)
        if(w.none)throw Error('no such choice: '+what)
        if(w.at)return true
        turns=w.key===last?turns+1:0;last=w.key
        const again=(been.get(w.key)||0)+1;been.set(w.key,again)
        if(w.key&&again>1&&Math.random()<.5){await h.press(['right','down','left','up'][Math.floor(Math.random()*4)],60,70);continue} // been here: another way about
        const v=w.dy<0?'up':w.dy>0?'down':null,s=w.dx<0?'left':w.dx>0?'right':null
        await h.press((turns%3===1?s||v:turns%3===2?'down':v||s)||'down',60,70)
      }
      throw Error('the D-pad does not get to: '+what)
    },
    async pick(what,most){await h.to(what,most);await h.press('A',130,330)},
    // LB held, the right stick to the row, LB let go.
    async wheel(what){
      await set(4,1);await page.waitForFunction(()=>test.gamepad.wheel.open,null,{timeout:2500,polling:50}).catch(()=>{});await sleep(60)
      for(let page_=0;page_<3;page_++){
        const w=await page.evaluate(()=>({open:test.gamepad.wheel.open,rows:test.gamepad.wheel.rows.map(r=>r.label),page:test.gamepad.wheel.page}))
        if(!w.open){await set(4,0);throw Error('no wheel')}
        const i=w.rows.findIndex(r=>new RegExp(what.source||what,'i').test(r));if(i<0){await h.press('B');await set(4,0);throw Error('not on the wheel: '+what+' of '+w.rows)}
        if(Math.floor(i/8)!==w.page){await h.press('RB');continue}
        const len=Math.min(8,w.rows.length-w.page*8),a=(i%8)/len*Math.PI*2
        await h.look(Math.sin(a),-Math.cos(a));await sleep(200);await set(4,0);await sleep(60);await h.look(0,0);await sleep(250);return
      }
    },
    // The world's question (question.js): the answer with this in it.
    async answer(what){
      const re=new RegExp(what.source||what,'i'),on=()=>page.evaluate(()=>test.question.open)
      const t0=Date.now();let q;while(!(q=await on())&&Date.now()-t0<6000)await sleep(80)
      if(!q)throw Error('nobody asks: '+what)
      const i=q.answers.findIndex(a=>re.test(a));if(i<0)throw Error('no answer '+what+' of '+q.answers)
      await sleep(950);for(let k=0;k<12&&(await on())?.on!==i;k++)await h.press('down',60,80)
      await h.press('X',80,300)
    },
    // Letters by the D-pad on the board, ☰ when done.
    async write(text){
      for(const c of text){
        if(c===' '){await h.press('Y',60,80);continue}
        const big=await page.evaluate(()=>document.querySelector('#padwrite .keys').children[14].textContent),up=c!==c.toLocaleLowerCase('et')
        if(/\p{L}/u.test(c)&&(big===big.toLocaleUpperCase('et'))!==up)await h.press('LB',60,80)
        await h.pick('^'+c.replace(/[.?]/g,'\\$&')+'$')
      }
      await h.press('Menu',80,300)
    },
    // Lines on the screen that name a key of the keyboard while the controller is in use.
    letters:()=>page.evaluate(()=>{
      const out=[],re=/(?:^|[·(,] ?|(?<!\p{L})(?:või|vajuta|hoia) )(?:[CDE-KM-WZ](?=[),/]| \p{Ll}|$))|(?<![\p{L}\d])(?:WASD|Space|Shift|Esc|Enter|Tab|Ctrl|tühik|klõps\p{L}*|hiirt?|click)(?!\p{L})/u
      const tree=document.createTreeWalker(document.body,4 /* the texts */)
      for(let t=tree.nextNode();t;t=tree.nextNode()){
        const e=t.parentElement,s=t.data.trim();if(!s||/^(SCRIPT|STYLE|OPTION)$/.test(e.tagName)||!re.test(s))continue
        if(e.closest('.ctlKeyboard,.kb,.ctlList,#feed,[data-shot]')||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).opacity==='0')continue
        out.push((e.closest('[id]')?.id||'')+': '+s.slice(0,120))
      }
      return [...new Set(out)]
    }),
    // Things that hear a click but that the focus never gets to.
    lost:()=>page.evaluate(()=>{
      const all=[...document.querySelectorAll('dialog[open]')],d=all.filter(e=>e.matches(':modal')).at(-1)||all.at(-1);if(!d)return []
      const can='button,a[href],input,select,textarea,summary,label,[tabindex]:not([tabindex="-1"])'
      return [...d.querySelectorAll('*')].filter(e=>(e.onclick||getComputedStyle(e).cursor==='pointer')&&e.getClientRects().length&&!e.closest(can)&&!e.querySelector(can)&&!(e.parentElement&&getComputedStyle(e.parentElement).cursor==='pointer'&&e.parentElement!==d)).map(e=>(d.id+' '+e.tagName+'.'+e.className+' '+(e.innerText||'').slice(0,40)).replace(/\s+/g,' '))
    })
  }
  return h
}
