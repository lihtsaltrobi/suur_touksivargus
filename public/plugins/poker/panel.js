// The table HUD: a DOM overlay made on enter and removed on exit. Sections are rebuilt only when their HTML changes,
// so a button under the mouse survives the frame loop. Countdowns update in place every frame.
import {SB,BB,BUY,TURN,seatList,legal,hole,board,blinds,handName,draws} from './rules.js'
const SUIT={s:'♠',h:'♥',d:'♦',c:'♣'},STREET=['Kaardid käes','Esimesed kolm','Neljas kaart','Viies kaart','Kaardid lauale']
// Shared table values never reach innerHTML as given: text is escaped, numbers pass num, cards come from a fixed lookup.
export const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const num=x=>Number.isFinite(Number(x))?Math.floor(Number(x)):0
export function netResult(received,paid){
  const delta=num(received)-num(paid)
  return (delta>0?'+':delta<0?'−':'')+Math.abs(delta)+' €'
}
export function handResult(h,id){
  if(!h?.end||id==null)return ''
  const seat=h.order.find(s=>h.p[s].id===id)
  if(seat==null)return ''
  return 'Selle jao tulemus: '+netResult(h.end.win[seat],h.p[seat].in)
}
const RANK={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',T:'10',J:'J',Q:'Q',K:'K',A:'A'}
const known=c=>typeof c==='string'&&c.length===2&&Object.hasOwn(RANK,c[0])&&Object.hasOwn(SUIT,c[1])
const card=c=>known(c)?'<i class="c'+('hd'.includes(c[1])?' red':'')+'"><span>'+RANK[c[0]]+'</span><b>'+SUIT[c[1]]+'</b></i>':'<i class="c none"></i>'
const key=(k,t)=>'<kbd>'+k+'</kbd>'+t
export const label=c=>known(c)?RANK[c[0]]+SUIT[c[1]]:'?'
const CSS=`
body.pk-on #toast{bottom:auto;top:44%}
#pk{position:fixed;inset:0;z-index:1;pointer-events:none;font:800 14px DM,Arial;color:#fff;--cw:46px}
#pk button{pointer-events:auto;font:inherit;color:inherit}
#pk .panel{background:#152032ed;border-radius:18px;box-shadow:0 3px 9px #10253632}
#pk .c{position:relative;display:inline-block;width:var(--cw);height:calc(var(--cw)*1.4);border-radius:calc(var(--cw)*.13);background:#fffdf6;color:#111a28;box-shadow:0 3px 0 #0b1424,inset 0 0 0 1px #0003;flex:none}
#pk .c.red{color:#d0243a}
#pk .c span{position:absolute;left:9%;top:5%;font:1000 calc(var(--cw)*.4)/1 DM,Arial;letter-spacing:-.06em}
#pk .c b{position:absolute;right:8%;bottom:4%;font:calc(var(--cw)*.62)/1 Arial}
#pk .c.none{background:#ffffff0d;box-shadow:inset 0 0 0 2px #ffffff30}
#pk .cards{display:flex;gap:calc(var(--cw)*.14)}
#pk .gold{color:var(--gold)}#pk .green{color:#72f6ad}#pk .dim{color:#b6c3d6}
#pk .top{position:absolute;left:0;right:0;top:calc(5% + 46px);margin:auto;width:min(440px,92vw);display:flex;flex-direction:column;align-items:center;gap:8px}
#pk .board{padding:9px 14px 10px;display:flex;flex-direction:column;align-items:center;gap:7px}
#pk .street{display:flex;gap:10px;align-items:baseline;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
#pk .street b{color:var(--gold);font-size:14px}
#pk .pot{font-size:20px;letter-spacing:-.02em}#pk .pot small{font-size:12px;color:#b6c3d6;margin-left:8px;letter-spacing:0}
#pk .note{padding:9px 16px;text-align:center;font-size:13px;line-height:1.45;max-width:100%}
#pk .note:empty,#pk .log:empty,#pk .act:empty,#pk .hold:empty{display:none}
#pk .note h3{margin:0 0 2px;font-size:16px;color:var(--gold)}
#pk .note.win{box-shadow:0 4px var(--gold)}
#pk .shown{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin-top:6px;--cw:24px}
#pk .shown div{display:flex;align-items:center;gap:6px;font-size:12px}
#pk .shown .won{color:var(--gold)}
#pk .seats{position:fixed;left:var(--pad);top:clamp(150px,24vh,190px);width:210px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
#pk .seat{position:relative;padding:6px 10px 7px;border-radius:13px;background:#152032e6;box-shadow:0 2px 6px #10253632;overflow:hidden;line-height:1.25}
#pk .seat .n{display:flex;align-items:center;gap:5px;white-space:nowrap}
#pk .seat .n b{overflow:hidden;text-overflow:ellipsis;min-width:0}
#pk .seat .s{display:flex;gap:8px;font-size:12px;color:#c8d4e4}
#pk .tag{flex:none;font-size:10px;line-height:15px;padding:0 5px;border-radius:8px;background:#ffffff26;color:#dfe8f3}
#pk .tag.d{background:#fff;color:#172233}#pk .tag.bb,#pk .tag.sb{background:#2f6b4b}
#pk .seat .st{margin-left:auto;white-space:nowrap}
#pk .seat.turn{background:#2b3446f2;box-shadow:inset 0 0 0 2px var(--gold)}
#pk .seat.turn .st{color:var(--gold)}
#pk .seat.me .n b{color:#75ffec}
#pk .seat.fold>div,#pk .seat.out>div{opacity:.5}
#pk .seat .bet{color:var(--gold)}#pk .seat .bet i{font-style:normal}
#pk .seat.won{box-shadow:inset 0 0 0 2px #72f6ad}
#pk .bar{position:absolute;left:0;bottom:0;height:3px;background:var(--gold);width:0}
#pk .log{position:fixed;right:var(--pad);top:clamp(190px,30vh,240px);width:230px;margin:0;padding:8px 12px;list-style:none;font-size:12px;line-height:1.55;color:#dfe8f3}
#pk .log li:last-child{color:#fff}
#pk .dock{position:absolute;left:0;right:0;bottom:calc(var(--pad) + 58px);margin:auto;width:min(560px,calc(100vw - 2*clamp(145px,15vw,218px) - 2*var(--pad) - 24px));display:flex;flex-direction:column;align-items:center;gap:8px}
#pk .hold{display:flex;align-items:center;gap:14px;padding:9px 16px 9px 10px;--cw:62px}
#pk .hold .cards{gap:7px}
#pk .hold.fold .cards{opacity:.45}
#pk .hold .hand{font-size:17px;color:var(--gold);line-height:1.2}
#pk .hold .hand small{display:block;font-size:12px;color:#72f6ad}
#pk .hold .money{font-size:13px;color:#c8d4e4;margin-top:4px}
#pk .hold .money b{color:#fff}
#pk .act{position:relative;width:100%;padding:10px;overflow:hidden}
#pk .act .row{display:flex;gap:8px}
#pk .act button{flex:1;display:flex;align-items:center;justify-content:center;gap:2px;padding:11px 8px;border-radius:13px;font-size:17px;font-weight:1000;white-space:nowrap;box-shadow:0 3px #0b1424}
#pk .act button:active{transform:translateY(2px);box-shadow:0 1px #0b1424}
#pk .act kbd{margin-right:7px}
#pk .act .fold{background:#3b4558;flex:.75}#pk .act .fold:hover{background:#4a5568}
#pk .act .call{background:#2f9e62}#pk .act .call:hover{background:#38b571;color:#fff}
#pk .act .raise{background:var(--gold);color:var(--ink)}#pk .act .raise:hover{background:#ffdf60;color:var(--ink)}
#pk .act .raise kbd{background:var(--ink);color:#fff;box-shadow:none}
#pk .sizes{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin-top:8px;font-size:12px;color:#c8d4e4}
#pk .sizes span{margin-right:auto}
#pk .sizes button{flex:none;padding:5px 10px;font-size:12px;border-radius:9px;background:#ffffff14;box-shadow:none}
#pk .sizes button.on{background:var(--gold);color:var(--ink)}
#pk .wait{text-align:center;font-size:15px;padding:3px 0}
#pk .wait b{color:var(--gold)}
#pk .sit{width:100%;padding:13px;border-radius:13px;background:var(--gold);color:var(--ink)!important;font-size:18px!important;font-weight:1000;box-shadow:0 3px #bf7911}
#pk .sit kbd{background:var(--ink);color:#fff;box-shadow:none}
#pk .act .bar{height:4px}
#pk .foot{display:flex;gap:12px;align-items:center;font-size:12px;color:#c8d4e4}
#pk .foot button{padding:6px 12px 6px 7px;border-radius:12px;background:#152032ed;box-shadow:0 3px 9px #10253632}
#pk .foot kbd{font-size:12px;padding:1px 6px;min-width:20px}
#pk .foot i{color:#ffdc73;font-style:normal}
@media(max-height:760px) and (min-width:761px){#pk .hold{--cw:54px}#pk .act button{padding:9px 8px}}
@media(max-width:760px){
  body.pk-on #objective{display:none}
  body.pk-on #toast{top:40%}
  #pk{--cw:34px}
  #pk .top{top:calc(var(--pad) + 124px);gap:6px}
  #pk .board{padding:7px 10px 8px;gap:5px;flex-direction:row;flex-wrap:wrap;justify-content:center}
  #pk .street{width:100%;justify-content:center}
  #pk .pot{font-size:16px;text-align:center}
  #pk .seats{position:static;width:100%;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:4px}
  #pk .seat{width:calc(33.3% - 3px);padding:4px 7px 5px;font-size:12px}
  #pk .seat .s{font-size:11px;gap:5px}
  #pk .seat .bet i{display:none}
  #pk .seat .tag{font-size:9px;padding:0 3px;line-height:13px}
  #pk .log{position:static;width:100%;padding:5px 12px;font-size:11px;line-height:1.45}
  #pk .log li:nth-last-child(n+3){display:none}
  #pk .note{padding:7px 12px;font-size:12px}
  #pk .dock{bottom:174px;width:calc(100vw - 2*var(--pad));gap:6px}
  #pk .hold{--cw:46px;padding:7px 12px 7px 8px;gap:10px}
  #pk .hold .hand{font-size:14px}
  #pk .act{padding:8px}
  #pk .act .row{gap:6px}
  #pk .act button{font-size:14px;padding:10px 4px}
  #pk .act kbd{margin-right:4px;font-size:12px;min-width:18px;padding:1px 4px}
  #pk .sizes span{display:none}
  #pk .sizes{justify-content:center}
  #pk .foot{flex-direction:column;gap:5px}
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
    '<div class="dock"><div class="hold panel"></div><div class="act panel"></div><div class="foot"></div></div>'
  document.body.append(style,root);document.body.classList.add('pk-on')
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
export function render(ui,v){
  const {g,mine}=v,h=g.h,live=h&&h.st<4,p=h?.p[mine],st=g.seats[mine]
  const time=(end,span)=>'<i class="bar" data-end="'+num(end)+'"'+(span?' data-span="'+num(span)+'"':'')+'></i>'
  const secs=end=>'<span data-end="'+num(end)+'"></span>'
  // Board: street, five slots, pot with side pots.
  if(h){
    const total=num(h.order.reduce((n,s)=>n+num(h.p[s]?.in),0)),list=sidePots(h).map(num)
    const side=live&&list.length>1?'<small>Põhipott '+list[0]+' €'+list.slice(1).map(x=>' · kõrvalpott '+x+' €').join('')+'</small>':''
    const won=num(Object.values(h.end?.win||{}).reduce((n,x)=>n+num(x),0))
    ui.set('board','<div class="street"><b>'+(STREET[num(h.st)]||'')+'</b><span>Jagu '+num(h.n)+'</span><span>Pimepanused '+SB+'/'+BB+' €</span></div>'+
      '<div class="cards">'+Array.from({length:5},(_,i)=>card(board(h)[i])).join('')+'</div>'+
      '<div class="pot">'+(live?'Pott <span class="gold">'+total+' €</span>'+side:'Pott <span class="gold">'+won+' €</span> on välja makstud')+'</div>')
  }else ui.set('board','<div class="street"><b>Pokker</b><span>Texas hold\'em</span><span>Pimepanused '+SB+'/'+BB+' €</span></div>'+
    '<div class="cards">'+Array.from({length:5},()=>card()).join('')+'</div><div class="pot dim">Jagu ei käi</div>')
  // Seats: everyone at the table plus players still in the hand after leaving.
  const all=[...new Set([...seatList(g),...(h?h.order:[])])].sort((a,b)=>a-b)
  const [sb,bb]=h?blinds(h.order,h.btn):[]
  ui.set('seats',all.map(s=>{
    const q=h?.p[s],seat=g.seats[s],turn=live&&h.turn===s,won=num(h?.end?.win[s])
    const state=!seat?'Lahkus':!q&&live?'Järgmises jaos':!q?'':live&&q.f?'Loobus':q.a&&live?'Kõik sees':turn?secs(h.at+TURN):won?'Võitis '+won+' €':h?.end&&q.f?'Loobus':''
    const tags=(h&&s===h.btn?'<span class="tag d">D</span>':'')+(h&&s===sb?'<span class="tag sb">VP</span>':'')+(h&&s===bb?'<span class="tag bb">SP</span>':'')
    const cls='seat'+(s===mine?' me':'')+(turn?' turn':'')+(q?.f?' fold':'')+(!seat||!q&&live?' out':'')+(won?' won':'')
    return '<li class="'+cls+'"><div class="n">'+tags+'<b>'+esc(v.name(s))+'</b>'+(typeof (seat||q)?.id==='string'?'<span class="tag">ARVUTI</span>':'')+
      '</div><div class="s"><span>'+num(seat?.s)+' €</span>'+(live&&q?.bet?'<span class="bet"><i>panus </i>'+num(q.bet)+' €</span>':'')+'<span class="st">'+state+'</span></div>'+
      (turn?time(h.at+TURN):'')+'</li>'
  }).join(''))
  ui.set('log',v.log.slice(-4).map(t=>'<li>'+t+'</li>').join(''))
  // Note: hand result, the first-visit explanation or nothing.
  if(h?.end){
    const shown=h.end.show.map(s=>{const cs=[...hole(h,s),...board(h)];return '<div class="'+(h.end.win[s]?'won':'')+'"><b>'+esc(v.you(s))+'</b><span class="cards">'+hole(h,s).map(card).join('')+'</span>'+handName(cs)+'</div>'}).join('')
    const lines=Object.entries(h.end.win).map(([s,x])=>esc(v.you(+s))+(+s===mine?' võidad':' võidab')+' <span class="gold">'+num(x)+' €</span>'+(h.end.show.length?' · '+handName([...hole(h,+s),...board(h)]).toLowerCase():''))
    const net=handResult(h,v.playerId)
    ui.set('note','<h3>'+(net||'Jagu on läbi')+'</h3>'+lines.join(' · ')+(h.end.show.length?'<div class="shown">'+shown+'</div>':'<div class="dim">Kõik teised loobusid</div>'),'note panel'+(h.end.win[mine]?' win':''))
  }else if(v.intro&&st)ui.set('note','<h3>Tere tulemast lauda</h3>Istusid lauda '+num(v.buy||BUY)+' euroga · pimepanused '+SB+'/'+BB+' € · käiguks on '+TURN/1000+' s.<br>Oma käigul kasuta nuppe või klahve. '+key('X','')+' viib su lauast ära ja annab žetoonide raha tagasi.','note panel')
  else if(!st&&!live)ui.set('note','<h3>Pokker · Texas hold\'em</h3>Lauda istumine maksab '+BUY+' € (või kogu su raha, kui seda on vähem) · pimepanused '+SB+'/'+BB+' €.<br>'+key('X','')+' viib su lauast ära ja annab žetoonide raha tagasi.','note panel')
  else ui.set('note','')
  // Your cards and money.
  if(st||p){
    const mine2=p&&h?hole(h,mine):[],cs=[...mine2,...(h?board(h):[])]
    const hand=p&&!p.f?handName(cs)+(live&&draws(cs)?'<small>'+draws(cs)+'</small>':''):p?.f?'Loobusid':''
    ui.set('hold',(p?'<div class="cards">'+mine2.map(card).join('')+'</div>':'')+'<div><div class="hand">'+(hand||(live?'Mängid järgmises jaos':'Kaardid tulevad järgmise jaoga'))+'</div>'+
      '<div class="money">Sinu žetoonid <b>'+num(st?.s)+' €</b>'+(live&&p?.bet?' · panus <b>'+num(p.bet)+' €</b>':'')+(live&&p?.in?' · potis <b>'+num(p.in)+' €</b>':'')+'</div></div>','hold panel'+(p?.f?' fold':''))
  }else ui.set('hold','')
  // Actions on your turn, otherwise what the table is waiting for.
  if(live&&p&&h.turn===mine){
    const L0=legal(g,mine),L={toCall:num(L0.toCall),stack:num(L0.stack),sizes:L0.sizes.map(num)}
    const max=num(p.bet)+L.stack,pick=Math.max(0,Math.min(num(v.size),L.sizes.length-1)),raise=L.sizes[pick]
    const names=L.sizes.map((x,i)=>x===max?'Kõik':i?'Pott':'Väikseim')
    const call=L.toCall?(L.toCall>=L.stack?'Kõik sisse · ':'Maksa · ')+L.toCall+' €':'Koputa'
    ui.set('act',time(h.at+TURN)+'<div class="wait" style="padding:0 0 8px">Sinu kord · '+secs(h.at+TURN)+(L.toCall?' · maksta <b>'+L.toCall+' €</b>':'')+'</div>'+
      '<div class="row"><button data-do="fold" class="fold">'+key('Q','Loobu')+'</button><button data-do="call" class="call">'+key('F',call)+'</button>'+
      (raise?'<button data-do="raise" class="raise">'+key('E',(raise===max?'Kõik sisse · ':h.cur?'Tõsta · ':'Panusta · ')+raise+' €')+'</button>':'')+'</div>'+
      (L.sizes.length>1?'<div class="sizes"><span>'+key('T','Suurus')+'</span>'+L.sizes.map((x,i)=>'<button data-do="size'+i+'" class="'+(i===pick?'on':'')+'">'+names[i]+' '+x+' €</button>').join('')+'</div>':''),'act panel')
  }else if(live&&p){
    const who=v.you(h.turn)
    ui.set('act','<div class="wait">'+(p.f?'Loobusid · ':p.a?'Panid kõik sisse · ':'')+'Mõtleb <b>'+esc(who)+'</b> · '+secs(h.at+TURN)+'</div>'+time(h.at+TURN),'act panel')
  }else if(st&&live)ui.set('act','<div class="wait">Jagu käib · mängid järgmises jaos</div>','act panel')
  else if(st)ui.set('act','<div class="wait">'+(v.wait?(h?.end?'Järgmine jagu · ':v.bots?'Ootan mängijaid · arvutid tulevad lauda · ':'Kaardid jagatakse · ')+'<b>'+secs(v.wait)+'</b>':'Ootan mängijaid')+'</div>'+(v.wait&&h?.end?time(v.wait,v.span):''),'act panel')
  else ui.set('act',v.money<BB?'<div class="wait">Lauda istumiseks on vaja '+BB+' €</div>':'<button data-do="sit" class="sit">'+key('E','Istu lauda · '+num(Math.min(BUY,v.money))+' €')+'</button>','act panel')
  ui.set('foot','<button data-do="leave">'+key('X',st?'Lahku lauast · saad '+num(st.s)+' €':'Tagasi linna')+'</button>'+(v.locked?'<i>Esc vabastab hiire</i>':''))
}
