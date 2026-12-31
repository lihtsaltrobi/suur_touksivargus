// The table's panel: a DOM overlay made on sitting down and removed on standing up. Sections are rebuilt only when their HTML changes,
// so a button under the mouse survives the frame loop. Countdowns update in place every frame.
import {SB,BB,BUY,TURN,seatList,legal,hole,board,blinds,handName,draws} from './rules.js'
import {show} from '../../../screen.js'
const SUIT={s:'♠',h:'♥',d:'♦',c:'♣'},STREET=['Kaardid käes','Esimesed kolm','Neljas kaart','Viies kaart','Kaardid lauale']
// Shared table values never reach innerHTML as given: text is escaped, numbers pass num, cards come from a fixed lookup.
export const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const num=x=>Number.isFinite(Number(x))?Math.floor(Number(x)):0
export function netResult(received,paid,unit=' €'){
  const delta=num(received)-num(paid)
  return (delta>0?'+':delta<0?'−':'')+Math.abs(delta)+unit
}
export function handResult(h,id,unit){
  if(!h?.end||id==null)return ''
  const seat=h.order.find(s=>h.p[s].id===id)
  if(seat==null)return ''
  return 'Selle jao tulemus: '+netResult(h.end.win[seat],h.p[seat].in,unit)
}
const RANK={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',T:'10',J:'J',Q:'Q',K:'K',A:'A'}
const known=c=>typeof c==='string'&&c.length===2&&Object.hasOwn(RANK,c[0])&&Object.hasOwn(SUIT,c[1])
const card=c=>known(c)?'<i class="c'+('hd'.includes(c[1])?' red':'')+'"><span>'+RANK[c[0]]+'</span><b>'+SUIT[c[1]]+'</b></i>':'<i class="c none"></i>'
const key=(k,t)=>'<kbd>'+k+'</kbd>'+t
export const label=c=>known(c)?RANK[c[0]]+SUIT[c[1]]:'?'
// Colours, sizes and corners as in docs/ui.md: ink ground, gold for whose turn it is and the main button, mint for money won.
const CSS=`
#pk{position:fixed;inset:0;z-index:1;pointer-events:none;font:800 16px DM,Arial;color:#fff;--cw:46px;--ink:#172233;--gold:#ffca28;--dim:#c3cede;--line:#43506a;--mint:#72f6ad;--red:#ee5f69}
#pk button{pointer-events:auto;font:inherit;color:inherit;border:0;border-radius:0;min-height:44px}
#pk .panel{background:var(--ink)}
#pk .c{position:relative;display:inline-block;width:var(--cw);height:calc(var(--cw)*1.4);background:#fff;color:var(--ink);box-shadow:0 0 0 1px var(--line);flex:none}
#pk .c.red{color:#c8202f}
#pk .c span{position:absolute;left:9%;top:5%;font:1000 calc(var(--cw)*.4)/1 DM,Arial;letter-spacing:-.06em}
#pk .c b{position:absolute;right:8%;bottom:4%;font:calc(var(--cw)*.62)/1 Arial}
#pk .c.none{background:none;box-shadow:inset 0 0 0 2px var(--line)}
#pk .cards{display:flex;gap:calc(var(--cw)*.14)}
#pk .gold{color:var(--gold)}#pk .dim{color:var(--dim)}
#pk .top{position:absolute;left:0;right:0;top:calc(5% + 46px);margin:auto;width:min(440px,92vw);display:flex;flex-direction:column;align-items:center;gap:8px}
#pk .board{padding:9px 14px 10px;display:flex;flex-direction:column;align-items:center;gap:7px}
#pk .street{display:flex;gap:10px;align-items:baseline;font-size:13px}
#pk .street b{color:var(--gold);font-size:16px}
#pk .pot{font-size:20px;letter-spacing:-.02em}#pk .pot small{font-size:13px;color:var(--dim);margin-left:8px;letter-spacing:0}
#pk .note{padding:9px 16px;text-align:center;font-size:16px;line-height:1.35;max-width:100%}
#pk .note:empty,#pk .log:empty,#pk .act:empty,#pk .hold:empty{display:none}
#pk .note h3{margin:0 0 2px;font-size:18px;color:var(--gold)}
#pk .note.gain{border-bottom:4px solid var(--mint)}
#pk .shown{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin-top:6px;--cw:24px}
#pk .shown div{display:flex;align-items:center;gap:6px;font-size:13px}
#pk .shown .won{color:var(--mint)}
#pk .seats{position:fixed;left:var(--pad);top:clamp(150px,24vh,190px);width:224px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}
#pk .seat{position:relative;padding:6px 10px 8px;background:var(--ink);overflow:hidden;line-height:1.25}
#pk .seat .n{display:flex;align-items:center;gap:5px;white-space:nowrap}
#pk .seat .n b{overflow:hidden;text-overflow:ellipsis;min-width:0}
#pk .seat .s{display:flex;gap:8px;font-size:13px;color:var(--dim)}
#pk .tag{flex:none;font-size:12px;line-height:16px;padding:0 5px;background:var(--line);color:#fff}
#pk .tag.d{background:#fff;color:var(--ink)}
#pk .seat .st{margin-left:auto;white-space:nowrap}
#pk .seat.turn{box-shadow:inset 4px 0 var(--gold)}
#pk .seat.turn .st,#pk .seat .bet{color:var(--gold)}
#pk .seat.fold>div,#pk .seat.out>div{opacity:.6}
#pk .seat .bet i{font-style:normal}
#pk .seat.won{box-shadow:inset 4px 0 var(--mint)}#pk .seat.won .st{color:var(--mint)}
#pk .bar{position:absolute;left:0;bottom:0;height:4px;background:var(--gold);width:0}
#pk .log{position:fixed;right:var(--pad);top:clamp(230px,34vh,280px);width:240px;margin:0;padding:8px 12px;list-style:none;font-size:13px;line-height:1.5;color:var(--dim)}
#pk .log li:last-child{color:#fff}
#pk .own{display:flex;align-items:flex-end;gap:8px}
#pk .dock{position:absolute;left:0;right:0;bottom:var(--pad);margin:auto;width:min(540px,calc(100vw - 2*clamp(145px,15vw,218px) - 2*var(--pad) - 24px));display:flex;flex-direction:column;align-items:center;gap:8px}
#pk .hold{display:flex;align-items:center;gap:14px;padding:9px 16px 9px 10px;--cw:62px}
#pk .hold .cards{gap:7px}
#pk .hold.fold .cards{opacity:.45}
#pk .hold .hand{font-size:18px;color:var(--gold);line-height:1.2}
#pk .hold .hand small{display:block;font-size:13px;color:var(--dim)}
#pk .hold .money{font-size:14px;color:var(--dim);margin-top:4px}
#pk .hold .money b{color:#fff}
#pk .act{position:relative;width:100%;padding:10px;overflow:hidden}
#pk .act .row{display:flex;gap:8px}
#pk .act button{flex:1;display:flex;align-items:center;justify-content:center;gap:2px;padding:9px 8px;font-size:18px;font-weight:1000;white-space:nowrap}
#pk .act button:active{transform:translateY(2px)}
#pk .act kbd{margin-right:7px}
#pk .act :is(.fold,.call){background:var(--line)}#pk .act .fold{flex:.75}#pk .act :is(.fold,.call):hover{color:var(--gold)}
#pk .act .raise,#pk .act .raise:hover{background:var(--gold);color:var(--ink)}
#pk .act .raise kbd{background:var(--ink);color:#fff;box-shadow:none}
#pk .sizes{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin-top:8px;font-size:14px;color:var(--dim)}
#pk .sizes span{margin-right:auto}
#pk .sizes button{flex:none;padding:5px 12px;font-size:14px;background:none;box-shadow:inset 0 0 0 2px var(--line)}
#pk .sizes button.on{box-shadow:inset 0 -5px var(--gold);color:var(--gold)}
#pk .wait{text-align:center;font-size:16px;padding:3px 0}
#pk .wait b{color:var(--gold)}
#pk .foot{display:flex;flex-direction:column;gap:6px;align-items:flex-start;font-size:14px;color:var(--dim)}
#pk .foot button{padding:6px 14px 6px 8px;background:var(--ink)}
#pk .foot kbd{font-size:13px;padding:1px 6px;min-width:20px}
#pk .foot i{color:var(--gold);font-style:normal}
body.pk-on :is(#cross,#mapButton){visibility:hidden}
@media(max-height:760px) and (min-width:761px){#pk .log{display:none}#pk .hold{padding:6px 12px 6px 8px}#pk .act{padding:7px}#pk .dock{gap:5px}#pk .hold{--cw:50px}#pk .top{top:calc(5% + 34px)}#pk .board{--cw:36px;padding:6px 14px}#pk .note{font-size:14px}#pk .shown{--cw:20px}}
#pk .foot button{white-space:nowrap}.touch #pk kbd{display:none}
@media(max-height:760px),(max-width:760px){#pk:has(.act .row) .note:not(.gain){display:none}}
@media(max-width:760px){
  #pk{--cw:34px}
  #pk .top{top:calc(var(--pad) + 124px);gap:6px}
  #pk .board{padding:7px 10px 8px;gap:5px;flex-direction:row;flex-wrap:wrap;justify-content:center}
  #pk .street{width:100%;justify-content:center}
  #pk .pot{font-size:16px;text-align:center}
  #pk .seats{position:static;width:100%;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:4px}
  #pk .seat{width:calc(33.3% - 3px);padding:4px 7px 6px;font-size:13px}
  #pk .seat .s{font-size:12px;gap:5px}
  #pk .seat .bet i{display:none}
  #pk .seat .tag{padding:0 3px;line-height:14px}
  #pk .log{position:static;width:100%;padding:5px 12px;font-size:12px;line-height:1.45}
  #pk .log li:nth-last-child(n+3){display:none}
  #pk .note{padding:7px 12px;font-size:14px}
  #pk .dock{bottom:max(12px,env(safe-area-inset-bottom));width:calc(100vw - 2*var(--pad));gap:6px}
  #pk .own{width:100%}#pk .hold{flex:1}#pk .foot button{padding:6px 10px;font-size:13px;line-height:1.25;white-space:normal;width:104px}
  #pk .hold{--cw:46px;padding:7px 12px 7px 8px;gap:10px}
  #pk .hold .hand{font-size:16px}
  #pk .act{padding:8px}
  #pk .act .row{gap:6px}
  #pk .act button{font-size:15px;padding:8px 4px}
  #pk .act kbd{margin-right:4px;font-size:12px;min-width:18px;padding:1px 4px}
  #pk .sizes span{display:none}
  #pk .sizes{justify-content:center}
  #pk .foot i{display:none}
}`
// Main and side pots split only at the stakes of players who are all-in, so uneven bets mid-round do not count as side pots.
export function sidePots(h){
  const levels=[...new Set(h.order.filter(s=>h.p[s].a&&!h.p[s].f).map(s=>h.p[s].in))].sort((a,b)=>a-b),paid=h.order.map(s=>h.p[s].in),out=[]
  let prev=0
  for(const level of levels){out.push(paid.reduce((n,c)=>n+Math.min(c,level)-Math.min(c,prev),0));prev=level}
  const rest=paid.reduce((n,c)=>n+Math.max(0,c-prev),0)
  if(rest)out.push(rest)
  return out.filter(Boolean)
}
export function mount(command){
  const style=document.createElement('style'),root=document.createElement('div')
  style.textContent=CSS;root.id='pk'
  root.innerHTML='<div class="top"><div class="board panel"></div><div class="note panel"></div><ol class="seats"></ol><ol class="log panel"></ol></div>'+
    '<div class="dock"><div class="own"><div class="hold panel"></div><div class="foot"></div></div><div class="act panel"></div></div>'
  document.body.append(style);show(root,'window');document.body.classList.add('pk-on')
  // Buttons never take focus, so Space and the game keys keep going to the game. A locked pointer never reaches them.
  root.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()}
  root.onclick=e=>{const b=e.target.closest('button[data-do]');if(b)command(b.dataset.do)}
  const part=Object.fromEntries(['board','note','seats','log','hold','act','foot'].map(c=>[c,root.querySelector('.'+c)]))
  const set=(name,html,cls)=>{
    const el=part[name]
    if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html}
    if(cls!=null&&el.className!==cls)el.className=cls
  }
  return {set,tick(now){
    for(const el of root.querySelectorAll('[data-end]')){
      const left=Math.max(0,+el.dataset.end-now)
      if(el.classList.contains('bar'))el.style.width=Math.min(100,left/(+el.dataset.span||TURN)*100)+'%'
      else el.textContent=Math.ceil(left/1000)+' s'
    }
  },remove(){style.remove();root.remove();document.body.classList.remove('pk-on')}}
}
// v: {g,mine,now,size,name(s),you(s),money,locked,intro,log,wait} where wait is the time the next deal is due, if known.
// B2184: a table elsewhere (home-poker/play.js) says what is its own: unit after every sum, blinds and rise (when they go up), bot (the tag of a computer's
// player), can (what the seat on turn may do), own, up and gone (the words for one's stack, for leaving, for who is no longer in), and whole parts as HTML: noteHtml, act.
export function render(ui,v){
  const {g,mine,unit:E=' €',blinds:B=SB+'/'+BB,bot='ARVUTI',own='Sinu žetoonid'}=v,h=g.h,live=h&&h.st<4,p=h?.p[mine],st=g.seats[mine]
  const time=(end,span)=>'<i class="bar" data-end="'+num(end)+'"'+(span?' data-span="'+num(span)+'"':'')+'></i>'
  const secs=end=>'<span data-end="'+num(end)+'"></span>'
  // Board: street, five slots, pot with side pots.
  if(h){
    const total=num(h.order.reduce((n,s)=>n+num(h.p[s]?.in),0)),list=sidePots(h).map(num)
    const side=live&&list.length>1?'<small>Põhipott '+list[0]+E+list.slice(1).map(x=>' · kõrvalpott '+x+E).join('')+'</small>':''
    const won=num(Object.values(h.end?.win||{}).reduce((n,x)=>n+num(x),0))
    ui.set('board','<div class="street"><b>'+(STREET[num(h.st)]||'')+'</b><span>Jagu '+num(h.n)+'</span><span>Pimepanused '+B+E+'</span>'+(v.rise?'<span class="dim">↑ '+secs(v.rise)+'</span>':'')+'</div>'+
      '<div class="cards">'+Array.from({length:5},(_,i)=>card(board(h)[i])).join('')+'</div>'+
      '<div class="pot">'+(live?'Pott <span class="gold">'+total+E+'</span>'+side:'Pott <span class="gold">'+won+E+'</span> on välja makstud')+'</div>')
  }else ui.set('board','<div class="street"><b>Pokker</b><span>Texas hold\'em</span><span>Pimepanused '+B+E+'</span>'+(v.rise?'<span class="dim">↑ '+secs(v.rise)+'</span>':'')+'</div>'+
    '<div class="cards">'+Array.from({length:5},()=>card()).join('')+'</div><div class="pot dim">Jagu ei käi</div>')
  // Seats: everyone at the table plus players still in the hand after leaving.
  const all=[...new Set([...seatList(g),...(h?h.order:[])])].sort((a,b)=>a-b)
  const [sb,bb]=h?blinds(h.order,h.btn):[]
  ui.set('seats',all.map(s=>{
    const q=h?.p[s],seat=g.seats[s],turn=live&&h.turn===s,won=num(h?.end?.win[s])
    const state=!seat?v.gone||'Lahkus':!q&&live?'Järgmises jaos':!q?'':live&&q.f?'Loobus':q.a&&live?'Kõik sees':turn?secs(h.at+TURN):won?'Võitis '+won+E:h?.end&&q.f?'Loobus':''
    const tags=(h&&s===h.btn?'<span class="tag d">D</span>':'')+(h&&s===sb?'<span class="tag sb">VP</span>':'')+(h&&s===bb?'<span class="tag bb">SP</span>':'')
    const cls='seat'+(s===mine?' me':'')+(turn?' turn':'')+(q?.f?' fold':'')+(!seat||!q&&live?' out':'')+(won?' won':'')
    return '<li class="'+cls+'"><div class="n">'+tags+'<b>'+esc(v.name(s))+'</b>'+(typeof (seat||q)?.id==='string'?bot&&'<span class="tag">'+bot+'</span>':'')+
      '</div><div class="s"><span>'+num(seat?.s)+E+'</span>'+(live&&q?.bet?'<span class="bet"><i>panus </i>'+num(q.bet)+E+'</span>':'')+'<span class="st">'+state+'</span></div>'+
      (turn?time(h.at+TURN):'')+'</li>'
  }).join(''))
  ui.set('log',v.log.slice(-4).map(t=>'<li>'+t+'</li>').join(''))
  // Note: hand result, the first-visit explanation or nothing.
  if(v.noteHtml!=null)ui.set('note',v.noteHtml,'note panel'+(v.win?' gain':''))
  else if(h?.end){
    const shown=h.end.show.map(s=>{const cs=[...hole(h,s),...board(h)];return '<div class="'+(h.end.win[s]?'won':'')+'"><b>'+esc(v.you(s))+'</b><span class="cards">'+hole(h,s).map(card).join('')+'</span>'+handName(cs)+'</div>'}).join('')
    const lines=Object.entries(h.end.win).map(([s,x])=>esc(v.you(+s))+(+s===mine?' võidad':' võidab')+' <span class="gold">'+num(x)+E+'</span>'+(h.end.show.length?' · '+handName([...hole(h,+s),...board(h)]).toLowerCase():''))
    const net=handResult(h,v.playerId,E)
    ui.set('note','<h3>'+(net||'Jagu on läbi')+'</h3>'+lines.join(' · ')+(h.end.show.length?'<div class="shown">'+shown+'</div>':'<div class="dim">Kõik teised loobusid</div>'),'note panel'+(h.end.win[mine]?' gain':''))
  }else if(v.intro&&st)ui.set('note','<h3>Tere tulemast lauda</h3>Istusid lauda '+num(v.buy||BUY)+' euroga · pimepanused '+B+E+' · käiguks on '+TURN/1000+' s.<br>Lauast tõustes tulevad žetoonid kaasa. Kassa vahetab need rahaks.','note panel')
  else ui.set('note','')
  // Your cards and money.
  if(st||p){
    const mine2=p&&h?hole(h,mine):[],cs=[...mine2,...(h?board(h):[])]
    const hand=p&&!p.f?handName(cs)+(live&&draws(cs)?'<small>'+draws(cs)+'</small>':''):p?.f?'Loobusid':''
    ui.set('hold',(p?'<div class="cards">'+mine2.map(card).join('')+'</div>':'')+'<div><div class="hand">'+(hand||(live?'Mängid järgmises jaos':'Kaardid tulevad järgmise jaoga'))+'</div>'+
      '<div class="money">'+own+' <b>'+num(st?.s)+E+'</b>'+(live&&p?.bet?' · panus <b>'+num(p.bet)+E+'</b>':'')+(live&&p?.in?' · potis <b>'+num(p.in)+E+'</b>':'')+'</div></div>','hold panel'+(p?.f?' fold':''))
  }else ui.set('hold','')
  // Actions on your turn, otherwise what the table is waiting for.
  if(v.act!=null)ui.set('act',v.act,'act panel')
  else if(live&&p&&h.turn===mine){
    const L0=v.can||legal(g,mine),L={toCall:num(L0.toCall),stack:num(L0.stack),sizes:L0.sizes.map(num)}
    const max=num(p.bet)+L.stack,pick=Math.max(0,Math.min(num(v.size),L.sizes.length-1)),raise=L.sizes[pick]
    const names=L.sizes.map((x,i)=>x===max?'Kõik':i?'Pott':'Väikseim')
    const call=L.toCall?(L.toCall>=L.stack?'Kõik sisse · ':'Maksa · ')+L.toCall+E:'Koputa'
    ui.set('act',time(h.at+TURN)+'<div class="wait" style="padding:0 0 8px">Sinu kord · '+secs(h.at+TURN)+(L.toCall?' · maksta <b>'+L.toCall+E+'</b>':'')+'</div>'+
      '<div class="row"><button data-do="fold" class="fold">'+key('Q','Loobu')+'</button><button data-do="call" class="call">'+key('F',call)+'</button>'+
      (raise?'<button data-do="raise" class="raise">'+key('E',(raise===max?'Kõik sisse · ':h.cur?'Tõsta · ':'Panusta · ')+raise+E)+'</button>':'')+'</div>'+
      (L.sizes.length>1?'<div class="sizes"><span>'+key('T','Suurus')+'</span>'+L.sizes.map((x,i)=>'<button data-do="size'+i+'" class="'+(i===pick?'on':'')+'">'+names[i]+' '+x+E+'</button>').join('')+'</div>':''),'act panel')
  }else if(live&&p){
    const who=v.you(h.turn)
    ui.set('act','<div class="wait">'+(p.f?'Loobusid · ':p.a?'Panid kõik sisse · ':'')+'Mõtleb <b>'+esc(who)+'</b> · '+secs(h.at+TURN)+'</div>'+time(h.at+TURN),'act panel')
  }else if(st&&live)ui.set('act','<div class="wait">Jagu käib · mängid järgmises jaos</div>','act panel')
  else if(st)ui.set('act','<div class="wait">'+(v.wait?(h?.end?'Järgmine jagu · ':v.bots?'Ootan mängijaid · arvutid tulevad lauda · ':'Kaardid jagatakse · ')+'<b>'+secs(v.wait)+'</b>':'Ootan mängijaid')+'</div>'+(v.wait&&h?.end?time(v.wait,v.span):''),'act panel')
  else ui.set('act','')
  ui.set('foot','<button data-do="leave">'+key('X',(v.up||'Tõuse lauast')+(st&&!v.up?' · kaasa '+num(st.s)+E:''))+'</button>'+(v.locked?'<i>Esc vabastab hiire</i>':''))
}
